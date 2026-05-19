
require('dotenv').config();
const midtransClient = require('midtrans-client');

const serverKey = process.env.MIDTRANS_SERVER_KEY;
const clientKey = process.env.MIDTRANS_CLIENT_KEY;

console.log("--- MIDTRANS CONFIG CHECK ---");
console.log("Server Key Exists:", !!serverKey);
if (serverKey) {
    console.log("Server Key Prefix:", serverKey.substring(0, 5));
    console.log("Server Key Length:", serverKey.length);
}
console.log("Client Key Exists:", !!clientKey);
if (clientKey) {
    console.log("Client Key Prefix:", clientKey.substring(0, 5));
}

const isProduction = serverKey && !serverKey.startsWith('SB-');
console.log("Detected Mode:", isProduction ? "PRODUCTION" : "SANDBOX");

// Try to initialize and make a dummy call to check auth
const snap = new midtransClient.Snap({
    isProduction: isProduction,
    serverKey: serverKey,
    clientKey: clientKey
});

const parameter = {
    "transaction_details": {
        "order_id": "TEST-" + Date.now(),
        "gross_amount": 10000
    },
    "credit_card": {
        "secure": true
    }
};

console.log("\nAttempting to create test transaction...");
snap.createTransaction(parameter)
    .then((transaction) => {
        console.log("✅ Success! Token:", transaction.token);
    })
    .catch((e) => {
        console.log("❌ Failed!");
        console.log("Message:", e.message);
        console.log("HTTP Status:", e.httpStatusCode);
        if (e.ApiResponse) {
            console.log("API Response:", JSON.stringify(e.ApiResponse));
        }
    });

