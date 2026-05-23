import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";

const STATUS_STYLE = {
  "Pending":          { bg: "#fff3e0", color: "#e65100" },
  "Seen":             { bg: "#e8f5e9", color: "#2e7d32" },
  "Follow-up Booked": { bg: "#e3f2fd", color: "#1565c0" },
};

export default function SalemQueue({ bookings, patients, onOpenPatient }) {
  const [showAdd, setShowAdd] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [foundPt, setFoundPt] = useState(null);
  const [bookDate, setBookDate] = useState(new Date().toISOString().split("T")[0]);
  const [bookNotes, setBookNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [filter, setFilter] = useState("Pending");
  const [showFollowUp, setShowFollowUp] = useState(null);
  const [followUpDate, setFollowUpDate] = useState("");

  const searchPatient = () => {
    const q = searchVal.toLowerCase();
    const found = patients.find(p => p.fileNumber?.toLowerCase() === q || p.name?.toLowerCase().includes(q));
    setFoundPt(found || "notfound");
  };

  const addBooking = async () => {
    if (!foundPt || foundPt === "notfound") return;
    setSaving(true);
    try {
      await addDoc(collection(db, "bookings"), {
        patientId: foundPt.id, patientName: foundPt.name,
        fileNumber: foundPt.fileNumber, patientAge: foundPt.age,
        patientGender: foundPt.gender, doctorId: "gastro",
        doctorName: "Dr. Salem Thaniah", date: bookDate,
        notes: bookNotes, status: "Pending", addedBy: "gastro",
        createdAt: serverTimestamp(),
      });
      setSaved(true);
      setTimeout(() => { setShowAdd(false); setSaved(false); setSearchVal(""); setFoundPt(null); setBookNotes(""); }, 1200);
    } catch (err) { console.error(err); }
    setSaving(false);
  };

  const markSeen = async (id) => {
    await updateDoc(doc(db, "bookings", id), { status: "Seen" }).catch(console.error);
  };

  const bookFollowUp = async (booking) => {
    if (!followUpDate) return;
    await addDoc(collection(db, "bookings"), {
      patientId: booking.patientId, patientName: booking.patientName,
      fileNumber: booking.fileNumber, patientAge: booking.patientAge,
      patientGender: booking.patientGender, doctorId: "gastro",
      doctorName: "Dr. Salem Thaniah", date: followUpDate,
      notes: "Follow-up appointment", status: "Pending",
      addedBy: "gastro", createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, "bookings", booking.id), { status: "Follow-up Booked" }).catch(console.error);
    setShowFollowUp(null); setFollowUpDate("");
  };

  const myBookings = bookings.filter(b => b.doctorId === "gastro");
  const filtered = myBookings.filter(b => filter === "All" ? true : b.status === filter);

  return (
    <div className="queue-page">
      {showFollowUp && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>📅 Book Follow-up</h3>
            <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>For: <strong>{showFollowUp.patientName}</strong></p>
            <div className="field"><label>Follow-up Date</label><input type="date" value={followUpDate} onChange={e => setFollowUpDate(e.target.value)} /></div>
            <div className="form-actions">
              <button className="btn-cancel" onClick={() => setShowFollowUp(null)}>Cancel</button>
              <button className="btn-save" style={{ background: "#1a6b3a" }} onClick={() => bookFollowUp(showFollowUp)} disabled={!followUpDate}>Book Follow-up</button>
            </div>
          </div>
        </div>
      )}

      <div className="queue-header">
        <div>
          <h2>My Consultation Queue</h2>
          <p className="queue-sub">Dr. Salem Thaniah — Consultant Gastroenterologist</p>
        </div>
        <button className="btn-save" style={{ background: "#1a6b3a" }} onClick={() => setShowAdd(!showAdd)}>+ Add Patient</button>
      </div>

      {showAdd && (
        <div className="queue-add-card">
          {saved ? (
            <div className="save-success"><div className="success-icon">✅</div><h3>Patient added to queue!</h3></div>
          ) : (
            <>
              <h4>Add Patient to Queue</h4>
              <div className="search-row">
                <input type="text" value={searchVal} onChange={e => setSearchVal(e.target.value)}
                  placeholder="Search by MRN or name..." className="queue-search"
                  onKeyDown={e => e.key === "Enter" && searchPatient()} />
                <button className="btn-save" style={{ background: "#0f4c81" }} onClick={searchPatient}>Search</button>
              </div>
              {foundPt === "notfound" && <div className="err-box">No patient found. Check MRN or name.</div>}
              {foundPt && foundPt !== "notfound" && (
                <div className="found-card">
                  <strong>{foundPt.name}</strong>
                  <span>#{foundPt.fileNumber} · {foundPt.age} yrs · {foundPt.gender}</span>
                </div>
              )}
              <div className="form-row" style={{ marginTop: 12 }}>
                <div className="field"><label>Date</label><input type="date" value={bookDate} onChange={e => setBookDate(e.target.value)} /></div>
                <div className="field"><label>Notes</label><input type="text" value={bookNotes} onChange={e => setBookNotes(e.target.value)} placeholder="Reason..." /></div>
              </div>
              <div className="form-actions">
                <button className="btn-cancel" onClick={() => setShowAdd(false)}>Cancel</button>
                <button className="btn-save" style={{ background: "#1a6b3a" }} onClick={addBooking} disabled={saving || !foundPt || foundPt === "notfound"}>
                  {saving ? <><span className="spin"></span> Adding...</> : "Add to Queue"}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="queue-filters">
        {["Pending", "Seen", "Follow-up Booked", "All"].map(f => (
          <button key={f} className={`ftab ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty"><div className="empty-icon">📋</div><h3>No {filter.toLowerCase()} consultations</h3><p>GP referrals and your bookings appear here.</p></div>
      ) : (
        <div className="queue-list">
          {filtered.map(b => {
            const pt = patients.find(p => p.id === b.patientId);
            return (
              <div key={b.id} className="queue-card">
                <div className="qc-avatar">{b.patientName?.charAt(0)?.toUpperCase()}</div>
                <div className="qc-info">
                  <div className="qc-name">{b.patientName}</div>
                  <div className="qc-meta">#{b.fileNumber} · {b.patientAge} yrs · {b.patientGender}</div>
                  {b.notes && <div className="qc-notes">{b.notes}</div>}
                  <div className="qc-date">📅 {b.date}</div>
                  {b.addedBy === "gp" && <div className="qc-referral">📨 GP Referral</div>}
                </div>
                <div className="qc-right">
                  <span className="qc-status" style={STATUS_STYLE[b.status]}>{b.status}</span>
                  <div className="qc-btns">
                    {pt && <button className="btn-open" onClick={() => onOpenPatient(pt)}>Open File →</button>}
                    {b.status === "Pending" && <button className="btn-seen" onClick={() => markSeen(b.id)}>Mark Seen</button>}
                    {b.status === "Seen" && <button className="btn-followup" onClick={() => setShowFollowUp(b)}>Book Follow-up</button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
