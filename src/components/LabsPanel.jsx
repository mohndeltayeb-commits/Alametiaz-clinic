import { useState, useEffect, useRef } from "react";
import { db } from "../firebase";
import {
  collection, addDoc, getDocs, query, orderBy, serverTimestamp
} from "firebase/firestore";


const LAB_CATEGORIES = ["CBC", "LFT", "Renal & Electrolytes", "HbA1c & Glucose", "Coagulation", "Thyroid", "Urine Analysis", "Others"];

const COMMON_LABS = {
  CBC: [
    { key: "hgb", label: "Haemoglobin", unit: "g/dL", normalM: [13.5, 17.5], normalF: [12, 16] },
    { key: "wbc", label: "WBC", unit: "×10³/µL", normal: [4, 11] },
    { key: "plt", label: "Platelets", unit: "×10³/µL", normal: [150, 400] },
    { key: "hct", label: "Haematocrit", unit: "%", normalM: [41, 53], normalF: [36, 46] },
    { key: "mcv", label: "MCV", unit: "fL", normal: [80, 100] },
  ],
  LFT: [
    { key: "alt", label: "ALT", unit: "U/L", normal: [7, 56] },
    { key: "ast", label: "AST", unit: "U/L", normal: [10, 40] },
    { key: "alp", label: "ALP", unit: "U/L", normal: [44, 147] },
    { key: "ggt", label: "GGT", unit: "U/L", normal: [8, 61] },
    { key: "tbil", label: "Total Bilirubin", unit: "mg/dL", normal: [0.1, 1.2] },
    { key: "dbil", label: "Direct Bilirubin", unit: "mg/dL", normal: [0, 0.3] },
    { key: "alb", label: "Albumin", unit: "g/dL", normal: [3.4, 5.4] },
    { key: "tp", label: "Total Protein", unit: "g/dL", normal: [6, 8.3] },
  ],
  "Renal & Electrolytes": [
    { key: "creat", label: "Creatinine", unit: "mg/dL", normalM: [0.74, 1.35], normalF: [0.59, 1.04] },
    { key: "urea", label: "Urea", unit: "mg/dL", normal: [7, 25] },
    { key: "na", label: "Sodium", unit: "mEq/L", normal: [136, 145] },
    { key: "k", label: "Potassium", unit: "mEq/L", normal: [3.5, 5.1] },
    { key: "cl", label: "Chloride", unit: "mEq/L", normal: [98, 107] },
    { key: "bicarb", label: "Bicarbonate", unit: "mEq/L", normal: [22, 29] },
    { key: "ca", label: "Calcium", unit: "mg/dL", normal: [8.5, 10.5] },
    { key: "phos", label: "Phosphate", unit: "mg/dL", normal: [2.5, 4.5] },
  ],
  "HbA1c & Glucose": [
    { key: "hba1c", label: "HbA1c", unit: "%", normal: [4, 5.7] },
    { key: "fbg", label: "Fasting Blood Glucose", unit: "mg/dL", normal: [70, 100] },
    { key: "rbg", label: "Random Blood Glucose", unit: "mg/dL", normal: [70, 140] },
  ],
  Coagulation: [
    { key: "pt", label: "PT", unit: "sec", normal: [11, 13.5] },
    { key: "inr", label: "INR", unit: "", normal: [0.8, 1.2] },
    { key: "aptt", label: "APTT", unit: "sec", normal: [25, 35] },
  ],
  Thyroid: [
    { key: "tsh", label: "TSH", unit: "mIU/L", normal: [0.4, 4.0] },
    { key: "ft4", label: "Free T4", unit: "ng/dL", normal: [0.8, 1.8] },
    { key: "ft3", label: "Free T3", unit: "pg/mL", normal: [2.3, 4.2] },
  ],
  "Urine Analysis": [
    { key: "ua_protein", label: "Protein", unit: "", normal: [0, 0], isText: true, normalText: "Negative" },
    { key: "ua_glucose", label: "Glucose", unit: "", normal: [0, 0], isText: true, normalText: "Negative" },
    { key: "ua_blood", label: "Blood", unit: "", normal: [0, 0], isText: true, normalText: "Negative" },
    { key: "ua_wbc", label: "WBC/HPF", unit: "/HPF", normal: [0, 5] },
    { key: "ua_rbc", label: "RBC/HPF", unit: "/HPF", normal: [0, 2] },
  ],
};

const getStatus = (lab, value, gender = "Male") => {
  if (!value || lab.isText) return "normal";
  const v = parseFloat(value);
  if (isNaN(v)) return "normal";
  const range = lab.normalM && gender === "Male" ? lab.normalM :
    lab.normalF && gender === "Female" ? lab.normalF :
    lab.normal;
  if (!range) return "normal";
  if (v > range[1]) return "high";
  if (v < range[0]) return "low";
  return "normal";
};

const getNormalRange = (lab, gender = "Male") => {
  if (lab.isText) return lab.normalText;
  const range = lab.normalM && gender === "Male" ? lab.normalM :
    lab.normalF && gender === "Female" ? lab.normalF :
    lab.normal;
  if (!range) return "";
  return `${range[0]} – ${range[1]}`;
};

export default function LabsPanel({ patientId, role }) {
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [entryType, setEntryType] = useState("manual"); // manual | upload
  const [selectedCategory, setSelectedCategory] = useState("CBC");
  const [values, setValues] = useState({});
  const [testDate, setTestDate] = useState(new Date().toISOString().split("T")[0]);
  const [labSource, setLabSource] = useState("inclinic"); // inclinic | outside
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadCategory, setUploadCategory] = useState("CBC");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterCat, setFilterCat] = useState("All");
  const fileRef = useRef();

  const canEnter = role === "gp" || role === "lab";

  useEffect(() => { fetchLabs(); }, [patientId]);

  const fetchLabs = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, "patients", patientId, "labs"),
        orderBy("testDate", "desc")
      );
      const snap = await getDocs(q);
      setLabs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleSaveManual = async () => {
    // Close form immediately
    setShowForm(false);
    setValues({});
    // Save in background
    addDoc(collection(db, "patients", patientId, "labs"), {
      type: "manual", source: labSource, category: selectedCategory,
      values, testDate, createdAt: serverTimestamp(),
    }).catch(err => console.error(err));
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `labs/${patientId}/${Date.now()}_${uploadFile.name}`);
      await uploadBytes(storageRef, uploadFile);
      const url = await getDownloadURL(storageRef);
      await addDoc(collection(db, "patients", patientId, "labs"), {
        type: "upload",
        source: "outside",
        category: uploadCategory,
        fileUrl: url,
        fileName: uploadFile.name,
        fileType: uploadFile.type,
        testDate,
        createdAt: serverTimestamp(),
      });
      setUploadFile(null);
      setShowForm(false);
      await fetchLabs();
    } catch (err) { console.error(err); }
    setUploading(false);
  };

  const grouped = labs.reduce((acc, lab) => {
    const cat = lab.category || "Others";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(lab);
    return acc;
  }, {});

  const displayCats = filterCat === "All" ? Object.keys(grouped) : [filterCat];

  return (
    <div className="labs-panel">
      <div className="labs-header">
        <h3>Laboratory Results</h3>
        {canEnter && (
          <button className="new-visit-btn" onClick={() => setShowForm(!showForm)}>
            {showForm ? "✕ Cancel" : "+ Add Lab Result"}
          </button>
        )}
      </div>

      {showForm && canEnter && (
        <div className="lab-form-card">
          <div className="entry-type-tabs">
            <button className={`stab ${entryType === "manual" ? "active" : ""}`} onClick={() => setEntryType("manual")}>
              Manual Entry
            </button>
            <button className={`stab ${entryType === "upload" ? "active" : ""}`} onClick={() => setEntryType("upload")}>
              Upload Report
            </button>
          </div>

          <div className="lab-form-row">
            <div className="field-group">
              <label>Test Date</label>
              <input type="date" value={testDate} onChange={e => setTestDate(e.target.value)} />
            </div>
            {entryType === "manual" && (
              <div className="field-group">
                <label>Source</label>
                <div className="source-toggle">
                  <button
                    className={`source-btn inclinic ${labSource === "inclinic" ? "active" : ""}`}
                    onClick={() => setLabSource("inclinic")}
                  >
                    🟢 In-Clinic
                  </button>
                  <button
                    className={`source-btn outside ${labSource === "outside" ? "active" : ""}`}
                    onClick={() => setLabSource("outside")}
                  >
                    🔵 Outside
                  </button>
                </div>
              </div>
            )}
          </div>

          {entryType === "manual" && (
            <>
              <div className="cat-tabs">
                {Object.keys(COMMON_LABS).map(cat => (
                  <button
                    key={cat}
                    className={`stab ${selectedCategory === cat ? "active" : ""}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="lab-fields-grid">
                {(COMMON_LABS[selectedCategory] || []).map(lab => {
                  const val = values[lab.key] || "";
                  const status = getStatus(lab, val);
                  return (
                    <div key={lab.key} className="lab-field-item">
                      <label>{lab.label}</label>
                      <div className="lab-input-wrap">
                        <input
                          type={lab.isText ? "text" : "number"}
                          value={val}
                          onChange={e => setValues(v => ({ ...v, [lab.key]: e.target.value }))}
                          placeholder={lab.isText ? "Negative/Positive/Trace" : "Value"}
                          className={`lab-input ${val ? `status-${status}` : ""}`}
                          step="any"
                        />
                        <span className="lab-unit">{lab.unit}</span>
                      </div>
                      <span className="lab-normal">Normal: {getNormalRange(lab)}</span>
                    </div>
                  );
                })}
              </div>

              <button className="submit-btn" onClick={handleSaveManual} disabled={saving}>
                {saving ? <span className="btn-loader"></span> : "Save Lab Entry"}
              </button>
            </>
          )}

          {entryType === "upload" && (
            <div className="upload-form">
              <div className="field-group">
                <label>Category</label>
                <select value={uploadCategory} onChange={e => setUploadCategory(e.target.value)}>
                  {LAB_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div
                className="upload-dropzone"
                onClick={() => fileRef.current?.click()}
              >
                <input
                  type="file"
                  ref={fileRef}
                  style={{ display: "none" }}
                  accept="image/*,.pdf"
                  onChange={e => setUploadFile(e.target.files[0])}
                />
                {uploadFile ? (
                  <div className="upload-selected">
                    <span>📄 {uploadFile.name}</span>
                    <button onClick={e => { e.stopPropagation(); setUploadFile(null); }}>✕</button>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <span>📤</span>
                    <p>Click to upload photo or PDF</p>
                    <p className="upload-hint">JPG, PNG, PDF accepted</p>
                  </div>
                )}
              </div>
              <button className="submit-btn" onClick={handleUpload} disabled={uploading || !uploadFile}>
                {uploading ? <span className="btn-loader"></span> : "Upload Report"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Filter */}
      <div className="filter-row">
        <button className={`stab ${filterCat === "All" ? "active" : ""}`} onClick={() => setFilterCat("All")}>All</button>
        {Object.keys(grouped).map(cat => (
          <button key={cat} className={`stab ${filterCat === cat ? "active" : ""}`} onClick={() => setFilterCat(cat)}>{cat}</button>
        ))}
      </div>

      {/* Lab Records */}
      {loading ? (
        <div className="list-loading"><div className="loader-ring"></div></div>
      ) : labs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🧪</div>
          <h3>No lab results yet</h3>
        </div>
      ) : (
        displayCats.map(cat => (
          grouped[cat] && (
            <div key={cat} className="lab-category-group">
              <h4 className="lab-cat-title">📁 {cat}</h4>
              {grouped[cat].map(lab => (
                <div key={lab.id} className={`lab-record ${lab.source === "inclinic" ? "inclinic" : "outside"}`}>
                  <div className="lab-record-header">
                    <span className="lab-date">📅 {lab.testDate}</span>
                    <span className={`source-tag ${lab.source}`}>
                      {lab.source === "inclinic" ? "🟢 In-Clinic" : "🔵 Outside"}
                    </span>
                    {lab.type === "upload" && (
                      <span className="upload-tag">📄 Uploaded</span>
                    )}
                  </div>
                  {lab.type === "manual" && lab.values && (
                    <div className="lab-values-grid">
                      {Object.entries(lab.values).map(([key, val]) => {
                        const labDef = Object.values(COMMON_LABS).flat().find(l => l.key === key);
                        if (!labDef || !val) return null;
                        const status = getStatus(labDef, val);
                        return (
                          <div key={key} className="lab-value-item">
                            <span className="lv-label">{labDef.label}</span>
                            <span className={`lv-value status-${status}`}>{val} {labDef.unit}</span>
                            <span className="lv-normal">Ref: {getNormalRange(labDef)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {lab.type === "upload" && (
                    <div className="lab-upload-view">
                      {lab.fileType?.includes("image") ? (
                        <img src={lab.fileUrl} alt="Lab report" className="lab-img-preview" />
                      ) : (
                        <a href={lab.fileUrl} target="_blank" rel="noreferrer" className="pdf-link">
                          📄 View PDF — {lab.fileName}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ))
      )}
    </div>
  );
}
