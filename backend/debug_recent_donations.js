const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function checkDonations() {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t');
    console.log('Connected to MongoDB');

    const recentDonations = await Donation.find().sort({ createdAt: -1 }).limit(5);
    console.log('\n--- Recent Donations ---');
    recentDonations.forEach(d => {
        console.log(`ID: ${d.midtransOrderId || 'N/A'}, Amount: ${d.amount}, Status: ${d.status}, Date: ${d.createdAt}`);
    });

    const pendingTotal = await Donation.aggregate([
        { $match: { status: 'pending' } },
        { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    console.log(`\nTotal Pending: Rp ${pendingTotal[0]?.total || 0}`);

    const completedTotal = await Donation.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    console.log(`Total Completed: Rp ${completedTotal[0]?.total || 0}`);

    await mongoose.connection.close();
}

checkDonations();
