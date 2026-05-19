const mongoose = require('mongoose');

const progressDocumentationSchema = new mongoose.Schema({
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
    title: {
        type: String,
        default: 'Dokumentasi Progress'
    },
    description: {
        type: String,
        default: ''
    },
    imageUrl: {
        type: String,
        required: true
    },
    filename: {
        type: String,
        required: true
    },
    originalName: {
        type: String
    },
    fileSize: {
        type: Number
    },
    mimeType: {
        type: String
    }
}, { timestamps: true });

module.exports = mongoose.model('ProgressDocumentation', progressDocumentationSchema);
