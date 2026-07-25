import React, { useState, useEffect } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";
import "./dashboard.css";
import axios from "axios";
import { API_BASE } from "../config";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
} from "chart.js";

import { Pie } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
);

function Dashboard() {
  // ================== STATE ==================
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedDayExpenses, setSelectedDayExpenses] = useState([]);
  const [showDayModal, setShowDayModal] = useState(false);
  const [budget, setBudget] = useState(0); // backend value
  const [inputBudget, setInputBudget] = useState(""); // modal input

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  // ✅ real forecast from the backend (regression over monthly totals).
  // Starts null so the UI falls back to the old client-side estimate
  // until this loads, and stays on the fallback if the call fails.
  const [forecast, setForecast] = useState(null);

  // ================== CALCULATIONS ==================

  // ✅ totalSpent (ONLY ONCE)
  const totalSpent = expenses.reduce(
    (sum, e) => sum + Number(e.amount || 0),
    0
  );

  // ✅ category totals
  const categoryTotals = {};

  // ✅ STEP 1: build totals FIRST
  expenses.forEach(exp => {
    const cat = exp.category || "Other";
    const amt = Number(exp.amount) || 0;

    categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
  });

  // ✅ STEP 2: find top category AFTER
  let topCategory = "No data yet";
  let max = 0;

  for (let cat in categoryTotals) {
    if (categoryTotals[cat] > max) {
      max = categoryTotals[cat];
      topCategory = cat;
    }
  }

  // ✅ pie data
  const pieData = {
    labels: Object.keys(categoryTotals),
    datasets: [
      {
        label: "Spending",
        data: Object.values(categoryTotals),
        backgroundColor: [
          "#1f6f54",
          "#b8863b",
          "#c98a2c",
          "#c1443a",
          "#0b1f33"
        ],
        borderWidth: 2,
        borderColor: "#ffffff"
      }
    ]
  };

  // ✅ prediction
  const predictedNextMonth = Math.round(totalSpent * 1.1);

  // ✅ percentage
  const percentage = budget
    ? Math.min((totalSpent / budget) * 100, 100)
    : 0;

  const isOverspending = totalSpent > budget;

  // ================== EFFECTS ==================

  useEffect(() => {
    loadExpenses();
    fetchBudget();
    fetchForecast();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth, selectedYear]);

  // ================== API ==================

  const loadExpenses = async () => {
    const token = localStorage.getItem("token");

    const res = await axios.get(
      `${API_BASE}/api/expenses/monthly?month=${selectedMonth}&year=${selectedYear}`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    setExpenses(res.data);
  };

  const fetchBudget = async () => {
    const token = localStorage.getItem("token");

    const monthName = new Date(selectedYear, selectedMonth - 1, 1)
      .toLocaleString("default", { month: "long" });

    const res = await axios.get(
      `${API_BASE}/api/budget?month=${monthName}&year=${selectedYear}`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    const monthlyBudget = res.data.budget || 0;

    setBudget(monthlyBudget);

    if (!monthlyBudget || monthlyBudget === 0) {
      setShowBudgetModal(true);
    } else {
      setShowBudgetModal(false); // ✅ THIS IS THE FIX
    }
    console.log("BUDGET FROM SERVER:", res.data);
  };

  const setMonthlyBudget = async (amount) => {
    if (!amount || Number(amount) <= 0) {
      alert("Enter a valid budget");
      return;
    }
    try {
      const token = localStorage.getItem("token");

      const monthName = new Date(0, selectedMonth - 1).toLocaleString("default", {
        month: "long"
      });

      await axios.post(
        `${API_BASE}/api/budget`,
        {
          month: monthName,
          year: selectedYear,
          budget: Number(amount)
        },
        {
          headers: { Authorization: `Bearer ${token}` }

        }
      );

      setBudget(Number(amount));
      setInputBudget(""); // clear input
      setShowBudgetModal(false);
      await fetchBudget();

    } catch (error) {
      alert(error.response?.data?.message || "Error setting budget");
    }
  };
  const fetchForecast = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `${API_BASE}/api/analytics/forecast`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setForecast(res.data);
    } catch (error) {
      // fine to fail quietly — the UI falls back to the client-side estimate
      console.error("FORECAST FETCH ERROR:", error);
      setForecast(null);
    }
  };

  const addExpense = async () => {
    const token = localStorage.getItem("token");

    await axios.post(
      `${API_BASE}/api/expenses`,
      {
        title,
        amount,
        category,
        date: new Date()
      },
      {
        headers: { Authorization: `Bearer ${token}` }

      }
    );

    loadExpenses();
    setTitle("");
    setAmount("");
    setCategory("");
  };

  // ================== UI ==================
  console.log("CATEGORY TOTALS:", categoryTotals);
  const getDaySpending = (date) => {
    const dayExpenses = expenses.filter(
      (e) =>
        new Date(e.date).toDateString() ===
        date.toDateString()
    );

    return dayExpenses.reduce(
      (sum, e) => sum + Number(e.amount || 0),
      0
    );
  };
  const dailyTotal = selectedDayExpenses.reduce(
    (sum, e) => sum + Number(e.amount || 0),
    0
  );

  const todayLabel = new Date().toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

  return (
    <>
      {showDayModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-head">
              <h3>{selectedDate?.toDateString()}</h3>

              <button
                className="modal-close"
                onClick={() => setShowDayModal(false)}
              >
                ✕
              </button>
            </div>

            <p className="day-total num">Total spent: ₦{dailyTotal.toLocaleString()}</p>

            {selectedDayExpenses.length > 0 ? (
              selectedDayExpenses.map((e, i) => (
                <div className="day-expense-item" key={i}>
                  <div>
                    <div className="title">{e.title}</div>
                    <div className="cat">{e.category}</div>
                  </div>
                  <div className="amt num">₦{Number(e.amount).toLocaleString()}</div>
                </div>
              ))
            ) : (
              <p className="day-empty">No expenses logged for this day.</p>
            )}
          </div>
        </div>
      )}

      {showBudgetModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ textAlign: "center" }}>
            <h3>Set your monthly budget</h3>
            <p className="budget-suggested">
              AI-suggested: <b>₦{predictedNextMonth.toLocaleString()}</b>
            </p>

            <input
              type="number"
              placeholder="Enter budget amount"
              onChange={(e) => setInputBudget(e.target.value)}
            />

            <button
              className="btn-save"
              onClick={() => {
                if (!inputBudget) {
                  alert("Enter budget first");
                  return;
                }
                setMonthlyBudget(Number(inputBudget));
              }}
            >
              Save budget
            </button>
          </div>
        </div>
      )}

      <div className="ledger">

        {/* SPINE / SIDEBAR */}
        <div className="spine">
          <div className="spine-brand">
            <span className="spine-mark">₦</span>
            ExpenseAI
          </div>

          <ul className="spine-nav">
            <li className="active">📊 Dashboard</li>
            <li>📅 Calendar</li>
            <li>📈 Analytics</li>
          </ul>

          <div className="spine-foot">
            <button
              className="logout-btn"
              onClick={() => {
                localStorage.removeItem("token");
                window.location.reload();
              }}
            >
              Log out
            </button>
          </div>
        </div>

        {/* MAIN */}
        <div className="ledger-main">

          <div className="page-head">
            <div>
              <p className="eyebrow">Ledger overview</p>
              <h2>Dashboard</h2>
            </div>
            <div className="today">{todayLabel}</div>
          </div>

          {/* CALENDAR */}
          <div className="card panel">
            <div className="panel-title"><h3>📅 Expense calendar</h3></div>

            <Calendar
              onActiveStartDateChange={({ activeStartDate }) => {
                const month = activeStartDate.getMonth() + 1;
                const year = activeStartDate.getFullYear();

                setSelectedMonth(month);
                setSelectedYear(year);
              }}

              onClickDay={(date) => {
                const filtered = expenses.filter(
                  (e) =>
                    new Date(e.date).toDateString() ===
                    date.toDateString()
                );

                setSelectedDayExpenses(filtered);
                setSelectedDate(date);
                setShowDayModal(true);
              }}

              tileContent={({ date, view }) => {
                if (view !== "month") return null;

                const total = getDaySpending(date);

                let color = "";

                if (total > 20000) {
                  color = "#c1443a";
                } else if (total > 10000) {
                  color = "#c98a2c";
                } else if (total > 0) {
                  color = "#1f6f54";
                }

                return total > 0 ? (
                  <div
                    style={{
                      marginTop: "3px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "2px"
                    }}
                  >
                    <div
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: color
                      }}
                    />

                    <small
                      style={{
                        fontSize: "9px",
                        color: "#0b1f33",
                        fontWeight: "600"
                      }}
                    >
                      ₦{total.toLocaleString()}
                    </small>
                  </div>
                ) : null;
              }}

              tileClassName={({ date, view }) => {
                if (view !== "month") return "";

                const total = getDaySpending(date);

                if (total > 20000) {
                  return "high-spending-day";
                }

                if (total > 10000) {
                  return "medium-spending-day";
                }

                if (total > 0) {
                  return "low-spending-day";
                }

                return "";
              }}
            />
          </div>

          {/* STAT CARDS */}
          <div className="stat-row">
            <div className="card stat-card budget">
              <div className="label">Budget</div>
              <div className="value num">₦{Number(budget).toLocaleString()}</div>
            </div>
            <div className="card stat-card spent">
              <div className="label">Spent</div>
              <div className="value num">₦{totalSpent.toLocaleString()}</div>
            </div>
            <div className={`card stat-card remaining ${isOverspending ? "over" : ""}`}>
              <div className="label">Remaining</div>
              <div className="value num">₦{(budget - totalSpent).toLocaleString()}</div>
            </div>
          </div>

          {/* PROGRESS */}
          <div className="card progress-panel">
            <div className="progress-top">
              <span className="badge badge-green">Budget used</span>
              <span className="pct num">{percentage.toFixed(1)}%</span>
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill ${isOverspending ? "over" : ""}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>

          {/* CHART + AI FORECAST */}
          <div className="insight-row">
            <div className="card chart-panel">
              <div className="panel-title"><h3>📊 Breakdown by category</h3></div>
              <div className="chart-wrap">
                <Pie data={pieData} />
              </div>
            </div>

            <div className="card stamp-panel">
              <div className="stamp">
                <span className="stamp-badge">🔮</span>
                <span className="stamp-text">AI<br/>Forecast</span>
              </div>

              <div className="forecast-figure num">
                <span>Next month estimate</span>
                ₦{(forecast?.predictedNextMonth ?? predictedNextMonth).toLocaleString()}
              </div>

              {forecast && forecast.trend !== "insufficient-data" && (
                <span className={`badge ${
                  forecast.trend === "increasing" ? "badge-danger" :
                  forecast.trend === "decreasing" ? "badge-green" :
                  "badge-gold"
                }`}>
                  {forecast.trend === "increasing" && "↑ Trending up"}
                  {forecast.trend === "decreasing" && "↓ Trending down"}
                  {forecast.trend === "stable" && "→ Stable"}
                </span>
              )}

              <div className="insight-line">
                <span className="k">Top spending category</span>
                <span className="v">{topCategory}</span>
              </div>

              <div className="insight-line">
                <span className="k">Forecast basis</span>
                <span className="v">
                  {forecast
                    ? `${forecast.monthsUsed} month${forecast.monthsUsed === 1 ? "" : "s"} of history`
                    : "Estimating..."}
                </span>
              </div>
            </div>
          </div>

          {/* ADD EXPENSE — receipt tear-off */}
          <div className="card receipt-panel">
            <div className="panel-title"><h3>🧾 Add expense</h3></div>

            <div className="receipt-form">
              <input
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <input
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <input
                placeholder="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
              <button className="btn-add" onClick={addExpense}>Add expense</button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}

export default Dashboard;
