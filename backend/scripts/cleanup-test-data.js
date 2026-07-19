// One-off cleanup for the two test profiles left in Atlas by the Week 11
// k6 load test and incident simulation ("Load Test Student", "Incident
// Test Recovery") -- these are recent, so the age-based `cleanup.js`
// wouldn't catch them, and their profile still exists so they aren't
// "orphaned" either. This targets them by name directly.
//
// Safe by default: dry run (counts only) unless --confirm is passed. Run
// inside the backend container so it picks up MONGODB_URI, same as
// cleanup.js:
//   docker compose exec backend node scripts/cleanup-test-data.js
//   docker compose exec backend node scripts/cleanup-test-data.js --confirm
const mongoose = require('mongoose');

const confirm = process.argv.includes('--confirm');

const TEST_PROFILE_NAMES = ['Load Test Student', 'Incident Test Recovery'];

const userProfileSchema = new mongoose.Schema({ name: String, email: String, createdAt: Date });
const messageSchema = new mongoose.Schema({ profileId: mongoose.Schema.Types.ObjectId, createdAt: Date });
const learningMaterialSchema = new mongoose.Schema({ profileId: mongoose.Schema.Types.ObjectId, createdAt: Date });
const flashcardSchema = new mongoose.Schema({ profileId: mongoose.Schema.Types.ObjectId, createdAt: Date });

const UserProfile = mongoose.model('UserProfile', userProfileSchema);
const Message = mongoose.model('Message', messageSchema);
const LearningMaterial = mongoose.model('LearningMaterial', learningMaterialSchema);
const Flashcard = mongoose.model('Flashcard', flashcardSchema);

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected. Mode: ${confirm ? 'CONFIRM (will delete)' : 'DRY RUN'}\n`);

  const profiles = await UserProfile.find({ name: { $in: TEST_PROFILE_NAMES } });
  if (profiles.length === 0) {
    console.log('No matching test profiles found -- nothing to do.');
    await mongoose.disconnect();
    return;
  }

  for (const profile of profiles) {
    console.log(`Profile: ${profile.name} <${profile.email}> (${profile._id})`);
    const messageCount = await Message.countDocuments({ profileId: profile._id });
    const materialCount = await LearningMaterial.countDocuments({ profileId: profile._id });
    const flashcardCount = await Flashcard.countDocuments({ profileId: profile._id });
    console.log(`  messages: ${messageCount}, materials: ${materialCount}, flashcards: ${flashcardCount}`);

    if (confirm) {
      await Message.deleteMany({ profileId: profile._id });
      await LearningMaterial.deleteMany({ profileId: profile._id });
      await Flashcard.deleteMany({ profileId: profile._id });
      await UserProfile.deleteOne({ _id: profile._id });
      console.log('  deleted profile + associated records');
    }
  }

  if (!confirm) {
    console.log('\nDry run only -- pass --confirm to actually delete.');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Cleanup failed:', err.message);
  process.exit(1);
});
