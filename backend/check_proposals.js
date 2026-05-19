const mongoose = require('mongoose');
require('dotenv').config();
const Proposal = require('./models/Proposal');

const run = async () => {
    try {
        const mongoUrl = process.env.MONGODB_URL || process.env.MONGODB_URI;
        await mongoose.connect(mongoUrl);
        console.log("Connected to MongoDB");

        const proposals = await Proposal.find({});
        console.log(`Found ${proposals.length} proposals total.`);
        proposals.forEach(p => {
            console.log(`- ID: ${p._id}, Title: "${p.title}", Status: "${p.status}", Category: "${p.category}"`);
        });

    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
    }
};

run();
