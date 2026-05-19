const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const donations = await Donation.find({ campaignId: '69731817a32f19a817894dc4', status: 'pending' }).sort({ createdAt: -1 });
    console.log(`--- Pending Donations for Buku Perpustakaan (Total: ${donations.length}) ---`);
    donations.forEach(d => {
        console.log(`[${d.status}] Rp ${d.amount} - ${d.donorName} (${d.createdAt.toISOString()})`);
    });
    await mongoose.connection.close();
}
check();
