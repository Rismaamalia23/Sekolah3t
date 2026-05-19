const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const campaigns = await Campaign.find();

    for (const c of campaigns) {
        console.log(`\n==========================================`);
        console.log(`CAMPAIGN: ${c.title}`);
        console.log(`ID: ${c._id}`);
        console.log(`Target: Rp ${c.targetAmount}`);
        console.log(`Collected in DB Field: Rp ${c.collectedAmount}`);

        const dToday = await Donation.find({ campaignId: c._id, createdAt: { $gte: today }, status: 'completed' });
        const dAllSuccess = await Donation.find({ campaignId: c._id, status: 'completed' });

        console.log(`--- Stats ---`);
        console.log(`Today's Success: Rp ${dToday.reduce((s, x) => s + x.amount, 0)} (${dToday.length} txn)`);
        console.log(`Total DB Success: Rp ${dAllSuccess.reduce((s, x) => s + x.amount, 0)} (${dAllSuccess.length} txn)`);

        if (c.collectedAmount !== dAllSuccess.reduce((s, x) => s + x.amount, 0)) {
            console.log(`⚠️ MISMATCH detected! Updating campaign field...`);
            c.collectedAmount = dAllSuccess.reduce((s, x) => s + x.amount, 0);
            c.donorsCount = dAllSuccess.length;
            await c.save();
            console.log(`✅ Campaign field corrected.`);
        } else {
            console.log(`✅ Matches perfectly.`);
        }
    }

    await mongoose.connection.close();
}
check();
