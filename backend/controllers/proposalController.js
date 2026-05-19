const Proposal = require('../models/Proposal');
const User = require('../models/User');
const SchoolProfile = require('../models/SchoolProfile');

// Get all proposals for current user
exports.getMyProposals = async (req, res) => {
    try {
        const proposals = await Proposal.find({ user: req.user.id }).sort({ updatedAt: -1 });
        res.json(proposals);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Create a new draft
exports.createDraft = async (req, res) => {
    try {
        const {
            title, category, region, description,
            schoolName, npsn, contactPhone, principalName, schoolAddress, principalAddress,
            background, purpose, benefits,
            targetAmount, startDate, endDate,
            files
        } = req.body;

        const newProposal = await Proposal.create({
            user: req.user.id,
            status: 'draft',
            title, category, region, description,
            schoolName, npsn, contactPhone, principalName, schoolAddress, principalAddress,
            background, purpose, benefits,
            targetAmount, startDate, endDate,
            files
        });

        res.status(201).json(newProposal);
    } catch (error) {
        res.status(500).json({ message: 'Gagal membuat draft', error: error.message });
    }
};

// Update a draft
exports.updateDraft = async (req, res) => {
    try {
        const { id } = req.params;
        const proposal = await Proposal.findOne({ _id: id, user: req.user.id });

        if (!proposal) {
            return res.status(404).json({ message: 'Draft tidak ditemukan' });
        }

        if (proposal.status !== 'draft') {
            // Optional: Block update if submitting? For now allow update if implemented
        }

        // Update fields
        Object.assign(proposal, req.body);
        const updated = await proposal.save();

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Gagal update draft', error: error.message });
    }
};

// Delete a draft
exports.deleteDraft = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Proposal.findOneAndDelete({ _id: id, user: req.user.id });

        if (!deleted) {
            return res.status(404).json({ message: 'Draft tidak ditemukan' });
        }

        res.json({ message: 'Draft berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menghapus draft', error: error.message });
    }
};

// Submit (Change status to pending)
exports.submitProposal = async (req, res) => {
    try {
        const { id } = req.params;
        const proposal = await Proposal.findOne({ _id: id, user: req.user.id });

        if (!proposal) {
            return res.status(404).json({ message: 'Proposal tidak ditemukan' });
        }

        proposal.status = 'pending';
        await proposal.save();

        // Automatically Create/Update SchoolProfile for Admin Verification
        // This ensures the data appears in the Admin > Verifikasi Sekolah section
        const schoolProfileData = {
            npsn: proposal.npsn,
            schoolName: proposal.schoolName,
            category: proposal.category,
            region: proposal.region,
            schoolAddress: proposal.schoolAddress,
            principalName: proposal.principalName,
            principalAddress: proposal.principalAddress,
            contactPhone: proposal.contactPhone,
            status: 'pending', // Pending verification
            title: proposal.title,
            description: proposal.description,
            targetAmount: proposal.targetAmount,
            startDate: proposal.startDate || proposal.createdAt,
            endDate: proposal.endDate,
            files: proposal.files,
            proposalId: proposal._id,
            adminNotes: null
        };

        // Upsert based on NPSN
        await SchoolProfile.findOneAndUpdate(
            { npsn: proposal.npsn },
            schoolProfileData,
            { upsert: true, new: true }
        );

        res.json({ message: 'Proposal berhasil dikirim', proposal });
    } catch (error) {
        console.error("Submit Proposal Error:", error);
        res.status(500).json({ message: 'Gagal mengirim proposal', error: error.message });
    }
};

// ADMIN: Get All Proposals
exports.getAllProposals = async (req, res) => {
    try {
        const { status } = req.query;
        let filter = {};

        // If status query param is provided, use it
        if (status) {
            filter.status = status;
        }

        const proposals = await Proposal.find(filter)
            .sort({ updatedAt: -1 });

        res.json(proposals);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const Campaign = require('../models/Campaign');

// ADMIN: Update Status (Approve/Reject)
exports.updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // 'approved' | 'rejected'

        const proposal = await Proposal.findById(id);
        if (!proposal) return res.status(404).json({ message: 'Proposal tidak ditemukan' });

        proposal.status = status;
        await proposal.save();

        // If approved, create/update Campaign entry
        if (status === 'approved') {
            const campaignData = {
                title: proposal.title,
                description: proposal.description,
                category: proposal.category ? proposal.category.toLowerCase() : 'infrastruktur',
                schoolId: proposal._id,
                schoolName: proposal.schoolName,
                location: proposal.region,
                targetAmount: proposal.targetAmount,
                collectedAmount: proposal.collectedAmount || 0,
                donorsCount: proposal.donorsCount || 0,
                imageUrl: (proposal.files?.schoolPhoto && proposal.files.schoolPhoto.length > 0) ? proposal.files.schoolPhoto[0] : null,
                galleryImages: proposal.files?.schoolPhoto || [],
                startDate: proposal.startDate || proposal.createdAt,
                endDate: proposal.endDate,
                verified: true,
                verificationDate: new Date(),
                status: 'active'
            };

            await Campaign.findOneAndUpdate(
                { schoolId: proposal._id },
                campaignData,
                { upsert: true, new: true }
            );

            // Create or update School Profile
            const schoolProfileData = {
                npsn: proposal.npsn,
                schoolName: proposal.schoolName,
                category: proposal.category,
                region: proposal.region,
                schoolAddress: proposal.schoolAddress,
                principalName: proposal.principalName,
                principalAddress: proposal.principalAddress,
                contactPhone: proposal.contactPhone,
                status: 'active',
                title: proposal.title,
                description: proposal.description,
                targetAmount: proposal.targetAmount,
                startDate: proposal.startDate,
                endDate: proposal.endDate,
                files: proposal.files,
                proposalId: proposal._id,
            };

            await SchoolProfile.findOneAndUpdate(
                { npsn: proposal.npsn },
                schoolProfileData,
                { upsert: true, new: true }
            );

            console.log(`School Profile created/updated for ${proposal.schoolName}`);

            // Link to User model and set isVerified: true
            if (proposal.user) {
                await User.findByIdAndUpdate(proposal.user, { isVerified: true });
                console.log(`User ${proposal.schoolName} (ID: ${proposal.user}) marked as Verified`);
            }

            console.log(`Campaign created/updated for Proposal: ${proposal.title}`);
        }

        res.json(proposal);
    } catch (error) {
        res.status(500).json({ message: 'Gagal update status', error: error.message });
    }
};

// ADMIN: Get Single Proposal
exports.getProposalById = async (req, res) => {
    try {
        const { id } = req.params;
        const proposal = await Proposal.findById(id);
        if (!proposal) return res.status(404).json({ message: 'Proposal tidak ditemukan' });
        res.json(proposal);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// ADMIN: Delete Proposal
exports.deleteProposalByAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Proposal.findByIdAndDelete(id);

        if (!deleted) {
            return res.status(404).json({ message: 'Proposal tidak ditemukan' });
        }

        res.json({ message: 'Proposal berhasil dihapus oleh admin' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menghapus proposal', error: error.message });
    }
};
