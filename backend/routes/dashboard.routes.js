const express = require('express')
const router = express.Router()
const Proposal = require('../models/Proposal') // Updated to new Model
const Report = require('../models/Report')
const Timeline = require('../models/Timeline')
const { auth } = require('../middleware/auth')

// ... (existing GET / route can stay if used, but looks legacy. We'll add /notifications)

router.get('/notifications', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const limit = 10;

        let notifications = [];

        // 1. Fetch Recent Proposals (Created & Approved)
        const proposals = await Proposal.find({ user: userId }).sort({ updatedAt: -1 }).limit(limit);

        proposals.forEach(p => {
            // Created Event
            notifications.push({
                id: p._id + '_created',
                type: 'proposal',
                subtype: 'created',
                title: 'Proposal Dibuat',
                message: `Proposal "${p.title}" berhasil dibuat.`,
                date: p.createdAt,
                link: '/pengajuan',
                read: false // Mock read status
            });

            // Approved Event (if approved)
            if (p.status === 'approved') {
                notifications.push({
                    id: p._id + '_approved',
                    type: 'proposal',
                    subtype: 'approved',
                    title: 'Proposal Disetujui!',
                    message: `Selamat! Proposal "${p.title}" telah disetujui.`,
                    date: p.updatedAt, // Approximate approval time
                    link: '/dashboard',
                    isHighlight: true,
                    read: false
                });
            } else if (p.status === 'rejected') {
                notifications.push({
                    id: p._id + '_rejected',
                    type: 'proposal',
                    subtype: 'rejected',
                    title: 'Proposal Ditolak',
                    message: `Maaf, proposal "${p.title}" belum disetujui.`,
                    date: p.updatedAt,
                    link: '/pengajuan',
                    read: false
                });
            }
        });

        // 2. Fetch Recent Reports
        const reports = await Report.find({ user: userId }).sort({ createdAt: -1 }).limit(limit);
        reports.forEach(r => {
            notifications.push({
                id: r._id + '_report',
                type: 'report',
                subtype: r.status,
                title: r.status === 'submitted' ? 'Laporan Terkirim' : 'Draft Laporan',
                message: `Laporan "${r.title}" (${r.status === 'submitted' ? 'Terkirim' : 'Draft'})`,
                date: r.updatedAt,
                link: '/laporan',
                read: false
            });
        });

        // 3. Fetch Recent Timeline
        const timelines = await Timeline.find({ user: userId }).sort({ date: -1 }).limit(limit);
        timelines.forEach(t => {
            notifications.push({
                id: t._id + '_timeline',
                type: 'timeline',
                title: 'Timeline Baru',
                message: `Kegiatan "${t.title}" ditambahkan ke timeline.`,
                date: t.date || t.createdAt, // Timeline has manual date usually
                link: '/timeline',
                read: false
            });
        });

        // Sort by Date Descending
        notifications.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Limit to top 20
        res.json(notifications.slice(0, 20));

    } catch (error) {
        console.error("Notification Error:", error);
        res.status(500).json({ message: 'Failed to fetch notifications' });
    }
});

module.exports = router;
