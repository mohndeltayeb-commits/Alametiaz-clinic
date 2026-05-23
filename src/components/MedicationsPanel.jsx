import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";

export default function MedicationsPanel({ patientId, role, medications, roleColor }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ drugName:"", type:"Maintenance", dose:"", frequency:"", duration:"", startDate: new Date().toISOString().split("T")[0] });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const canEdit = role === "gp" || role === "gastro";
  const clr = roleColor || "#0f4c81";

  const maintenance = medications.filter(m => m.type === "Maintenance");
  const acute = medications.filter(m => m.type === "Acute");

  const save = () => {
    if (!form.drugName.trim()) return;
    // Fire and forget
    addDoc(collection(db, "patients", patientId, "medications"), { ...form, status: "Active", createdAt: serverTimestamp() }).catch(console.error);
    setSaved(true);
    setTimeout(() => { setShowForm(false); setSaved(false); setForm({ drugName:"", type:"Maintenance", dose:"", frequency:"", duration:"", startDate: new Date().toISOString().split("T")[0] }); }, 800);
  };

  const stop = async (id) => {
    await updateDoc(doc(db, "patients", patientId, "medications", id), { status:"Stopped", stoppedDate: new Date().toISOString().split("T")[0] }).catch(console.error);
  };

  const MedCard = ({ m }) => (
    <div className={`med-card ${m.status==="Stopped"?"med-stopped":""}`}>
      <div className="med-name">{m.drugName}</div>
      <div className="med-meta">
        {m.dose&&<span>{m.dose}</span>}
        {m.frequency&&<span>{m.frequency}</span>}
        {m.type==="Acute"&&m.duration&&<span>⏱ {m.duration}</span>}
        {m.startDate&&<span>From: {m.startDate}</span>}
        {m.status==="Stopped"&&<span className="stopped-tag">Stopped {m.stoppedDate}</span>}
      </div>
      {m.status==="Active"&&canEdit&&<button className="stop-btn" onClick={()=>stop(m.id)}>Stop</button>}
    </div>
  );

  return (
    <div className="panel">
      <div className="panel-hdr">
        <h3>Medications</h3>
        {canEdit && <button className="btn-save" style={{background:clr}} onClick={()=>setShowForm(!showForm)}>{showForm?"✕ Cancel":"+ Add Medication"}</button>}
      </div>

      {showForm && (
        <div className="form-card">
          {saved ? <div className="save-success"><div className="success-icon">✅</div><h3>Medication added!</h3></div> : (
            <>
              <div className="form-row">
                <div className="field"><label>Drug Name *</label><input type="text" value={form.drugName} onChange={e=>setForm(p=>({...p,drugName:e.target.value}))} placeholder="e.g. Prednisolone"/></div>
                <div className="field"><label>Type</label><select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}><option>Maintenance</option><option>Acute</option></select></div>
              </div>
              <div className="form-row">
                <div className="field"><label>Dose</label><input type="text" value={form.dose} onChange={e=>setForm(p=>({...p,dose:e.target.value}))} placeholder="5mg"/></div>
                <div className="field"><label>Frequency</label><input type="text" value={form.frequency} onChange={e=>setForm(p=>({...p,frequency:e.target.value}))} placeholder="Once daily"/></div>
                {form.type==="Acute"&&<div className="field"><label>Duration</label><input type="text" value={form.duration} onChange={e=>setForm(p=>({...p,duration:e.target.value}))} placeholder="7 days"/></div>}
                <div className="field"><label>Start Date</label><input type="date" value={form.startDate} onChange={e=>setForm(p=>({...p,startDate:e.target.value}))}/></div>
              </div>
              <div className="form-actions">
                <button className="btn-cancel" onClick={()=>setShowForm(false)}>Cancel</button>
                <button className="btn-save" style={{background:clr}} onClick={save} disabled={saving}>{saving?<><span className="spin"></span> Saving...</>:"Add Medication"}</button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="med-cols">
        <div className="med-col">
          <div className="med-col-hdr maintenance-hdr">🔄 Long-standing (Maintenance) <span className="med-cnt">{maintenance.filter(m=>m.status==="Active").length} active</span></div>
          {maintenance.length===0?<div className="med-empty">None recorded</div>:(
            <>
              {maintenance.filter(m=>m.status==="Active").map(m=><MedCard key={m.id} m={m}/>)}
              {maintenance.filter(m=>m.status==="Stopped").length>0&&(
                <div className="stopped-section"><div className="stopped-lbl">Stopped</div>{maintenance.filter(m=>m.status==="Stopped").map(m=><MedCard key={m.id} m={m}/>)}</div>
              )}
            </>
          )}
        </div>
        <div className="med-col">
          <div className="med-col-hdr acute-hdr">⏱ Acute / Short Course <span className="med-cnt">{acute.filter(m=>m.status==="Active").length} active</span></div>
          {acute.length===0?<div className="med-empty">None recorded</div>:(
            <>
              {acute.filter(m=>m.status==="Active").map(m=><MedCard key={m.id} m={m}/>)}
              {acute.filter(m=>m.status==="Stopped").length>0&&(
                <div className="stopped-section"><div className="stopped-lbl">Completed / Stopped</div>{acute.filter(m=>m.status==="Stopped").map(m=><MedCard key={m.id} m={m}/>)}</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
