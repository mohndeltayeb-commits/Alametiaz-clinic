import { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const ICD_GI = [
  { code: "K50.0", description: "Crohn's disease of small intestine" },
  { code: "K50.1", description: "Crohn's disease of large intestine" },
  { code: "K51.0", description: "Ulcerative pancolitis" },
  { code: "K51.2", description: "Ulcerative proctitis" },
  { code: "K74.6", description: "Cirrhosis of liver" },
  { code: "K75.4", description: "Autoimmune hepatitis" },
  { code: "K21.0", description: "GERD with oesophagitis" },
  { code: "K25.9", description: "Gastric ulcer" },
  { code: "K58.0", description: "IBS with diarrhoea" },
  { code: "K85.9", description: "Acute pancreatitis" },
  { code: "K86.1", description: "Chronic pancreatitis" },
  { code: "K29.7", description: "Gastritis, unspecified" },
  { code: "B18.1", description: "Chronic viral hepatitis B" },
  { code: "B18.2", description: "Chronic viral hepatitis C" },
  { code: "K76.0", description: "Non-alcoholic fatty liver" },
  { code: "K80.20", description: "Gallstones" },
  { code: "K92.1", description: "Melaena" },
  { code: "K92.0", description: "Haematemesis" },
  { code: "K57.92", description: "Diverticulitis" },
  { code: "K63.5", description: "Polyp of colon" },
  { code: "C18.9", description: "Colorectal cancer" },
  { code: "K70.3", description: "Alcoholic cirrhosis" },
];

export default function RegisterPatient({ onSuccess, onCancel }) {
  const [form, setForm] = useState({ name:"", fileNumber:"", age:"", gender:"Male", phone:"", allergies:"", status:"New" });
  const [diagnoses, setDiagnoses] = useState([]);
  const [diagSearch, setDiagSearch] = useState("");
  const [diagResults, setDiagResults] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const ff = (k,v) => setForm(f => ({ ...f, [k]:v }));

  const searchDx = (val) => {
    setDiagSearch(val);
    if (val.length < 2) { setDiagResults([]); return; }
    const q = val.toLowerCase();
    setDiagResults(ICD_GI.filter(d => d.code.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)).slice(0,6));
  };

  const addDx = (d) => {
    if (!diagnoses.find(x => x.code===d.code)) setDiagnoses(p => [...p,d]);
    setDiagSearch(""); setDiagResults([]);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.fileNumber.trim() || !form.age || !form.gender) {
      setError("Name, File Number, Age, and Gender are required."); return;
    }
    setSaving(true); setError("");
    const data = {
      name: form.name.trim(), fileNumber: form.fileNumber.trim(),
      age: parseInt(form.age), gender: form.gender,
      phone: form.phone.trim(), allergies: form.allergies.trim(),
      status: form.status, diagnoses, visitCount: 0,
      createdAt: serverTimestamp(),
    };
    // Save in background — don't wait
    addDoc(collection(db, "patients"), data)
      .then(ref => onSuccess({ id: ref.id, ...data }))
      .catch(err => console.error("Background save error:", err));
    // Navigate immediately after short delay
    setTimeout(() => onSuccess({ id: `new_${Date.now()}`, ...data }), 300);
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <div className="register-header">
          <h2>Register New Patient</h2>
          <button className="cancel-btn" onClick={onCancel} disabled={saving}>✕</button>
        </div>
        <div className="register-form">
          <div className="form-row">
            <div className="field-group">
              <label>Full Name <span className="required">*</span></label>
              <input type="text" value={form.name} onChange={e => ff("name",e.target.value)} placeholder="Patient full name" disabled={saving} />
            </div>
            <div className="field-group">
              <label>File / MRN Number <span className="required">*</span></label>
              <input type="text" value={form.fileNumber} onChange={e => ff("fileNumber",e.target.value)} placeholder="e.g. 2026-001" disabled={saving} />
            </div>
          </div>
          <div className="form-row">
            <div className="field-group">
              <label>Age <span className="required">*</span></label>
              <input type="number" value={form.age} onChange={e => ff("age",e.target.value)} placeholder="Years" min="0" max="120" disabled={saving} />
            </div>
            <div className="field-group">
              <label>Gender <span className="required">*</span></label>
              <select value={form.gender} onChange={e => ff("gender",e.target.value)} disabled={saving}>
                <option>Male</option><option>Female</option>
              </select>
            </div>
            <div className="field-group">
              <label>Status</label>
              <select value={form.status} onChange={e => ff("status",e.target.value)} disabled={saving}>
                <option>New</option><option>Follow-up</option><option>Discharged</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="field-group">
              <label>Phone</label>
              <input type="tel" value={form.phone} onChange={e => ff("phone",e.target.value)} placeholder="+967..." disabled={saving} />
            </div>
            <div className="field-group">
              <label>⚠️ Drug Allergies</label>
              <input type="text" value={form.allergies} onChange={e => ff("allergies",e.target.value)} placeholder="e.g. Penicillin — or NKDA" disabled={saving} />
            </div>
          </div>
          <div className="field-group">
            <label>Diagnoses (ICD-10)</label>
            <div className="diag-search-wrap">
              <input type="text" value={diagSearch} onChange={e => searchDx(e.target.value)} placeholder="Search ICD code or diagnosis..." disabled={saving} />
              {diagResults.length > 0 && (
                <div className="diag-dropdown">
                  {diagResults.map(d => (
                    <div key={d.code} className="diag-option" onClick={() => addDx(d)}>
                      <span className="icd-code">{d.code}</span>
                      <span className="icd-desc">{d.description}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {diagnoses.length > 0 && (
              <div className="selected-diagnoses">
                {diagnoses.map(d => (
                  <div key={d.code} className="diag-tag">
                    <span className="icd-code-sm">{d.code}</span>
                    <span>{d.description}</span>
                    <button onClick={() => setDiagnoses(p => p.filter(x => x.code!==d.code))}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {error && <div className="error-msg">{error}</div>}
          {saving && (
            <div className="saving-banner">
              <div className="btn-loader" style={{ borderTopColor: "#0f4c81", border: "2px solid #ccc", borderTopColor: "#0f4c81" }}></div>
              <span>Saving patient...</span>
            </div>
          )}
          <div className="form-actions">
            <button className="cancel-btn-lg" onClick={onCancel} disabled={saving}>Cancel</button>
            <button className="submit-btn" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Register Patient"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
