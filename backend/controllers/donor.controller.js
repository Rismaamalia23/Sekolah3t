const Proposal = require("../models/Proposal");
const Donation = require("../models/Donation");
const Donor = require("../models/Donor");
const User = require("../models/User"); // Changed from School to User to access correct collection
const Campaign = require("../models/Campaign");
const Timeline = require("../models/Timeline");
const ProgressDocumentation = require("../models/ProgressDocumentation");
const Report = require("../models/Report");
const { syncCampaignStats, syncDonorStats } = require("../utils/syncStats");

// GET all campaigns (public, read-only)
exports.getAllCampaigns = async (req, res) => {
  try {
    const campaigns = await Campaign.find({ status: "active" });

    console.log(`Backend found ${campaigns.length} active campaigns`);

    const BACKEND_URL = "http://localhost:5000";

    const mapped = campaigns.map(c => {
      let imageUrl = c.imageUrl;
      if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = `${BACKEND_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
      }

      return {
        _id: c._id,
        proposalId: c.schoolId,
        title: c.title,
        schoolName: c.schoolName,
        location: c.location,
        description: c.description,
        targetAmount: c.targetAmount,
        collectedAmount: c.collectedAmount,
        donorsCount: c.donorsCount,
        imageUrl: imageUrl,
        endDate: c.endDate,
        verified: c.verified,
        category: c.category,
        status: c.status
      };
    });

    res.json({ success: true, data: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET single campaign detail
exports.getCampaignDetail = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);

    const BACKEND_URL = "http://localhost:5000";

    if (!campaign) return res.status(404).json({ success: false, message: "Campaign not found" });

    const gallery = (campaign.galleryImages || []).map(photo =>
      photo.startsWith('http') ? photo : `${BACKEND_URL}${photo.startsWith('/') ? '' : '/'}${photo}`
    );

    const campaignData = {
      _id: campaign._id,
      title: campaign.title,
      schoolName: campaign.schoolName,
      location: campaign.location,
      description: campaign.description,
      fullDescription: campaign.fullDescription || campaign.description,
      targetAmount: campaign.targetAmount,
      collectedAmount: campaign.collectedAmount,
      donorsCount: campaign.donorsCount,
      imageUrl: campaign.imageUrl ? (campaign.imageUrl.startsWith('http') ? campaign.imageUrl : `${BACKEND_URL}${campaign.imageUrl.startsWith('/') ? '' : '/'}${campaign.imageUrl}`) : null,
      galleryImages: gallery,
      startDate: campaign.startDate,
      endDate: campaign.endDate,
      verified: campaign.verified,
      category: campaign.category,
      timelineEvents: [], // Will populate
      updates: [], // Will populate
      realizedAmount: 0 // Will populate
    };

    // Calculate Realized Amount (Amount spent from Reports)
    const reports = await Report.find({
      proposal: campaign.schoolId,
      status: { $in: ['submitted', 'approved'] }
    });
    campaignData.realizedAmount = reports.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    // Fetch related Timeline events
    const timelineItems = await Timeline.find({ proposal: campaign.schoolId }).sort({ date: -1 });
    campaignData.timelineEvents = timelineItems.map(item => ({
      date: item.date.toISOString().split('T')[0],
      title: item.title,
      description: item.description,
      status: 'completed', // For donor view, these are historical updates
      images: (item.images || []).map(img =>
        img.startsWith('http') ? img : `${BACKEND_URL}${img.startsWith('/') ? '' : '/'}${img}`
      )
    }));

    // Fetch related Progress Documentation (Updates)
    const progressDocs = await ProgressDocumentation.find({ proposal: campaign.schoolId }).sort({ createdAt: -1 });
    campaignData.updates = progressDocs.map(doc => ({
      _id: doc._id,
      title: doc.title || "Update Proyek",
      description: doc.description,
      imageUrl: doc.imageUrl ? (doc.imageUrl.startsWith('http') ? doc.imageUrl : `${BACKEND_URL}${doc.imageUrl.startsWith('/') ? '' : '/'}${doc.imageUrl}`) : null,
      date: doc.createdAt.toISOString().split('T')[0]
    }));

    // Fetch and include real reports with evidence images
    const reportItems = await Report.find({
      proposal: campaign.schoolId,
      status: { $in: ['submitted', 'approved'] }
    }).sort({ transactionDate: -1 });
    campaignData.reports = reportItems.map(r => ({
      _id: r._id,
      title: r.title,
      amount: r.amount,
      date: r.transactionDate.toISOString().split('T')[0],
      description: r.description,
      evidence: r.evidence ? (r.evidence.startsWith('http') ? r.evidence : `${BACKEND_URL}${r.evidence.startsWith('/') ? '' : '/'}${r.evidence}`) : null
    }));

    res.json({ success: true, data: campaignData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET campaign donations (anonymized)
exports.getCampaignDonations = async (req, res) => {
  try {
    const donations = await Donation.find({
      campaignId: req.params.id,
      status: 'completed'
    })
      .select("donorName amount createdAt isAnonymous")
      .sort({ createdAt: -1 });
    const anonymized = donations.map(d => ({
      ...d.toObject(),
      donorName: d.isAnonymous ? "Donatur Anonim" : d.donorName
    }));
    res.json({ success: true, data: anonymized });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET platform transparency stats
exports.getPlatformStats = async (req, res) => {
  try {
    // 1. Total Funds Collected (from all completed donations)
    const fundsResult = await Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    const totalFunds = fundsResult.length > 0 ? fundsResult[0].total : 0;

    // 2. Total Donors (registered donor profiles)
    const totalDonors = await Donor.countDocuments({});

    // 3. Total Schools (verified schools) - USING USER MODEL
    const totalSchools = await User.countDocuments({ role: 'school', isVerified: true });

    // 4. Total Campaigns
    const totalCampaigns = await Campaign.countDocuments({ status: 'active' });

    res.json({
      success: true,
      data: {
        totalDonationAmount: totalFunds,
        totalDonors,
        verifiedSchools: totalSchools,
        activeCampaigns: totalCampaigns
      }
    });
  } catch (error) {
    console.error("Stats Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET verified schools for transparency
exports.getVerifiedSchools = async (req, res) => {
  try {
    const schools = await User.find({ role: 'school', isVerified: true })
      .select("schoolName npsn email createdAt")
      .sort({ createdAt: -1 });

    res.json({ success: true, data: schools });
  } catch (error) {
    console.error("Fetch Verified Schools Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


// POST donation simulation (Public) - Enhanced with Donor tracking
exports.submitDonationSimulation = async (req, res) => {
  try {
    const { campaignId, donorName, email, amount, isAnonymous, paymentMethod, phone, city } = req.body;

    // 1. Validation
    if (!campaignId || !donorName || !amount) {
      return res.status(400).json({ success: false, message: "Mohon lengkapi data donasi" });
    }

    // 2. Validate Campaign existence
    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign tidak ditemukan" });
    }

    // Validate Amount
    const donationAmount = Number(amount);
    if (isNaN(donationAmount) || donationAmount < 10000) {
      return res.status(400).json({ success: false, message: "Jumlah donasi minimal Rp 10.000" });
    }

    // Generate unique email for anonymous/missing email to avoid unique index collision
    const donorEmail = email || `anonymous-${Date.now()}-${Math.random().toString(36).substr(2, 5)}@sekolah3t.local`;

    // 3. Create Donation Record
    const donation = await Donation.create({
      campaignId,
      donorName,
      email: donorEmail,
      amount: donationAmount,
      isAnonymous: isAnonymous || false,
      isSimulation: true, // Explicitly mark as simulation
      status: "completed", // Simulation is auto-completed
      paymentMethod: paymentMethod || "simulation"
    });

    // 4. Create or Update Donor Profile
    // (Donor update is now handled by the sync utility if we use it, 
    // but we still need to ensure the Donor record exists)
    let donor = await Donor.findOne({ email: donorEmail });
    if (!donor) {
      donor = await Donor.create({
        name: donorName,
        email: donorEmail,
        phone: phone || null,
        city: city || null,
        totalDonated: 0, // Will be updated by sync
        donationCount: 0,
        lastDonation: new Date(),
        isAnonymous: isAnonymous || false
      });
    }

    // 5. Sync Everything using shared utility (Precise & Idempotent)
    await syncCampaignStats(campaignId);
    await syncDonorStats(donorEmail);

    // Calculate donation count from Donation model
    // If anonymous, count is 1 (this one). If email, count real documents.
    const donationCount = email
      ? await Donation.countDocuments({ email: donorEmail })
      : 1;

    res.status(201).json({
      success: true,
      message: "Donasi berhasil dicatat!",
      data: {
        donation,
        donor: {
          id: donor._id,
          name: donor.name,
          totalDonated: donor.totalDonated,
          donationCount: donationCount
        }
      }
    });
  } catch (error) {
    console.error("Donation Error:", error);
    res.status(500).json({
      success: false,
      message: "Gagal memproses donasi: " + (error.message || error),
      stack: error.stack
    });
  }
};


// ADMIN: GET all donations across all campaigns
exports.getAllDonationsAdmin = async (req, res) => {
  try {
    const donations = await Donation.find({})
      .populate('campaignId', 'title schoolName') // Try to populate Campaign
      .sort({ createdAt: -1 });

    const mapped = donations.map(d => {
      // d.campaignId might be null if ref failed or deleted, or it might be a Proposal ID if old data.
      // Since we updated Ref to 'Campaign', populate will look in campaigns.

      let schoolName = "Sekolah Tidak Diketahui";
      let campaignTitle = "Campaign Tidak Dikenal";

      if (d.campaignId && d.campaignId.schoolName) {
        schoolName = d.campaignId.schoolName;
        campaignTitle = d.campaignId.title;
      }

      return {
        id: d._id,
        name: d.donorName,
        email: d.email || "-",
        amount: d.amount,
        schoolName: schoolName,
        campaignTitle: campaignTitle,
        date: d.createdAt,
        status: d.status === 'completed' ? 'success' : d.status, // Map completed to success for admin display
        paymentMethod: d.paymentMethod,
        isSimulation: d.isSimulation
      };
    });

    res.json({ success: true, data: mapped });
  } catch (error) {
    console.error("Fetch Donations Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: GET all donors with their donation history
exports.getAllDonorsAdmin = async (req, res) => {
  try {
    const donors = await Donor.find({})
      .sort({ totalDonated: -1 }); // Sort by highest donor first

    // Get donation counts for each donor
    const donorsWithCounts = await Promise.all(donors.map(async (donor) => {
      const donationCount = await Donation.countDocuments({
        donorName: donor.name,
        email: donor.email
      });

      // Get last donation date
      const lastDonation = await Donation.findOne({
        donorName: donor.name,
        email: donor.email
      }).sort({ createdAt: -1 }).select('createdAt');

      return {
        id: donor._id,
        name: donor.name,
        email: donor.email,
        phone: donor.phone || "-",
        city: donor.city || "-",
        totalDonated: donor.totalDonated,
        donationCount: donationCount,
        isAnonymous: donor.isAnonymous,
        lastDonation: lastDonation ? lastDonation.createdAt : null,
        createdAt: donor.createdAt,
        updatedAt: donor.updatedAt
      };
    }));

    res.json({ success: true, data: donorsWithCounts });
  } catch (error) {
    console.error("Fetch Donors Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: UPDATE donor
exports.updateDonorAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, city, totalDonated, isAnonymous } = req.body;

    const updatedDonor = await Donor.findByIdAndUpdate(
      id,
      { name, email, phone, city, totalDonated, isAnonymous },
      { new: true }
    );

    if (!updatedDonor) {
      return res.status(404).json({ success: false, message: "Donor tidak ditemukan" });
    }

    res.json({ success: true, data: updatedDonor });
  } catch (error) {
    console.error("Update Donor Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
