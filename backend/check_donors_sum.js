const mongoose = require('mongoose');
const Donor = require('./models/Donor');
require('dotenv').config();

async function checkDonors() {
    await mongoose.connect(process.env.MONGODB_URI);
    const res = await Donor.aggregate([
        { $group: { _id: null, total: { $sum: "$totalDonated" }, count: { $sum: 1 } } }
    ]);
    console.log('--- DONOR COLLECTION TOTALS ---');
    console.log(res);
    await mongoose.connection.close();
}
checkDonors();
