import { useState, useEffect } from "react";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import { AppProvider } from "./AppContext";

export default function App() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("clinic_user");
    if (stored) {
      const p = JSON.parse(stored);
      setUser(p.username); setRole(p.role);
    }
    setLoading(false);
  }, []);

  if (loading) return <div className="loading-screen"><div className="loader-ring"></div></div>;
  if (!user) return <Login onLogin={(u, r) => { setUser(u); setRole(r); localStorage.setItem("clinic_user", JSON.stringify({ username: u, role: r })); }} />;

  return (
    <AppProvider>
      <Dashboard user={user} role={role} onLogout={() => { setUser(null); setRole(null); localStorage.removeItem("clinic_user"); }} />
    </AppProvider>
  );
}
