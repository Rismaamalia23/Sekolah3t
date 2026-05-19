const express = require('express');
const router = express.Router();
const midtransController = require('../controllers/midtransController');

// Helper to wrap async handler
const asyncHandler = fn => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// POST /api/midtrans/create-transaction
router.post('/create-transaction', asyncHandler(midtransController.createTransaction));

// POST /api/midtrans/callback (Notification URL)
router.post('/callback', asyncHandler(midtransController.handleNotification));

// GET /api/midtrans/status/:orderId
router.get('/status/:orderId', asyncHandler(midtransController.checkTransactionStatus));

module.exports = router;
