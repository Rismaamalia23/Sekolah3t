
const mongoose = require('mongoose');
require('dotenv').config();
const Donation = require('./models/Donation');
const Donor = require('./models/Donor');

const MONGODB_URL = process.env.MONGODB_URL || process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t';

async function fixSync() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URL);
        console.log('Connected!');

        console.log('Clearing Donor collection...');
        await Donor.deleteMany({});

        const donations = await Donation.find({});
        console.log(`Processing ${donations.length} donations...`);

        const donorMap = new Map();

        // Helper to normalize keys
        function getDonorKey(name, email) {
            const cleanName = name ? name.trim() : "Hamba Allah";
            const cleanEmail = email ? email.trim().toLowerCase() : "-";

            // If email is valid, use it as unique key
            if (cleanEmail.length > 3 && cleanEmail.includes('@') && cleanEmail !== '-') {
                return `email:${cleanEmail}`;
            }
            // Otherwise use name as key
            return `name:${cleanName.toLowerCase()}`;
        }

        for (const d of donations) {
            // Skip failed donations if you only want successful ones? 
            // User said "simulasi donasi", usually these are 'completed' or 'committed'.
            // Let's include everything that isn't failed/refunded to be safe, or just completed.
            // The previous script used ['completed', 'committed'].
            if (!['completed', 'committed'].includes(d.status)) continue;

            const key = getDonorKey(d.donorName, d.email);

            if (!donorMap.has(key)) {
                donorMap.set(key, {
                    name: d.donorName,
                    email: d.email,
                    phone: d.phone,
                    amount: 0,
                    count: 0,
                    lastDate: d.createdAt
                });
            }

            const entry = donorMap.get(key);
            entry.amount += d.amount;
            entry.count += 1;

            // Keep latest profile data
            if (new Date(d.createdAt) > new Date(entry.lastDate)) {
                entry.lastDate = d.createdAt;
                entry.name = d.donorName; // Update name to latest
                if (d.phone) entry.phone = d.phone;
                if (d.email && d.email.length > 3) entry.email = d.email;
            }
        }

        console.log(`Found ${donorMap.size} unique donors.`);

        const bulkOps = [];
        for (const [key, data] of donorMap) {
            // Prepare email for DB
            // If original email was invalid or '-', we generate a fake one for uniqueness if Schema requires it
            // Model Schema says: email is { type: String, required: true }
            let dbEmail = data.email;
            if (!dbEmail || dbEmail.length < 3 || !dbEmail.includes('@') || dbEmail === '-') {
                const safeName = data.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
                dbEmail = `${safeName || 'anon'}@guest.sahabat3t.id`;
            }

            bulkOps.push({
                insertOne: {
                    document: {
                        name: data.name,
                        email: dbEmail,
                        phone: data.phone || '-',
                        city: '-',
                        totalDonated: data.amount,
                        donationCount: data.count, // Note: Schema might not have this, check Schema
                        isAnonymous: false,
                        // If schema timestamps=true, createdAt/updatedAt are auto, but we can try to set them if model allows (usually ignore)
                    }
                }
            });
        }

        if (bulkOps.length > 0) {
            await Donor.bulkWrite(bulkOps);
        }

        console.log('✅ Sync Complete!');

        // Verification
        const grandTotal = await Donor.aggregate([{ $group: { _id: null, total: { $sum: "$totalDonated" } } }]);
        console.log(`New Grand Total in Donors: ${grandTotal[0]?.total}`);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

fixSync();
