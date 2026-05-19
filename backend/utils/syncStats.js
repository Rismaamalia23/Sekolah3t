const Campaign = require('../models/Campaign');
const Donation = require('../models/Donation');
const Donor = require('../models/Donor');
const Proposal = require('../models/Proposal');

/**
 * syncCampaignStats
 * Recalculates collectedAmount and donorsCount for a campaign
 * based on all 'completed' donations.
 */
async function syncCampaignStats(campaignId) {
    try {
        const stats = await Donation.aggregate([
            { $match: { campaignId: campaignId, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);

        const totalAmount = stats[0]?.total || 0;
        const totalDonors = stats[0]?.count || 0;

        const campaign = await Campaign.findByIdAndUpdate(campaignId, {
            collectedAmount: totalAmount,
            donorsCount: totalDonors
        }, { new: true });

        // Sync linked Proposal
        if (campaign && campaign.schoolId) {
            const proposal = await Proposal.findById(campaign.schoolId);
            if (proposal) {
                const allCampaigns = await Campaign.find({ schoolId: campaign.schoolId });
                proposal.collectedAmount = allCampaigns.reduce((sum, c) => sum + (c.collectedAmount || 0), 0);
                proposal.donorsCount = allCampaigns.reduce((sum, c) => sum + (c.donorsCount || 0), 0);
                await proposal.save();
            }
        }

        return { totalAmount, totalDonors };
    } catch (err) {
        console.error("[SyncStats] Error:", err.message);
        throw err;
    }
}

/**
 * syncDonorStats
 * Recalculates totalDonated and donationCount for a donor
 */
async function syncDonorStats(email) {
    if (!email) return;
    try {
        const donor = await Donor.findOne({ email });
        if (!donor) return;

        const stats = await Donation.aggregate([
            { $match: { email: email, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);

        donor.totalDonated = stats[0]?.total || 0;
        donor.donationCount = stats[0]?.count || 0;
        donor.lastDonation = new Date();
        await donor.save();
    } catch (err) {
        console.error("[SyncDonorStats] Error:", err.message);
    }
}

module.exports = { syncCampaignStats, syncDonorStats };
