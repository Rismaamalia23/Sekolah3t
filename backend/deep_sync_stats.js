const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
const Proposal = require('./models/Proposal');
const Donor = require('./models/Donor');
require('dotenv').config();

async function deepSync() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // 1. Sync Campaigns and Proposals
    const campaigns = await Campaign.find();
    for (const campaign of campaigns) {
        const stats = await Donation.aggregate([
            { $match: { campaignId: campaign._id, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);

        const total = stats[0]?.total || 0;
        const count = stats[0]?.count || 0;

        console.log(`Campaign [${campaign.title}]: Rp ${campaign.collectedAmount} -> Rp ${total}`);
        campaign.collectedAmount = total;
        campaign.donorsCount = count;
        await campaign.save();

        if (campaign.schoolId) {
            const proposal = await Proposal.findById(campaign.schoolId);
            if (proposal) {
                // Since a proposal might have multiple campaigns (though usually 1:1 here), 
                // we sum all campaigns linked to this schoolId
                const allCampaignsForProposal = await Campaign.find({ schoolId: campaign.schoolId });
                const propTotal = allCampaignsForProposal.reduce((sum, c) => sum + c.collectedAmount, 0);
                const propDonors = allCampaignsForProposal.reduce((sum, c) => sum + c.donorsCount, 0);

                proposal.collectedAmount = propTotal;
                proposal.donorsCount = propDonors;
                await proposal.save();
                console.log(`  -> Proposal synced: Rp ${propTotal}`);
            }
        }
    }

    // 2. Sync Donors
    const donors = await Donor.find();
    for (const donor of donors) {
        const donorStats = await Donation.aggregate([
            { $match: { email: donor.email, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);

        const total = donorStats[0]?.total || 0;
        const count = donorStats[0]?.count || 0;

        if (donor.totalDonated !== total || donor.donationCount !== count) {
            console.log(`Donor [${donor.name}]: Rp ${donor.totalDonated} -> Rp ${total}`);
            donor.totalDonated = total;
            donor.donationCount = count;
            await donor.save();
        }
    }

    console.log('\nDeep Sync Complete!');
    await mongoose.connection.close();
}

deepSync();
