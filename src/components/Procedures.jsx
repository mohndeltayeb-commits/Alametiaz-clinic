import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp } from "firebase/firestore";
import { useAppCtx } from "../App";

const SUGGESTIONS = ["Upper GI Endoscopy (OGD)","Colonoscopy","ERCP","Liver Biopsy","Sigmoidoscopy","Capsule Endoscopy","Endoscopic Ultrasound (EUS)","Gastroscopy","Polypectomy","Band Ligation","Haemostasis"];

export default function Procedures({ patientId }) {
  const { user } = useAppCtx();
  const canEdit = user.role !== "lab";
  const [procs, setProcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({type:"",date:new Date().toISOString().split("T")[0],indication:"",findings:"",link:"",performedBy:"",outside:false});
  const [saved, setSaved] = useState(false);
  const [showSugg, setShowSugg] = useState(false);
  const f = (k,v) => setForm(p=>({...p,[k]:v}));

  useEffect(()=>{
    const unsub = onSnapshot(query(collection(db,"patients",patientId,"procedures"),orderBy("date","desc")),
      s=>{setProcs(s.docs.map(d=>({id:d.id,...d.data()})));setLoading(false);});
    return ()=>unsub();
  },[patientId]);

  const save = () => {
    if(!form.type.trim()) return;
    addDoc(collection(db,"patients",patientId,"procedures"),{...form,createdAt:serverTimestamp()}).catch(console.error);
    setSaved(true);
    setTimeout(()=>{setShowForm(false);setSaved(false);setForm({type:"",date:new Date().toISOString().split("T")[0],indication:"",findings:"",link:"",performedBy:"",outside:false});},900);
  };

  const filtered = SUGGESTIONS.filter(s=>form.type&&s.toLowerCase().includes(form.type.toLowerCase()));

  return (
    <div>
      <div className="panel-hdr">
        <h3>Procedures</h3>
        {canEdit&&<button className="btn primary" onClick={()=>setShowForm(!showForm)}>{showForm?"✕ Cancel":"+ Add Procedure"}</button>}
      </div>
      {showForm&&canEdit&&(
        <div className="form-card">
          {saved?<div className="save-success"><div style={{fontSize:32}}>✅</div><h3>Procedure saved!</h3></div>:(
            <>
              <div className="form-row">
                <div className="field" style={{position:"relative"}}>
                  <label>Procedure Type *</label>
                  <input value={form.type} onChange={e=>{f("type",e.target.value);setShowSugg(true);}} onFocus={()=>setShowSugg(true)} onBlur={()=>setTimeout(()=>setShowSugg(false),200)} placeholder="Type procedure name..."/>
                  {showSugg&&filtered.length>0&&<div className="drop-list">{filtered.map(s=><div key={s} className="drop-item" onClick={()=>{f("type",s);setShowSugg(false);}}>🔭 {s}</div>)}</div>}
                </div>
                <div className="field"><label>Date</label><input type="date" value={form.date} onChange={e=>f("date",e.target.value)}/></div>
              </div>
              <label className="check-label"><input type="checkbox" checked={form.outside} onChange={e=>f("outside",e.target.checked)}/> Performed outside clinic</label>
              <div className="field"><label>Indication</label><input value={form.indication} onChange={e=>f("indication",e.target.value)} placeholder="Reason..."/></div>
              <div className="field"><label>Findings / Report</label><textarea value={form.findings} onChange={e=>f("findings",e.target.value)} rows={4} placeholder="Findings, biopsy results..."/></div>
              <div className="field"><label>Report / Video Link</label><input type="url" value={form.link} onChange={e=>f("link",e.target.value)} placeholder="https://..."/></div>
              <div className="field"><label>Performed By</label><input value={form.performedBy} onChange={e=>f("performedBy",e.target.value)} placeholder="Physician or center..."/></div>
              <div className="form-actions"><button className="btn outline" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn primary" onClick={save} disabled={!form.type.trim()}>Save Procedure</button></div>
            </>
          )}
        </div>
      )}
      {loading?<div className="loading-row"><div className="spin lg"></div></div>:
        procs.length===0?<div className="empty"><div style={{fontSize:36}}>🔭</div><h3>No procedures yet</h3></div>:(
        <div className="records-list">
          {procs.map(p=>(
            <div key={p.id} className="record-card" style={{borderLeftColor:p.outside?"#1565c0":"#0f4c81"}}>
              <div className="rec-hdr">
                <div><div className="rec-title">🔭 {p.type}{p.outside&&<span className="outside-badge">Outside</span>}</div><div className="rec-date">📅 {p.date}</div></div>
                {p.link&&<a href={p.link} target="_blank" rel="noreferrer" className="btn primary sm">View</a>}
              </div>
              {p.indication&&<div className="rec-notes"><strong>Indication:</strong> {p.indication}</div>}
              {p.findings&&<div className="rec-notes"><strong>Findings:</strong> {p.findings}</div>}
              {p.performedBy&&<div className="rec-notes"><strong>By:</strong> {p.performedBy}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
