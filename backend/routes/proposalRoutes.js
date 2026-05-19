const express = require('express');
const router = express.Router();
const controller = require('../controllers/proposalController');
const { auth, admin } = require('../middleware/auth');

// ADMIN ROUTES (Protected with auth and admin role)
router.get('/admin/all', auth, admin, controller.getAllProposals);
router.get('/admin/:id', auth, admin, controller.getProposalById);
router.put('/admin/:id/status', auth, admin, controller.updateStatus);
router.delete('/admin/:id', auth, admin, controller.deleteProposalByAdmin);

// Protected Routes (For Schools)
router.use(auth);

router.get('/', controller.getMyProposals);
router.post('/', controller.createDraft);
router.put('/:id', controller.updateDraft);
router.delete('/:id', controller.deleteDraft);
router.post('/:id/submit', controller.submitProposal);

module.exports = router;
