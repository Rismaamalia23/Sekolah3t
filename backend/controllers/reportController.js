const Report = require('../models/Report');
const Proposal = require('../models/Proposal');

// Get all reports for the logged-in user
exports.getMyReports = async (req, res) => {
    try {
        const reports = await Report.find({ user: req.user.id })
            .populate('proposal', 'title') // Populate proposal title
            .sort({ updatedAt: -1 });
        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Admin: Get All Reports
exports.getAllReports = async (req, res) => {
    try {
        const reports = await Report.find()
            .populate('user', 'schoolName npsn')
            .populate('proposal', 'title schoolName')
            .sort({ updatedAt: -1 });
        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Create or Update a Report
exports.createReport = async (req, res) => {
    try {
        const {
            proposalId,
            title,
            transactionDate,
            description,
            recipient,
            amount,
            evidence,
            status
        } = req.body;

        console.log("POST /api/reports hit. Body:", req.body);
        console.log("User:", req.user.id);

        if (!proposalId) {
            return res.status(400).json({ message: 'Proposal is required' });
        }

        // Optional: Verify proposal belongs to user or is approved
        // const proposal = await Proposal.findById(proposalId);
        // if (!proposal) ...

        const report = await Report.create({
            user: req.user.id,
            proposal: proposalId,
            title,
            transactionDate,
            description,
            recipient,
            amount,
            evidence,
            status: status || 'draft'
        });

        res.status(201).json(report);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update Report
exports.updateReport = async (req, res) => {
    try {
        const {
            proposalId,
            title,
            transactionDate,
            description,
            recipient,
            amount,
            evidence,
            status
        } = req.body;

        let report = await Report.findOne({ _id: req.params.id, user: req.user.id });
        if (!report) {
            return res.status(404).json({ message: 'Laporan tidak ditemukan' });
        }

        // Update fields
        report.proposal = proposalId || report.proposal;
        report.title = title || report.title;
        report.transactionDate = transactionDate || report.transactionDate;
        report.description = description || report.description;
        report.recipient = recipient || report.recipient;
        report.amount = amount || report.amount;
        report.evidence = evidence || report.evidence;
        report.status = status || report.status;

        await report.save();
        res.json(report);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Delete Report
exports.deleteReport = async (req, res) => {
    try {
        const report = await Report.findOne({ _id: req.params.id, user: req.user.id });
        if (!report) {
            return res.status(404).json({ message: 'Laporan tidak ditemukan' });
        }

        await report.deleteOne();
        res.json({ message: 'Laporan dihapus' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Admin: Update Status (Approve/Reject)
exports.updateStatusAdmin = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['approved', 'rejected', 'submitted'].includes(status)) {
            return res.status(400).json({ message: 'Status tidak valid' });
        }

        const report = await Report.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        ).populate('user', 'name officialName npsn').populate('proposal', 'title');

        if (!report) {
            return res.status(404).json({ message: 'Laporan tidak ditemukan' });
        }

        res.json(report);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
