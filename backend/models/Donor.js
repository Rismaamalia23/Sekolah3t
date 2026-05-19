const mongoose = require('mongoose');

const DonorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, default: null },
    city: { type: String, default: null },
    totalDonated: { type: Number, default: 0 },
    donationCount: { type: Number, default: 0 },
    isAnonymous: { type: Boolean, default: false },
    lastDonation: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'donors'
  }
);

module.exports = mongoose.model('Donor', DonorSchema);
