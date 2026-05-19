const express = require('express');
const router = express.Router();
const { auth, admin } = require('../middleware/auth');
const reportController = require('../controllers/reportController');

// Admin Routes
router.get('/admin/all', auth, admin, reportController.getAllReports);
router.put('/admin/:id/status', auth, admin, reportController.updateStatusAdmin);

// School Routes
router.get('/', auth, reportController.getMyReports);
router.post('/', auth, reportController.createReport);
router.put('/:id', auth, reportController.updateReport);
router.delete('/:id', auth, reportController.deleteReport);

module.exports = router;
