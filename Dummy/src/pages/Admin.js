// src/pages/Admin.js
import React, { useState, useEffect } from "react";
import { adminLogin, fetchRecords, decryptRecord } from "../api";
import { LOGO_URL } from "../config";

export default function AdminPage(){
  const [username,setUsername] = useState("");
  const [password,setPassword] = useState("");
  const [token,setToken] = useState(localStorage.getItem("adminToken")||"");
  const [records,setRecords] = useState([]);
  const [message,setMessage] = useState("");
  const [query,setQuery] = useState("");
  const [modal, setModal] = useState({open:false, content:null});

  async function handleLogin(e){
    e.preventDefault();
    setMessage("Signing in...");
    try {
      const data = await adminLogin(username,password);
      setToken(data.token);
      localStorage.setItem("adminToken", data.token);
      setMessage("Signed in");
    } catch(err){
      setMessage("Login failed: " + (err.response?.data?.message || err.message));
    }
  }

  async function loadRecords(){
    try {
      const res = await fetchRecords(token);
      setRecords(res.records || res);
      setMessage("");
    } catch(err){
      setMessage("Failed to fetch records: " + (err.response?.data?.message || err.message));
      if(err.response?.status === 401){ localStorage.removeItem("adminToken"); setToken(""); }
    }
  }

  useEffect(()=>{ if(token) loadRecords(); },[token]);

  async function handleView(recordId){
    setMessage("Requesting decrypted content...");
    try {
      const res = await decryptRecord(token, recordId);
      setModal({open:true, content: res.plaintext});
      setMessage("");
    } catch(err){
      setMessage("Decrypt failed: " + (err.response?.data?.message || err.message));
    }
  }

  const filtered = records.filter(r=>{
    if(!query) return true;
    const q = query.toLowerCase();
    return (r.metadata?.name || "").toLowerCase().includes(q) || (r.metadata?.email || "").toLowerCase().includes(q);
  });

  return (
    <div className="container">
      <div style={{display:"flex", gap:14, alignItems:"center", marginBottom:18}}>
        <img src={LOGO_URL} className="logo" alt="logo" />
        <div>
          <h1 style={{margin:0}}>Admin Console</h1>
          <div className="lead">Authenticate and review submitted applications securely.</div>
        </div>
      </div>

      <div style={{display:"grid", gridTemplateColumns:"1fr 320px", gap:20}}>
        <div>
          {!token ? (
            <div className="card">
              <h2>Admin Login</h2>
              <form onSubmit={handleLogin} style={{marginTop:12}}>
                <label className="form-label">Username</label>
                <input className="input" value={username} onChange={e=>setUsername(e.target.value)} required />
                <label className="form-label" style={{marginTop:10}}>Password</label>
                <input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
                <div style={{marginTop:12, display:"flex", gap:10}}>
                  <button className="btn" type="submit">Sign In</button>
                  <button className="btn secondary" type="button" onClick={()=>{ setUsername(""); setPassword(""); setMessage(""); }}>Clear</button>
                </div>
                {message && <div style={{marginTop:12}} className="chip">{message}</div>}
              </form>
            </div>
          ) : (
            <div className="card">
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                <h2>Submitted Applications</h2>
                <div>
                  <button className="btn secondary" onClick={loadRecords} style={{marginRight:8}}>Refresh</button>
                  <button className="btn" onClick={()=>{ setToken(""); localStorage.removeItem("adminToken"); setRecords([]); }}>Logout</button>
                </div>
              </div>

              <div style={{marginTop:12}} className="controls">
                <div className="search-box">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M21 21l-4.35-4.35" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  <input placeholder="Search by name or email..." value={query} onChange={e=>setQuery(e.target.value)} />
                </div>
                <div style={{color:"var(--muted)", fontSize:13}}>{filtered.length} results</div>
              </div>

              <div className="table-wrap" style={{marginTop:12}}>
                <table className="table">
                  <thead>
                    <tr><th>#</th><th>Name</th><th>Email</th><th>Submitted</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan="5" style={{padding:18}}>No records found.</td></tr>
                    ) : filtered.map((r,i)=>(
                      <tr key={r.id || i}>
                        <td style={{width:40}}>{i+1}</td>
                        <td>{r.metadata?.name || "-"}</td>
                        <td>{r.metadata?.email || "-"}</td>
                        <td>{new Date(r.createdAt || r.metadata?.submittedAt || Date.now()).toLocaleString()}</td>
                        <td>
                          <button className="action" onClick={()=>handleView(r.id || r.recordId)}>View / Decrypt</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {message && <div style={{marginTop:12}} className="chip">{message}</div>}
            </div>
          )}
        </div>

        <aside className="card">
          <h3>Quick Notes</h3>
          <p className="info">Decryption requests are logged and audited. Only authorized admins can unwrap keys via Key Vault. Use the search box to filter submissions quickly.</p>
          <div style={{marginTop:14}}>
            <h4 style={{marginBottom:6}}>Security</h4>
            <p className="info">All stored data is ciphertext. Keys are managed by Azure Key Vault. Admin actions are recorded for compliance.</p>
          </div>
        </aside>
      </div>

      {modal.open && (
        <div className="modal-backdrop" onClick={()=>setModal({open:false,content:null})}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
              <h3 style={{margin:0}}>Decrypted Application</h3>
              <button className="btn secondary" onClick={()=>setModal({open:false,content:null})}>Close</button>
            </div>
            <pre style={{marginTop:12}}>{JSON.stringify(modal.content, null, 2)}</pre>
          </div>
        </div>
      )}

      <div className="footer">Built with Azure Key Vault • Terraform • Docker • Azure OpenAI</div>
    </div>
  );
}
