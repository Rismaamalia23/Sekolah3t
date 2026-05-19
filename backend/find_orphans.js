const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const campaigns = await Campaign.find();
    const validIds = campaigns.map(c => c._id.toString());
    console.log('Valid Campaign IDs:', validIds);

    const all = await Donation.find();
    console.log(`Checking ${all.length} donations...`);

    for (const d of all) {
        const idStr = d.campaignId.toString();
        if (!validIds.includes(idStr)) {
            console.log(`❌ ORPHANED DONATION FOUND!`);
            console.log(`Amount: ${d.amount}, Name: ${d.donorName}, Status: ${d.status}`);
            console.log(`Actual campaignId: "${idStr}"`);

            // Try to find closest match
            const closest = validIds.find(vid => idStr.startsWith(vid) || vid.startsWith(idStr));
            if (closest) {
                console.log(`   -> Likely should be: ${closest}`);
            }
        }
    }

    await mongoose.connection.close();
}
check();
