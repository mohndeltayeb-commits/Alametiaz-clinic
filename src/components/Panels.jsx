import { useState, useEffect, useRef } from "react";
import { db } from "../firebase";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp } from "firebase/firestore";

const IMG_CATS = ["Ultrasound (U/S)","CT Scan","MRI","X-Ray","PET Scan","DEXA Scan","Other Imaging"];

export function ImagingPanel({ patientId, role }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category:"Ultrasound (U/S)", testDate: new Date().toISOString().split("T")[0], notes:"", link:"" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const canEnter = role==="gp"||role==="lab";

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db,"patients",patientId,"imaging"),orderBy("testDate","desc")),
      snap=>{setItems(snap.docs.map(d=>({id:d.id,...d.data()})));setLoading(false);});
    return ()=>unsub();
  },[patientId]);

  const save = async () => {
    setSaving(true);
    try {
      await addDoc(collection(db,"patients",patientId,"imaging"),{...form,createdAt:serverTimestamp()});
      setSaved(true);
      setTimeout(()=>{setShowForm(false);setSaved(false);setForm({category:"Ultrasound (U/S)",testDate:new Date().toISOString().split("T")[0],notes:"",link:""});},800);
    } catch(err){console.error(err);}
    setSaving(false);
  };

  const icon = c => c.includes("Ultrasound")?"🔊":c.includes("CT")?"🖥":c.includes("MRI")?"🧲":c.includes("X-Ray")?"☢":"📁";

  return (
    <div className="panel">
      <div className="panel-hdr"><h3>Imaging</h3>{canEnter&&<button className="btn-save" style={{background:"#0f4c81"}} onClick={()=>setShowForm(!showForm)}>{showForm?"✕ Cancel":"+ Add Imaging"}</button>}</div>
      {showForm&&canEnter&&(
        <div className="form-card">
          {saved?<div className="save-success"><div className="success-icon">✅</div><h3>Imaging record saved!</h3></div>:(
            <>
              <div className="form-row">
                <div className="field"><label>Category</label><select value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>{IMG_CATS.map(c=><option key={c}>{c}</option>)}</select></div>
                <div className="field"><label>Date</label><input type="date" value={form.testDate} onChange={e=>setForm(p=>({...p,testDate:e.target.value}))}/></div>
              </div>
              <div className="field"><label>Impression / Notes</label><textarea value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Radiologist impression..." rows={3}/></div>
              <div className="field"><label>Report Link</label><input type="url" value={form.link} onChange={e=>setForm(p=>({...p,link:e.target.value}))} placeholder="https://..."/></div>
              <div className="form-actions">
                <button className="btn-cancel" onClick={()=>setShowForm(false)}>Cancel</button>
                <button className="btn-save" style={{background:"#0f4c81"}} onClick={save} disabled={saving}>{saving?<><span className="spin"></span> Saving...</>:"Save"}</button>
              </div>
            </>
          )}
        </div>
      )}
      {loading?<div className="loading-row"><div className="spinner"></div></div>:
        items.length===0?<div className="empty"><div className="empty-icon">🖥</div><h3>No imaging records yet</h3></div>:(
        <div className="records-list">
          {items.map(item=>(
            <div key={item.id} className="record-card">
              <div className="rec-hdr"><span className="rec-icon">{icon(item.category)}</span><div><span className="rec-title">{item.category}</span><span className="rec-date">📅 {item.testDate}</span></div>
                {item.link&&<a href={item.link} target="_blank" rel="noreferrer" className="btn-view">View Report</a>}
              </div>
              {item.notes&&<div className="rec-notes">{item.notes}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const PROC_SUGGESTIONS = ["Upper GI Endoscopy (OGD)","Colonoscopy","ERCP","Liver Biopsy","Sigmoidoscopy","Capsule Endoscopy","Endoscopic Ultrasound (EUS)","Gastroscopy","Polypectomy","Band Ligation"];

export function ProceduresPanel({ patientId, role }) {
  const [procs, setProcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type:"", date: new Date().toISOString().split("T")[0], indication:"", findings:"", link:"", performedBy:"", performedOutside: false });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showSugg, setShowSugg] = useState(false);
  const canEnter = role==="gp"||role==="gastro";

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db,"patients",patientId,"procedures"),orderBy("date","desc")),
      snap=>{setProcs(snap.docs.map(d=>({id:d.id,...d.data()})));setLoading(false);});
    return ()=>unsub();
  },[patientId]);

  const save = async () => {
    if (!form.type.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db,"patients",patientId,"procedures"),{...form,createdAt:serverTimestamp()});
      setSaved(true);
      setTimeout(()=>{setShowForm(false);setSaved(false);setForm({type:"",date:new Date().toISOString().split("T")[0],indication:"",findings:"",link:"",performedBy:"",performedOutside:false});},800);
    } catch(err){console.error(err);}
    setSaving(false);
  };

  const filtered = PROC_SUGGESTIONS.filter(s=>form.type&&s.toLowerCase().includes(form.type.toLowerCase()));

  return (
    <div className="panel">
      <div className="panel-hdr"><h3>Procedures</h3>{canEnter&&<button className="btn-save" style={{background:"#0f4c81"}} onClick={()=>setShowForm(!showForm)}>{showForm?"✕ Cancel":"+ Add Procedure"}</button>}</div>
      {showForm&&canEnter&&(
        <div className="form-card">
          {saved?<div className="save-success"><div className="success-icon">✅</div><h3>Procedure saved!</h3></div>:(
            <>
              <div className="form-row">
                <div className="field" style={{position:"relative"}}>
                  <label>Procedure Type *</label>
                  <input type="text" value={form.type} onChange={e=>{setForm(p=>({...p,type:e.target.value}));setShowSugg(true);}} onFocus={()=>setShowSugg(true)} onBlur={()=>setTimeout(()=>setShowSugg(false),200)} placeholder="Type procedure name..."/>
                  {showSugg&&filtered.length>0&&(
                    <div className="diag-drop">
                      {filtered.map(s=><div key={s} className="diag-item" onClick={()=>{setForm(p=>({...p,type:s}));setShowSugg(false);}}>🔭 {s}</div>)}
                    </div>
                  )}
                </div>
                <div className="field"><label>Date</label><input type="date" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/></div>
              </div>
              <div className="field">
                <label>
                  <input type="checkbox" checked={form.performedOutside} onChange={e=>setForm(p=>({...p,performedOutside:e.target.checked}))} style={{marginRight:8}}/>
                  Performed outside clinic
                </label>
              </div>
              <div className="field"><label>Indication</label><input type="text" value={form.indication} onChange={e=>setForm(p=>({...p,indication:e.target.value}))} placeholder="Reason for procedure..."/></div>
              <div className="field"><label>Findings / Report</label><textarea value={form.findings} onChange={e=>setForm(p=>({...p,findings:e.target.value}))} placeholder="Endoscopic findings, biopsy results..." rows={4}/></div>
              <div className="field"><label>Report / Video Link</label><input type="url" value={form.link} onChange={e=>setForm(p=>({...p,link:e.target.value}))} placeholder="https://..."/></div>
              <div className="field"><label>Performed By</label><input type="text" value={form.performedBy} onChange={e=>setForm(p=>({...p,performedBy:e.target.value}))} placeholder="Physician or center..."/></div>
              <div className="form-actions">
                <button className="btn-cancel" onClick={()=>setShowForm(false)}>Cancel</button>
                <button className="btn-save" style={{background:"#0f4c81"}} onClick={save} disabled={saving||!form.type.trim()}>{saving?<><span className="spin"></span> Saving...</>:"Save Procedure"}</button>
              </div>
            </>
          )}
        </div>
      )}
      {loading?<div className="loading-row"><div className="spinner"></div></div>:
        procs.length===0?<div className="empty"><div className="empty-icon">🔭</div><h3>No procedures recorded yet</h3></div>:(
        <div className="records-list">
          {procs.map(p=>(
            <div key={p.id} className="record-card" style={{borderLeftColor: p.performedOutside?"#1565c0":"#0f4c81"}}>
              <div className="rec-hdr">
                <div><span className="rec-title">🔭 {p.type}</span>{p.performedOutside&&<span className="outside-badge">Outside</span>}<span className="rec-date">📅 {p.date}</span></div>
                {p.link&&<a href={p.link} target="_blank" rel="noreferrer" className="btn-view">View Report / Recording</a>}
              </div>
              {p.indication&&<div className="rec-notes"><strong>Indication:</strong> {p.indication}</div>}
              {p.findings&&<div className="rec-notes"><strong>Findings:</strong> {p.findings}</div>}
              {p.performedBy&&<div className="rec-notes"><strong>Performed by:</strong> {p.performedBy}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
