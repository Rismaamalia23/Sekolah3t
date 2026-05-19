
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log("Connected to MongoDB - Checking Users");

        const users = await User.find({});
        console.log(`Total Users in DB: ${users.length}`);
        users.forEach(u => {
            console.log(`- ${u.schoolName} (Role: ${u.role}, Verified: ${u.isVerified})`);
        });

        // Also check if any of these are 'admin'
        const admins = users.filter(u => u.role === 'admin');
        console.log(`Admins: ${admins.length}`);

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
