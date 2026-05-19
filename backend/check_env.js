require('dotenv').config();
console.log('MIDTRANS_SERVER_KEY present:', !!process.env.MIDTRANS_SERVER_KEY);
console.log('MIDTRANS_CLIENT_KEY present:', !!process.env.MIDTRANS_CLIENT_KEY);
if (process.env.MIDTRANS_SERVER_KEY) {
    console.log('Server Key Length:', process.env.MIDTRANS_SERVER_KEY.length);
    console.log('Server Key Start:', process.env.MIDTRANS_SERVER_KEY.substring(0, 5));
}
