const mongoose = require('mongoose');
require('dotenv').config();
const Campaign = require('./models/Campaign');
const Donation = require('./models/Donation');
const Donor = require('./models/Donor');
const Proposal = require('./models/Proposal');

const MONGODB_URL = process.env.MONGODB_URL || process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t';

async function syncAndFix() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URL);
        console.log('Connected!');

        // 1. CLEAR DONORS (Profile cache)
        console.log('Step 1: Clearing Donor profiles...');
        await Donor.deleteMany({});

        // 2. RECALCULATE GLOBAL STATS FROM DONATIONS
        const donations = await Donation.find({ status: { $in: ['completed', 'settlement', 'capture'] } });
        console.log(`Step 2: Processing ${donations.length} successful donations...`);

        const campaignMap = new Map();
        const donorMap = new Map();

        for (const d of donations) {
            // Campaign Stats
            const cid = d.campaignId.toString();
            if (!campaignMap.has(cid)) {
                campaignMap.set(cid, { amount: 0, count: 0 });
            }
            campaignMap.get(cid).amount += d.amount;
            campaignMap.get(cid).count += 1;

            // Donor Stats
            const dKey = d.email ? d.email.toLowerCase().trim() : d.donorName.toLowerCase().trim();
            if (!donorMap.has(dKey)) {
                donorMap.set(dKey, {
                    name: d.donorName,
                    email: d.email || `${d.donorName.replace(/\s+/g, '').toLowerCase()}@guest.local`,
                    phone: d.phone,
                    amount: 0,
                    count: 0,
                    lastDate: d.createdAt
                });
            }
            const de = donorMap.get(dKey);
            de.amount += d.amount;
            de.count += 1;
            if (new Date(d.createdAt) > new Date(de.lastDate)) {
                de.lastDate = d.createdAt;
                de.name = d.donorName;
            }
        }

        // 3. UPDATE CAMPAIGNS
        console.log('Step 3: Updating Campaigns...');
        // Reset all campaigns first to 0
        await Campaign.updateMany({}, { collectedAmount: 0, donorsCount: 0 });

        for (const [cid, stats] of campaignMap) {
            await Campaign.findByIdAndUpdate(cid, {
                collectedAmount: stats.amount,
                donorsCount: stats.count
            });
            console.log(`Campaign ${cid}: Rp ${stats.amount} (${stats.count} donors)`);
        }

        // 4. CREATE DONOR PROFILES
        console.log('Step 4: Creating Donor profiles...');
        const donorDocs = [];
        for (const [key, data] of donorMap) {
            donorDocs.push({
                name: data.name,
                email: data.email,
                phone: data.phone || '-',
                totalDonated: data.amount,
                donationCount: data.count,
                lastDonation: data.lastDate,
                isAnonymous: false
            });
        }
        if (donorDocs.length > 0) {
            await Donor.insertMany(donorDocs);
        }

        // 5. SYNC PROPOSALS (If linked)
        console.log('Step 5: Syncing Proposals...');
        const campaigns = await Campaign.find({});
        for (const c of campaigns) {
            if (c.schoolId) {
                await Proposal.findByIdAndUpdate(c.schoolId, {
                    collectedAmount: c.collectedAmount,
                    donorsCount: c.donorsCount
                });
            }
        }

        console.log('✅ DATABASE SYNCED SUCCESSFULLY!');

    } catch (error) {
        console.error('❌ Error during sync:', error);
    } finally {
        await mongoose.disconnect();
    }
}

syncAndFix();
