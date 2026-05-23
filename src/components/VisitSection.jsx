import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment } from "firebase/firestore";
import OutputDocument from "./OutputDocument";

const LABS = [
  "CBC","PT / APTT","LFT","Renal Profile","HbA1c","TSH / Free T4",
  "Urine Analysis","Lipid Profile","Fasting Blood Glucose","Serum Ferritin",
  "Vitamin B12","Vitamin D","CRP / ESR","Stool Culture","H. pylori Antigen",
  "AFP","CEA","CA 19-9","ANA","Anti-smooth muscle Ab",
];

export default function VisitSection({ patientId, patient, role, visits, activeMeds, roleColor }) {
  const isGastro = role === "gastro";
  const clr = roleColor || (isGastro ? "#1a6b3a" : "#0f4c81");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showOutput, setShowOutput] = useState(null);
  const [expanded, setExpanded] = useState(null);

  const [complaint, setComplaint] = useState("");
  const [history, setHistory] = useState("");
  const [bp, setBp] = useState(""); const [hr, setHr] = useState("");
  const [temp, setTemp] = useState(""); const [weight, setWeight] = useState(""); const [spo2, setSpo2] = useState("");
  const [gpLabs, setGpLabs] = useState([]); const [gpOtherLabs, setGpOtherLabs] = useState("");
  const [videoLink, setVideoLink] = useState("");
  const [notes, setNotes] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [prescription, setPrescription] = useState("");
  const [plan, setPlan] = useState("");
  const [gastroLabs, setGastroLabs] = useState([]); const [gastroOtherLabs, setGastroOtherLabs] = useState("");
  const [followUp, setFollowUp] = useState("");

  const toggleLab = (lab, list, setter) => setter(list.includes(lab) ? list.filter(l=>l!==lab) : [...list, lab]);
  const latestGP = visits.filter(v => v.type === "gp")[0];

  const reset = () => {
    setComplaint(""); setHistory(""); setBp(""); setHr(""); setTemp(""); setWeight(""); setSpo2("");
    setGpLabs([]); setGpOtherLabs(""); setVideoLink("");
    setNotes(""); setDiagnosis(""); setPrescription(""); setPlan("");
    setGastroLabs([]); setGastroOtherLabs(""); setFollowUp("");
    setReconciledMeds({}); setSaved(false);
  };

  const doSave = () => {
    setSaving(true);
    const visitDate = new Date().toISOString().split("T")[0];
    const data = { type: isGastro?"gastro":"gp", visitDate, videoLink, createdAt: serverTimestamp() };
    if (isGastro) {
      Object.assign(data, { notes, diagnosis, prescription, managementPlan:plan, followUp, labsRequested:gastroLabs, otherLabs:gastroOtherLabs });
    } else {
      Object.assign(data, { chiefComplaint:complaint, history, vitals:{bp,hr,temp,weight,spo2}, labsRequested:gpLabs, otherLabs:gpOtherLabs });
    }
    // Fire and forget
    addDoc(collection(db,"patients",patientId,"visits"), data).catch(console.error);
    updateDoc(doc(db,"patients",patientId), { visitCount:increment(1), lastVisitDate:visitDate, status:"Follow-up" }).catch(console.error);
    // Show success immediately
    setSaved(true);
    setSaving(false);
    setTimeout(() => { setShowForm(false); reset(); }, 1000);
  };

  const handleSave = () => {
    doSave();
  };

  return (
    <div className="visit-section">
      {showOutput && <OutputDocument visit={showOutput} patient={patient} onClose={()=>setShowOutput(null)}/>}

      {!showForm && (role==="gp"||role==="gastro") && (
        <button className="btn-save" style={{background:clr,marginBottom:16}} onClick={()=>setShowForm(true)}>
          + New {isGastro?"Gastro":"GP"} Visit
        </button>
      )}

      {showForm && (
        <div className="visit-form" style={{borderColor:clr}}>
          {saved ? (
            <div className="save-success"><div className="success-icon">✅</div><h3>Visit saved!</h3></div>
          ) : (
            <>
              <div className="vf-header">
                <h3 style={{color:clr}}>{isGastro?"🔬 Gastro Assessment":"🩺 GP Visit"}</h3>
                <span className="vf-date">📅 {new Date().toLocaleDateString("en-GB")}</span>
              </div>

              {activeMeds.length>0&&<div className="meds-banner"><span className="mb-label">💊 Active:</span>{activeMeds.map((m,i)=><span key={i} className="mb-chip">{m.drugName} {m.dose}</span>)}</div>}
              {isGastro&&latestGP&&<div className="gp-ref"><div className="gp-ref-title">📋 Latest GP Visit</div><div><strong>Complaint:</strong> {latestGP.chiefComplaint}</div>{latestGP.history&&<div><strong>History:</strong> {latestGP.history}</div>}</div>}

              <div className="section-lbl">Video Consultation</div>
              <div className="video-row">
                <input type="text" value={videoLink} onChange={e=>setVideoLink(e.target.value)} placeholder="Video consultation link..." className="video-input"/>
                <button className="btn-meet" onClick={()=>window.open("https://meet.new","_blank")}>🎥 Start Meeting</button>
                {videoLink&&<a href={videoLink} target="_blank" rel="noreferrer" className="btn-join">Join →</a>}
              </div>

              {!isGastro&&(
                <>
                  <div className="field"><label>Chief Complaint</label><input type="text" value={complaint} onChange={e=>setComplaint(e.target.value)} placeholder="Main complaint..."/></div>
                  <div className="field"><label>History</label><textarea value={history} onChange={e=>setHistory(e.target.value)} placeholder="History, background..." rows={3}/></div>
                  <div className="section-lbl">Vitals</div>
                  <div className="vitals-row">
                    {[["BP",bp,setBp,"120/80"],["HR",hr,setHr,"bpm"],["Temp",temp,setTemp,"°C"],["Weight",weight,setWeight,"kg"],["SpO2",spo2,setSpo2,"%"]].map(([l,v,s,p])=>(
                      <div key={l} className="field"><label>{l}</label><input type="text" value={v} onChange={e=>s(e.target.value)} placeholder={p}/></div>
                    ))}
                  </div>
                  <div className="section-lbl">Lab Requests</div>
                  <div className="lab-checks">{LABS.map(lab=><label key={lab} className={`lc ${gpLabs.includes(lab)?"checked":""}`}><input type="checkbox" checked={gpLabs.includes(lab)} onChange={()=>toggleLab(lab,gpLabs,setGpLabs)}/>{lab}</label>)}</div>
                  <div className="field"><label>Other Labs</label><input type="text" value={gpOtherLabs} onChange={e=>setGpOtherLabs(e.target.value)} placeholder="Other tests..."/></div>
                </>
              )}

              {isGastro&&(
                <>
                  <div className="field"><label>Clinical Notes</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Impression, findings..." rows={4}/></div>
                  <div className="field"><label>Diagnosis</label><textarea value={diagnosis} onChange={e=>setDiagnosis(e.target.value)} placeholder="Diagnosis..." rows={2}/></div>
                  <div className="section-lbl">Prescription</div>
                  <div className="field"><textarea value={prescription} onChange={e=>setPrescription(e.target.value)} placeholder={"Prednisolone 5mg — 6 tablets daily\nAzathioprine 50mg — 1 tablet daily"} rows={6}/></div>
                  <div className="section-lbl">Management Plan</div>
                  <div className="field"><textarea value={plan} onChange={e=>setPlan(e.target.value)} placeholder="Plan visible to GP..." rows={3}/></div>
                  <div className="section-lbl">Lab Requests</div>
                  <div className="lab-checks">{LABS.map(lab=><label key={lab} className={`lc ${gastroLabs.includes(lab)?"checked":""}`}><input type="checkbox" checked={gastroLabs.includes(lab)} onChange={()=>toggleLab(lab,gastroLabs,setGastroLabs)}/>{lab}</label>)}</div>
                  <div className="field"><label>Other Labs</label><input type="text" value={gastroOtherLabs} onChange={e=>setGastroOtherLabs(e.target.value)} placeholder="Other tests..."/></div>
                  <div className="field"><label>Follow-up</label><input type="text" value={followUp} onChange={e=>setFollowUp(e.target.value)} placeholder="e.g. 2 weeks with CBC and LFT"/></div>
                </>
              )}

              <div className="form-actions">
                <button className="btn-cancel" onClick={()=>{setShowForm(false);reset();}}>Cancel</button>
                <button className="btn-save" style={{background:clr}} onClick={handleSave} disabled={saving}>
                  {saving?<><span className="spin"></span> Saving...</>:`Save ${isGastro?"Gastro":"GP"} Visit`}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {visits.length===0&&!showForm?<div className="empty"><div className="empty-icon">🗓</div><h3>No visits yet</h3></div>:(
        <>
          {visits.filter(v=>v.type==="gp").length>0&&(
            <div className="visit-group">
              <h4 className="vg-title">🩺 GP Visits</h4>
              {visits.filter(v=>v.type==="gp").map(v=>(
                <div key={v.id} className="visit-card gp-vc">
                  <div className="vc-header" onClick={()=>setExpanded(expanded===v.id?null:v.id)}>
                    <div className="vc-left"><span className="vc-badge gp-badge">GP</span><span className="vc-date">📅 {v.visitDate}</span><span className="vc-title">{v.chiefComplaint||"Visit recorded"}</span></div>
                    <span>{expanded===v.id?"▲":"▼"}</span>
                  </div>
                  {expanded===v.id&&(
                    <div className="vc-body">
                      {v.history&&<div className="vc-field"><div className="vc-lbl">History</div><div>{v.history}</div></div>}
                      {Object.values(v.vitals||{}).some(Boolean)&&(
                        <div className="vc-field"><div className="vc-lbl">Vitals</div><div className="vital-chips">
                          {v.vitals?.bp&&<span className="vital-chip">BP: {v.vitals.bp}</span>}
                          {v.vitals?.hr&&<span className="vital-chip">HR: {v.vitals.hr}</span>}
                          {v.vitals?.temp&&<span className="vital-chip">Temp: {v.vitals.temp}</span>}
                          {v.vitals?.weight&&<span className="vital-chip">Wt: {v.vitals.weight}</span>}
                          {v.vitals?.spo2&&<span className="vital-chip">SpO2: {v.vitals.spo2}</span>}
                        </div></div>
                      )}
                      {v.labsRequested?.length>0&&<div className="vc-field"><div className="vc-lbl">Labs Requested</div><div className="lab-chips">{v.labsRequested.map(l=><span key={l} className="lab-chip">{l}</span>)}</div></div>}
                      {v.videoLink&&<div className="vc-field"><a href={v.videoLink} target="_blank" rel="noreferrer" className="btn-join">🎥 Join Meeting</a></div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {visits.filter(v=>v.type==="gastro").length>0&&(
            <div className="visit-group">
              <h4 className="vg-title">🔬 Gastroenterologist Entries</h4>
              {visits.filter(v=>v.type==="gastro").map(v=>(
                <div key={v.id} className="visit-card gastro-vc">
                  <div className="vc-header" onClick={()=>setExpanded(expanded===v.id?null:v.id)}>
                    <div className="vc-left"><span className="vc-badge gastro-badge">GASTRO</span><span className="vc-date">📅 {v.visitDate}</span><span className="vc-title">{v.diagnosis||"Assessment recorded"}</span></div>
                    <div style={{display:"flex",gap:8,alignItems:"center"}}>
                      <button className="btn-doc" onClick={e=>{e.stopPropagation();setShowOutput(v);}}>📄 Document</button>
                      <span>{expanded===v.id?"▲":"▼"}</span>
                    </div>
                  </div>
                  {expanded===v.id&&(
                    <div className="vc-body">
                      {v.notes&&<div className="vc-field"><div className="vc-lbl">Clinical Notes</div><div style={{whiteSpace:"pre-wrap"}}>{v.notes}</div></div>}
                      {v.diagnosis&&<div className="vc-field"><div className="vc-lbl">Diagnosis</div><div style={{fontWeight:700,color:"#0f4c81"}}>{v.diagnosis}</div></div>}
                      {v.prescription&&<div className="vc-field"><div className="vc-lbl">Prescription</div><pre className="prescription-pre">{v.prescription}</pre></div>}
                      {v.managementPlan&&<div className="vc-field"><div className="vc-lbl">Management Plan</div><div style={{whiteSpace:"pre-wrap"}}>{v.managementPlan}</div></div>}
                      {v.labsRequested?.length>0&&<div className="vc-field"><div className="vc-lbl">Labs Requested</div><div className="lab-chips">{v.labsRequested.map(l=><span key={l} className="lab-chip orange">{l}</span>)}</div></div>}
                      {v.followUp&&<div className="vc-field"><div className="vc-lbl">Follow-up</div><div>📅 {v.followUp}</div></div>}
                      {v.videoLink&&<div className="vc-field"><a href={v.videoLink} target="_blank" rel="noreferrer" className="btn-join">🎥 Join Meeting</a></div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
