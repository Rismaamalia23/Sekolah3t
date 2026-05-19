
const mongoose = require('mongoose');
require('dotenv').config();
const Donation = require('./models/Donation');
const Donor = require('./models/Donor');

const MONGODB_URL = process.env.MONGODB_URL || process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t';

async function syncDonors() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URL);
        console.log('Connected!');

        console.log('Clearing existing Donor collection...');
        await Donor.deleteMany({});
        console.log('Donor collection cleared.');

        console.log('Fetching all donations...');
        const donations = await Donation.find({});
        console.log(`Found ${donations.length} donations.`);

        const donorMap = new Map();

        for (const donation of donations) {
            let email = donation.email ? donation.email.trim().toLowerCase() : '';
            let name = donation.donorName ? donation.donorName.trim() : 'Anonymous';
            let key;

            // Check if email is valid (simple check)
            // Treat '-' or short strings without @ as invalid
            const isValidEmail = email.length > 3 && email.includes('@') && email !== '-';

            if (isValidEmail) {
                key = email;
            } else {
                // If no valid email, use name as unique identifier
                key = `no-email:${name.toLowerCase()}`;

                // Generate a placeholder email for storage
                const safeName = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
                email = `${safeName || 'anon'}@guest.sahabat3t.id`;
            }

            if (!donorMap.has(key)) {
                donorMap.set(key, {
                    name: name,
                    email: email, // Real or placeholder
                    phone: donation.phone,
                    totalDonated: 0,
                    isAnonymous: donation.isAnonymous || false,
                    lastDonationDate: donation.createdAt
                });
            }

            const donorData = donorMap.get(key);

            if (['completed', 'committed'].includes(donation.status)) {
                donorData.totalDonated += donation.amount;
            }

            if (new Date(donation.createdAt) > new Date(donorData.lastDonationDate)) {
                donorData.lastDonationDate = donation.createdAt;
                if (donation.donorName) donorData.name = donation.donorName;
                if (donation.phone) donorData.phone = donation.phone;
            }
        }

        console.log(`Identified ${donorMap.size} unique donors.`);
        console.log('Syncing to Donor collection...');

        for (const data of donorMap.values()) {
            await Donor.create({
                name: data.name,
                email: data.email,
                phone: data.phone,
                isAnonymous: data.isAnonymous,
                totalDonated: data.totalDonated
            });
        }

        console.log('✅ Sync executed successfully.');

        const newDonorCount = await Donor.countDocuments();
        console.log(`Total Donors in DB now: ${newDonorCount}`);

    } catch (error) {
        console.error('❌ Sync failed:', error);
    } finally {
        await mongoose.disconnect();
    }
}

syncDonors();
