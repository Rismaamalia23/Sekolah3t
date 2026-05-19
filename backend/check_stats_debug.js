
const mongoose = require('mongoose');
require('dotenv').config();
const School = require('./models/School');
const SchoolProfile = require('./models/SchoolProfile');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log("Connected to MongoDB for stats check");

        const verifiedSchoolsCount = await School.countDocuments({ isVerified: true });
        const allSchoolsCount = await School.countDocuments({});

        const approvedProfilesCount = await SchoolProfile.countDocuments({ status: 'approved' });
        const pendingProfilesCount = await SchoolProfile.countDocuments({ status: 'pending' });
        const allProfilesCount = await SchoolProfile.countDocuments({});

        console.log(`\n--- DB STATS ---`);
        console.log(`School Collection (Accounts):`);
        console.log(`  Total: ${allSchoolsCount}`);
        console.log(`  Verified (isVerified: true): ${verifiedSchoolsCount}`);

        console.log(`\nSchoolProfile Collection (Proposals):`);
        console.log(`  Total: ${allProfilesCount}`);
        console.log(`  Approved (status: 'approved'): ${approvedProfilesCount}`);
        console.log(`  Pending: ${pendingProfilesCount}`);

        // Dump verified schools
        if (verifiedSchoolsCount > 0) {
            const verified = await School.find({ isVerified: true });
            console.log("\nVerified Schools:", verified.map(s => s.schoolName));
        }

        // Dump approved profiles
        if (approvedProfilesCount > 0) {
            const approved = await SchoolProfile.find({ status: 'approved' });
            console.log("\nApproved Profiles:", approved.map(s => s.schoolName));
        }

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
