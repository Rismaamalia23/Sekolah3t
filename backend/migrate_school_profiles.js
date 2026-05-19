const mongoose = require('mongoose');
const Proposal = require('./models/Proposal');
const SchoolProfile = require('./models/SchoolProfile');
require('dotenv').config();

async function migrateApprovedProposals() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all approved proposals
    const approvedProposals = await Proposal.find({ status: 'approved' });
    console.log(`Found ${approvedProposals.length} approved proposals`);

    let migratedCount = 0;

    for (const proposal of approvedProposals) {
      // Check if profile already exists
      const existingProfile = await SchoolProfile.findOne({ npsn: proposal.npsn });

      if (!existingProfile) {
        // Create new SchoolProfile
        const schoolProfileData = {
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
        };

        const newProfile = new SchoolProfile(schoolProfileData);
        await newProfile.save();

        console.log(`✅ Migrated: ${proposal.schoolName} (NPSN: ${proposal.npsn})`);
        migratedCount++;
      } else {
        console.log(`⏭️  Skipped: ${proposal.schoolName} (already exists)`);
      }
    }

    console.log(`\n🎉 Migration completed! ${migratedCount} profiles created.`);

    // Verify the migration
    const totalProfiles = await SchoolProfile.countDocuments();
    console.log(`Total School Profiles in database: ${totalProfiles}`);

  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    process.exit();
  }
}

migrateApprovedProposals();