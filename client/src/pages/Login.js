import React, { useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import "./login.css";

function Login({ setIsLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = async () => {
    const res = await axios.post(`${API_BASE}/api/auth/login`, {
      email,
      password,
    });

    localStorage.setItem("token", res.data.token);

    // 👇 THIS IS THE IMPORTANT LINE
    setIsLoggedIn(true);
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-mark">₦</div>
        <p className="eyebrow">ExpenseAI · Sign in</p>
        <h2>Welcome back</h2>
        <p className="login-sub">Enter your details to open your ledger.</p>

        <div className="login-field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            placeholder="••••••••"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button className="btn-login" onClick={login}>
          Log in
        </button>

        <div className="login-foot">TRACK · BUDGET · FORECAST</div>
      </div>
    </div>
  );
}

export default Login;
