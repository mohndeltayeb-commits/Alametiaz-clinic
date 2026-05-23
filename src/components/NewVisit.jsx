import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";

const LABS = ["CBC","PT / APTT","LFT","Renal Profile","HbA1c","TSH / Free T4","Urine Analysis",
  "Lipid Profile","Fasting Blood Glucose","Serum Ferritin","Vitamin B12","Vitamin D",
  "CRP / ESR","Stool Culture","H. pylori Antigen","AFP","CEA","CA 19-9","ANA","Anti-smooth muscle Ab"];

export default function NewVisit({ patientId, patient, role, visits, activeMeds, onSuccess, onCancel }) {
  const isGastro = role === "gastro";
  const rc = isGastro ? "#1a6b3a" : "#0f4c81";

  const [cc, setCc] = useState("");
  const [hx, setHx] = useState("");
  const [bp,setBp]=useState(""); const [hr,setHr]=useState(""); const [temp,setTemp]=useState(""); const [wt,setWt]=useState(""); const [spo2,setSpo2]=useState("");
  const [vlink, setVlink] = useState("");
  const [gpLabs, setGpLabs] = useState([]);
  const [gpOther, setGpOther] = useState("");
  const [notes, setNotes] = useState("");
  const [diag, setDiag] = useState("");
  const [rx, setRx] = useState("");
  const [plan, setPlan] = useState("");
  const [gastroLabs, setGastroLabs] = useState([]);
  const [otherLab, setOtherLab] = useState("");
  const [fu, setFu] = useState("");
  const [saving, setSaving] = useState(false);
  const [showReconcile, setShowReconcile] = useState(false);
  const [reconc, setReconc] = useState({});

  const latestGP = visits?.filter(v=>v.type==="gp")[0];
  const togLab = (lab, setter) => setter(p => p.includes(lab) ? p.filter(l=>l!==lab) : [...p,lab]);

  const submit = () => {
    if (!isGastro && activeMeds?.length > 0) { setShowReconcile(true); return; }
    doSave();
  };

  const doSave = async () => {
    setSaving(true);
    try {
      const vd = new Date().toISOString().split("T")[0];
      const data = { type: isGastro?"gastro":"gp", visitDate: vd, videoLink: vlink, createdAt: serverTimestamp() };
      if (!isGastro) {
        Object.assign(data, { chiefComplaint:cc, history:hx, vitals:{bp,hr,temp,weight:wt,spo2}, labsRequested:gpLabs, otherLabs:gpOther });
      } else {
        Object.assign(data, { freeText:notes, diagnosis:diag, prescription:rx, managementPlan:plan, labsRequested:gastroLabs, otherLabs:otherLab, followUp:fu });
      }
      await addDoc(collection(db,"patients",patientId,"visits"), data);
      // Handle stopped meds
      for (const [id, action] of Object.entries(reconc)) {
        if (action==="stop") {
          await updateDoc(doc(db,"patients",patientId,"medications",id), { status:"Stopped", stoppedDate:new Date().toISOString().split("T")[0] });
        }
      }
      onSuccess();
    } catch (err) { console.error(err); setSaving(false); }
  };

  return (
    <div className="visit-form-card" style={{ borderColor:rc }}>
      {showReconcile && (
        <div className="reconcile-overlay">
          <div className="reconcile-modal">
            <h3>💊 Medication Reconciliation</h3>
            <p>Review current medications before submitting:</p>
            <div className="reconcile-list">
              {activeMeds.map(m => (
                <div key={m.id} className="reconcile-item">
                  <div className="ri-drug"><span className="ri-name">{m.drugName}</span><span className="ri-dose">{m.dose} · {m.frequency}</span></div>
                  <div className="ri-actions">
                    <button className={`ri-btn continue ${reconc[m.id]==="stop"?"":"active"}`} onClick={()=>setReconc(p=>({...p,[m.id]:"continue"}))}>Continue</button>
                    <button className={`ri-btn stop ${reconc[m.id]==="stop"?"active":""}`} onClick={()=>setReconc(p=>({...p,[m.id]:"stop"}))}>Stop</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="form-actions">
              <button className="cancel-btn-lg" onClick={()=>setShowReconcile(false)}>Back</button>
              <button className="submit-btn" style={{background:rc}} onClick={doSave} disabled={saving}>{saving?"Saving...":"Confirm & Submit"}</button>
            </div>
          </div>
        </div>
      )}

      <div className="visit-form-header">
        <h3 style={{color:rc}}>{isGastro?"🔬 Gastroenterologist Assessment":"🩺 GP Visit Entry"}</h3>
        <span className="visit-date-badge">📅 {new Date().toLocaleDateString("en-GB")}</span>
      </div>

      {activeMeds?.length > 0 && (
        <div className="current-meds-banner">
          <div className="cmb-title">💊 Active Medications</div>
          <div className="cmb-meds">{activeMeds.map((m,i)=><span key={i} className="cmb-chip">{m.drugName} {m.dose}</span>)}</div>
        </div>
      )}

      {isGastro && latestGP && (
        <div className="gp-reference-card">
          <div className="ref-title">📋 Latest GP Visit</div>
          <div className="ref-content">
            {latestGP.chiefComplaint && <div><strong>Complaint:</strong> {latestGP.chiefComplaint}</div>}
            {latestGP.history && <div><strong>History:</strong> {latestGP.history}</div>}
          </div>
        </div>
      )}

      <div className="section-title">Video Consultation</div>
      <div className="meet-section">
        <input type="text" value={vlink} onChange={e=>setVlink(e.target.value)} placeholder="Video consultation link..." className="meet-input" />
        <button className="generate-meet-btn" onClick={()=>window.open("https://meet.new","_blank")}>🎥 Start Meeting</button>
        {vlink && <a href={vlink} target="_blank" rel="noreferrer" className="join-meet-btn">Join →</a>}
      </div>

      {!isGastro && <>
        <div className="field-group"><label>Chief Complaint <span className="required">*</span></label><input type="text" value={cc} onChange={e=>setCc(e.target.value)} placeholder="Main presenting complaint" /></div>
        <div className="field-group"><label>History & Summary</label><textarea value={hx} onChange={e=>setHx(e.target.value)} placeholder="History, background..." rows={4}/></div>
        <div className="section-title">Vitals</div>
        <div className="vitals-grid">
          {[["BP",bp,setBp,"120/80"],["HR",hr,setHr,"bpm"],["Temp",temp,setTemp,"°C"],["Weight",wt,setWt,"kg"],["SpO2",spo2,setSpo2,"%"]].map(([l,v,s,p])=>(
            <div key={l} className="field-group"><label>{l}</label><input type="text" value={v} onChange={e=>s(e.target.value)} placeholder={p}/></div>
          ))}
        </div>
        <div className="section-title">Lab Requests</div>
        <div className="lab-checkboxes">{LABS.map(lab=><label key={lab} className={`lab-checkbox-item ${gpLabs.includes(lab)?"checked":""}`}><input type="checkbox" checked={gpLabs.includes(lab)} onChange={()=>togLab(lab,setGpLabs)}/>{lab}</label>)}</div>
        <div className="field-group"><label>Other</label><input type="text" value={gpOther} onChange={e=>setGpOther(e.target.value)} placeholder="Other tests..."/></div>
      </>}

      {isGastro && <>
        <div className="field-group"><label>Clinical Notes / Impression</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Clinical impression, findings..." rows={4}/></div>
        <div className="field-group"><label>Diagnosis</label><textarea value={diag} onChange={e=>setDiag(e.target.value)} placeholder="Working or confirmed diagnosis..." rows={2}/></div>
        <div className="section-title">Prescription</div>
        <div className="field-group"><textarea value={rx} onChange={e=>setRx(e.target.value)} placeholder={"Prednisolone 5mg — 6 tablets daily for 2 weeks\nAzathioprine 50mg — 1 tablet daily"} rows={6} className="prescription-area"/></div>
        <div className="section-title">Management Plan</div>
        <div className="field-group"><textarea value={plan} onChange={e=>setPlan(e.target.value)} placeholder="Plan visible to GP..." rows={3}/></div>
        <div className="section-title">Lab Requests</div>
        <div className="lab-checkboxes">{LABS.map(lab=><label key={lab} className={`lab-checkbox-item ${gastroLabs.includes(lab)?"checked":""}`}><input type="checkbox" checked={gastroLabs.includes(lab)} onChange={()=>togLab(lab,setGastroLabs)}/>{lab}</label>)}</div>
        <div className="field-group"><label>Other</label><input type="text" value={otherLab} onChange={e=>setOtherLab(e.target.value)} placeholder="Other tests..."/></div>
        <div className="field-group"><label>Follow-up</label><input type="text" value={fu} onChange={e=>setFu(e.target.value)} placeholder="e.g. After 2 weeks with CBC and LFT"/></div>
      </>}

      <div className="form-actions">
        <button className="cancel-btn-lg" onClick={onCancel} disabled={saving}>Cancel</button>
        <button className="submit-btn" style={{background:rc}} onClick={submit} disabled={saving}>
          {saving ? "Saving..." : `Save ${isGastro?"Gastro":"GP"} Visit`}
        </button>
      </div>
    </div>
  );
}
