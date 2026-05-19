
const mongoose = require('mongoose');
require('dotenv').config();
const Donor = require('./models/Donor');
const Donation = require('./models/Donation');

const MONGODB_URL = process.env.MONGODB_URL || process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t';

async function checkDonors() {
    try {
        await mongoose.connect(MONGODB_URL);
        console.log('Connected to MongoDB');

        const donors = await Donor.find({});
        console.log(`\nFound ${donors.length} donors in DB:`);

        let totalDonatedSum = 0;

        for (const d of donors) {
            console.log(`- [${d.name}] (${d.email}) : Rp ${d.totalDonated}`);
            totalDonatedSum += d.totalDonated;
        }

        console.log(`\nSum of 'totalDonated' in Donor collection: Rp ${totalDonatedSum}`);

        const donations = await Donation.find({});
        const donationSum = donations.reduce((acc, curr) => acc + curr.amount, 0);
        console.log(`Sum of all Donation records: Rp ${donationSum}`);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

checkDonors();
