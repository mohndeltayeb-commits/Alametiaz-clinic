import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, addDoc, query, orderBy, doc, updateDoc, increment, onSnapshot, serverTimestamp } from "firebase/firestore";
import VisitSection from "./VisitSection";
import LabsPanel from "./LabsPanel";
import ImagingPanel from "./ImagingPanel";
import ProceduresPanel from "./ProceduresPanel";
import MedicationsPanel from "./MedicationsPanel";

const SC = { "New":["#e3f2fd","#1565c0"], "Follow-up":["#fff3e0","#e65100"], "Discharged":["#e8f5e9","#2e7d32"] };

export default function PatientFile({ patient, role, onBack }) {
  const [tab, setTab] = useState("visits");
  const [visits, setVisits] = useState([]);
  const [meds, setMeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [referMsg, setReferMsg] = useState("");

  const activeMeds = meds.filter(m => m.status === "Active");
  const rc = role==="gastro" ? "#1a6b3a" : role==="lab" ? "#7b3f00" : "#0f4c81";

  useEffect(() => {
    if (!patient?.id) return;
    const u1 = onSnapshot(query(collection(db,"patients",patient.id,"visits"),orderBy("visitDate","desc")),
      s => { setVisits(s.docs.map(d=>({id:d.id,...d.data()}))); setLoading(false); });
    const u2 = onSnapshot(query(collection(db,"patients",patient.id,"medications"),orderBy("startDate","desc")),
      s => setMeds(s.docs.map(d=>({id:d.id,...d.data()}))));
    return () => { u1(); u2(); };
  }, [patient?.id]);

  const onVisitSaved = async () => {
    setShowNew(false);
    try {
      await updateDoc(doc(db,"patients",patient.id), {
        visitCount: increment(1),
        lastVisitDate: new Date().toISOString().split("T")[0],
        status: "Follow-up",
      });
    } catch {}
  };

  const [showReferForm, setShowReferForm] = useState(false);
  const [referDate, setReferDate] = useState("");
  const [referNotes, setReferNotes] = useState("");
  const [referSaving, setReferSaving] = useState(false);

  const handleRefer = async () => {
    if (!referDate) return;
    setReferSaving(true);
    try {
      await addDoc(collection(db,"bookings"), {
        patientId: patient.id,
        patientName: patient.name,
        fileNumber: patient.fileNumber,
        patientAge: patient.age,
        patientGender: patient.gender,
        date: referDate,
        notes: referNotes || "GP referral",
        status: "Pending",
        doctorId: "gastro",
        doctorName: "Dr. Salem Thaniah",
        addedBy: role,
        createdAt: serverTimestamp(),
      });
      setReferMsg(`✅ ${patient.name} booked with Dr. Salem on ${referDate}`);
      setShowReferForm(false);
      setReferDate(""); setReferNotes("");
      setTimeout(() => setReferMsg(""), 5000);
    } catch (err) { console.error(err); }
    setReferSaving(false);
  };

  const tabs = [
    {key:"visits",label:"Visits",icon:"🗓"},
    {key:"medications",label:"Medications",icon:"💊"},
    {key:"labs",label:"Labs",icon:"🧪"},
    {key:"imaging",label:"Imaging",icon:"🖥"},
    {key:"procedures",label:"Procedures",icon:"🔭"},
  ];

  if (!patient) return null;
  const sc = SC[patient.status] || ["#f5f5f5","#666"];

  return (
    <div className="patient-file">
      <div className="patient-file-header">
        <div className="pf-avatar" style={{ background: rc }}>{patient.name?.charAt(0)?.toUpperCase()}</div>
        <div className="pf-info">
          <div className="pf-name-row">
            <h2>{patient.name}</h2>
            {patient.status && <span className="pf-status-badge" style={{ background:sc[0], color:sc[1] }}>{patient.status}</span>}
          </div>
          <div className="pf-meta">
            <span className="pf-mrn">#{patient.fileNumber}</span>
            <span>{patient.age} yrs</span>
            <span className={`gender-tag ${patient.gender?.toLowerCase()}`}>{patient.gender==="Female"?"♀":"♂"} {patient.gender}</span>
            {patient.phone && <span>📞 {patient.phone}</span>}
          </div>
          {patient.allergies && <div className="pf-allergy">⚠️ Allergies: <strong>{patient.allergies}</strong></div>}
          {patient.diagnoses?.length > 0 && (
            <div className="pf-diagnoses">{patient.diagnoses.map((d,i)=><span key={i} className="diag-chip-sm">{d.code} — {d.description}</span>)}</div>
          )}
          {activeMeds.length > 0 && (
            <div className="pf-current-meds">
              <span className="pf-meds-label">💊 Active:</span>
              {activeMeds.map((m,i)=><span key={i} className="pf-med-chip">{m.drugName} {m.dose}</span>)}
            </div>
          )}
        </div>
        <div className="pf-actions">
          {(role==="gp"||role==="lab") && (
            <button className="btn-refer" onClick={() => setShowReferForm(!showReferForm)}>
              📨 Refer to Dr. Salem
            </button>
          )}
          {referMsg && <div className="refer-success-msg">{referMsg}</div>}
        </div>
      </div>

      {/* Referral Booking Form */}
      {showReferForm && (
        <div className="refer-calendar">
          <h4>📨 Book Appointment — Dr. Salem Thaniah</h4>
          <div className="form-row">
            <div className="field">
              <label>Appointment Date <span className="req">*</span></label>
              <input type="date" value={referDate} onChange={e=>setReferDate(e.target.value)} min={new Date().toISOString().split("T")[0]}/>
            </div>
            <div className="field">
              <label>Reason / Notes</label>
              <input type="text" value={referNotes} onChange={e=>setReferNotes(e.target.value)} placeholder="Reason for referral..."/>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn-cancel" onClick={()=>setShowReferForm(false)}>Cancel</button>
            <button className="btn-save" style={{background:"#e65100"}} onClick={handleRefer} disabled={referSaving||!referDate}>
              {referSaving?<><span className="spin"></span> Booking...</>:"Confirm Booking"}
            </button>
          </div>
        </div>
      )}

      <div className="file-tabs">
        {tabs.map(t=>(
          <button key={t.key} className={`file-tab ${tab===t.key?"active":""}`}
            style={tab===t.key ? {background:rc,color:"white"} : {}}
            onClick={()=>setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="pf-body">
        {tab==="visits" && (
          <VisitSection
            patientId={patient.id}
            patient={patient}
            role={role}
            visits={visits}
            activeMeds={activeMeds}
            roleColor={rc}
          />
        )}
        {tab==="medications" && <MedicationsPanel patientId={patient.id} role={role} medications={meds} roleColor={rc} />}
        {tab==="labs" && <LabsPanel patientId={patient.id} role={role} />}
        {tab==="imaging" && <ImagingPanel patientId={patient.id} role={role} />}
        {tab==="procedures" && <ProceduresPanel patientId={patient.id} role={role} />}
      </div>
    </div>
  );
}
