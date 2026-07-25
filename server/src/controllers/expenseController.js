const Expense = require('../models/Expense');

exports.addExpense = async (req, res) => {
  try {
    const { title, amount, category } = req.body;

    if (!title || !amount) {
      return res.status(400).json({ message: "Missing title or amount" });
    }

    const expense = new Expense({
      user: req.user.id,          // tie every expense to the logged-in user
      title,
      amount: Number(amount),
      category,
      date: new Date()
    });

    await expense.save();

    res.status(201).json(expense);

  } catch (error) {
    console.error("ADD EXPENSE ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user.id });

    res.json(expenses);

  } catch (error) {
    console.error("GET EXPENSES ERROR:", error);
    res.status(500).json({ error: "Server error" });
  }
};
