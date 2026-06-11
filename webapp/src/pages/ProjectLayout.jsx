import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { NavLink, Route, Routes, useParams, Navigate } from "react-router-dom";
import { api } from "../api.js";
import { StagePipeline, Badge } from "../components/ui.jsx";
import Overview from "./Overview.jsx";
import Setup from "./Setup.jsx";
import PreInstall from "./PreInstall.jsx";
import Installation from "./Installation.jsx";
import Commissioning from "./Commissioning.jsx";
import HandoverDocs from "./HandoverDocs.jsx";
import UserResponsibilities from "./UserResponsibilities.jsx";
import Maintenance from "./Maintenance.jsx";
import FalseAlarms from "./FalseAlarms.jsx";
import Certificates from "./Certificates.jsx";

const ProjectContext = createContext(null);
export const useProject = () => useContext(ProjectContext);

const NAV = [
  { path: "overview", label: "Overview" },
  { path: "setup", label: "1 · Setup" },
  { path: "pre-install", label: "2 · Pre-Installation" },
  { path: "installation", label: "3 · Installation" },
  { path: "commissioning", label: "4 · Commissioning" },
  { path: "handover-docs", label: "5 · Handover Documents" },
  { path: "user-responsibilities", label: "6 · User Responsibilities" },
  { path: "maintenance", label: "7 · Maintenance" },
  { path: "certificates", label: "8 · Certificates" },
  { path: "false-alarms", label: "9 · False Alarm Tracker" },
];

export default function ProjectLayout() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setData(await api.get(`/api/projects/${id}`));
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => { reload(); }, [reload]);

  if (error) return <p className="p-8 text-red-600">{error}</p>;
  if (!data) return <p className="p-8 text-slate-500">Loading…</p>;

  const { project, summary } = data;

  const saveProject = async (fields) => {
    try {
      const updated = await api.put(`/api/projects/${id}`, fields);
      setData(updated);
      return true;
    } catch (e) {
      alert(e.message);
      reload();
      return false;
    }
  };

  return (
    <ProjectContext.Provider value={{ ...data, reload, saveProject }}>
      <div className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-slate-800">{project.name}</h1>
            {project.reference && <Badge>{project.reference}</Badge>}
            {project.system_category && <Badge tone="blue">Category {project.system_category}</Badge>}
            {summary.soak.required && <Badge tone="amber">Soak test required (cl. 33.5)</Badge>}
            {summary.handover_gate.ready
              ? <Badge tone="green">All handover requirements met</Badge>
              : <Badge tone="red">{summary.handover_gate.blockers.length} handover blocker(s)</Badge>}
          </div>
          <StagePipeline stages={summary.stages} index={summary.stage_index} />
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2">
          {NAV.map((n) => (
            <NavLink
              key={n.path}
              to={n.path}
              className={({ isActive }) =>
                `whitespace-nowrap rounded px-2.5 py-1.5 text-sm ${isActive ? "bg-red-700 text-white" : "text-slate-600 hover:bg-slate-100"}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <main className="mx-auto max-w-7xl px-4 py-5">
        <Routes>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="setup" element={<Setup />} />
          <Route path="pre-install" element={<PreInstall />} />
          <Route path="installation" element={<Installation />} />
          <Route path="commissioning" element={<Commissioning />} />
          <Route path="handover-docs" element={<HandoverDocs />} />
          <Route path="user-responsibilities" element={<UserResponsibilities />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route path="certificates" element={<Certificates />} />
          <Route path="false-alarms" element={<FalseAlarms />} />
        </Routes>
      </main>
    </ProjectContext.Provider>
  );
}
