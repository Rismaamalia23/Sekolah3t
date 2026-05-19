
const mongoose = require('mongoose');
require('dotenv').config();
const School = require('./models/School');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        const schools = await School.find({});
        console.log(`Total Schools in DB: ${schools.length}`);
        schools.forEach(s => {
            console.log(`- ${s.schoolName} (Verified: ${s.isVerified})`);
        });
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
