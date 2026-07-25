// Central place for the backend URL.
//
// Locally: falls back to your local server automatically.
// In production: set REACT_APP_API_URL in your hosting provider's
// environment variables (or in client/.env.production before building)
// to your deployed backend's URL, e.g.
//   https://expenseai-server.onrender.com

export const API_BASE = process.env.REACT_APP_API_URL || "http://127.0.0.1:5000";
