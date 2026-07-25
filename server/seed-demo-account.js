/**
 * DEMO SEED SCRIPT
 * ---------------------------------------------------------------
 * Creates (or reuses) a demo user and fills it with realistic,
 * varied expenses across the last 3 months, plus a budget for each
 * of those months — so your presentation calendar, pie chart, and
 * forecast all look alive instead of empty or sparse.
 *
 * Safe to re-run: it first deletes any previous demo data for this
 * exact email, then regenerates fresh data. It never touches any
 * other user's data.
 *
 * USAGE (run from inside the server/ folder, where .env lives):
 *   node seed-demo-account.js demo@expenseai.com demoPass123
 * ---------------------------------------------------------------
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./src/models/User');
const Expense = require('./src/models/Expense');
const Budget = require('./src/models/Budget');

const CATEGORIES = [
  { name: "Food",       min: 800,   max: 6000  },
  { name: "Transport",  min: 500,   max: 4000  },
  { name: "Data",       min: 1000,  max: 10000 },
  { name: "Delivery",   min: 1500,  max: 8000  },
  { name: "Rent",       min: 30000, max: 45000 },
  { name: "Entertainment", min: 500, max: 5000 }
];

const TITLES = {
  Food: ["Jollof rice", "Suya", "Groceries", "Restaurant lunch", "Bread and eggs", "Indomie run"],
  Transport: ["Bolt ride", "Bus fare", "Fuel top-up", "Okada", "Uber to campus"],
  Data: ["MTN data bundle", "Airtel data", "Wifi subscription", "Airtime"],
  Delivery: ["Chowdeck order", "Glovo delivery", "Jumia food"],
  Rent: ["Hostel rent", "Room rent"],
  Entertainment: ["Cinema ticket", "Netflix", "Spotify", "Weekend outing"]
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(arr) {
  return arr[randomInt(0, arr.length - 1)];
}

// generates a growing trend month over month, so the forecast
// has something meaningful to detect
function monthTargetMultiplier(monthsAgo) {
  // monthsAgo: 2 = oldest, 1 = middle, 0 = most recent
  return 1 + (2 - monthsAgo) * 0.12; // ~12% growth per month
}

async function run() {
  const email = process.argv[2] || "demo@expenseai.com";
  const password = process.argv[3] || "demoPass123";

  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing — check your .env file.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('DB connected');

  let user = await User.findOne({ email });

  if (!user) {
    const hashed = await bcrypt.hash(password, 10);
    user = await User.create({ email, password: hashed });
    console.log(`Created new demo user: ${email} / ${password}`);
  } else {
    console.log(`Reusing existing demo user: ${email}`);
  }

  // wipe previous demo data for this user only, so re-runs stay clean
  await Expense.deleteMany({ user: user._id });
  await Budget.deleteMany({ user: user._id });
  console.log('Cleared previous demo data for this user');

  const now = new Date();
  const monthsToSeed = [2, 1, 0]; // oldest -> current, 0 = current month

  for (const monthsAgo of monthsToSeed) {
    const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    const year = target.getFullYear();
    const monthIndex = target.getMonth(); // 0-11
    const monthName = target.toLocaleString("default", { month: "long" });

    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    // don't seed future days of the current month
    const lastDay = monthsAgo === 0 ? now.getDate() : daysInMonth;

    const numExpenses = randomInt(18, 26);
    const multiplier = monthTargetMultiplier(monthsAgo);

    let monthTotal = 0;

    for (let i = 0; i < numExpenses; i++) {
      const cat = randomItem(CATEGORIES);
      const day = randomInt(1, lastDay);
      const amount = Math.round(randomInt(cat.min, cat.max) * multiplier);
      const title = randomItem(TITLES[cat.name]);

      const date = new Date(year, monthIndex, day, randomInt(7, 21), randomInt(0, 59));

      await Expense.create({
        user: user._id,
        title,
        amount,
        category: cat.name,
        date
      });

      monthTotal += amount;
    }

    // set a believable budget slightly above what was actually spent
    const budgetAmount = Math.round(monthTotal * 1.15 / 1000) * 1000;

    await Budget.findOneAndUpdate(
      { user: user._id, month: monthName, year },
      { $set: { budget: budgetAmount } },
      { upsert: true }
    );

    console.log(`${monthName} ${year}: ${numExpenses} expenses, spent ₦${monthTotal.toLocaleString()}, budget ₦${budgetAmount.toLocaleString()}`);
  }

  await mongoose.disconnect();
  console.log('\nDone. Log in with:');
  console.log(`  email:    ${email}`);
  console.log(`  password: ${password}`);
}

run().catch(err => {
  console.error('SEED ERROR:', err);
  process.exit(1);
});
