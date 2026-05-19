const mongoose = require('mongoose');
require('dotenv').config();
const Campaign = require('./models/Campaign');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log("Connected to MongoDB");

        // Find specific campaign or all
        const campaigns = await Campaign.find({});
        console.log(`Found ${campaigns.length} campaigns`);

        campaigns.forEach(c => {
            console.log(`Campaign: ${c.title}`);
            console.log(`  ID: ${c._id}`);
            console.log(`  imageUrl: '${c.imageUrl}'`);
            console.log(`  galleryImages:`, c.galleryImages);
            console.log("-------------------");
        });

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
