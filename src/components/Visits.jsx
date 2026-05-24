import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, doc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { useAppCtx } from "../App";
import OutputDoc from "./OutputDoc";

const LABS_LIST = ["CBC","PT/APTT","LFT","Renal Profile","HbA1c","TSH/Free T4","Urine Analysis","Lipid Profile","Fasting Glucose","Ferritin","Vitamin B12","Vitamin D","CRP/ESR","H. pylori Antigen","AFP","CEA","CA 19-9","ANA"];

export default function Visits({ patientId, patient, visits, activeMeds }) {
  const { user } = useAppCtx();
  const canWrite = user.role !== "lab";
  const [showForm, setShowForm] = useState(false);
  const [done, setDone] = useState(false);
  const [showOut, setShowOut] = useState(null);
  const [exp, setExp] = useState(null);

  // Form fields
  const [complaint, setComplaint] = useState("");
  const [history, setHistory] = useState("");
  const [bp,setBp]=useState(""); const [hr,setHr]=useState(""); const [temp,setTemp]=useState(""); const [wt,setWt]=useState(""); const [spo2,setSpo2]=useState("");
  const [videoLink, setVideoLink] = useState("");
  const [notes, setNotes] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [prescription, setPrescription] = useState("");
  const [plan, setPlan] = useState("");
  const [selLabs, setSelLabs] = useState([]);
  const [otherLabs, setOtherLabs] = useState("");
  const [followUp, setFollowUp] = useState("");

  const toggleLab = l => setSelLabs(p=>p.includes(l)?p.filter(x=>x!==l):[...p,l]);

  const reset = () => { setComplaint("");setHistory("");setBp("");setHr("");setTemp("");setWt("");setSpo2("");setVideoLink("");setNotes("");setDiagnosis("");setPrescription("");setPlan("");setSelLabs([]);setOtherLabs("");setFollowUp("");setDone(false); };

  const save = () => {
    const visitDate = new Date().toISOString().split("T")[0];
    const data = {
      type: user.role,
      authorLabel: user.label,
      visitDate, videoLink,
      complaint, history,
      vitals:{bp,hr,temp,weight:wt,spo2},
      notes, diagnosis, prescription,
      managementPlan:plan,
      labsRequested:selLabs, otherLabs, followUp,
      createdAt:serverTimestamp()
    };
    addDoc(collection(db,"patients",patientId,"visits"),data).catch(console.error);
    updateDoc(doc(db,"patients",patientId),{visitCount:increment(1),lastVisitDate:visitDate}).catch(console.error);
    setDone(true);
    setTimeout(()=>{setShowForm(false);reset();},1200);
  };

  const latestVisit = visits[0];

  return (
    <div>
      {showOut && <OutputDoc visit={showOut} patient={patient} onClose={()=>setShowOut(null)}/>}

      {canWrite && !showForm && (
        <button className="btn primary" style={{marginBottom:16}} onClick={()=>setShowForm(true)}>+ New Visit Entry</button>
      )}

      {showForm && (
        <div className="visit-form">
          {done ? <div className="save-success"><div style={{fontSize:36}}>✅</div><h3>Visit saved!</h3></div> : (
            <>
              <div className="vf-hdr">
                <h3>New Visit — {user.label}</h3>
                <span className="vf-date">📅 {new Date().toLocaleDateString("en-GB")}</span>
              </div>

              {activeMeds.length>0&&(
                <div className="meds-banner">
                  <span>💊 Active:</span>
                  {activeMeds.map((m,i)=><span key={i} className="med-chip">{m.drugName} {m.dose}</span>)}
                </div>
              )}

              {/* Video */}
              {user.role!=="lab"&&(
                <>
                  <div className="section-lbl">Video Consultation</div>
                  <div className="video-row">
                    <input value={videoLink} onChange={e=>setVideoLink(e.target.value)} placeholder="Video consultation link..." className="video-inp"/>
                    <button className="btn outline" onClick={()=>window.open("https://meet.new","_blank")}>🎥 Start Meeting</button>
                    {videoLink&&<a href={videoLink} target="_blank" rel="noreferrer" className="btn primary sm">Join</a>}
                  </div>
                </>
              )}

              {/* Clinical */}
              <div className="field"><label>Chief Complaint</label><input value={complaint} onChange={e=>setComplaint(e.target.value)} placeholder="Main complaint..."/></div>
              <div className="field"><label>History</label><textarea value={history} onChange={e=>setHistory(e.target.value)} rows={3} placeholder="History, background..."/></div>

              {/* Vitals */}
              <div className="section-lbl">Vitals</div>
              <div className="vitals-grid">
                {[["BP",bp,setBp,"120/80"],["HR",hr,setHr,"bpm"],["Temp",temp,setTemp,"°C"],["Weight",wt,setWt,"kg"],["SpO2",spo2,setSpo2,"%"]].map(([l,v,s,ph])=>(
                  <div key={l} className="field"><label>{l}</label><input value={v} onChange={e=>s(e.target.value)} placeholder={ph}/></div>
                ))}
              </div>

              {/* Clinical notes */}
              <div className="field"><label>Clinical Notes / Impression</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={4} placeholder="Impression, findings..."/></div>
              <div className="field"><label>Diagnosis</label><textarea value={diagnosis} onChange={e=>setDiagnosis(e.target.value)} rows={2} placeholder="Diagnosis..."/></div>

              {/* Prescription */}
              <div className="section-lbl">Prescription</div>
              <div className="field"><textarea value={prescription} onChange={e=>setPrescription(e.target.value)} rows={5} placeholder={"Prednisolone 5mg — 6 tablets daily for 2 weeks\nAzathioprine 50mg — 1 tablet daily"}/></div>

              {/* Plan */}
              <div className="section-lbl">Management Plan</div>
              <div className="field"><textarea value={plan} onChange={e=>setPlan(e.target.value)} rows={3} placeholder="Management plan..."/></div>

              {/* Labs */}
              <div className="section-lbl">Lab Requests</div>
              <div className="lab-checks">{LABS_LIST.map(l=><label key={l} className={`lc ${selLabs.includes(l)?"checked":""}`}><input type="checkbox" checked={selLabs.includes(l)} onChange={()=>toggleLab(l)}/>{l}</label>)}</div>
              <div className="field"><label>Other Labs</label><input value={otherLabs} onChange={e=>setOtherLabs(e.target.value)} placeholder="Other tests..."/></div>
              <div className="field"><label>Follow-up</label><input value={followUp} onChange={e=>setFollowUp(e.target.value)} placeholder="e.g. 2 weeks with CBC and LFT"/></div>

              <div className="form-actions">
                <button className="btn outline" onClick={()=>{setShowForm(false);reset();}}>Cancel</button>
                <button className="btn primary" onClick={save}>Save Visit</button>
              </div>
            </>
          )}
        </div>
      )}

      {visits.length===0&&!showForm ? <div className="empty"><div style={{fontSize:36}}>🗓</div><h3>No visits yet</h3></div> : (
        <div className="visit-list">
          {visits.map(v=>(
            <div key={v.id} className="visit-card">
              <div className="vc-hdr" onClick={()=>setExp(exp===v.id?null:v.id)}>
                <div className="vc-left">
                  <span className="vc-badge" style={{background:v.type==="gastro"?"#1a6b3a":v.type==="lab"?"#7b3f00":"#0f4c81"}}>
                    {v.authorLabel||v.type}
                  </span>
                  <span className="vc-date">📅 {v.visitDate}</span>
                  <span className="vc-title">{v.complaint||v.diagnosis||"Visit recorded"}</span>
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  {(v.prescription||v.managementPlan||v.labsRequested?.length>0)&&(
                    <button className="btn primary sm" onClick={e=>{e.stopPropagation();setShowOut(v);}}>📄 Document</button>
                  )}
                  <span>{exp===v.id?"▲":"▼"}</span>
                </div>
              </div>
              {exp===v.id&&(
                <div className="vc-body">
                  {v.history&&<div className="vc-field"><div className="vc-lbl">History</div><div>{v.history}</div></div>}
                  {Object.values(v.vitals||{}).some(Boolean)&&(
                    <div className="vc-field"><div className="vc-lbl">Vitals</div>
                      <div className="chips">{v.vitals?.bp&&<span className="chip blue">BP: {v.vitals.bp}</span>}{v.vitals?.hr&&<span className="chip blue">HR: {v.vitals.hr}</span>}{v.vitals?.temp&&<span className="chip blue">Temp: {v.vitals.temp}</span>}{v.vitals?.weight&&<span className="chip blue">Wt: {v.vitals.weight}</span>}{v.vitals?.spo2&&<span className="chip blue">SpO2: {v.vitals.spo2}</span>}</div>
                    </div>
                  )}
                  {v.notes&&<div className="vc-field"><div className="vc-lbl">Clinical Notes</div><div style={{whiteSpace:"pre-wrap"}}>{v.notes}</div></div>}
                  {v.diagnosis&&<div className="vc-field"><div className="vc-lbl">Diagnosis</div><div className="diag-txt">{v.diagnosis}</div></div>}
                  {v.prescription&&<div className="vc-field"><div className="vc-lbl">Prescription</div><pre className="pre-box">{v.prescription}</pre></div>}
                  {v.managementPlan&&<div className="vc-field"><div className="vc-lbl">Management Plan</div><div style={{whiteSpace:"pre-wrap"}}>{v.managementPlan}</div></div>}
                  {v.labsRequested?.length>0&&<div className="vc-field"><div className="vc-lbl">Labs Requested</div><div className="chips">{v.labsRequested.map(l=><span key={l} className="chip orange">{l}</span>)}</div></div>}
                  {v.followUp&&<div className="vc-field"><div className="vc-lbl">Follow-up</div><div>📅 {v.followUp}</div></div>}
                  {v.videoLink&&<div className="vc-field"><a href={v.videoLink} target="_blank" rel="noreferrer" className="btn primary sm">🎥 Join Meeting</a></div>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
