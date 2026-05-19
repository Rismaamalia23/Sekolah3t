const express = require("express");
const router = express.Router();
const schoolProfileController = require("../controllers/schoolProfileController");
const { auth, admin } = require('../middleware/auth');

// ADMIN: School Profile Management
router.get("/profiles", auth, admin, schoolProfileController.getAllSchoolProfiles);
router.get("/profiles/npsn/:npsn", auth, admin, schoolProfileController.getSchoolProfileByNpsn);
router.post("/profiles", auth, admin, schoolProfileController.createOrUpdateSchoolProfile);
router.put("/profiles/:id", auth, admin, schoolProfileController.updateSchoolProfile);
router.delete("/profiles/:id", auth, admin, schoolProfileController.deleteSchoolProfile);

module.exports = router;