const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
const Donor = require('./models/Donor');
const Proposal = require('./models/Proposal');
require('dotenv').config();

async function globalSync() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for GLOBAL SYNC');

    // 1. Sync ALL Campaigns from completed donations
    const campaigns = await Campaign.find();
    for (const c of campaigns) {
        const stats = await Donation.aggregate([
            { $match: { campaignId: c._id, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);
        c.collectedAmount = stats[0]?.total || 0;
        c.donorsCount = stats[0]?.count || 0;
        await c.save();
        console.log(`Synced Campaign [${c.title}]: Rp ${c.collectedAmount}`);
    }

    // 2. Sync ALL Donors from completed donations
    const donors = await Donor.find();
    for (const d of donors) {
        const stats = await Donation.aggregate([
            { $match: { email: d.email, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);
        d.totalDonated = stats[0]?.total || 0;
        d.donationCount = stats[0]?.count || 0;
        await d.save();
    }
    console.log(`Synced ${donors.length} Donor profiles.`);

    // 3. Sync ALL Proposals
    const proposals = await Proposal.find();
    for (const p of proposals) {
        const linkedCampaigns = await Campaign.find({ schoolId: p._id });
        p.collectedAmount = linkedCampaigns.reduce((s, c) => s + c.collectedAmount, 0);
        p.donorsCount = linkedCampaigns.reduce((s, c) => s + c.donorsCount, 0);
        await p.save();
    }
    console.log(`Synced ${proposals.length} Proposals.`);

    await mongoose.connection.close();
    console.log('GLOBAL SYNC COMPLETE');
}

globalSync();
