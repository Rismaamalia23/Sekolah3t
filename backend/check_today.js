const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = await Donation.find({ createdAt: { $gte: today } });
    console.log(`Donations created today: ${d.length}`);
    d.forEach(x => {
        console.log(`${x.amount} - ${x.status} - ${x.donorName} - Campaign: ${x.campaignId}`);
    });
    await mongoose.connection.close();
}
check();
