require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

/**
 * Script to fix user roles in database
 * - Sets all users (except admin@sahabat3t.id) to role='school'
 * - Ensures isVerified is properly set
 */

const MONGODB_URL = process.env.MONGODB_URL || process.env.MONGODB_URI;

async function fixUserRoles() {
    try {
        console.log('🔧 Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URL);
        console.log('✅ Connected to MongoDB\n');

        // Find all users
        const allUsers = await User.find({});
        console.log(`📊 Found ${allUsers.length} users in database\n`);

        let fixedCount = 0;

        for (const user of allUsers) {
            let needsUpdate = false;
            const updates = {};

            // Fix role: Only admin@sahabat3t.id should be 'admin'
            if (user.email === 'admin@sahabat3t.id') {
                if (user.role !== 'admin') {
                    updates.role = 'admin';
                    needsUpdate = true;
                    console.log(`🔑 Setting ${user.email} as ADMIN`);
                }
            } else {
                // All other users should be 'school'
                if (user.role !== 'school') {
                    updates.role = 'school';
                    needsUpdate = true;
                    console.log(`🏫 Setting ${user.email} (${user.schoolName}) as SCHOOL`);
                }
            }

            // Ensure isVerified exists (default false if not set)
            if (user.isVerified === undefined || user.isVerified === null) {
                updates.isVerified = false;
                needsUpdate = true;
                console.log(`   └─ Setting isVerified=false for ${user.email}`);
            }

            // Apply updates if needed
            if (needsUpdate) {
                await User.findByIdAndUpdate(user._id, updates);
                fixedCount++;
            }
        }

        console.log(`\n✅ Fixed ${fixedCount} user(s)`);
        console.log('\n📋 Current User Summary:');

        const adminCount = await User.countDocuments({ role: 'admin' });
        const schoolCount = await User.countDocuments({ role: 'school' });
        const verifiedCount = await User.countDocuments({ isVerified: true });
        const unverifiedCount = await User.countDocuments({ isVerified: false });

        console.log(`   - Admins: ${adminCount}`);
        console.log(`   - Schools: ${schoolCount}`);
        console.log(`   - Verified: ${verifiedCount}`);
        console.log(`   - Unverified: ${unverifiedCount}`);

        console.log('\n✅ User roles fixed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

fixUserRoles();
