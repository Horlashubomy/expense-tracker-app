import React from "react";
import "./Layout.css";

function Layout({ children }) {
  return (
    <div className="layout">
      
      {/* SIDEBAR */}
      <div className="sidebar">
        <h2>💰 Tracker</h2>

        <ul>
          <li>📊 Dashboard</li>
          <li>📅 Calendar</li>
          <li>📈 Analytics</li>
        </ul>

        <button
          className="logout"
          onClick={() => {
            localStorage.removeItem("token");
            window.location.reload();
          }}
        >
          Logout
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div className="main">
        {children}
      </div>

    </div>
  );
}

export default Layout;