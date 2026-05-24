import { useState } from "react";
import { useAppCtx } from "../App";
import PatientList from "./PatientList";
import PatientFile from "./PatientFile";
import Schedule from "./Schedule";
import RegisterPatient from "./RegisterPatient";

const ROLE_COLOR = { gp: "#0f4c81", gastro: "#1a6b3a", lab: "#7b3f00" };
const CLINICS = ["All Clinics","GP Clinic","GI Clinic","Lab"];

export default function Dashboard({ onLogout }) {
  const { user, patients } = useAppCtx();
  const rc = ROLE_COLOR[user.role];
  const [view, setView] = useState("schedule"); // schedule | patients | register | file
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState("");
  const [showDrop, setShowDrop] = useState(false);

  const selectedPatient = patients.find(p => p.id === selectedId);

  const openPatient = p => { setSelectedId(p.id); setView("file"); setSearch(""); setShowDrop(false); };
  const goBack = () => { setView("schedule"); setSelectedId(null); };

  const searchResults = search.length > 1
    ? patients.filter(p => p.name?.toLowerCase().includes(search.toLowerCase()) || p.fileNumber?.toLowerCase().includes(search.toLowerCase())).slice(0, 8)
    : [];

  return (
    <div className="shell">
      <header className="hdr" style={{borderBottom:`3px solid ${rc}`}}>
        <div className="hdr-brand">
          <span className="hdr-icon" style={{background:rc}}>🏥</span>
          <div>
            <div className="hdr-clinic">Al Emtiaz Poly Clinic</div>
            <div className="hdr-role" style={{background:rc}}>{user.label}</div>
          </div>
        </div>

        <div className="hdr-search">
          <div className="search-box">
            <span>🔍</span>
            <input value={search} onChange={e=>{setSearch(e.target.value);setShowDrop(true);}} onFocus={()=>setShowDrop(true)} placeholder="Search MRN or name..." />
            {search && <button onClick={()=>{setSearch("");setShowDrop(false);}}>✕</button>}
          </div>
          {showDrop && searchResults.length > 0 && (
            <div className="search-drop">
              {searchResults.map(p => (
                <div key={p.id} className="search-item" onClick={()=>openPatient(p)}>
                  <span className="s-mrn">#{p.fileNumber}</span>
                  <span className="s-name">{p.name}</span>
                  <span className="s-meta">{p.age}y · {p.gender}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <nav className="hdr-nav">
          <button className={`nav-tab ${view==="schedule"?"active":""}`} style={view==="schedule"?{background:rc,color:"white"}:{}} onClick={()=>setView("schedule")}>📅 Schedule</button>
          <button className={`nav-tab ${view==="patients"?"active":""}`} style={view==="patients"?{background:rc,color:"white"}:{}} onClick={()=>setView("patients")}>👥 Patients</button>
          {user.role === "gp" && <button className="btn primary" style={{background:rc}} onClick={()=>setView("register")}>+ New Patient</button>}
          {view==="file" && <button className="btn outline" onClick={goBack}>← Back</button>}
        </nav>
        <button className="btn outline sm" onClick={onLogout}>Sign Out</button>
      </header>

      <main className="body">
        {view === "schedule" && <Schedule onOpenPatient={openPatient} />}
        {view === "patients" && <PatientList onSelectPatient={openPatient} />}
        {view === "register" && user.role === "gp" && <RegisterPatient onSuccess={p=>{openPatient(p);}} onCancel={()=>setView("schedule")} />}
        {view === "file" && selectedPatient && <PatientFile patient={selectedPatient} />}
        {view === "file" && !selectedPatient && <div className="empty"><p>Patient not found</p></div>}
      </main>
    </div>
  );
}
