require('dotenv').config();
const mongoose = require('mongoose');
const Campaign = require('./models/Campaign');
const Donation = require('./models/Donation');
const Donor = require('./models/Donor');

async function verify() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t');

        console.log('='.repeat(50));
        console.log('DATABASE VERIFICATION REPORT');
        console.log('='.repeat(50));

        // 1. Campaigns
        const campaigns = await Campaign.find({});
        console.log(`\n📊 CAMPAIGNS: ${campaigns.length} found`);
        campaigns.forEach((c, idx) => {
            console.log(`  ${idx + 1}. ${c.title}`);
            console.log(`     ID: ${c._id}`);
            console.log(`     Status: ${c.status}`);
            console.log(`     Collected: Rp ${c.collectedAmount.toLocaleString('id-ID')}`);
            console.log(`     Donors: ${c.donorsCount}`);
            console.log(`     Target: Rp ${c.targetAmount.toLocaleString('id-ID')}`);
            console.log('');
        });

        // 2. Donations
        const donations = await Donation.find({ status: { $in: ['completed', 'settlement', 'capture'] } });
        console.log(`💰 DONATIONS (completed): ${donations.length} found`);
        const totalAmount = donations.reduce((sum, d) => sum + d.amount, 0);
        console.log(`   Total Amount: Rp ${totalAmount.toLocaleString('id-ID')}`);
        if (donations.length > 0) {
            console.log('   Recent donations:');
            donations.slice(0, 5).forEach((d, idx) => {
                console.log(`     ${idx + 1}. ${d.donorName} - Rp ${d.amount.toLocaleString('id-ID')} (${d.status})`);
            });
        }

        // 3. Donors
        const donors = await Donor.find({});
        console.log(`\n👥 DONOR PROFILES: ${donors.length} found`);
        if (donors.length > 0) {
            console.log('   Top donors:');
            donors.sort((a, b) => b.totalDonated - a.totalDonated).slice(0, 5).forEach((d, idx) => {
                console.log(`     ${idx + 1}. ${d.name}`);
                console.log(`        Email: ${d.email}`);
                console.log(`        Total: Rp ${d.totalDonated.toLocaleString('id-ID')}`);
                console.log(`        Count: ${d.donationCount} donations`);
                console.log(`        Last: ${d.lastDonation ? new Date(d.lastDonation).toLocaleDateString('id-ID') : '-'}`);
            });
        }

        console.log('\n' + '='.repeat(50));
        console.log('✅ Verification complete!');
        console.log('='.repeat(50));

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

verify();
