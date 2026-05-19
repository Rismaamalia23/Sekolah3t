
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

        // Helper to normalize keys and grouping
        function getDonorKey(name, email) {
            const cleanName = name ? name.trim() : "Hamba Allah";
            const cleanEmail = email ? email.trim().toLowerCase() : "-";

            if (cleanEmail.length > 3 && cleanEmail.includes('@') && cleanEmail !== '-') {
                return `email:${cleanEmail}`;
            }
            return `name:${cleanName.toLowerCase()}`;
        }

        for (const d of donations) {
            if (!['completed', 'committed'].includes(d.status)) continue;

            const key = getDonorKey(d.donorName, d.email);

            if (!donorMap.has(key)) {
                donorMap.set(key, {
                    name: d.donorName,
                    email: d.email,
                    phone: d.phone,
                    amount: 0,
                    count: 0,
                    lastDate: d.createdAt,
                    ids: [] // Track donation IDs for this donor
                });
            }

            const entry = donorMap.get(key);
            entry.amount += d.amount;
            entry.count += 1;
            entry.ids.push(d._id);

            if (new Date(d.createdAt) > new Date(entry.lastDate)) {
                entry.lastDate = d.createdAt;
                entry.name = d.donorName;
                if (d.phone) entry.phone = d.phone;
                if (d.email && d.email.length > 3) entry.email = d.email;
            }
        }

        console.log(`Found ${donorMap.size} unique donors.`);

        const bulkDonorOps = [];
        const bulkDonationOps = [];

        for (const [key, data] of donorMap) {
            let dbEmail = data.email;

            // Create a normalized email if needed
            if (!dbEmail || dbEmail.length < 3 || !dbEmail.includes('@') || dbEmail === '-') {
                const safeName = data.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
                // Add timestamp to ensure uniqueness if needed, but here we want grouping.
                dbEmail = `${safeName || 'anon'}@guest.sahabat3t.id`;

                // CRITICAL: We MUST update the original Donations to use this new email
                // Otherwise the Admin Dashboard (which joins on email) won't see the transactions count
                bulkDonationOps.push({
                    updateMany: {
                        filter: { _id: { $in: data.ids } }, // Use specific IDs we found
                        update: { $set: { email: dbEmail } }
                    }
                });
            }

            bulkDonorOps.push({
                insertOne: {
                    document: {
                        name: data.name,
                        email: dbEmail,
                        phone: data.phone || '-',
                        city: '-',
                        totalDonated: data.amount,
                        isAnonymous: false,
                    }
                }
            });
        }

        if (bulkDonorOps.length > 0) {
            console.log(`Writing ${bulkDonorOps.length} Donors...`);
            await Donor.bulkWrite(bulkDonorOps);
        }

        if (bulkDonationOps.length > 0) {
            console.log(`Syncing emails for ${bulkDonationOps.length} donor groups in Donation records...`);
            await Donation.bulkWrite(bulkDonationOps);
        }

        console.log('✅ Sync Complete & Donations normalized!');

        // Final Check
        const total = await Donor.aggregate([{ $group: { _id: null, total: { $sum: "$totalDonated" } } }]);
        console.log(`Grand Total: ${total[0]?.total}`);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

fixSync();
