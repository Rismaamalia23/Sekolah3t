
const mongoose = require('mongoose');
require('dotenv').config();
const Campaign = require('./models/Campaign');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";
const DEFAULT_IMAGE = "uploads/1769149190508-190555430.jpeg"; // Using an existing image

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log("Connected to MongoDB for fixing images");

        const campaigns = await Campaign.find({});
        let updatedCount = 0;

        for (const c of campaigns) {
            if (!c.imageUrl || c.imageUrl.trim() === "") {
                console.log(`Updating campaign "${c.title}" with default image`);
                c.imageUrl = DEFAULT_IMAGE;
                await c.save();
                updatedCount++;
            } else {
                console.log(`Campaign "${c.title}" already has image: ${c.imageUrl}`);

                // Also fix path if it has double 'uploads/uploads/' which can happen if not careful, though my code handles it.
                // Or if it lacks 'uploads/' but assumes root. 
                // My previous code expects relative paths like 'uploads/...' or '/uploads/...'

                // Just ensure it's not empty.
            }
        }

        console.log(`Updated ${updatedCount} campaigns.`);
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
