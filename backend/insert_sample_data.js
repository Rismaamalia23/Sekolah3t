// SCRIPT UNTUK LANGSUNG ISI DATA KE MONGODB
// Database: mongodb://localhost:27017/sahabat3t

const mongoose = require('mongoose');

// Koneksi ke MongoDB
const MONGODB_URL = 'mongodb://localhost:27017/sahabat3t';

console.log('🔌 Connecting to:', MONGODB_URL);

mongoose.connect(MONGODB_URL)
    .then(async () => {
        console.log('✅ Connected to MongoDB: sahabat3t\n');

        // Import models
        const Campaign = require('./models/Campaign');
        const Donation = require('./models/Donation');
        const Donor = require('./models/Donor');

        try {
            // 1. Cek atau buat Campaign
            console.log('📋 Step 1: Checking campaigns...');
            let campaign = await Campaign.findOne();

            if (!campaign) {
                console.log('   Creating sample campaign...');
                campaign = await Campaign.create({
                    title: 'Bangun Perpustakaan SD Harapan',
                    schoolName: 'SD Negeri Harapan Jaya',
                    location: 'Yogyakarta',
                    description: 'Membangun perpustakaan modern',
                    targetAmount: 100000000,
                    collectedAmount: 0,
                    donorsCount: 0,
                    verified: true,
                    category: 'infrastruktur',
                    status: 'active',
                    startDate: new Date(),
                    endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
                });
                console.log('   ✅ Campaign created:', campaign._id);
            } else {
                console.log('   ✅ Campaign found:', campaign._id);
            }

            // 2. Buat Donation
            console.log('\n💰 Step 2: Creating donation...');
            const donationData = {
                campaignId: campaign._id,
                donorName: 'Budi Santoso',
                email: 'budi@example.com',
                amount: 100000,
                status: 'completed',
                isSimulation: true,
                paymentMethod: 'qris',
                isAnonymous: false
            };

            const donation = await Donation.create(donationData);
            console.log('   ✅ Donation created:', donation._id);
            console.log('   Amount:', donation.amount);

            // 3. Buat/Update Donor
            console.log('\n👤 Step 3: Creating/Updating donor...');
            let donor = await Donor.findOne({
                email: donationData.email,
                name: donationData.donorName
            });

            if (donor) {
                donor.totalDonated += donationData.amount;
                donor.donationHistory.push({
                    campaignId: campaign._id,
                    amount: donationData.amount,
                    date: new Date(),
                    status: 'completed',
                    isSimulation: true
                });
                await donor.save();
                console.log('   ✅ Donor updated:', donor._id);
            } else {
                donor = await Donor.create({
                    name: donationData.donorName,
                    email: donationData.email,
                    phone: '08123456789',
                    city: 'Jakarta',
                    totalDonated: donationData.amount,
                    donationHistory: [{
                        campaignId: campaign._id,
                        amount: donationData.amount,
                        date: new Date(),
                        status: 'completed',
                        isSimulation: true
                    }],
                    isAnonymous: false
                });
                console.log('   ✅ Donor created:', donor._id);
            }

            // 4. Update Campaign
            console.log('\n📊 Step 4: Updating campaign...');
            await Campaign.findByIdAndUpdate(campaign._id, {
                $inc: {
                    collectedAmount: donationData.amount,
                    donorsCount: 1
                }
            });
            console.log('   ✅ Campaign updated');

            // 5. Verify data
            console.log('\n🔍 Step 5: Verifying data in MongoDB...');
            const totalDonations = await Donation.countDocuments();
            const totalDonors = await Donor.countDocuments();
            const totalCampaigns = await Campaign.countDocuments();

            console.log('   📈 Database Stats:');
            console.log('      Campaigns:', totalCampaigns);
            console.log('      Donations:', totalDonations);
            console.log('      Donors:', totalDonors);

            // 6. Show sample data
            console.log('\n📄 Sample Data:');
            const sampleDonation = await Donation.findOne().populate('campaignId');
            if (sampleDonation) {
                console.log('   Donation:');
                console.log('      ID:', sampleDonation._id);
                console.log('      Donor:', sampleDonation.donorName);
                console.log('      Amount:', sampleDonation.amount);
                console.log('      Campaign:', sampleDonation.campaignId?.title || 'N/A');
            }

            const sampleDonor = await Donor.findOne();
            if (sampleDonor) {
                console.log('   Donor:');
                console.log('      ID:', sampleDonor._id);
                console.log('      Name:', sampleDonor.name);
                console.log('      Total Donated:', sampleDonor.totalDonated);
                console.log('      Donation Count:', sampleDonor.donationHistory.length);
            }

            console.log('\n🎉 SUCCESS! Data tersimpan di MongoDB!');
            console.log('   Database: sahabat3t');
            console.log('   Collections: campaigns, donations, donors');
            console.log('\n✅ Sekarang buka: http://localhost:3000/admin/donatur');

        } catch (error) {
            console.error('❌ Error:', error.message);
        } finally {
            await mongoose.disconnect();
            console.log('\n👋 Disconnected from MongoDB');
            process.exit(0);
        }
    })
    .catch(err => {
        console.error('❌ MongoDB Connection Error:', err.message);
        process.exit(1);
    });
