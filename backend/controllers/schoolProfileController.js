const SchoolProfile = require("../models/SchoolProfile");
const Proposal = require("../models/Proposal");

// ADMIN: Get all school profiles
exports.getAllSchoolProfiles = async (req, res) => {
  try {
    const profiles = await SchoolProfile.find({})
      .sort({ createdAt: -1 })
      .populate('proposalId', 'title description');

    res.json({ success: true, data: profiles });
  } catch (error) {
    console.error("Get School Profiles Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: Get school profile by NPSN
exports.getSchoolProfileByNpsn = async (req, res) => {
  try {
    const { npsn } = req.params;
    const profile = await SchoolProfile.findOne({ npsn });

    if (!profile) {
      return res.status(404).json({ success: false, message: "Profil sekolah tidak ditemukan" });
    }

    res.json({ success: true, data: profile });
  } catch (error) {
    console.error("Get School Profile Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: Create or update school profile from approved proposal
exports.createOrUpdateSchoolProfile = async (req, res) => {
  try {
    const { proposalId } = req.body;

    // Find the approved proposal
    const proposal = await Proposal.findById(proposalId);
    if (!proposal) {
      return res.status(404).json({ success: false, message: "Proposal tidak ditemukan" });
    }

    // Check if profile already exists
    let profile = await SchoolProfile.findOne({ npsn: proposal.npsn });

    if (profile) {
      // Update existing profile
      profile.schoolName = proposal.schoolName;
      profile.category = proposal.category;
      profile.region = proposal.region;
      profile.schoolAddress = proposal.schoolAddress;
      profile.principalName = proposal.principalName;
      profile.principalAddress = proposal.principalAddress;
      profile.contactPhone = proposal.contactPhone;
      profile.status = 'active';
      profile.title = proposal.title;
      profile.description = proposal.description;
      profile.targetAmount = proposal.targetAmount;
      profile.startDate = proposal.startDate;
      profile.endDate = proposal.endDate;
      profile.files = proposal.files;
      profile.proposalId = proposal._id;

      await profile.save();
    } else {
      // Create new profile
      profile = new SchoolProfile({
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
      });

      await profile.save();
    }

    res.json({ success: true, data: profile, message: "Profil sekolah berhasil disimpan" });
  } catch (error) {
    console.error("Create/Update School Profile Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: Update school profile
exports.updateSchoolProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const profile = await SchoolProfile.findByIdAndUpdate(id, updates, { new: true });

    if (!profile) {
      return res.status(404).json({ success: false, message: "Profil sekolah tidak ditemukan" });
    }

    res.json({ success: true, data: profile, message: "Profil sekolah berhasil diperbarui" });
  } catch (error) {
    console.error("Update School Profile Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: Delete school profile
exports.deleteSchoolProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const profile = await SchoolProfile.findByIdAndDelete(id);

    if (!profile) {
      return res.status(404).json({ success: false, message: "Profil sekolah tidak ditemukan" });
    }

    res.json({ success: true, message: "Profil sekolah berhasil dihapus" });
  } catch (error) {
    console.error("Delete School Profile Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};