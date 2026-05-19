const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const campaigns = ['6971540176e639ec2b2704b2', '69731817a32f19a817894dc4'];

    for (const cid of campaigns) {
        console.log(`\nCampaign: ${cid}`);
        const d = await Donation.find({ campaignId: cid, createdAt: { $gte: today }, status: 'completed' });
        console.log(`  Completed Today: ${d.length} donations, Total: Rp ${d.reduce((s, x) => s + x.amount, 0)}`);
        d.forEach(x => console.log(`    - ${x.amount} (${x.donorName})`));
    }

    await mongoose.connection.close();
}
check();
