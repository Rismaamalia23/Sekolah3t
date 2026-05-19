const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/* ================= REGISTER ================= */

exports.register = async (req, res) => {
  try {
    const { schoolName, npsn, email, password } = req.body;

    if (!schoolName || !npsn || !email || !password) {
      return res.status(400).json({
        message: 'Semua field wajib diisi',
      });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { npsn }] });
    if (existingUser) {
      return res.status(400).json({
        message: 'Email atau NPSN sudah terdaftar',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      schoolName,
      npsn,
      email,
      password: hashedPassword,
      role: 'school', // ✅ Explicitly set as school
      isVerified: false // ✅ Default unverified
    });

    res.status(201).json({
      success: true, // ✅ Add success field
      message: 'Register berhasil',
      user: {
        id: user._id,
        schoolName: user.schoolName,
        npsn: user.npsn,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('REGISTER ERROR:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

/* ================= LOGIN ================= */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email dan password wajib diisi',
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: 'Email atau password salah',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: 'Email atau password salah',
      });
    }

    // ✅ FIX: Only specific admin email gets 'admin' role
    // All other users get their actual role from database (default: 'school')
    const effectiveRole = (user.email === 'admin@sahabat3t.id') ? 'admin' : (user.role || 'school');

    const token = jwt.sign(
      { id: user._id, role: effectiveRole, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      success: true, // ✅ Add success field
      message: 'Login berhasil',
      token,
      user: {
        id: user._id,
        schoolName: user.schoolName,
        npsn: user.npsn,
        email: user.email,
        role: effectiveRole,
        isVerified: user.isVerified || false
      },
    });
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
