import React from "react";
import { Routes, Route, Link } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import ProjectLayout from "./pages/ProjectLayout.jsx";
import CertificatePrint from "./pages/CertificatePrint.jsx";

export default function App() {
  return (
    <div className="min-h-screen">
      <header className="no-print bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-red-600 font-bold">🔥</span>
            <div>
              <h1 className="text-base font-semibold leading-tight">Fire Alarm Project Manager</h1>
              <p className="text-[11px] text-slate-400 leading-tight">Supply & commission to BS 5839-1:2025</p>
            </div>
          </Link>
          <Link to="/" className="text-sm text-slate-300 hover:text-white">All projects</Link>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/project/:id/certificate/:cert" element={<CertificatePrint />} />
        <Route path="/project/:id/*" element={<ProjectLayout />} />
      </Routes>
    </div>
  );
}
