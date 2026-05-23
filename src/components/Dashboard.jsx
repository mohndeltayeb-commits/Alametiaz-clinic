import { useState } from "react";
import { useApp } from "../AppContext";
import PatientList from "./PatientList";
import PatientFile from "./PatientFile";
import RegisterPatient from "./RegisterPatient";
import SalemQueue from "./SalemQueue";

const ROLES = {
  gp: { label: "General Practitioner", color: "#0f4c81" },
  gastro: { label: "Dr. Salem Thaniah — Consultant Gastroenterologist", color: "#1a6b3a" },
  lab: { label: "Lab Technician", color: "#7b3f00" },
};

export default function Dashboard({ user, role, onLogout }) {
  const { patients, bookings, loading } = useApp();
  const [view, setView] = useState("main");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showDrop, setShowDrop] = useState(false);
  const rc = ROLES[role];

  const searched = patients.filter(p => {
    const q = search.toLowerCase();
    return p.name?.toLowerCase().includes(q) || p.fileNumber?.toLowerCase().includes(q);
  });

  const openPatient = (p) => { setSelectedPatient(p); setView("file"); setSearch(""); setShowDrop(false); };
  const goBack = () => { setSelectedPatient(null); setView("main"); };

  const displayPatients = filter === "all" ? patients : patients.filter(p => {
    const now = new Date();
    if (!p.lastVisitDate) return false;
    const d = new Date(p.lastVisitDate);
    if (filter === "today") return d.toDateString() === now.toDateString();
    if (filter === "week") { const w = new Date(now); w.setDate(now.getDate()-7); return d >= w; }
    if (filter === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return true;
  });

  const statusColor = { "New": ["#e3f2fd","#1565c0"], "Follow-up": ["#fff3e0","#e65100"], "Discharged": ["#e8f5e9","#2e7d32"] };

  return (
    <div className="app-shell">
      <header className="app-header" style={{ borderBottom: `3px solid ${rc.color}` }}>
        <div className="header-left">
          <div className="app-logo" style={{ background: rc.color }}>
            <svg width="26" height="26" viewBox="0 0 48 48" fill="none">
              <path d="M24 10L24 38M10 24L38 24" stroke="white" strokeWidth="5" strokeLinecap="round"/>
              <circle cx="24" cy="24" r="10" stroke="white" strokeWidth="2.5" fill="none"/>
            </svg>
          </div>
          <div>
            <div className="app-clinic-name">Al Emtiaz Poly Clinic</div>
            <div className="app-role-tag" style={{ background: rc.color }}>{rc.label}</div>
          </div>
        </div>

        <div className="global-search-wrap">
          <div className="global-search-box">
            <span className="gs-icon">🔍</span>
            <input type="text" value={search} onChange={e => { setSearch(e.target.value); setShowDrop(e.target.value.length > 0); }}
              placeholder="Search MRN or patient name..." className="gs-input" />
            {search && <button className="gs-clear" onClick={() => { setSearch(""); setShowDrop(false); }}>✕</button>}
          </div>
          {showDrop && (
            <div className="gs-dropdown">
              {searched.length === 0 ? <div className="gs-no-results">No patients found</div> :
                searched.slice(0, 8).map(p => (
                  <div key={p.id} className="gs-item" onClick={() => openPatient(p)}>
                    <span className="gs-mrn">#{p.fileNumber}</span>
                    <span className="gs-name">{p.name}</span>
                    <span className="gs-meta">{p.age}y · {p.gender}</span>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="header-right">
          {view !== "main" && <button className="hdr-btn" onClick={goBack}>← Back</button>}
          {role === "gp" && view === "main" && (
            <button className="hdr-btn primary" style={{ background: rc.color }} onClick={() => setView("register")}>+ New Patient</button>
          )}
          <button className="hdr-btn logout" onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      <div className="app-body">
        {view === "register" && <RegisterPatient onSuccess={p => openPatient(p)} onCancel={() => setView("main")} />}
        {view === "file" && selectedPatient && <PatientFile patient={selectedPatient} role={role} onBack={goBack} />}
        {view === "main" && role === "gastro" && <SalemQueue onOpenPatient={openPatient} patients={patients} bookings={bookings} />}
        {view === "main" && role !== "gastro" && (
          <div className="schedule-view">
            <div className="schedule-header">
              <h2 className="schedule-title">
                {filter === "today" ? "Today's Patients" : filter === "week" ? "This Week" : filter === "month" ? "This Month" : "All Patients"}
              </h2>
              <div className="schedule-filters">
                {["today","week","month","all"].map(f => (
                  <button key={f} className={`sf-btn ${filter===f?"active":""}`}
                    style={filter===f ? { background: rc.color, borderColor: rc.color, color: "white" } : {}}
                    onClick={() => setFilter(f)}>
                    {f==="today"?"Today":f==="week"?"Week":f==="month"?"Month":"All"}
                  </button>
                ))}
              </div>
            </div>
            {loading ? (
              <div className="schedule-loading"><div className="loader-ring"></div><p>Loading patients...</p></div>
            ) : patients.length === 0 ? (
              <div className="schedule-empty">
                <div className="empty-icon">🏥</div>
                <h3>No patients yet</h3>
                {role === "gp" && <p>Click "+ New Patient" to register.</p>}
              </div>
            ) : displayPatients.length === 0 ? (
              <div className="schedule-empty">
                <div className="empty-icon">📅</div>
                <h3>No patients for this period</h3>
                <button className="sf-btn" onClick={() => setFilter("all")} style={{ marginTop: 12 }}>View All</button>
              </div>
            ) : (
              <div className="patient-cards-grid">
                {displayPatients.map((p, i) => {
                  const sc = statusColor[p.status] || ["#f5f5f5","#666"];
                  return (
                    <div key={p.id} className="patient-big-card" onClick={() => openPatient(p)} style={{ animationDelay: `${i*0.04}s` }}>
                      <div className="pbc-top">
                        <div className="pbc-avatar" style={{ background: rc.color }}>{p.name?.charAt(0)?.toUpperCase()}</div>
                        <div className="pbc-info">
                          <div className="pbc-name">{p.name}</div>
                          <div className="pbc-meta">
                            <span className="pbc-mrn">#{p.fileNumber}</span>
                            <span>·</span><span>{p.age} yrs</span><span>·</span>
                            <span className={`pbc-gender ${p.gender?.toLowerCase()}`}>{p.gender==="Female"?"♀":"♂"} {p.gender}</span>
                          </div>
                        </div>
                        {p.status && <span className="pbc-status" style={{ background: sc[0], color: sc[1] }}>{p.status}</span>}
                      </div>
                      {p.allergies && <div className="pbc-allergy">⚠️ {p.allergies}</div>}
                      {p.diagnoses?.length > 0 && (
                        <div className="pbc-diagnoses">
                          {p.diagnoses.slice(0,2).map((d,i) => <span key={i} className="pbc-diag-chip">{d.code} — {d.description}</span>)}
                        </div>
                      )}
                      <div className="pbc-footer">
                        <span>{p.visitCount||0} visit{p.visitCount!==1?"s":""}</span>
                        {p.lastVisitDate && <span>Last: {p.lastVisitDate}</span>}
                        <span className="pbc-arrow">→</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
