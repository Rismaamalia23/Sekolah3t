
const mongoose = require('mongoose');
require('dotenv').config();
const Campaign = require('./models/Campaign');
const School = require('./models/School');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log("Connected to MongoDB");

        // Find all active campaigns
        const campaigns = await Campaign.find({ status: 'active' });
        console.log(`Found ${campaigns.length} active campaigns.`);

        for (const c of campaigns) {
            console.log(`Campaign: ${c.title}`);
            console.log(`  School Name (in campaign): ${c.schoolName}`);

            // Try to find the school by name or some ID if available
            // Note: c.schoolId might be the Proposal ID or School ID. Let's check.
            // In previous turns, we saw c.schoolId might be used.

            if (c.schoolId) {
                console.log(`  c.schoolId: ${c.schoolId}`);
                // Check if this ID exists in School collection
                let school = await School.findById(c.schoolId);
                if (school) {
                    console.log(`  Found School by ID: ${school.schoolName}, isVerified: ${school.isVerified}`);
                    if (!school.isVerified) {
                        console.log(`  -> Mark this school as verified? YES`);
                        school.isVerified = true;
                        await school.save();
                        console.log(`  -> UPDATED isVerified to TRUE`);
                    }
                } else {
                    // Try by name
                    school = await School.findOne({ schoolName: c.schoolName });
                    if (school) {
                        console.log(`  Found School by Name: ${school.schoolName}, isVerified: ${school.isVerified}`);
                        if (!school.isVerified) {
                            school.isVerified = true;
                            await school.save();
                            console.log(`  -> UPDATED isVerified to TRUE`);
                        }
                    } else {
                        console.log("  School not found in School collection.");
                    }
                }
            }
        }

        // Final check
        const count = await School.countDocuments({ isVerified: true });
        console.log(`Total Verified Schools Now: ${count}`);

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
