// Database cleanup for BrainBytes -- deletes old records and orphaned
// child documents (ones left behind after a profile was deleted, since
// /api/profiles/:id does not cascade-delete a student's messages,
// materials, or flashcards).
//
// Safe by default: runs as a dry run (counts only, deletes nothing)
// unless --confirm is passed.
//
// Run inside the backend container so it picks up MONGODB_URI from the
// same .env docker-compose already injects -- no extra config needed:
//   docker compose exec backend node scripts/cleanup.js            (dry run)
//   docker compose exec backend node scripts/cleanup.js --confirm
//   docker compose exec backend node scripts/cleanup.js --confirm --days=60
const mongoose = require('mongoose');

const args = process.argv.slice(2);
const confirm = args.includes('--confirm');
const daysArg = args.find((a) => a.startsWith('--days='));
const retentionDays = daysArg ? parseInt(daysArg.split('=')[1], 10) : 30;

const messageSchema = new mongoose.Schema({ profileId: mongoose.Schema.Types.ObjectId, createdAt: Date });
const userProfileSchema = new mongoose.Schema({ createdAt: Date });
const learningMaterialSchema = new mongoose.Schema({ profileId: mongoose.Schema.Types.ObjectId, createdAt: Date });
const flashcardSchema = new mongoose.Schema({ profileId: mongoose.Schema.Types.ObjectId, createdAt: Date });

const Message = mongoose.model('Message', messageSchema);
const UserProfile = mongoose.model('UserProfile', userProfileSchema);
const LearningMaterial = mongoose.model('LearningMaterial', learningMaterialSchema);
const Flashcard = mongoose.model('Flashcard', flashcardSchema);

async function reportAndMaybeDelete(label, Model, filter) {
  const count = await Model.countDocuments(filter);
  if (confirm && count > 0) {
    await Model.deleteMany(filter);
    console.log(`${label}: deleted ${count}`);
  } else {
    console.log(`${label}: ${count} would be deleted${confirm ? '' : ' (dry run -- pass --confirm to actually delete)'}`);
  }
  return count;
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected. Retention: ${retentionDays} days. Mode: ${confirm ? 'CONFIRM (will delete)' : 'DRY RUN'}\n`);

  const cutoff = { createdAt: { $lt: new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000) } };

  console.log('-- Age-based cleanup --');
  await reportAndMaybeDelete('Old messages', Message, cutoff);
  await reportAndMaybeDelete('Old learning materials', LearningMaterial, cutoff);
  await reportAndMaybeDelete('Old flashcards', Flashcard, cutoff);

  console.log('\n-- Orphaned records (profile no longer exists) --');
  const validProfileIds = await UserProfile.distinct('_id');
  const orphanFilter = { profileId: { $nin: validProfileIds } };
  await reportAndMaybeDelete('Orphaned messages', Message, orphanFilter);
  await reportAndMaybeDelete('Orphaned learning materials', LearningMaterial, orphanFilter);
  await reportAndMaybeDelete('Orphaned flashcards', Flashcard, orphanFilter);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Cleanup failed:', err.message);
  process.exit(1);
});
