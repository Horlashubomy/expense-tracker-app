import React, { useState } from "react";
import "./App.css";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("token")
  );

  return (
    <div className="container">

      {/* LOGIN (only shows if NOT logged in) */}
      {!isLoggedIn && (
        <div className="fade-in">
          <Login setIsLoggedIn={setIsLoggedIn} />
        </div>
      )}

      {/* DASHBOARD (only shows if logged in) */}
      {isLoggedIn && (
        <div className="fade-in">
          <Dashboard />
        </div>
      )}
    </div>
  );
}

export default App;