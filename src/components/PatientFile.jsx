import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { useAppCtx } from "../App";
import Visits from "./Visits";
import Medications from "./Medications";
import Labs from "./Labs";
import Imaging from "./Imaging";
import Procedures from "./Procedures";

export default function PatientFile({ patient }) {
  const { user } = useAppCtx();
  const [tab, setTab] = useState("visits");
  const [visits, setVisits] = useState([]);
  const [medications, setMedications] = useState([]);

  useEffect(() => {
    const u1 = onSnapshot(query(collection(db,"patients",patient.id,"visits"),orderBy("visitDate","desc")), s=>setVisits(s.docs.map(d=>({id:d.id,...d.data()}))));
    const u2 = onSnapshot(query(collection(db,"patients",patient.id,"medications"),orderBy("startDate","desc")), s=>setMedications(s.docs.map(d=>({id:d.id,...d.data()}))));
    return ()=>{u1();u2();};
  }, [patient.id]);

  const activeMeds = medications.filter(m=>m.status==="Active");
  const TABS = [{k:"visits",l:"Visits",i:"🗓"},{k:"medications",l:"Medications",i:"💊"},{k:"labs",l:"Labs",i:"🧪"},{k:"imaging",l:"Imaging",i:"🖥"},{k:"procedures",l:"Procedures",i:"🔭"}];

  return (
    <div className="pf">
      {/* Header */}
      <div className="pf-hdr card">
        <div className="pf-avatar">{patient.name?.charAt(0)?.toUpperCase()}</div>
        <div className="pf-info">
          <h2 className="pf-name">{patient.name}</h2>
          <div className="pf-meta">
            <span className="pt-mrn">#{patient.fileNumber}</span>
            <span>{patient.age} yrs · {patient.gender}</span>
            {patient.phone&&<span>📞 {patient.phone}</span>}
          </div>
          {patient.allergies&&<div className="allergy-tag">⚠️ {patient.allergies}</div>}
          {patient.diagnoses?.length>0&&<div className="diag-row">{patient.diagnoses.map((d,i)=><span key={i} className="diag-chip sm">{d.code} — {d.desc||d.description}</span>)}</div>}
          {activeMeds.length>0&&<div className="meds-row"><span className="meds-label">💊 Active:</span>{activeMeds.map((m,i)=><span key={i} className="med-chip">{m.drugName} {m.dose}</span>)}</div>}
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(t=>(
          <button key={t.k} className={`tab ${tab===t.k?"active":""}`} onClick={()=>setTab(t.k)}>{t.i} {t.l}</button>
        ))}
      </div>

      <div className="tab-body card">
        {tab==="visits"     && <Visits patientId={patient.id} patient={patient} visits={visits} activeMeds={activeMeds}/>}
        {tab==="medications"&& <Medications patientId={patient.id} medications={medications}/>}
        {tab==="labs"       && <Labs patientId={patient.id}/>}
        {tab==="imaging"    && <Imaging patientId={patient.id}/>}
        {tab==="procedures" && <Procedures patientId={patient.id}/>}
      </div>
    </div>
  );
}
