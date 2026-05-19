const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function checkRecent() {
    await mongoose.connect(process.env.MONGODB_URI);
    const recent = await Donation.find().sort({ createdAt: -1 }).limit(10);
    console.log('--- 10 Most Recent Donations ---');
    recent.forEach(d => {
        console.log(`Time: ${d.createdAt.toISOString()}, Amount: ${d.amount}, Status: ${d.status}, Name: ${d.donorName}`);
    });
    await mongoose.connection.close();
}
checkRecent();
