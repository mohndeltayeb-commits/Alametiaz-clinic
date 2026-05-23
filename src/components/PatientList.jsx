import { useState } from "react";

const STATUS_STYLE = {
  "New":       { bg: "#e3f2fd", color: "#1565c0" },
  "Follow-up": { bg: "#fff3e0", color: "#e65100" },
  "Discharged":{ bg: "#e8f5e9", color: "#2e7d32" },
};

export default function PatientList({ patients, role, onSelectPatient }) {
  const [filter, setFilter] = useState("all");
  const now = new Date();

  const filtered = patients.filter(p => {
    if (filter === "all") return true;
    if (!p.lastVisitDate) return false;
    const d = new Date(p.lastVisitDate);
    if (filter === "today") return d.toDateString() === now.toDateString();
    if (filter === "week") { const w = new Date(now); w.setDate(now.getDate()-7); return d >= w; }
    if (filter === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return true;
  });

  return (
    <div className="pt-list-page">
      <div className="pt-list-header">
        <h2>{filter === "today" ? "Today" : filter === "week" ? "This Week" : filter === "month" ? "This Month" : "All Patients"}</h2>
        <div className="filter-tabs">
          {["today","week","month","all"].map(f => (
            <button key={f} className={`ftab ${filter===f?"active":""}`} onClick={() => setFilter(f)}>
              {f === "today" ? "Today" : f === "week" ? "Week" : f === "month" ? "Month" : "All"}
            </button>
          ))}
        </div>
      </div>
      {patients.length === 0 ? (
        <div className="empty"><div className="empty-icon">🏥</div><h3>No patients yet</h3>{role==="gp"&&<p>Click "+ New Patient" to register.</p>}</div>
      ) : filtered.length === 0 ? (
        <div className="empty"><div className="empty-icon">📅</div><h3>No patients for this period</h3><button className="ftab" style={{marginTop:12}} onClick={()=>setFilter("all")}>View All</button></div>
      ) : (
        <div className="pt-grid">
          {filtered.map(p => (
            <div key={p.id} className="pt-card" onClick={() => onSelectPatient(p)}>
              <div className="pt-card-top">
                <div className="pt-avatar">{p.name?.charAt(0)?.toUpperCase()}</div>
                <div className="pt-info">
                  <div className="pt-name">{p.name}</div>
                  <div className="pt-meta">
                    <span className="pt-mrn">#{p.fileNumber}</span>
                    <span>{p.age} yrs</span>
                    <span>{p.gender === "Female" ? "♀" : "♂"} {p.gender}</span>
                  </div>
                </div>
                {p.status && <span className="pt-status" style={STATUS_STYLE[p.status]}>{p.status}</span>}
              </div>
              {p.allergies && <div className="pt-allergy">⚠️ {p.allergies}</div>}
              {p.diagnoses?.length > 0 && (
                <div className="pt-diags">{p.diagnoses.slice(0,2).map((d,i) => <span key={i} className="diag-tag">{d.code} — {d.description}</span>)}</div>
              )}
              <div className="pt-card-foot">
                <span>{p.visitCount||0} visit{p.visitCount!==1?"s":""}</span>
                <span className="pt-arrow">→</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
