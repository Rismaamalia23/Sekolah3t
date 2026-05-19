const mongoose = require('mongoose');

const DonationSchema = new mongoose.Schema(
  {
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true },
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    donorName: { type: String, required: true },
    email: { type: String, default: null },
    phone: { type: String, default: null },
    amount: { type: Number, required: true, min: 10000 },
    status: { type: String, enum: ['committed', 'completed', 'failed', 'refunded', 'pending'], default: 'completed' },
    isSimulation: { type: Boolean, default: false },
    paymentMethod: { type: String, default: 'manual' },
    paymentProof: { type: String, default: null }, // URL to proof
    description: { type: String, default: null },
    isAnonymous: { type: Boolean, default: false },
    snapToken: { type: String, default: null },
    midtransOrderId: { type: String, default: null }, // To store custom order ID sent to Midtrans
  },
  {
    timestamps: true,
    collection: 'donations' // Explicitly set collection name to 'donations'
  }
);

module.exports = mongoose.model('Donation', DonationSchema);
