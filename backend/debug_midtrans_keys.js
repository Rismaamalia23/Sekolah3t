require('dotenv').config();
const midtransClient = require('midtrans-client');

async function testMidtrans() {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    const clientKey = process.env.MIDTRANS_CLIENT_KEY;

    console.log("--- DEBUG MIDTRANS KEYS ---");
    console.log("Server Key:", serverKey);
    console.log("Client Key:", clientKey);

    if (!serverKey) {
        console.error("❌ MISSING SERVER KEY in .env");
        return;
    }

    const isProduction = !serverKey.startsWith('SB-');
    console.log("Is Production Mode detected:", isProduction);

    const snap = new midtransClient.Snap({
        isProduction: isProduction,
        serverKey: serverKey,
        clientKey: clientKey
    });

    const orderId = `TEST-${Date.now()}`;
    const parameter = {
        "transaction_details": {
            "order_id": orderId,
            "gross_amount": 10000
        },
        "credit_card": {
            "secure": true
        },
        "customer_details": {
            "first_name": "Test",
            "last_name": "Debug",
            "email": "test@example.com",
            "phone": "08111222333"
        }
    };

    try {
        console.log("Attempting to create transaction with Midtrans...");
        const transaction = await snap.createTransaction(parameter);
        console.log("✅ SUCCESS!");
        console.log("Token:", transaction.token);
        console.log("Redirect URL:", transaction.redirect_url);
    } catch (e) {
        console.error("❌ FAILED to create transaction");
        console.error("Error Message:", e.message);
        if (e.ApiResponse) {
            console.error("API Response:", JSON.stringify(e.ApiResponse, null, 2));
        } else {
            console.error("Error Details:", e);
        }

        if (e.message.includes('Access denied')) {
            console.log("\n💡 HINT: Are these keys correct? If using Sandbox, they must start with 'SB-'. If Production, ensure your IP is whitelisted or account is active.");
        }
    }
}

testMidtrans();
