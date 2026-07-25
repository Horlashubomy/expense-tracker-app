const Budget = require('../models/Budget');
const Expense = require('../models/Expense');

// SET BUDGET
exports.setBudget = async (req, res) => {
  try {
    const { budget, month, year } = req.body;

    if (!budget || !month || !year) {
      return res.status(400).json({ message: "Missing budget, month or year" });
    }

    const updated = await Budget.findOneAndUpdate(
      { user: req.user.id, month, year: Number(year) },
      { $set: { budget: Number(budget) } },
      { new: true, upsert: true }
    );

    res.json(updated);

  } catch (error) {
    console.error("SET BUDGET ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};

// GET BUDGET STATUS
exports.getBudgetStatus = async (req, res) => {
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({ message: "Missing month or year" });
    }

    const y = Number(year);

    const budgetDoc = await Budget.findOne({
      user: req.user.id,
      month,
      year: y
    });

    // spend is worked out from real expense dates, not a duplicated
    // month string on the Expense model (that field never existed)
    const monthIndex = new Date(`${month} 1, ${y}`).getMonth();
    const start = new Date(y, monthIndex, 1);
    const end = new Date(y, monthIndex + 1, 1);

    const expenses = await Expense.find({
      user: req.user.id,
      date: { $gte: start, $lt: end }
    });

    const totalSpent = expenses.reduce(
      (sum, exp) => sum + Number(exp.amount || 0),
      0
    );

    const remaining = (budgetDoc?.budget || 0) - totalSpent;

    res.json({
      budget: budgetDoc?.budget || 0,
      spent: totalSpent,
      remaining,
      status: remaining < 0
        ? "Overspending 🚨"
        : "Within budget ✅"
    });

  } catch (error) {
    console.error("BUDGET STATUS ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};
