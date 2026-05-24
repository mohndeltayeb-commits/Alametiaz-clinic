import { useState } from "react";

export default function Login({ onLogin }) {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  const submit = e => { e.preventDefault(); const r = onLogin(u, p); if (r) setErr(r); };
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">🏥</div>
        <h1 className="login-title">Al Emtiaz Poly Clinic</h1>
        <p className="login-sub">Clinical Management Portal</p>
        <form onSubmit={submit}>
          <div className="field"><label>Username</label><input value={u} onChange={e=>setU(e.target.value)} placeholder="Enter username" required autoComplete="username"/></div>
          <div className="field"><label>Password</label><input type="password" value={p} onChange={e=>setP(e.target.value)} placeholder="Enter password" required autoComplete="current-password"/></div>
          {err && <div className="err-box">{err}</div>}
          <button type="submit" className="btn primary" style={{width:"100%",marginTop:8}}>Sign In</button>
        </form>
      </div>
    </div>
  );
}
