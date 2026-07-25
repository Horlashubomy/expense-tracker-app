/**
 * ONE-TIME MIGRATION SCRIPT
 * ---------------------------------------------------------------
 * Before the "user" field bug was fixed, every expense (and possibly
 * some budgets) got saved with no owner. This script finds all of
 * those orphaned records and assigns them to a single user you choose
 * — typically a fresh account you just registered via Postman to hold
 * all the historical data.
 *
 * USAGE (run from inside the server/ folder, where .env lives):
 *   node migrate-assign-user.js newuser@example.com
 *
 * Run it exactly once. Running it again is harmless (it will just
 * find 0 orphaned records the second time), but there's no need.
 * ---------------------------------------------------------------
 */

require('dotenv').config();
const mongoose = require('mongoose');

const User = require('./src/models/User');
const Expense = require('./src/models/Expense');
const Budget = require('./src/models/Budget');

async function run() {
  const email = process.argv[2];

  if (!email) {
    console.error('Usage: node migrate-assign-user.js <email-of-new-user>');
    process.exit(1);
  }

  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing — check your .env file.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('DB connected');

  const user = await User.findOne({ email });

  if (!user) {
    console.error(`No user found with email "${email}". Register them first via Postman (POST /api/auth/register), then re-run this script.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log(`Found user: ${user.email} (${user._id})`);

  // find records with no user field at all, OR an explicit null
  const orphanFilter = { $or: [{ user: { $exists: false } }, { user: null }] };

  const expenseResult = await Expense.updateMany(orphanFilter, {
    $set: { user: user._id }
  });

  const budgetResult = await Budget.updateMany(orphanFilter, {
    $set: { user: user._id }
  });

  console.log(`Expenses updated: ${expenseResult.modifiedCount}`);
  console.log(`Budgets updated: ${budgetResult.modifiedCount}`);

  await mongoose.disconnect();
  console.log('Done. Log in as this user in the app to see the historical data.');
}

run().catch(err => {
  console.error('MIGRATION ERROR:', err);
  process.exit(1);
});
