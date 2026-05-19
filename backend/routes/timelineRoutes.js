const express = require('express');
const router = express.Router();
const Timeline = require('../models/Timeline');
const { auth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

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
        cb(null, 'timeline-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only images are allowed'));
        }
    }
});

// GET: Get timeline by proposal ID (or user ID query)
router.get('/', auth, async (req, res) => {
    try {
        const { proposalId } = req.query;
        let query = {};

        console.log("GET /api/timeline hit. Query:", req.query);
        console.log("User:", req.user.id);

        // Always scope to the current user to prevent cross-user data leakage
        query.user = req.user.id;

        // If proposalId provided, further filter by it
        if (proposalId) {
            query.proposal = proposalId;
        }

        console.log("Mongo Query:", query);

        const data = await Timeline.find(query).sort({ date: -1 });
        console.log("Found timeline items:", data.length);

        res.json(data);
    } catch (error) {
        console.error("Error in GET /api/timeline:", error);
        res.status(500).json({ message: 'Error fetching timeline', error: error.message });
    }
});

// POST: Create new timeline item with images
router.post('/', auth, upload.array('images', 5), async (req, res) => {
    try {
        const { title, description, date, proposalId } = req.body;

        if (!proposalId) {
            return res.status(400).json({ message: 'Proposal ID is required' });
        }

        const imageUrls = req.files ? req.files.map(file => {
            return `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
        }) : [];

        const newTimeline = new Timeline({
            user: req.user.id,
            proposal: proposalId,
            title,
            description,
            date: date || new Date(),
            images: imageUrls
        });

        await newTimeline.save();
        res.status(201).json(newTimeline);

    } catch (error) {
        console.error("Timeline creation error:", error);
        res.status(500).json({ message: 'Failed to create timeline', error: error.message });
    }
});

// DELETE: Delete timeline item
router.delete('/:id', auth, async (req, res) => {
    try {
        const item = await Timeline.findOne({ _id: req.params.id, user: req.user.id });
        if (!item) return res.status(404).json({ message: 'Timeline item not found' });

        // Delete images
        if (item.images && item.images.length > 0) {
            item.images.forEach(url => {
                const filename = url.split('/').pop();
                const filepath = path.join(uploadDir, filename);
                if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
            });
        }

        await Timeline.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Delete failed', error: error.message });
    }
});

module.exports = router;
