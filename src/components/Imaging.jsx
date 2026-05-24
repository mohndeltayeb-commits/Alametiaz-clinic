import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp } from "firebase/firestore";
import { useAppCtx } from "../App";

const CATS = ["Ultrasound (U/S)","CT Scan","MRI","X-Ray","PET Scan","Other Imaging"];
const ICONS = {"Ultrasound (U/S)":"🔊","CT Scan":"🖥","MRI":"🧲","X-Ray":"☢","PET Scan":"⚛","Other Imaging":"📁"};

export default function Imaging({ patientId }) {
  const { user } = useAppCtx();
  const canEdit = user.role !== "lab";
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({category:"Ultrasound (U/S)",testDate:new Date().toISOString().split("T")[0],notes:"",link:""});
  const [saved, setSaved] = useState(false);
  const f = (k,v) => setForm(p=>({...p,[k]:v}));

  useEffect(()=>{
    const unsub = onSnapshot(query(collection(db,"patients",patientId,"imaging"),orderBy("testDate","desc")),
      s=>{setItems(s.docs.map(d=>({id:d.id,...d.data()})));setLoading(false);});
    return ()=>unsub();
  },[patientId]);

  const save = () => {
    addDoc(collection(db,"patients",patientId,"imaging"),{...form,createdAt:serverTimestamp()}).catch(console.error);
    setSaved(true);
    setTimeout(()=>{setShowForm(false);setSaved(false);setForm({category:"Ultrasound (U/S)",testDate:new Date().toISOString().split("T")[0],notes:"",link:""});},900);
  };

  return (
    <div>
      <div className="panel-hdr">
        <h3>Imaging</h3>
        {canEdit&&<button className="btn primary" onClick={()=>setShowForm(!showForm)}>{showForm?"✕ Cancel":"+ Add Imaging"}</button>}
      </div>
      {showForm&&canEdit&&(
        <div className="form-card">
          {saved?<div className="save-success"><div style={{fontSize:32}}>✅</div><h3>Imaging saved!</h3></div>:(
            <>
              <div className="form-row">
                <div className="field"><label>Category</label><select value={form.category} onChange={e=>f("category",e.target.value)}>{CATS.map(c=><option key={c}>{c}</option>)}</select></div>
                <div className="field"><label>Date</label><input type="date" value={form.testDate} onChange={e=>f("testDate",e.target.value)}/></div>
              </div>
              <div className="field"><label>Impression / Notes</label><textarea value={form.notes} onChange={e=>f("notes",e.target.value)} rows={3} placeholder="Radiologist impression..."/></div>
              <div className="field"><label>Report Link (optional)</label><input type="url" value={form.link} onChange={e=>f("link",e.target.value)} placeholder="https://..."/></div>
              <div className="form-actions"><button className="btn outline" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn primary" onClick={save}>Save</button></div>
            </>
          )}
        </div>
      )}
      {loading?<div className="loading-row"><div className="spin lg"></div></div>:
        items.length===0?<div className="empty"><div style={{fontSize:36}}>🖥</div><h3>No imaging records yet</h3></div>:(
        <div className="records-list">
          {items.map(item=>(
            <div key={item.id} className="record-card">
              <div className="rec-hdr">
                <span className="rec-icon">{ICONS[item.category]||"📁"}</span>
                <div><div className="rec-title">{item.category}</div><div className="rec-date">📅 {item.testDate}</div></div>
                {item.link&&<a href={item.link} target="_blank" rel="noreferrer" className="btn primary sm">View Report</a>}
              </div>
              {item.notes&&<div className="rec-notes">{item.notes}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
