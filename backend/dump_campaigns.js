
const mongoose = require('mongoose');
require('dotenv').config();
const Campaign = require('./models/Campaign');

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/sahabat3t";

mongoose.connect(MONGODB_URL)
    .then(async () => {
        const campaigns = await Campaign.find({});
        console.log(JSON.stringify(campaigns, null, 2));
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
