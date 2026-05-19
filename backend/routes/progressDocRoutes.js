const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ProgressDocumentation = require('../models/ProgressDocumentation');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'progress-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// File Filter (Images Only)
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Hanya file gambar yang diperbolehkan!'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: fileFilter
});

// GET: Get documentation for a specific proposal
router.get('/:proposalId', async (req, res) => {
    try {
        const docs = await ProgressDocumentation.find({ proposal: req.params.proposalId })
            .sort({ createdAt: -1 });
        res.json(docs);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching documentation', error: error.message });
    }
});

// POST: Upload documentation
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const { proposalId, userId, description } = req.body;

        if (!proposalId || !userId) {
            return res.status(400).json({ message: 'Proposal ID and User ID are required' });
        }

        const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

        const newDoc = new ProgressDocumentation({
            proposal: proposalId,
            user: userId,
            imageUrl: fileUrl,
            filename: req.file.filename,
            originalName: req.file.originalname,
            fileSize: req.file.size,
            mimeType: req.file.mimetype,
            description: description || ''
        });

        await newDoc.save();

        res.status(201).json({
            message: 'Dokumentasi berhasil diupload',
            data: newDoc
        });

    } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ message: 'Upload failed', error: error.message });
    }
});

// DELETE: Delete documentation
router.delete('/:id', async (req, res) => {
    try {
        const doc = await ProgressDocumentation.findById(req.params.id);
        if (!doc) {
            return res.status(404).json({ message: 'Documentation not found' });
        }

        // Try to delete file from filesystem
        const filePath = path.join(uploadDir, doc.filename);
        if (fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
            } catch (err) {
                console.error("Error deleting file:", err);
            }
        }

        await ProgressDocumentation.findByIdAndDelete(req.params.id);

        res.json({ message: 'Dokumentasi berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting documentation', error: error.message });
    }
});

module.exports = router;
