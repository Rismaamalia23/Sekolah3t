const mongoose = require('mongoose');
require('dotenv').config();

async function clearDonors() {
    try {
        console.log('Connecting to MongoDB...');
        const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL;
        await mongoose.connect(mongoUri);
        console.log('Connected!');

        console.log('Clearing donors collection...');
        const Donor = require('./models/Donor');
        await Donor.deleteMany({});

        console.log('✅ Donors collection cleared!');
        process.exit();
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

clearDonors();