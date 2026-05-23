import { useState } from "react";

const USERS = {
  doctor: { password: "clinic123", role: "gp", label: "General Practitioner" },
  gastro: { password: "gastro123", role: "gastro", label: "Gastroenterologist" },
  labtech: { password: "lab123", role: "lab", label: "Lab Technician" },
};

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setTimeout(() => {
      const u = USERS[username.toLowerCase()];
      if (u && u.password === password) {
        onLogin(username.toLowerCase(), u.role);
      } else {
        setError("Invalid credentials. Please try again.");
      }
      setLoading(false);
    }, 600);
  };

  return (
    <div className="login-page">
      <div className="login-bg">
        <div className="bg-circle c1"></div>
        <div className="bg-circle c2"></div>
        <div className="bg-circle c3"></div>
      </div>
      <div className="login-card">
        <div className="login-header">
          <div className="clinic-logo">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="#0f4c81"/>
              <path d="M24 10 L24 38 M10 24 L38 24" stroke="white" strokeWidth="4" strokeLinecap="round"/>
              <circle cx="24" cy="24" r="8" stroke="#4fc3f7" strokeWidth="2" fill="none"/>
            </svg>
          </div>
          <h1 className="clinic-name">Al Emtiaz Poly Clinic</h1>
          <p className="clinic-sub">Remote Gastroenterology Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="field-group">
            <label>Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter username"
              autoComplete="username"
              required
            />
          </div>
          <div className="field-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
          </div>
          {error && <div className="error-msg">{error}</div>}
          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? <span className="btn-loader"></span> : "Sign In"}
          </button>
        </form>

        <div className="login-footer">
          <p>Dr. Salem Thaniah · Consultant Gastroenterologist</p>
        </div>
      </div>
    </div>
  );
}
