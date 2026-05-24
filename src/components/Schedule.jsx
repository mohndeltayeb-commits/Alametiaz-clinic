import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { useAppCtx } from "../App";

const CLINICS = ["GP Clinic", "GI Clinic", "Lab"];
const TIMES = ["08:00","08:30","09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30","13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30"];
const CLINIC_COLORS = { "GP Clinic": "#0f4c81", "GI Clinic": "#1a6b3a", "Lab": "#7b3f00" };
const ROLE_DEFAULT = { gp: "GP Clinic", gastro: "GI Clinic", lab: "Lab" };

export default function Schedule({ onOpenPatient }) {
  const { user, patients, bookings } = useAppCtx();
  const [filterClinic, setFilterClinic] = useState(ROLE_DEFAULT[user.role] || "GP Clinic");
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split("T")[0]);
  const [filterPeriod, setFilterPeriod] = useState("day");
  const [showBook, setShowBook] = useState(false);
  const [bPatientSearch, setBPatientSearch] = useState("");
  const [bPatientFound, setBPatientFound] = useState(null);
  const [bClinic, setBClinic] = useState(ROLE_DEFAULT[user.role] || "GP Clinic");
  const [bDate, setBDate] = useState(new Date().toISOString().split("T")[0]);
  const [bTime, setBTime] = useState("09:00");
  const [bNotes, setBNotes] = useState("");
  const [bookSaved, setBookSaved] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editNotes, setEditNotes] = useState("");

  const searchPatient = () => {
    const q = bPatientSearch.toLowerCase();
    const found = patients.find(p => p.fileNumber?.toLowerCase() === q || p.name?.toLowerCase().includes(q));
    setBPatientFound(found || "notfound");
  };

  const saveBooking = () => {
    if (!bPatientFound || bPatientFound === "notfound" || !bDate) return;
    addDoc(collection(db, "bookings"), {
      patientId: bPatientFound.id,
      patientName: bPatientFound.name,
      fileNumber: bPatientFound.fileNumber,
      patientAge: bPatientFound.age,
      patientGender: bPatientFound.gender,
      clinic: bClinic,
      date: bDate,
      time: bTime,
      datetime: `${bDate}T${bTime}`,
      notes: bNotes,
      bookedBy: user.role,
      createdAt: serverTimestamp(),
    }).catch(console.error);
    setBookSaved(true);
    setTimeout(() => { setShowBook(false); setBookSaved(false); setBPatientSearch(""); setBPatientFound(null); setBNotes(""); }, 1200);
  };

  const saveEditNotes = (id) => {
    updateDoc(doc(db, "bookings", id), { notes: editNotes }).catch(console.error);
    setEditId(null);
  };

  // Filter bookings
  const now = new Date();
  const filtered = bookings.filter(b => {
    if (filterClinic !== "All Clinics" && b.clinic !== filterClinic) return false;
    if (!b.date) return false;
    const bd = new Date(b.date);
    if (filterPeriod === "day") return b.date === filterDate;
    if (filterPeriod === "week") { const w = new Date(filterDate); w.setDate(w.getDate()+6); return b.date >= filterDate && b.date <= w.toISOString().split("T")[0]; }
    if (filterPeriod === "month") return b.date.startsWith(filterDate.slice(0,7));
    return true;
  });

  return (
    <div className="schedule-page">
      {/* Book Modal */}
      {showBook && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-hdr"><h3>📅 Book Appointment</h3><button className="x-btn" onClick={()=>setShowBook(false)}>✕</button></div>
            {bookSaved ? (
              <div className="save-success"><div style={{fontSize:40}}>✅</div><h3>Appointment booked!</h3></div>
            ) : (
              <>
                <div className="field">
                  <label>Search Patient (MRN or Name)</label>
                  <div style={{display:"flex",gap:8}}>
                    <input value={bPatientSearch} onChange={e=>setBPatientSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&searchPatient()} placeholder="MRN or name..." style={{flex:1}}/>
                    <button className="btn primary" onClick={searchPatient}>Search</button>
                  </div>
                  {bPatientFound==="notfound" && <div className="err-box" style={{marginTop:6}}>No patient found</div>}
                  {bPatientFound && bPatientFound!=="notfound" && (
                    <div className="found-pt">✓ {bPatientFound.name} · #{bPatientFound.fileNumber} · {bPatientFound.age}y · {bPatientFound.gender}</div>
                  )}
                </div>
                <div className="field">
                  <label>Clinic</label>
                  <div className="clinic-btns">
                    {CLINICS.map(c => <button key={c} className={`clinic-btn ${bClinic===c?"active":""}`} style={bClinic===c?{background:CLINIC_COLORS[c],color:"white",borderColor:CLINIC_COLORS[c]}:{}} onClick={()=>setBClinic(c)}>{c}</button>)}
                  </div>
                </div>
                <div className="form-row">
                  <div className="field"><label>Date</label><input type="date" value={bDate} onChange={e=>setBDate(e.target.value)} min={new Date().toISOString().split("T")[0]}/></div>
                  <div className="field"><label>Time</label><select value={bTime} onChange={e=>setBTime(e.target.value)}>{TIMES.map(t=><option key={t}>{t}</option>)}</select></div>
                </div>
                <div className="field"><label>Notes (optional)</label><input value={bNotes} onChange={e=>setBNotes(e.target.value)} placeholder="Reason or notes..."/></div>
                <div className="form-actions">
                  <button className="btn outline" onClick={()=>setShowBook(false)}>Cancel</button>
                  <button className="btn primary" style={{background:CLINIC_COLORS[bClinic]}} onClick={saveBooking} disabled={!bPatientFound||bPatientFound==="notfound"||!bDate}>Confirm Booking</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="schedule-hdr">
        <h2>Schedule</h2>
        <button className="btn primary" onClick={()=>setShowBook(true)}>+ Book Appointment</button>
      </div>

      {/* Filters */}
      <div className="schedule-filters">
        <div className="filter-group">
          {["All Clinics",...CLINICS].map(c=>(
            <button key={c} className={`ftab ${filterClinic===c?"active":""}`} style={filterClinic===c&&c!=="All Clinics"?{background:CLINIC_COLORS[c],color:"white",borderColor:CLINIC_COLORS[c]}:filterClinic===c?{background:"#1a2332",color:"white"}:{}} onClick={()=>setFilterClinic(c)}>{c}</button>
          ))}
        </div>
        <div className="filter-group">
          {["day","week","month"].map(p=>(
            <button key={p} className={`ftab ${filterPeriod===p?"active":""}`} onClick={()=>setFilterPeriod(p)}>{p==="day"?"Day":p==="week"?"Week":"Month"}</button>
          ))}
          <input type="date" value={filterDate} onChange={e=>setFilterDate(e.target.value)} className="date-pick"/>
        </div>
      </div>

      {/* Bookings */}
      {filtered.length === 0 ? (
        <div className="empty"><div style={{fontSize:48}}>📅</div><h3>No appointments</h3><p>Book an appointment to get started.</p></div>
      ) : (
        <div className="booking-list">
          {filtered.sort((a,b)=>a.datetime?.localeCompare(b.datetime)).map(b=>{
            const pt = patients.find(p=>p.id===b.patientId);
            const cc = CLINIC_COLORS[b.clinic]||"#0f4c81";
            return (
              <div key={b.id} className="booking-card" style={{borderLeftColor:cc}}>
                <div className="bc-time">{b.time}</div>
                <div className="bc-info">
                  <div className="bc-name">{b.patientName}</div>
                  <div className="bc-meta">#{b.fileNumber} · {b.patientAge}y · {b.patientGender}</div>
                  <div className="bc-clinic" style={{color:cc}}>{b.clinic}</div>
                  {editId===b.id ? (
                    <div style={{display:"flex",gap:6,marginTop:6}}>
                      <input value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Add notes..." style={{flex:1,fontSize:12,padding:"4px 8px",border:"1px solid #dde3ea",borderRadius:6}}/>
                      <button className="btn primary sm" onClick={()=>saveEditNotes(b.id)}>Save</button>
                      <button className="btn outline sm" onClick={()=>setEditId(null)}>✕</button>
                    </div>
                  ) : (
                    <div className="bc-notes" onClick={()=>{setEditId(b.id);setEditNotes(b.notes||"");}}>
                      {b.notes ? b.notes : <span className="bc-notes-ph">+ Add notes</span>}
                    </div>
                  )}
                </div>
                {pt && <button className="btn outline sm" onClick={()=>onOpenPatient(pt)}>Open File →</button>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
