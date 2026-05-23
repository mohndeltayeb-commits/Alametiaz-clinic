const CLINIC = "Al Emtiaz Poly Clinic";
const DOCTOR = "Dr. Salem Thaniah";
const TITLE  = "Consultant Gastroenterologist";

export default function OutputDocument({ visit, patient, onClose }) {
  const print = (id, name) => {
    const el = document.getElementById(id);
    if (!el) return;
    const w = window.open("", "_blank");
    w.document.write(`<html><head><title>${CLINIC} - ${name}</title><style>
      body{font-family:Georgia,serif;margin:40px;color:#111}
      .hdr{text-align:center;border-bottom:2px solid #0f4c81;padding-bottom:14px;margin-bottom:20px}
      .cn{font-size:20px;font-weight:bold;color:#0f4c81}.dn{font-size:14px;color:#333;margin-top:4px}
      .pt{background:#f5f7fa;padding:12px;border-radius:6px;font-size:13px;line-height:1.8;margin-bottom:18px}
      .stl{font-weight:bold;color:#0f4c81;font-size:14px;margin:16px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}
      .cnt{font-size:13px;line-height:1.9;white-space:pre-wrap}
      ul{list-style:none;padding:0}li{padding:6px 0;border-bottom:1px dashed #ddd;font-size:13px}li::before{content:"□  "}
      .ftr{margin-top:50px;border-top:1px solid #ccc;padding-top:12px;text-align:right;font-size:12px}
    </style></head><body>${el.innerHTML}</body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 350);
  };

  const wa = (section) => {
    let t = `*${CLINIC}*\n*${DOCTOR} — ${TITLE}*\n\n`;
    t += `*Patient:* ${patient.name} | #${patient.fileNumber} | ${patient.age}y | ${patient.gender}\n*Date:* ${visit.visitDate}\n\n`;
    if (section === "rx"   && visit.prescription)  t += `*── PRESCRIPTION ──*\n${visit.prescription}\n\n`;
    if (section === "plan" && visit.managementPlan) t += `*── MANAGEMENT PLAN ──*\n${visit.managementPlan}\n\n`;
    if (section === "labs") {
      t += `*── LAB REQUESTS ──*\n`;
      visit.labsRequested?.forEach(l => { t += `□ ${l}\n`; });
      if (visit.otherLabs) t += `□ ${visit.otherLabs}\n`;
    }
    if (visit.followUp) t += `\n*Follow-up:* ${visit.followUp}`;
    t += `\n\n_${DOCTOR}\n${TITLE}_`;
    window.open(`https://wa.me/?text=${encodeURIComponent(t)}`, "_blank");
  };

  const hdr = `<div class="hdr"><div class="cn">${CLINIC}</div><div class="dn">${DOCTOR} — ${TITLE}</div></div>
    <div class="pt"><strong>Patient:</strong> ${patient.name} | <strong>File:</strong> #${patient.fileNumber} | <strong>Age:</strong> ${patient.age} yrs | <strong>Gender:</strong> ${patient.gender}<br/><strong>Date:</strong> ${visit.visitDate}${patient.allergies ? `<br/><span style="color:#c62828"><strong>Allergies:</strong> ${patient.allergies}</span>` : ""}</div>`;
  const ftr = `<div class="ftr">${DOCTOR}<br/>${TITLE}<br/>${CLINIC}</div>`;

  const has = {
    notes: visit.notes,
    diag:  visit.diagnosis,
    rx:    visit.prescription,
    plan:  visit.managementPlan,
    labs:  visit.labsRequested?.length > 0 || visit.otherLabs,
  };

  return (
    <div className="modal-overlay">
      <div className="modal doc-modal">
        <div className="modal-header" style={{padding:"16px 24px"}}>
          <h3>📄 Clinical Output Document</h3>
          <button className="x-btn" onClick={onClose}>✕</button>
        </div>
        <div className="doc-banner">
          <div className="doc-pt-name">{patient.name}</div>
          <div className="doc-pt-meta">#{patient.fileNumber} · {patient.age} yrs · {patient.gender} · {visit.visitDate}</div>
        </div>

        {!Object.values(has).some(Boolean) && (
          <div className="empty" style={{padding:40}}><div className="empty-icon">📄</div><h3>No content in this visit</h3></div>
        )}

        {has.notes && <div className="doc-section"><div className="doc-sec-hdr"><h4>📋 Clinical Notes</h4></div><div className="doc-preview"><pre>{visit.notes}</pre></div></div>}
        {has.diag  && <div className="doc-section"><div className="doc-sec-hdr"><h4>🩺 Diagnosis</h4></div><div className="doc-preview"><pre>{visit.diagnosis}</pre></div></div>}

        {has.rx && (
          <div className="doc-section">
            <div className="doc-sec-hdr"><h4>💊 Prescription</h4><div className="doc-btns"><button className="btn-print" onClick={()=>print("doc-rx","Prescription")}>🖨 Print</button><button className="btn-wa" onClick={()=>wa("rx")}>💬 WhatsApp</button></div></div>
            <div id="doc-rx" style={{display:"none"}} dangerouslySetInnerHTML={{__html:`${hdr}<div class="stl">PRESCRIPTION</div><div class="cnt">${visit.prescription.replace(/\n/g,"<br/>")}</div>${ftr}`}}/>
            <div className="doc-preview"><pre>{visit.prescription}</pre></div>
          </div>
        )}

        {has.plan && (
          <div className="doc-section">
            <div className="doc-sec-hdr"><h4>📋 Management Plan</h4><div className="doc-btns"><button className="btn-print" onClick={()=>print("doc-plan","Management Plan")}>🖨 Print</button><button className="btn-wa" onClick={()=>wa("plan")}>💬 WhatsApp</button></div></div>
            <div id="doc-plan" style={{display:"none"}} dangerouslySetInnerHTML={{__html:`${hdr}<div class="stl">MANAGEMENT PLAN</div><div class="cnt">${visit.managementPlan.replace(/\n/g,"<br/>")}</div>${ftr}`}}/>
            <div className="doc-preview"><pre>{visit.managementPlan}</pre></div>
          </div>
        )}

        {has.labs && (
          <div className="doc-section">
            <div className="doc-sec-hdr"><h4>🧪 Lab Request Form</h4><div className="doc-btns"><button className="btn-print" onClick={()=>print("doc-labs","Lab Request")}>🖨 Print</button><button className="btn-wa" onClick={()=>wa("labs")}>💬 WhatsApp</button></div></div>
            <div id="doc-labs" style={{display:"none"}} dangerouslySetInnerHTML={{__html:`${hdr}<div class="stl">LABORATORY INVESTIGATIONS REQUESTED</div><ul>${visit.labsRequested?.map(l=>`<li>${l}</li>`).join("")||""}${visit.otherLabs?`<li>${visit.otherLabs}</li>`:""}</ul>${visit.followUp?`<div class="stl">FOLLOW-UP</div><div class="cnt">${visit.followUp}</div>`:""}${ftr}`}}/>
            <div className="doc-preview">
              <div className="lab-chips">{visit.labsRequested?.map(l=><span key={l} className="lab-chip">{l}</span>)}{visit.otherLabs&&<span className="lab-chip purple">{visit.otherLabs}</span>}</div>
              {visit.followUp&&<div style={{marginTop:10,fontSize:13,color:"#666"}}>📅 Follow-up: {visit.followUp}</div>}
            </div>
          </div>
        )}

        {(has.rx||has.plan||has.labs) && (
          <div style={{padding:"14px 24px"}}>
            <button className="btn-print-all" onClick={()=>{
              if(has.rx)   setTimeout(()=>print("doc-rx","Prescription"),0);
              if(has.plan) setTimeout(()=>print("doc-plan","Management Plan"),500);
              if(has.labs) setTimeout(()=>print("doc-labs","Lab Request"),1000);
            }}>🖨 Print All Sections</button>
          </div>
        )}
      </div>
    </div>
  );
}
