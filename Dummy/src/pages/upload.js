// src/pages/upload.js
import React, { useState, useRef } from "react";
import { generateDEK, encryptJsonWithDEK, encryptFileWithDEK } from "../utils/crypto";
import { wrapKey, submitEncrypted } from "../api";
import { LOGO_URL } from "../config";

const FILE_FIELDS = [
  { key: "marks10", label: "10th Marksheet (Image)" },
  { key: "marks12", label: "12th Marksheet (Image)" },
  { key: "transferCert", label: "Transfer Certificate (Image)" },
  { key: "aadhar", label: "Aadhar Card (Image)" },
  { key: "pan", label: "PAN Card (Image)" }
];

function prettySize(n) {
  if (!n) return "";
  if (n > 1024*1024) return (n/(1024*1024)).toFixed(2) + " MB";
  if (n > 1024) return (n/1024).toFixed(1) + " KB";
  return n + " B";
}

export default function UploadPage() {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [dob, setDob] = useState("");
  const [files, setFiles] = useState({
    marks10: null, marks12: null, transferCert: null, aadhar: null, pan: null
  });
  const [status, setStatus] = useState(null);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const fileInputRefs = useRef({});

  function onFileSelect(key, file) {
    setFiles(prev => ({ ...prev, [key]: file }));
  }

  function handleDrop(e, key) {
    e.preventDefault();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) onFileSelect(key, f);
  }

  function handleFileChange(e, key) {
    const f = e.target.files && e.target.files[0];
    if (f) onFileSelect(key, f);
  }

  function removeFile(key) {
    setFiles(prev => ({ ...prev, [key]: null }));
    if (fileInputRefs.current[key]) fileInputRefs.current[key].value = "";
  }

  function validate() {
    if (!name.trim()) { setStatus("Please enter name."); return false; }
    if (!address.trim()) { setStatus("Please enter address."); return false; }
    if (!dob) { setStatus("Please select date of birth."); return false; }
    for (const f of FILE_FIELDS) {
      if (!files[f.key]) { setStatus(`Please upload ${f.label}`); return false; }
    }
    return true;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setStatus("Generating encryption key...");
    setStep(1);
    try {
      const { keyObj, keyBase64 } = await generateDEK();
      setStatus("Encrypting form data locally...");
      setStep(2);
      const meta = { name, address, dob, submittedAt: new Date().toISOString() };
      const encryptedForm = await encryptJsonWithDEK(keyObj, meta);

      setStatus("Encrypting files locally (this may take a few seconds)...");
      setStep(3);
      // encrypt each file
      const encryptedFiles = [];
      for (const fconf of FILE_FIELDS) {
        const file = files[fconf.key];
        setStatus(`Encrypting ${fconf.label}...`);
        const ef = await encryptFileWithDEK(keyObj, file);
        encryptedFiles.push({ field: fconf.key, ...ef });
      }

      setStatus("Requesting wrapped key from server...");
      setStep(4);
      const wrapResp = await wrapKey(keyBase64);
      const wrappedDEK = wrapResp.wrappedDEK;

      setStatus("Uploading encrypted payload to server...");
      setStep(5);

      // Prepare payload — include encrypted JSON, encrypted files metadata & ciphertext (base64)
      // For large payloads consider sending files as multipart form-data. Here we send JSON (may be large).
      const payload = {
        form: {
          ciphertext_base64: encryptedForm.ciphertextBase64,
          iv_base64: encryptedForm.ivBase64
        },
        files: encryptedFiles, // each contains ciphertextBase64, ivBase64, filename, size, type, field
        wrappedDEK,
        metadata: { name, dob, address }
      };

      // submitEncrypted should handle large JSON; if your backend prefers multipart form-data,
      // modify submitEncrypted to send FormData with blobs (converted from base64).
      await submitEncrypted(payload);

      setStatus("Submission completed securely. Your files and data are encrypted and stored.");
      setStep(6);
      setName(""); setAddress(""); setDob("");
      setFiles({ marks10: null, marks12: null, transferCert: null, aadhar: null, pan: null });
      setTimeout(()=> setStatus(null), 6000);
    } catch (err) {
      console.error(err);
      setStatus("Error: " + (err.response?.data?.message || err.message || "Unknown error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container">
      <div style={{display:"flex", gap:16, alignItems:"center", marginBottom:18}}>
        <img src={LOGO_URL} alt="logo" className="logo" />
        <div>
          <h1 style={{margin:0}}>Secure Application Upload</h1>
          <div className="lead">Upload your documents and personal details. Everything is encrypted in your browser before upload.</div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{marginBottom:18}}>
          <h2>Personal Details</h2>
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginTop:12}}>
            <div>
              <label className="form-label">Full Name</label>
              <input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name" />
            </div>
            <div>
              <label className="form-label">Date of Birth</label>
              <input className="input" type="date" value={dob} onChange={e=>setDob(e.target.value)} />
            </div>

            <div style={{gridColumn:"1 / -1"}}>
              <label className="form-label">Address</label>
              <textarea className="input" rows={3} value={address} onChange={e=>setAddress(e.target.value)} placeholder="Current address" />
            </div>
          </div>
        </div>

        <div className="card" style={{marginBottom:18}}>
          <h2>Required Documents</h2>
          <div style={{marginTop:12, display:"grid", gridTemplateColumns:"repeat(2, 1fr)", gap:14}}>
            {FILE_FIELDS.map(field => {
              const f = files[field.key];
              return (
                <div key={field.key} className="card" style={{padding:12, borderRadius:12, background:"#fbfdff"}}>
                  <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                    <div>
                      <div style={{fontWeight:800}}>{field.label}</div>
                      <div style={{color:"var(--muted)", fontSize:13, marginTop:6}}>{f ? `${f.name} • ${prettySize(f.size)}` : "Drag & drop or click to upload"}</div>
                    </div>

                    <div style={{display:"flex", gap:8, alignItems:"center"}}>
                      {f && <button type="button" className="btn secondary" onClick={() => removeFile(field.key)}>Remove</button>}
                      <label className="btn" style={{cursor:"pointer"}}>
                        {f ? "Change" : "Upload"}
                        <input
                          ref={el => (fileInputRefs.current[field.key] = el)}
                          type="file"
                          accept="image/*"
                          style={{display:"none"}}
                          onChange={(e)=>handleFileChange(e, field.key)}
                        />
                      </label>
                    </div>
                  </div>

                  <div
                    onDragOver={(e)=>e.preventDefault()}
                    onDrop={(e)=>handleDrop(e, field.key)}
                    style={{
                      marginTop:12,
                      borderRadius:10,
                      padding:10,
                      background: f ? "#fff" : "linear-gradient(180deg,#f8fafc,#ffffff)",
                      border: f ? "1px solid #eef2f6" : "1px dashed #e6eefc",
                      display:"flex",
                      alignItems:"center",
                      gap:12,
                      minHeight:84
                    }}
                  >
                    {f ? (
                      <>
                        <img src={URL.createObjectURL(f)} alt="preview" style={{width:84, height:84, objectFit:"cover", borderRadius:8, boxShadow:"0 8px 30px rgba(2,6,23,0.06)"}} />
                        <div style={{fontSize:13}}>
                          <div style={{fontWeight:700}}>{f.name}</div>
                          <div style={{color:"var(--muted)", marginTop:6}}>{f.type || "image"} • {prettySize(f.size)}</div>
                        </div>
                      </>
                    ) : (
                      <div style={{color:"var(--muted)"}}>
                        <div style={{fontWeight:800, marginBottom:6}}>Drop image here</div>
                        <div style={{fontSize:13}}>Accepted: JPG, PNG. Max recommended size 5 MB.</div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{display:"flex", gap:12, alignItems:"center", marginBottom:18}}>
          <button className="btn" type="submit" disabled={busy}>{busy ? "Processing..." : "Encrypt & Submit Application"}</button>
          <button type="button" className="btn secondary" onClick={() => { setName(""); setAddress(""); setDob(""); setFiles({ marks10: null, marks12: null, transferCert: null, aadhar: null, pan: null }); }}>Reset</button>
          <div style={{marginLeft:"auto"}} className="chip">{step <= 5 ? `Step ${step} of 5` : "Done"}</div>
        </div>

        {status && <div className="card" style={{background:"#f8fbff", color:"#0b5cff", fontWeight:700}}>{status}</div>}
      </form>

      <div className="footer" style={{marginTop:20}}>Built with Azure Key Vault • Terraform • Docker • Azure OpenAI</div>
    </div>
  );
}
