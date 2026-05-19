const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function promote() {
    try {
        const mongoUrl = process.env.MONGODB_URL || process.env.MONGODB_URI;
        if (!mongoUrl) {
            console.error("Error: MONGODB_URL is not defined in .env");
            process.exit(1);
        }

        await mongoose.connect(mongoUrl);
        const email = process.argv[2] || 'admin@sahabat3t.id';

        const user = await User.findOneAndUpdate(
            { email: email.toLowerCase().trim() },
            { role: 'admin' },
            { new: true }
        );

        if (user) {
            console.log(`\n✅ BERHASIL: User "${email}" sekarang adalah Administrator!`);
            console.log(`Detail: ${user.schoolName} (${user.npsn})`);
        } else {
            console.log(`\n❌ GAGAL: User dengan email "${email}" tidak ditemukan.`);
        }
    } catch (err) {
        console.error("\n❌ ERROR:", err.message);
    } finally {
        process.exit();
    }
}

promote();
