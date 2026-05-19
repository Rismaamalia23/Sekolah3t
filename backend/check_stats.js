const mongoose = require('mongoose');
require('dotenv').config();
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');

async function check() {
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGODB_URL);
    const donations = await Donation.find({ status: { $in: ['completed', 'settlement', 'capture'] } });
    console.log(`Total Successful Donations: ${donations.length}`);
    const totalAmount = donations.reduce((sum, d) => sum + d.amount, 0);
    console.log(`Total Amount: ${totalAmount}`);

    const campaigns = await Campaign.find({});
    console.log('\nCampaign Summary:');
    campaigns.forEach(c => {
        console.log(`- ${c.title}: Rp ${c.collectedAmount} (${c.donorsCount} donors)`);
    });

    await mongoose.disconnect();
}
check();
