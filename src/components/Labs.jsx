import { useState, useEffect, useRef } from "react";
import { db } from "../firebase";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp } from "firebase/firestore";
import { useAppCtx } from "../App";

const CATS = ["CBC","LFT","Renal & Electrolytes","HbA1c & Glucose","Coagulation","Thyroid","Urine Analysis","Others"];
const LAB_FIELDS = {
  CBC:[{k:"hgb",l:"Haemoglobin",u:"g/dL",n:[12,17.5]},{k:"wbc",l:"WBC",u:"×10³/µL",n:[4,11]},{k:"plt",l:"Platelets",u:"×10³/µL",n:[150,400]},{k:"hct",l:"Haematocrit",u:"%",n:[36,53]},{k:"mcv",l:"MCV",u:"fL",n:[80,100]}],
  LFT:[{k:"alt",l:"ALT",u:"U/L",n:[7,56]},{k:"ast",l:"AST",u:"U/L",n:[10,40]},{k:"alp",l:"ALP",u:"U/L",n:[44,147]},{k:"tbil",l:"Total Bilirubin",u:"mg/dL",n:[0.1,1.2]},{k:"alb",l:"Albumin",u:"g/dL",n:[3.4,5.4]},{k:"tp",l:"Total Protein",u:"g/dL",n:[6,8.3]}],
  "Renal & Electrolytes":[{k:"creat",l:"Creatinine",u:"mg/dL",n:[0.6,1.35]},{k:"urea",l:"Urea",u:"mg/dL",n:[7,25]},{k:"na",l:"Sodium",u:"mEq/L",n:[136,145]},{k:"k",l:"Potassium",u:"mEq/L",n:[3.5,5.1]},{k:"ca",l:"Calcium",u:"mg/dL",n:[8.5,10.5]}],
  "HbA1c & Glucose":[{k:"hba1c",l:"HbA1c",u:"%",n:[4,5.7]},{k:"fbg",l:"Fasting Glucose",u:"mg/dL",n:[70,100]}],
  Coagulation:[{k:"pt",l:"PT",u:"sec",n:[11,13.5]},{k:"inr",l:"INR",u:"",n:[0.8,1.2]},{k:"aptt",l:"APTT",u:"sec",n:[25,35]}],
  Thyroid:[{k:"tsh",l:"TSH",u:"mIU/L",n:[0.4,4]},{k:"ft4",l:"Free T4",u:"ng/dL",n:[0.8,1.8]}],
  "Urine Analysis":[{k:"ua_wbc",l:"WBC/HPF",u:"/HPF",n:[0,5]},{k:"ua_rbc",l:"RBC/HPF",u:"/HPF",n:[0,2]},{k:"ua_pro",l:"Protein",u:"",isText:true,nt:"Negative"},{k:"ua_glu",l:"Glucose",u:"",isText:true,nt:"Negative"}],
  Others:[]
};
const allFields = Object.values(LAB_FIELDS).flat();
const st = (f,v) => { if(!v||f.isText) return ""; const n=parseFloat(v); if(isNaN(n)) return ""; if(n>f.n[1]) return "high"; if(n<f.n[0]) return "low"; return "normal"; };
const nr = f => f.isText ? f.nt : f.n ? `${f.n[0]}–${f.n[1]}` : "";

export default function Labs({ patientId }) {
  const { user } = useAppCtx();
  const canEnter = user.role === "gp" || user.role === "lab";
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [cat, setCat] = useState("CBC");
  const [vals, setVals] = useState({});
  const [testDate, setTestDate] = useState(new Date().toISOString().split("T")[0]);
  const [source, setSource] = useState("inclinic");
  const [savedMsg, setSavedMsg] = useState("");
  const [filterCat, setFilterCat] = useState("All");

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db,"patients",patientId,"labs"),orderBy("testDate","desc")),
      s=>{setLabs(s.docs.map(d=>({id:d.id,...d.data()})));setLoading(false);});
    return ()=>unsub();
  },[patientId]);

  const save = () => {
    addDoc(collection(db,"patients",patientId,"labs"),{type:"manual",source,category:cat,values:vals,testDate,createdAt:serverTimestamp()}).catch(console.error);
    setSavedMsg(`✅ ${cat} saved for ${testDate}`);
    setShowForm(false); setVals({});
    setTimeout(()=>setSavedMsg(""),3000);
  };

  const grouped = labs.reduce((a,l)=>{const c=l.category||"Others";if(!a[c])a[c]=[];a[c].push(l);return a;},{});
  const dispCats = filterCat==="All" ? Object.keys(grouped) : [filterCat];

  return (
    <div>
      <div className="panel-hdr">
        <h3>Laboratory Results</h3>
        {canEnter&&<button className="btn primary" onClick={()=>setShowForm(!showForm)}>{showForm?"✕ Cancel":"+ Add Lab Result"}</button>}
      </div>
      {savedMsg&&<div className="save-banner">{savedMsg}</div>}

      {showForm&&canEnter&&(
        <div className="form-card">
          <div className="form-row">
            <div className="field"><label>Test Date</label><input type="date" value={testDate} onChange={e=>setTestDate(e.target.value)}/></div>
            <div className="field"><label>Source</label>
              <div style={{display:"flex",gap:8,marginTop:4}}>
                <button className={`src-btn ${source==="inclinic"?"src-green":""}`} onClick={()=>setSource("inclinic")}>🟢 In-Clinic</button>
                <button className={`src-btn ${source==="outside"?"src-blue":""}`} onClick={()=>setSource("outside")}>🔵 Outside</button>
              </div>
            </div>
          </div>
          <div className="cat-tabs">{Object.keys(LAB_FIELDS).map(c=><button key={c} className={`ftab ${cat===c?"active":""}`} onClick={()=>setCat(c)}>{c}</button>)}</div>
          <div className="lab-grid">
            {(LAB_FIELDS[cat]||[]).map(field=>{
              const v=vals[field.k]||""; const s=st(field,v);
              return (
                <div key={field.k} className="lab-field-card">
                  <label>{field.l}</label>
                  <input type={field.isText?"text":"number"} value={v} onChange={e=>setVals(p=>({...p,[field.k]:e.target.value}))} placeholder={field.isText?"Neg/Pos":"Value"} className={`lab-inp ${s?`lab-${s}`:""}`} step="any"/>
                  <span className="lab-unit">{field.u}</span>
                  <span className="lab-ref">Ref: {nr(field)}</span>
                </div>
              );
            })}
          </div>
          <div className="form-actions"><button className="btn outline" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn primary" onClick={save}>Save Lab Entry</button></div>
        </div>
      )}

      <div className="filter-row">
        <button className={`ftab ${filterCat==="All"?"active":""}`} onClick={()=>setFilterCat("All")}>All</button>
        {Object.keys(grouped).map(c=><button key={c} className={`ftab ${filterCat===c?"active":""}`} onClick={()=>setFilterCat(c)}>{c}</button>)}
      </div>

      {loading?<div className="loading-row"><div className="spin lg"></div></div>:
        labs.length===0?<div className="empty"><div style={{fontSize:36}}>🧪</div><h3>No lab results yet</h3></div>:
        dispCats.map(c=>grouped[c]&&(
          <div key={c} className="lab-group">
            <h4 className="lab-group-title">📁 {c}</h4>
            {grouped[c].map(lab=>(
              <div key={lab.id} className={`lab-record ${lab.source==="inclinic"?"lab-in":"lab-out"}`}>
                <div className="lab-rec-hdr">
                  <span className="lab-date">📅 {lab.testDate}</span>
                  <span className={`src-tag ${lab.source}`}>{lab.source==="inclinic"?"🟢 In-Clinic":"🔵 Outside"}</span>
                  <span className="lab-cat-tag">{lab.category}</span>
                </div>
                {lab.values&&(
                  <div className="lab-vals">
                    {Object.entries(lab.values).map(([k,v])=>{
                      const fd=allFields.find(f=>f.k===k); if(!fd||!v) return null;
                      const s=st(fd,v);
                      return <div key={k} className="lab-val"><span className="lv-l">{fd.l}</span><span className={`lv-v ${s?`lab-${s}`:""}`}>{v} {fd.u}</span><span className="lv-r">{nr(fd)}</span></div>;
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))
      }
    </div>
  );
}
