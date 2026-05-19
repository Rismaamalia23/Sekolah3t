const midtransClient = require('midtrans-client');
const crypto = require('crypto');
const Donation = require('../models/Donation');
const Campaign = require('../models/Campaign');
const Proposal = require('../models/Proposal');
const Donor = require('../models/Donor');
const { syncCampaignStats, syncDonorStats } = require('../utils/syncStats');

// ==========================================
// CONFIGURATION
// ==========================================
// Robust configuration handling
const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
const clientKey = process.env.MIDTRANS_CLIENT_KEY || '';

// Force FALSE for development unless explicitly set to true in .env
// This fixes the issue where keys starting with 'Mid-server-' are incorrectly treated as production during testing
const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';

console.log(`[Midtrans Config] Server Key detected (length: ${serverKey.length})`);
console.log(`[Midtrans Config] Production Mode: ${isProduction} (Set MIDTRANS_IS_PRODUCTION=true in .env to change)`);

// Initialize Snap (for UI)
const snap = new midtransClient.Snap({
    isProduction: isProduction,
    serverKey: serverKey,
    clientKey: clientKey
});

// Initialize Core API (for Status Check)
const coreApi = new midtransClient.CoreApi({
    isProduction: isProduction,
    serverKey: serverKey,
    clientKey: clientKey
});

// ==========================================
// CONTROLLER METHODS
// ==========================================

/**
 * createTransaction
 * Handles creation of Donation record and Snap Token
 */
exports.createTransaction = async (req, res) => {
    try {
        console.log("[Midtrans] Creating Transaction...");

        // 1. Validation
        const {
            campaignId,
            amount,
            donorName,
            email,
            phone,
            isAnonymous
        } = req.body;

        if (!campaignId || !amount || !donorName) {
            return res.status(400).json({ message: "Data tidak lengkap (CampaignId, Amount, DonorName required)" });
        }

        const campaign = await Campaign.findById(campaignId);
        if (!campaign) {
            return res.status(404).json({ message: "Campaign tidak ditemukan" });
        }

        // 2. Generate Unique Order ID
        const orderId = `DON-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        // 3. Create Donation Record (Pending)
        const donorEmail = email || `anonymous-${Date.now()}@noemail.com`;

        const newDonation = new Donation({
            campaignId,
            donorName,
            email: donorEmail,
            phone: phone || null,
            amount: Number(amount),
            status: 'pending',
            isAnonymous: isAnonymous || false,
            paymentMethod: 'midtrans',
            midtransOrderId: orderId
        });

        // 4. Create Snap Transaction
        // 4. Create Snap Transaction
        const parameter = {
            "transaction_details": {
                "order_id": orderId,
                "gross_amount": Number(amount)
            },
            "credit_card": {
                "secure": true
            },
            "customer_details": {
                "first_name": donorName,
                "email": donorEmail,
                "phone": phone || ""
            },
            "item_details": [{
                "id": campaignId,
                "price": Number(amount),
                "quantity": 1,
                "name": campaign.title ? campaign.title.substring(0, 50) : "Donation"
            }],
            "callbacks": {
                "finish": `${process.env.FRONTEND_URL || 'http://localhost:3000'}/donor/campaigns/${campaignId}`
            }
        };

        console.log("[Midtrans] Sending parameter to Snap:", JSON.stringify(parameter, null, 2));

        try {
            const transaction = await snap.createTransaction(parameter);
            const transactionToken = transaction.token;

            // Update Donation
            newDonation.snapToken = transactionToken;
            await newDonation.save();

            console.log(`[Midtrans] Token Created: ${transactionToken}`);

            return res.json({
                success: true,
                token: transactionToken,
                orderId: orderId,
                redirect_url: transaction.redirect_url
            });

        } catch (midtransError) {
            console.error("[Midtrans] Snap Creation Error:", midtransError.message);
            // Propagate the error clearly so the frontend knows what happened
            throw midtransError;
        }

    } catch (error) {
        console.error("[Midtrans] Transaction Error:", error.message);

        // Return 401 specifically if it's an auth error, so frontend can alert user about keys
        if (error.message && (error.message.includes('Access denied') || error.message.includes('401'))) {
            return res.status(401).json({
                message: "Authentication Failed: Invalid Midtrans Server Key.",
                details: "Please check your MIDTRANS_SERVER_KEY in backend/.env"
            });
        }

        res.status(500).json({
            message: "Gagal memproses pembayaran dengan Midtrans.",
            error: error.message,
            details: error.ApiResponse || error
        });
    }
};

/**
 * handleNotification
 * Handles HTTP POST callback from Midtrans
 */
exports.handleNotification = async (req, res) => {
    try {
        console.log("[Midtrans] Notification Received:", JSON.stringify(req.body));

        const statusResponse = req.body;
        const orderId = statusResponse.order_id;
        const transactionStatus = statusResponse.transaction_status;
        const fraudStatus = statusResponse.fraud_status;
        const statusCode = statusResponse.status_code;
        const grossAmount = statusResponse.gross_amount;
        const signatureKey = statusResponse.signature_key;

        // 1. Signature Validation (Security)
        const computedSignature = crypto.createHash('sha512')
            .update(orderId + statusCode + grossAmount + serverKey)
            .digest('hex');

        if (computedSignature !== signatureKey) {
            console.error("[Midtrans] Invalid Signature Key");
            return res.status(403).json({ message: "Invalid Signature" });
        }

        // 2. Find Donation
        const donation = await Donation.findOne({ midtransOrderId: orderId });
        if (!donation) {
            console.error(`[Midtrans] Donation not found: ${orderId}`);
            return res.status(404).json({ message: "Donation not found" });
        }

        // 3. Status Mapping
        let newStatus = donation.status;
        let paymentType = statusResponse.payment_type;

        if (transactionStatus == 'capture') {
            // Credit Card
            if (fraudStatus == 'challenge') {
                newStatus = 'pending'; // challenge
            } else if (fraudStatus == 'accept') {
                newStatus = 'completed';
            }
        } else if (transactionStatus == 'settlement') {
            // Bank transfer, Gopay, etc.
            newStatus = 'completed';
        } else if (transactionStatus == 'cancel' || transactionStatus == 'deny' || transactionStatus == 'expire') {
            newStatus = 'failed';
        } else if (transactionStatus == 'pending') {
            newStatus = 'pending';
        }

        console.log(`[Midtrans] Status Change: ${donation.status} -> ${newStatus}`);

        // 4. Update Stats (Only if status becomes completed and wasn't before)
        if (newStatus === 'completed' && donation.status !== 'completed') {
            await updateCampaignParams(donation);
        }

        // 5. Save changes
        donation.status = newStatus;
        if (paymentType) donation.paymentMethod = paymentType;
        donation.midtransResponse = statusResponse; // Store full response if schema allows, or log it
        await donation.save();

        return res.status(200).json({ status: 'OK' });

    } catch (error) {
        console.error("[Midtrans] Notification Error:", error);
        res.status(500).json({ message: "Error processing notification" });
    }
};

/**
 * checkTransactionStatus
 * Manually check status to Core API (Polling)
 */
exports.checkTransactionStatus = async (req, res) => {
    try {
        const { orderId } = req.params;

        console.log(`[Midtrans] Checking status for ${orderId}`);

        // Call Core API
        const statusResponse = await coreApi.transaction.status(orderId);

        // Find Donation
        const donation = await Donation.findOne({ midtransOrderId: orderId });
        if (!donation) {
            return res.status(404).json({ message: "Donation not found locally" });
        }

        // Update logic (Reuse similar logic to Notification)
        let transactionStatus = statusResponse.transaction_status;
        let fraudStatus = statusResponse.fraud_status;
        let newStatus = donation.status;

        if (transactionStatus == 'capture') {
            if (fraudStatus == 'accept') newStatus = 'completed';
        } else if (transactionStatus == 'settlement') {
            newStatus = 'completed';
        } else if (transactionStatus == 'cancel' || transactionStatus == 'deny' || transactionStatus == 'expire') {
            newStatus = 'failed';
        }

        // Update if changed
        if (newStatus !== donation.status) {
            if (newStatus === 'completed' && donation.status !== 'completed') {
                await updateCampaignParams(donation);
            }
            donation.status = newStatus;
            await donation.save();
        }

        res.json({
            success: true,
            status: newStatus,
            midtrans_status: transactionStatus,
            data: statusResponse
        });

    } catch (error) {
        console.error("[Midtrans] Status Check Error:", error.message);
        res.status(500).json({ message: "Failed to check status", error: error.message });
    }
};

/**
 * Helper: Update Campaign & Donor Stats
 */
/**
 * mockFinishTransaction
 * FOR TESTING ONLY: Manually complete a transaction
 * Used when real Midtrans keys are not available
 */
exports.mockFinishTransaction = async (req, res) => {
    try {
        const { orderId } = req.body;
        console.log(`[Midtrans-Mock] Finishing transaction ${orderId}`);

        const donation = await Donation.findOne({ midtransOrderId: orderId });
        if (!donation) {
            return res.status(404).json({ message: "Donation not found" });
        }

        if (donation.status !== 'completed') {
            donation.status = 'completed';
            donation.paymentMethod = 'mock_simulator';
            await donation.save();
            await updateCampaignParams(donation);
        }

        return res.json({ success: true, message: "Transaction completed (Mock)" });

    } catch (error) {
        console.error("[Midtrans-Mock] Error:", error);
        res.status(500).json({ message: "Failed to mock finish" });
    }
};

/**
 * Helper: Update Campaign & Donor Stats
 */
async function updateCampaignParams(donation) {
    try {
        console.log(`[Midtrans] Syncing Stats for Campaign: ${donation.campaignId}`);

        // Use shared sync utility
        await syncCampaignStats(donation.campaignId);

        // Sync Donor stats
        if (donation.email) {
            await syncDonorStats(donation.email);
        }

        console.log("[Midtrans] Stats Synced Successfully (Shared Utility)");

    } catch (err) {
        console.error("[Midtrans] Error syncing stats:", err);
    }
}
