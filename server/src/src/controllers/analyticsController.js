const Expense = require('../models/Expense');

exports.getAnalytics = async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user.id });

    let total = 0;
    let categories = {};

    expenses.forEach(exp => {
      total += exp.amount;

      if (categories[exp.category]) {
        categories[exp.category] += exp.amount;
      } else {
        categories[exp.category] = exp.amount;
      }
    });

    // group expenses by day
    let dailySpending = {};

    expenses.forEach(exp => {
      const day = new Date(exp.date).toISOString().split('T')[0];

      if (dailySpending[day]) {
        dailySpending[day] += exp.amount;
      } else {
        dailySpending[day] = exp.amount;
      }
    });

    const values = Object.values(dailySpending);
    const avgDaily = values.reduce((a, b) => a + b, 0) / (values.length || 1);
    const predictedMonthly = avgDaily * 30;

    res.json({
      totalSpending: total,
      categoryBreakdown: categories,
      totalTransactions: expenses.length,
      avgDailySpending: avgDaily,
      predictedNextMonthSpending: predictedMonthly
    });

  } catch (err) {
    console.error("ANALYTICS ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// ---------------------------------------------------------------
// Real forecast: linear regression over the user's monthly totals.
// Falls back to a simple +10% heuristic when there isn't enough
// history yet, so it never breaks for a new/demo account.
// ---------------------------------------------------------------

function linearRegression(points) {
  const n = points.length;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumXX = points.reduce((s, p) => s + p.x * p.x, 0);

  const denom = n * sumXX - sumX * sumX;

  if (denom === 0) {
    return { slope: 0, intercept: sumY / n };
  }

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  return { slope, intercept };
}

exports.getForecast = async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user.id });

    // bucket expenses into "YYYY-MM" months
    const monthly = {};

    expenses.forEach(exp => {
      const d = new Date(exp.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthly[key] = (monthly[key] || 0) + Number(exp.amount || 0);
    });

    const sortedKeys = Object.keys(monthly).sort();
    const history = sortedKeys.map(key => ({ month: key, total: monthly[key] }));

    // not enough history for a trend line — use the safe fallback
    if (history.length < 2) {
      const lastTotal = history.length ? history[history.length - 1].total : 0;

      return res.json({
        predictedNextMonth: Math.round(lastTotal * 1.1),
        trend: "insufficient-data",
        confidence: "low",
        monthsUsed: history.length,
        history
      });
    }

    const points = history.map((h, i) => ({ x: i, y: h.total }));
    const { slope, intercept } = linearRegression(points);

    const nextIndex = points.length;
    let predicted = slope * nextIndex + intercept;
    predicted = Math.max(0, Math.round(predicted));

    let trend = "stable";
    if (slope > 50) trend = "increasing";
    else if (slope < -50) trend = "decreasing";

    const confidence = history.length >= 4 ? "medium" : "low";

    res.json({
      predictedNextMonth: predicted,
      trend,
      confidence,
      monthsUsed: history.length,
      history
    });

  } catch (err) {
    console.error("FORECAST ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};
