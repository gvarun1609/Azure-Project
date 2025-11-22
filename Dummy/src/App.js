// src/App.js
import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import UploadPage from "./pages/upload";
import AdminPage from "./pages/Admin";
import "./style.css";
import { LOGO_URL } from "./config";

export default function App() {
  return (
    <BrowserRouter>
      <div className="nav">
        <div className="brand">
          <img src={LOGO_URL} className="logo" alt="logo" />
          <div className="title">College Encryption System</div>
        </div>
        <div className="nav-links">
          <Link to="/upload">Student Upload</Link>
          <Link to="/admin">Admin</Link>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<UploadPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}
