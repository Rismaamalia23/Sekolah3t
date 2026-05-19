const mongoose = require('mongoose');
const Donation = require('./models/Donation');
require('dotenv').config();

async function listAll() {
    await mongoose.connect(process.env.MONGODB_URI);
    const donations = await Donation.find().sort({ createdAt: -1 }).limit(20);
    donations.forEach(d => {
        console.log(`Amount: ${d.amount}, Status: ${d.status}, OrderId: ${d.midtransOrderId}, Name: ${d.donorName}`);
    });
    await mongoose.connection.close();
}
listAll();
