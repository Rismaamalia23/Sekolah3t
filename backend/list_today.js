const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = await Donation.find({ createdAt: { $gte: today } }).sort({ createdAt: -1 });
    console.log(`Donations today (${d.length}):`);
    d.forEach(x => {
        console.log(`- Rp ${x.amount} (${x.status}) by ${x.donorName} for ${x.campaignId}`);
    });
    await mongoose.connection.close();
}
check();
