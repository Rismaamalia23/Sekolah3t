const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const result = await Donation.aggregate([
        { $group: { _id: "$status", total: { $sum: "$amount" }, count: { $sum: 1 } } }
    ]);
    console.log(result);
    await mongoose.connection.close();
}
check();
