const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Campaign = require('./models/Campaign');
const Donor = require('./models/Donor');
const Proposal = require('./models/Proposal');
require('dotenv').config();

async function masterSync() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for MASTER RECONCILIATION');

    // 1. Identify all unique emails from COMPLETED donations
    const uniqueDonorEmails = await Donation.distinct('email', { status: 'completed' });
    console.log(`Found ${uniqueDonorEmails.length} unique donor emails in successful donations.`);

    // 2. Ensure every email has a Donor profile
    for (const email of uniqueDonorEmails) {
        let donor = await Donor.findOne({ email });
        if (!donor) {
            // Find the most recent donation with this email to get a name
            const lastDonation = await Donation.findOne({ email }).sort({ createdAt: -1 });
            console.log(`Creating missing profile for: ${email} (${lastDonation.donorName})`);
            donor = await Donor.create({
                name: lastDonation.donorName,
                email: email,
                phone: lastDonation.phone || null,
                totalDonated: 0,
                donationCount: 0,
                lastDonation: lastDonation.createdAt,
                isAnonymous: lastDonation.isAnonymous || false
            });
        }

        // 3. Recalculate this donor's stats precisely
        const stats = await Donation.aggregate([
            { $match: { email: email, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);

        donor.totalDonated = stats[0]?.total || 0;
        donor.donationCount = stats[0]?.count || 0;
        donor.lastDonation = new Date();
        await donor.save();
    }

    // 4. Sync Campaigns
    const campaigns = await Campaign.find();
    for (const c of campaigns) {
        const stats = await Donation.aggregate([
            { $match: { campaignId: c._id, status: 'completed' } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);
        c.collectedAmount = stats[0]?.total || 0;
        c.donorsCount = stats[0]?.count || 0;
        await c.save();

        // Sync Proposal
        if (c.schoolId) {
            const p = await Proposal.findById(c.schoolId);
            if (p) {
                const allC = await Campaign.find({ schoolId: c.schoolId });
                p.collectedAmount = allC.reduce((s, x) => s + x.collectedAmount, 0);
                p.donorsCount = allC.reduce((s, x) => s + x.donorsCount, 0);
                await p.save();
            }
        }
    }

    // Double check the totals
    const finalDonations = await Donation.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }
    ]);
    const finalDonors = await Donor.aggregate([
        { $group: { _id: null, total: { $sum: "$totalDonated" }, count: { $sum: 1 } } }
    ]);

    console.log('\n--- RECONCILIATION RESULT ---');
    console.log(`Donations Total: Rp ${finalDonations[0]?.total || 0} (${finalDonations[0]?.count || 0} txns)`);
    console.log(`Donor Profile Sum: Rp ${finalDonors[0]?.total || 0} (${finalDonors[0]?.count || 0} profiles)`);

    await mongoose.connection.close();
    console.log('\nMASTER SYNC COMPLETE!');
}

masterSync();
