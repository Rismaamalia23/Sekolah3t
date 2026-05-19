const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
require('dotenv').config();

async function checkMismatch() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const campaigns = await Campaign.find();
    for (const campaign of campaigns) {
        console.log(`\nCampaign: ${campaign.title} (${campaign._id})`);
        console.log(`Reported Collected: Rp ${campaign.collectedAmount}`);

        const allDonations = await Donation.find({ campaignId: campaign._id });
        console.log(`Total Donations in DB: ${allDonations.length}`);

        const completed = allDonations.filter(d => d.status === 'completed');
        const pending = allDonations.filter(d => d.status === 'pending');

        const completedTotal = completed.reduce((s, d) => s + d.amount, 0);
        const pendingTotal = pending.reduce((s, d) => s + d.amount, 0);

        console.log(`- Completed: ${completed.length} (Total: Rp ${completedTotal})`);
        console.log(`- Pending: ${pending.length} (Total: Rp ${pendingTotal})`);

        if (campaign.collectedAmount !== completedTotal) {
            console.log(`❌ MISMATCH FOUND! Campaign says ${campaign.collectedAmount}, but completed donations total ${completedTotal}`);
        } else {
            console.log(`✅ MATCHED (Completed only)`);
        }
    }

    await mongoose.connection.close();
}

checkMismatch();
