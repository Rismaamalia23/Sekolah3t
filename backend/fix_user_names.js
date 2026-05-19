
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log("Fixing undefined school name...");

        // Find users with undefined or "undefined" string schoolName
        const users = await User.find({});
        for (const u of users) {
            if (!u.schoolName || u.schoolName === 'undefined') {
                console.log(`Found problematic user: ${u.email}`);
                // Infer name from email or set default
                if (u.email.includes('pasirwetan')) {
                    u.schoolName = "SDN PASIR WETAN";
                } else {
                    u.schoolName = "Sekolah Tanpa Nama";
                }
                await u.save();
                console.log(`Updated to: ${u.schoolName}`);
            }
        }

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
