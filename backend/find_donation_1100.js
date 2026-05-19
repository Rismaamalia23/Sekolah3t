const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
require('dotenv').config();

async function debugDonations() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const donations = await Donation.find({ amount: 1100000 });
    console.log(`Found ${donations.length} donations with amount 1,100,000:`);

    for (const d of donations) {
        const campaign = await Campaign.findById(d.campaignId);
        console.log(`- ID: ${d._id}, Status: ${d.status}, Campaign: ${campaign?.title || 'Unknown'}, Created: ${d.createdAt}`);
    }

    await mongoose.connection.close();
}

debugDonations();
