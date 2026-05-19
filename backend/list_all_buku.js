const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const d = await Donation.find({ campaignId: '69731817a32f19a817894dc4' }).sort({ createdAt: -1 });
    console.log(`Campaign: Buku Perpustakaan`);
    console.log(`Total Txns: ${d.length}`);
    d.forEach(x => {
        console.log(`- ${x.status} | Rp ${x.amount} | ${x.donorName} | ${x.createdAt}`);
    });
    await mongoose.connection.close();
}
check();
