const mongoose = require('mongoose')

const timelineSchema = new mongoose.Schema({
    proposal: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Proposal',
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: { type: String, required: true },
    description: String,
    date: { type: Date, required: true },
    images: [String], // Array of image URLs
    type: { type: String, default: 'activity' }, // 'activity', 'milestone', etc.
}, { timestamps: true })

module.exports = mongoose.model('Timeline', timelineSchema)
