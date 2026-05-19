const mongoose = require('mongoose');
require('dotenv').config();
const Proposal = require('./models/Proposal');
const Campaign = require('./models/Campaign');
const Donation = require('./models/Donation');

const migrate = async () => {
    try {
        const mongoUrl = process.env.MONGODB_URL || process.env.MONGODB_URI;
        await mongoose.connect(mongoUrl);
        console.log("Connected to MongoDB");

        // 1. Fix donations pointing to Proposal ID
        const donations = await Donation.find({});
        for (const d of donations) {
            const campaign = await Campaign.findOne({ schoolId: d.campaignId });
            if (campaign) {
                console.log(`Updating donation ${d._id} from PropID ${d.campaignId} to CampID ${campaign._id}`);
                d.campaignId = campaign._id;
                await d.save();
            }
        }

        // 2. Recalculate donorsCount and collectedAmount for ALL campaigns
        const campaigns = await Campaign.find({});
        for (const c of campaigns) {
            const count = await Donation.countDocuments({ campaignId: c._id });
            const result = await Donation.aggregate([
                { $match: { campaignId: c._id } },
                { $group: { _id: null, total: { $sum: '$amount' } } }
            ]);

            const total = result.length > 0 ? result[0].total : 0;

            await Campaign.findByIdAndUpdate(c._id, {
                donorsCount: count,
                collectedAmount: total
            });

            // Also sync back to Proposal so Admin Dashboard is accurate
            if (c.schoolId) {
                await Proposal.findByIdAndUpdate(c.schoolId, {
                    donorsCount: count,
                    collectedAmount: total
                });
            }

            console.log(`✅ Campaign "${c.title}" updated: ${count} Donors, Rp ${total}`);
        }

        console.log("Migration and validation completed!");
    } catch (e) {
        console.error("Migration failed:", e);
    } finally {
        await mongoose.disconnect();
    }
};

migrate();
