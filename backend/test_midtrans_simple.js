const midtransClient = require('midtrans-client');

const serverKey = process.env.MIDTRANS_SERVER_KEY || 'Mid-server-placeholder';
const clientKey = process.env.MIDTRANS_CLIENT_KEY || 'Mid-client-placeholder';

console.log("Testing Midtrans Connection...");
console.log("Server Key:", serverKey);
console.log("Is Production Mode (based on key):", !serverKey.startsWith('SB-'));

const snap = new midtransClient.Snap({
    isProduction: !serverKey.startsWith('SB-'),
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
    },
    "customer_details": {
        "first_name": "Test",
        "last_name": "User",
        "email": "test@example.com",
        "phone": "08111222333"
    }
};

snap.createTransaction(parameter)
    .then((transaction) => {
        console.log("SUCCESS! Transaction Token:", transaction.token);
        console.log("Redirect URL:", transaction.redirect_url);
    })
    .catch((e) => {
        console.error("FAILURE! Error message:", e.message);
        if (e.ApiResponse) {
            console.error("API Response:", e.ApiResponse);
        }
    });
