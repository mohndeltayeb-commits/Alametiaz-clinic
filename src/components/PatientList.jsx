import { useAppCtx } from "../App";

export default function PatientList({ onSelectPatient }) {
  const { patients } = useAppCtx();
  if(patients.length===0) return <div className="empty"><div style={{fontSize:48}}>👥</div><h3>No patients registered yet</h3></div>;
  return (
    <div>
      <h2 className="page-title">All Patients ({patients.length})</h2>
      <div className="pt-grid">
        {patients.map(p=>(
          <div key={p.id} className="pt-card" onClick={()=>onSelectPatient(p)}>
            <div className="pt-card-top">
              <div className="pt-avatar">{p.name?.charAt(0)?.toUpperCase()}</div>
              <div className="pt-info">
                <div className="pt-name">{p.name}</div>
                <div className="pt-meta"><span className="pt-mrn">#{p.fileNumber}</span><span>{p.age} yrs</span><span>{p.gender}</span></div>
              </div>
            </div>
            {p.allergies&&<div className="pt-allergy">⚠️ {p.allergies}</div>}
            {p.diagnoses?.length>0&&<div className="pt-diags">{p.diagnoses.slice(0,2).map((d,i)=><span key={i} className="diag-chip sm">{d.code}</span>)}</div>}
            <div className="pt-footer"><span>{p.visitCount||0} visits</span><span>→</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}
