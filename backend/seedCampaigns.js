require('dotenv').config();
const mongoose = require('mongoose');
const Campaign = require('./models/Campaign');

async function seed() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sahabat3t');
        console.log('Connected!');

        // Check existing campaigns
        const existing = await Campaign.find({});
        console.log(`Current campaigns: ${existing.length}`);

        if (existing.length === 0) {
            console.log('Creating sample campaigns...');

            const sampleCampaigns = [
                {
                    title: 'Pembangunan UKS',
                    description: 'Membangun Unit Kesehatan Sekolah yang layak untuk siswa',
                    fullDescription: 'Program pembangunan UKS ini bertujuan untuk menyediakan fasilitas kesehatan yang memadai bagi seluruh siswa. Dengan UKS yang baik, kesehatan siswa dapat terjaga dan proses belajar mengajar menjadi lebih optimal.',
                    category: 'infrastruktur',
                    schoolId: new mongoose.Types.ObjectId(),
                    schoolName: 'SD Negeri 1 Harapan',
                    location: 'Yogyakarta',
                    imageUrl: '/uploads/default-campaign.jpg',
                    targetAmount: 50000000,
                    collectedAmount: 0,
                    donorsCount: 0,
                    verified: true,
                    status: 'active',
                    startDate: new Date(),
                    endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 90 hari
                },
                {
                    title: 'Renovasi Perpustakaan',
                    description: 'Memperbaiki dan melengkapi perpustakaan sekolah',
                    fullDescription: 'Perpustakaan adalah jantung dari pembelajaran. Dengan renovasi ini, kami berharap dapat menyediakan ruang baca yang nyaman dan koleksi buku yang lebih lengkap untuk meningkatkan minat baca siswa.',
                    category: 'infrastruktur',
                    schoolId: new mongoose.Types.ObjectId(),
                    schoolName: 'SMP Negeri 2 Maju',
                    location: 'Jakarta',
                    imageUrl: '/uploads/default-campaign.jpg',
                    targetAmount: 75000000,
                    collectedAmount: 0,
                    donorsCount: 0,
                    verified: true,
                    status: 'active',
                    startDate: new Date(),
                    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
                },
                {
                    title: 'Beasiswa Siswa Berprestasi',
                    description: 'Memberikan beasiswa untuk siswa berprestasi dari keluarga kurang mampu',
                    fullDescription: 'Program beasiswa ini ditujukan untuk membantu siswa berprestasi yang berasal dari keluarga kurang mampu agar dapat melanjutkan pendidikan tanpa hambatan finansial.',
                    category: 'beasiswa',
                    schoolId: new mongoose.Types.ObjectId(),
                    schoolName: 'SMA Negeri 3 Cerdas',
                    location: 'Bandung',
                    imageUrl: '/uploads/default-campaign.jpg',
                    targetAmount: 100000000,
                    collectedAmount: 0,
                    donorsCount: 0,
                    verified: true,
                    status: 'active',
                    startDate: new Date(),
                    endDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000)
                }
            ];

            await Campaign.insertMany(sampleCampaigns);
            console.log('✅ Sample campaigns created successfully!');
        } else {
            console.log('Campaigns already exist. Skipping seed.');
            existing.forEach(c => {
                console.log(`- ${c.title}: Rp ${c.collectedAmount} (${c.donorsCount} donors)`);
            });
        }

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

seed();
