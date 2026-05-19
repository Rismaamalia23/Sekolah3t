const express = require("express");
const router = express.Router();
const donorController = require("../controllers/donor.controller");
const { auth, admin } = require('../middleware/auth');

// GET endpoints (read-only)
router.get("/campaigns", donorController.getAllCampaigns);
router.get("/campaigns/:id", donorController.getCampaignDetail);
router.get("/campaigns/:id/donations", donorController.getCampaignDonations);
router.get("/stats", donorController.getPlatformStats);
router.get("/schools", donorController.getVerifiedSchools);

// ADMIN endpoints
router.get("/donations/all", auth, admin, donorController.getAllDonationsAdmin);
router.get("/donors/all", auth, admin, donorController.getAllDonorsAdmin);
router.put("/donors/:id", auth, admin, donorController.updateDonorAdmin);

// POST endpoints (simulation only)
router.post("/donations/simulate", donorController.submitDonationSimulation);

module.exports = router;
