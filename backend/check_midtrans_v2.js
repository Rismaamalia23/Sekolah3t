const midtransClient = require('midtrans-client');
require('dotenv').config();

async function check() {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    const clientKey = process.env.MIDTRANS_CLIENT_KEY;

    console.log('Testing with isProduction: false...');
    try {
        const snapFalse = new midtransClient.Snap({
            isProduction: false,
            serverKey: serverKey,
            clientKey: clientKey
        });
        const res = await snapFalse.createTransaction({
            transaction_details: { order_id: 'TEST-' + Date.now(), gross_amount: 10000 }
        });
        console.log('✅ isProduction: false works! (Sandbox Mode)');
    } catch (e) {
        console.log('❌ isProduction: false failed:', e.message);
    }

    console.log('\nTesting with isProduction: true...');
    try {
        const snapTrue = new midtransClient.Snap({
            isProduction: true,
            serverKey: serverKey,
            clientKey: clientKey
        });
        const res = await snapTrue.createTransaction({
            transaction_details: { order_id: 'TEST-' + Date.now(), gross_amount: 10000 }
        });
        console.log('✅ isProduction: true works! (Production Mode)');
    } catch (e) {
        console.log('❌ isProduction: true failed:', e.message);
    }
}

check();
