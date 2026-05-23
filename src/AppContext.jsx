import { useState, useEffect, createContext, useContext } from "react";
import { db } from "./firebase";
import { collection, getDocs, query, orderBy, onSnapshot } from "firebase/firestore";

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [patients, setPatients] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Real-time listener for patients — updates instantly without re-fetch
    const unsub = onSnapshot(
      query(collection(db, "patients"), orderBy("createdAt", "desc")),
      (snap) => {
        setPatients(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => { console.error(err); setLoading(false); }
    );

    // Real-time listener for bookings
    const unsubBookings = onSnapshot(
      query(collection(db, "bookings"), orderBy("createdAt", "desc")),
      (snap) => {
        setBookings(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error(err)
    );

    return () => { unsub(); unsubBookings(); };
  }, []);

  return (
    <AppContext.Provider value={{ patients, bookings, loading, setPatients, setBookings }}>
      {children}
    </AppContext.Provider>
  );
}
