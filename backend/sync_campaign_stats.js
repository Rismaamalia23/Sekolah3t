const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
require('dotenv').config();

async function syncCampaigns() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const campaigns = await Campaign.find();
    console.log(`Syncing ${campaigns.length} campaigns...`);

    for (const campaign of campaigns) {
        const stats = await Donation.aggregate([
            { $match: { campaignId: campaign._id, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);

        const total = stats[0]?.total || 0;
        const count = stats[0]?.count || 0;

        console.log(`Campaign: ${campaign.title}`);
        console.log(`- Prev: Rp ${campaign.collectedAmount} (${campaign.donorsCount} donors)`);
        console.log(`- New: Rp ${total} (${count} donors)`);

        campaign.collectedAmount = total;
        campaign.donorsCount = count;
        await campaign.save();
    }

    console.log('\nSync Complete!');
    await mongoose.connection.close();
}

syncCampaigns();
