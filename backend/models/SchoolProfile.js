const mongoose = require("mongoose");

const SchoolProfileSchema = new mongoose.Schema(
    {
        npsn: {
            type: String,
            required: true,
            unique: true,
            minlength: 8,
            maxlength: 8,
        },
        schoolName: {
            type: String,
            required: true,
            trim: true,
        },
        category: {
            type: String,
            required: true, // Kategori Kebutuhan
        },
        region: {
            type: String,
            required: true,
        },
        schoolAddress: {
            type: String,
            required: true,
        },
        principalName: {
            type: String,
            required: true,
        },
        principalAddress: {
            type: String,
        },
        contactPhone: {
            type: String,
            required: true,
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'active'],
            default: 'pending',
        },
        // Campaign Details
        title: {
            type: String,
        },
        description: {
            type: String,
        },
        targetAmount: {
            type: Number,
        },
        startDate: {
            type: Date,
        },
        endDate: {
            type: Date,
        },
        // Files
        files: {
            schoolCertificate: String,
            proposalDoc: String,
            budgetPlan: String,
            schoolPhoto: [String],
        },
        // Reference to original proposal
        proposalId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Proposal',
        },
        // Admin notes
        adminNotes: {
            type: String,
        },
    },
    {
        timestamps: true,
        collection: 'school_profiles'
    }
);

module.exports = mongoose.model("SchoolProfile", SchoolProfileSchema);