
const mongoose = require('mongoose');
require('dotenv').config();
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');

const MONGODB_URL = process.env.MONGODB_URL || process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t';

async function checkDiscrepancy() {
    try {
        await mongoose.connect(MONGODB_URL);
        console.log('Connected to MongoDB');

        // 1. Calculate Real Totals from Donations
        const donations = await Donation.find({ status: 'completed' });
        const realTotalAmount = donations.reduce((sum, d) => sum + d.amount, 0);
        const realTotalDonors = new Set(donations.map(d => d.email || d.donorName)).size;

        console.log('\n--- REAL DATA (From Donations Collection) ---');
        console.log(`Total Amount: ${realTotalAmount}`);
        console.log(`Total Transactions: ${donations.length}`);
        console.log(`Unique Donors (Est): ${realTotalDonors}`);

        // 2. Check Campaign Aggregates
        const campaigns = await Campaign.find({});
        let campaignTotalAmount = 0;
        let campaignTotalDonors = 0;

        console.log('\n--- CAMPAIGN DATA (Stored Aggregates) ---');
        campaigns.forEach(c => {
            console.log(`Campaign: ${c.title} | Collected: ${c.collectedAmount} | Donors: ${c.donorsCount}`);
            campaignTotalAmount += c.collectedAmount;
            campaignTotalDonors += c.donorsCount;
        });

        console.log(`\nAggregated Campaign Total: ${campaignTotalAmount}`);
        console.log(`Aggregated Campaign Donors: ${campaignTotalDonors}`);

        console.log('\n--- DISCREPANCY ---');
        console.log(`Difference (Real - Camp): ${realTotalAmount - campaignTotalAmount}`);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

checkDiscrepancy();
