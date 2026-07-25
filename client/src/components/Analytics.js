import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);
import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { Pie } from "react-chartjs-2";


function Analytics() {
const [data, setData] = useState({});
const [prediction, setPrediction] = useState({});

  useEffect(() => {
    const fetchAnalytics = async () => {
      const token = localStorage.getItem("token");

      const res = await axios.get(`${API_BASE}/api/analytics`, {
        headers: { Authorization: token }
      });

      setData(res.data.categoryBreakdown);
      setPrediction(res.data);
    };

    fetchAnalytics();
  }, []);

  const chartData = {
  labels: Object.keys(data),
  datasets: [
  {
    label: "Expenses",
    data: expenseData,

    backgroundColor: [
      "#3b82f6", // blue
      "#22c55e", // green
      "#f59e0b", // yellow
      "#ef4444", // red
      "#8b5cf6", // purple
      "#14b8a6"  // teal
    ],

    borderWidth: 1
  }
]
};

  return (
  <div>
    <h2>📊 Analytics</h2>

    <h3>💰 Total Spending: ₦{prediction.totalSpending || 0}</h3>

<h3>📅 Avg Daily Spending: ₦{prediction.avgDailySpending?.toFixed(2) || 0}</h3>

<h3>🔮 Predicted Next Month: ₦{prediction.predictedNextMonthSpending?.toFixed(2) || 0}</h3>

    <div style={{
  background: "white",
  padding: "20px",
  borderRadius: "12px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
  marginTop: "20px"
}}>
  <h3>📊 Expense Breakdown</h3>
  <Pie data={data} />
</div>
  </div>
);

}

export default Analytics;