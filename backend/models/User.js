const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    schoolName: {
      type: String,
      required: true,
    },
    npsn: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ['school', 'admin'],
      default: 'school',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
