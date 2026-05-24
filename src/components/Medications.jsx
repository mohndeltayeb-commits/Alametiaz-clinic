import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { useAppCtx } from "../App";

export default function Medications({ patientId, medications }) {
  const { user } = useAppCtx();
  const canEdit = user.role !== "lab";
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({drugName:"",type:"Maintenance",dose:"",frequency:"",duration:"",startDate:new Date().toISOString().split("T")[0]});
  const [saved, setSaved] = useState(false);
  const f = (k,v) => setForm(p=>({...p,[k]:v}));

  const save = () => {
    if(!form.drugName.trim()) return;
    addDoc(collection(db,"patients",patientId,"medications"),{...form,status:"Active",createdAt:serverTimestamp()}).catch(console.error);
    setSaved(true);
    setTimeout(()=>{setShowForm(false);setSaved(false);setForm({drugName:"",type:"Maintenance",dose:"",frequency:"",duration:"",startDate:new Date().toISOString().split("T")[0]});},900);
  };

  const stop = id => updateDoc(doc(db,"patients",patientId,"medications",id),{status:"Stopped",stoppedDate:new Date().toISOString().split("T")[0]}).catch(console.error);

  const active = medications.filter(m=>m.status==="Active");
  const stopped = medications.filter(m=>m.status==="Stopped");
  const maintenance = active.filter(m=>m.type==="Maintenance");
  const acute = active.filter(m=>m.type==="Acute");

  const MedCard = ({m}) => (
    <div className="med-card">
      <div className="med-name">{m.drugName}</div>
      <div className="med-meta">
        {m.dose&&<span>{m.dose}</span>}{m.frequency&&<span>{m.frequency}</span>}
        {m.type==="Acute"&&m.duration&&<span>⏱ {m.duration}</span>}
        {m.startDate&&<span>From: {m.startDate}</span>}
      </div>
      {canEdit&&<button className="stop-btn" onClick={()=>stop(m.id)}>Stop</button>}
    </div>
  );

  return (
    <div>
      {canEdit&&<button className="btn primary" style={{marginBottom:16}} onClick={()=>setShowForm(!showForm)}>{showForm?"✕ Cancel":"+ Add Medication"}</button>}
      {showForm&&(
        <div className="form-card">
          {saved?<div className="save-success"><div style={{fontSize:32}}>✅</div><h3>Medication added!</h3></div>:(
            <>
              <div className="form-row">
                <div className="field"><label>Drug Name *</label><input value={form.drugName} onChange={e=>f("drugName",e.target.value)} placeholder="e.g. Prednisolone"/></div>
                <div className="field"><label>Type</label><select value={form.type} onChange={e=>f("type",e.target.value)}><option>Maintenance</option><option>Acute</option></select></div>
              </div>
              <div className="form-row">
                <div className="field"><label>Dose</label><input value={form.dose} onChange={e=>f("dose",e.target.value)} placeholder="5mg"/></div>
                <div className="field"><label>Frequency</label><input value={form.frequency} onChange={e=>f("frequency",e.target.value)} placeholder="Once daily"/></div>
                {form.type==="Acute"&&<div className="field"><label>Duration</label><input value={form.duration} onChange={e=>f("duration",e.target.value)} placeholder="7 days"/></div>}
                <div className="field"><label>Start Date</label><input type="date" value={form.startDate} onChange={e=>f("startDate",e.target.value)}/></div>
              </div>
              <div className="form-actions"><button className="btn outline" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn primary" onClick={save}>Add Medication</button></div>
            </>
          )}
        </div>
      )}
      <div className="med-cols">
        <div className="med-col">
          <div className="med-col-hdr" style={{color:"#1565c0"}}>🔄 Maintenance ({maintenance.length})</div>
          {maintenance.length===0?<div className="med-empty">None</div>:maintenance.map(m=><MedCard key={m.id} m={m}/>)}
        </div>
        <div className="med-col">
          <div className="med-col-hdr" style={{color:"#e65100"}}>⏱ Acute ({acute.length})</div>
          {acute.length===0?<div className="med-empty">None</div>:acute.map(m=><MedCard key={m.id} m={m}/>)}
        </div>
      </div>
      {stopped.length>0&&(
        <div style={{marginTop:16}}>
          <div className="section-lbl">Stopped Medications</div>
          <div className="stopped-list">{stopped.map(m=><div key={m.id} className="med-card stopped"><div className="med-name">{m.drugName}</div><div className="med-meta">{m.dose&&<span>{m.dose}</span>}<span style={{color:"#e53935"}}>Stopped {m.stoppedDate}</span></div></div>)}</div>
        </div>
      )}
    </div>
  );
}
