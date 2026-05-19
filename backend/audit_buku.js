const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const donations = await Donation.find({ campaignId: '69731817a32f19a817894dc4' }).sort({ createdAt: -1 });
    console.log(`--- All Donations for Buku Perpustakaan (Total: ${donations.length}) ---`);
    donations.forEach(d => {
        console.log(`[${d.status}] Rp ${d.amount} - ${d.donorName} (${d.createdAt.toISOString()})`);
    });

    const completedTotal = donations.filter(x => x.status === 'completed').reduce((s, x) => s + x.amount, 0);
    console.log(`\nCompleted Total: Rp ${completedTotal}`);

    await mongoose.connection.close();
}
check();
