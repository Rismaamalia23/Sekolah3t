const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Donor = require('./models/Donor');
require('dotenv').config();

async function showTotal() {
    await mongoose.connect(process.env.MONGODB_URI);

    // Status 'completed'
    const completedRes = await Donation.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
    ]);

    // Status 'pending'
    const pendingRes = await Donation.aggregate([
        { $match: { status: 'pending' } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
    ]);

    // Total Donors
    const donorCount = await Donor.countDocuments({});

    console.log('--- DB CURRENT STATE ---');
    console.log(`COMPLETED: Rp ${completedRes[0]?.total || 0} (${completedRes[0]?.count || 0} txns)`);
    console.log(`PENDING:   Rp ${pendingRes[0]?.total || 0} (${pendingRes[0]?.count || 0} txns)`);
    console.log(`TOTAL DONORS: ${donorCount}`);

    await mongoose.connection.close();
}
showTotal();
