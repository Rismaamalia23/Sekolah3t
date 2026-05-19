const mongoose = require('mongoose');
require('dotenv').config();

async function fixDonorIndex() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URL);
        console.log('Connected!');

        console.log('Dropping unique index on email...');
        const db = mongoose.connection.db;
        await db.collection('donors').dropIndex('email_1');
        console.log('✅ Index email_1 dropped successfully!');

        // Optional: Remove duplicate donors with email "-"
        console.log('Removing duplicate donors with email "-"...');
        const duplicates = await db.collection('donors').aggregate([
            { $match: { email: '-' } },
            { $group: { _id: '$name', docs: { $push: '$$ROOT' }, count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } }
        ]).toArray();

        for (const dup of duplicates) {
            // Keep the one with highest totalDonated
            const sorted = dup.docs.sort((a, b) => b.totalDonated - a.totalDonated);
            const toDelete = sorted.slice(1); // All except the first (highest)

            for (const doc of toDelete) {
                await db.collection('donors').deleteOne({ _id: doc._id });
                console.log(`Deleted duplicate donor: ${doc.name}`);
            }
        }

        console.log('✅ Donor collection fixed!');
        process.exit();
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

fixDonorIndex();