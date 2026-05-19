
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log("Fixing undefined school name (v2)...");

        // Explicitly update via ID we found earlier
        // ID: 696f2800a1fc74587ccc8824 from previous dump

        // Check if ID exists (ID from previous dump might be cut off if random generation was used, 
        // but the dump showed: 696f2800a1fc74587ccc8824. Wait, standard Mongo ID is 24 hex chars.
        // 696f2800a1fc74587ccc8824 is 24 chars. Looks valid.

        // Let's search by email as it is unique
        const user = await User.findOne({ email: 'sdnpasirwetan@gmail.com' });
        if (user) {
            console.log(`Found user: ${user._id}`);
            console.log(`Current Name: ${user.schoolName}`);

            user.schoolName = "SDN PASIR WETAN";
            try {
                await user.save();
                console.log("Updated successfully!");
            } catch (e) {
                console.error("Save failed:", e.message);
                // Try direct update
                await User.updateOne({ _id: user._id }, { schoolName: "SDN PASIR WETAN" });
                console.log("Direct update attempted.");
            }
        } else {
            console.log("User not found by email.");
        }

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
