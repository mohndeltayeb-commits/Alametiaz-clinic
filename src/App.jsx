import { useState, useEffect, createContext, useContext } from "react";
import { db } from "./firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";

export const AppCtx = createContext(null);
export const useAppCtx = () => useContext(AppCtx);

const USERS = {
  doctor:  { password: "clinic123", role: "gp",  label: "General Practitioner" },
  gastro:  { password: "gastro123", role: "gastro", label: "Dr. Salem Thaniah" },
  labtech: { password: "lab123",    role: "lab", label: "Lab Technician" },
};

export default function App() {
  const [user, setUser] = useState(null);
  const [patients, setPatients] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("v6_user");
    if (stored) setUser(JSON.parse(stored));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    const u1 = onSnapshot(query(collection(db, "patients"), orderBy("createdAt", "desc")),
      s => setPatients(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(query(collection(db, "bookings"), orderBy("datetime", "asc")),
      s => setBookings(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); };
  }, [user]);

  const login = (username, pwd) => {
    const u = USERS[username.toLowerCase()];
    if (!u || u.password !== pwd) return "Invalid credentials";
    const userData = { username: username.toLowerCase(), role: u.role, label: u.label };
    setUser(userData);
    localStorage.setItem("v6_user", JSON.stringify(userData));
    return null;
  };

  const logout = () => { setUser(null); localStorage.removeItem("v6_user"); };

  if (loading) return <div className="splash"><div className="spin lg"></div></div>;
  if (!user) return <Login onLogin={login} />;

  return (
    <AppCtx.Provider value={{ user, patients, bookings }}>
      <Dashboard onLogout={logout} />
    </AppCtx.Provider>
  );
}
