const router = require('express').Router();
const Expense = require("../models/Expense");
const { addExpense, getExpenses } = require('../controllers/expenseController');
const auth = require('../middleware/authMiddleware');

router.post('/', auth, addExpense);
router.get('/', auth, getExpenses);

// scoped to the logged-in user + filtered by month/year
router.get("/monthly", auth, async (req, res) => {
  try {
    const { month, year } = req.query;

    const m = Number(month);
    const y = Number(year);

    if (!m || !y) {
      return res.status(400).json({ message: "Invalid month/year" });
    }

    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 1);

    const expenses = await Expense.find({
      user: req.user.id,
      date: { $gte: start, $lt: end }
    });

    res.json(expenses);

  } catch (error) {
    console.error("MONTHLY ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
