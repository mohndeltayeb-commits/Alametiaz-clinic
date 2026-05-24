import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const ICD = [
  {code:"K50.0",desc:"Crohn's disease of small intestine"},{code:"K51.0",desc:"Ulcerative pancolitis"},
  {code:"K74.6",desc:"Cirrhosis of liver"},{code:"K75.4",desc:"Autoimmune hepatitis"},
  {code:"K21.0",desc:"GERD with oesophagitis"},{code:"K25.9",desc:"Gastric ulcer"},
  {code:"K58.0",desc:"IBS with diarrhoea"},{code:"K85.9",desc:"Acute pancreatitis"},
  {code:"B18.1",desc:"Chronic viral hepatitis B"},{code:"B18.2",desc:"Chronic viral hepatitis C"},
  {code:"K76.0",desc:"Non-alcoholic fatty liver"},{code:"K92.1",desc:"Melaena"},
  {code:"E11.9",desc:"Type 2 diabetes"},{code:"I10",desc:"Essential hypertension"},
  {code:"J45.909",desc:"Asthma"},{code:"N18.9",desc:"Chronic kidney disease"},
  {code:"K80.20",desc:"Gallstones"},{code:"K57.92",desc:"Diverticulitis"},
  {code:"C18.9",desc:"Malignant neoplasm of colon"},{code:"K86.1",desc:"Chronic pancreatitis"},
];

export default function RegisterPatient({ onSuccess, onCancel }) {
  const [form, setForm] = useState({name:"",fileNumber:"",age:"",gender:"Male",phone:"",allergies:""});
  const [diagnoses, setDiagnoses] = useState([]);
  const [diagQ, setDiagQ] = useState("");
  const [diagRes, setDiagRes] = useState([]);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const f = (k,v) => setForm(p=>({...p,[k]:v}));

  const searchDiag = v => {
    setDiagQ(v);
    if (v.length<2){setDiagRes([]);return;}
    const q=v.toLowerCase();
    setDiagRes(ICD.filter(d=>d.code.toLowerCase().includes(q)||d.desc.toLowerCase().includes(q)).slice(0,6));
  };

  const addDiag = d => { if(!diagnoses.find(x=>x.code===d.code)) setDiagnoses(p=>[...p,d]); setDiagQ(""); setDiagRes([]); };

  const submit = () => {
    if(!form.name.trim()) return setError("Name is required");
    if(!form.fileNumber.trim()) return setError("MRN is required");
    if(!form.age) return setError("Age is required");
    if(!form.gender) return setError("Gender is required");
    if(!form.phone.trim()) return setError("Phone is required");
    setError(""); setDone(true);
    const data = { name:form.name.trim(), fileNumber:form.fileNumber.trim(), age:parseInt(form.age), gender:form.gender, phone:form.phone.trim(), allergies:form.allergies.trim(), diagnoses, visitCount:0, createdAt:serverTimestamp() };
    addDoc(collection(db,"patients"), data)
      .then(ref => onSuccess({id:ref.id,...data}))
      .catch(console.error);
    setTimeout(() => onSuccess({id:`tmp_${Date.now()}`,...data}), 300);
  };

  if(done) return <div className="card"><div className="save-success"><div style={{fontSize:40}}>✅</div><h3>Patient registered!</h3></div></div>;

  return (
    <div className="card" style={{maxWidth:660,margin:"0 auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <h2 className="card-title">Register New Patient</h2>
        <button className="x-btn" onClick={onCancel}>✕</button>
      </div>
      <div className="form-row">
        <div className="field"><label>Full Name *</label><input value={form.name} onChange={e=>f("name",e.target.value)} placeholder="Patient full name"/></div>
        <div className="field"><label>MRN / File Number *</label><input value={form.fileNumber} onChange={e=>f("fileNumber",e.target.value)} placeholder="e.g. 2026-001"/></div>
      </div>
      <div className="form-row">
        <div className="field"><label>Age *</label><input type="number" value={form.age} onChange={e=>f("age",e.target.value)} placeholder="Years" min="0" max="120"/></div>
        <div className="field"><label>Gender *</label><select value={form.gender} onChange={e=>f("gender",e.target.value)}><option>Male</option><option>Female</option></select></div>
        <div className="field"><label>Phone *</label><input type="tel" value={form.phone} onChange={e=>f("phone",e.target.value)} placeholder="+967..."/></div>
      </div>
      <div className="field"><label>⚠️ Drug Allergies</label><input value={form.allergies} onChange={e=>f("allergies",e.target.value)} placeholder="e.g. Penicillin — or NKDA"/></div>
      <div className="field" style={{position:"relative"}}>
        <label>Diagnoses (ICD-10)</label>
        <input value={diagQ} onChange={e=>searchDiag(e.target.value)} placeholder="Search diagnosis or code..."/>
        {diagRes.length>0&&<div className="drop-list">{diagRes.map(d=><div key={d.code} className="drop-item" onClick={()=>addDiag(d)}><span className="icd-code">{d.code}</span><span>{d.desc}</span></div>)}</div>}
        {diagnoses.length>0&&<div style={{marginTop:8,display:"flex",flexWrap:"wrap",gap:6}}>{diagnoses.map(d=><div key={d.code} className="diag-chip">{d.code} — {d.desc}<button onClick={()=>setDiagnoses(p=>p.filter(x=>x.code!==d.code))}>✕</button></div>)}</div>}
      </div>
      {error && <div className="err-box">{error}</div>}
      <div className="form-actions">
        <button className="btn outline" onClick={onCancel}>Cancel</button>
        <button className="btn primary" onClick={submit}>Register Patient</button>
      </div>
    </div>
  );
}
