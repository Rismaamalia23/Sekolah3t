
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        const users = await User.find({});
        console.log("--- USERS DUMP ---");
        users.forEach(u => {
            console.log(`ID: ${u._id}`);
            console.log(`  Name: ${u.schoolName}`);
            console.log(`  Email: ${u.email}`);
            console.log(`  Role: ${u.role}`);
            console.log(`  NPSN: ${u.npsn}`);
            console.log(`  Verified: ${u.isVerified}`);
            console.log("------------------");
        });
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
