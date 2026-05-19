require('dotenv').config();
const midtransClient = require('midtrans-client');

async function testKeys() {
    console.log("--- MIDTRANS KEY DIAGNOSTIC ---");

    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    const clientKey = process.env.MIDTRANS_CLIENT_KEY;

    console.log(`Server Key found: "${serverKey}"`);
    console.log(`Client Key found: "${clientKey}"`);

    if (!serverKey || serverKey.includes('YourSandboxKey')) {
        console.error("\n[CRITICAL ERROR] You are still using the placeholder Server Key!");
        console.error("Please open 'backend/.env' and paste your REAL key from Midtrans Dashboard.");
        return;
    }

    const snap = new midtransClient.Snap({
        isProduction: false,
        serverKey: serverKey,
        clientKey: clientKey
    });

    try {
        console.log("\nAttempting to create a test transaction with Midtrans...");
        const parameter = {
            "transaction_details": {
                "order_id": "TEST-" + Date.now(),
                "gross_amount": 10000
            }
        };

        const transaction = await snap.createTransaction(parameter);
        console.log("\n[SUCCESS] Connected to Midtrans!");
        console.log("Token:", transaction.token);
        console.log("Your keys are working correctly.");
    } catch (error) {
        console.error("\n[FAILED] Midtrans rejected the connection.");
        console.error("Error Message:", error.message);
        if (error.message.includes('401') || error.message.includes('Access denied')) {
            console.error("\nReason: The Server Key is invalid.");
        }
    }
}

testKeys();
