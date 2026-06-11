import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Field, Alert } from "../components/ui.jsx";
import { api } from "../api.js";

export default function Setup() {
  const { project, summary, saveProject } = useProject();
  const [f, setF] = useState({ ...project });
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const save = async () => {
    if (await saveProject(f)) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };
  const del = async () => {
    if (!confirm(`Permanently delete project "${project.name}" and all of its records? This cannot be undone.`)) return;
    await api.del(`/api/projects/${project.id}`);
    navigate("/");
  };

  const soakForced = Number(f.num_auto_detectors) > 50;

  return (
    <div>
      <Section title="Project setup" right={<button className="btn" onClick={save}>Save setup</button>}>
        {saved && <Alert tone="green">Saved.</Alert>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Project name *"><input className="input" value={f.name || ""} onChange={set("name")} /></Field>
          <Field label="Unique reference number"><input className="input" value={f.reference || ""} onChange={set("reference")} /></Field>
          <Field label="Site address"><input className="input" value={f.address || ""} onChange={set("address")} /></Field>
          <Field label="Client / purchaser name"><input className="input" value={f.client || ""} onChange={set("client")} /></Field>
          <Field label="Client contact details"><input className="input" value={f.client_contact || ""} onChange={set("client_contact")} /></Field>
          <Field label="End user (if different) & contact"><input className="input" value={f.end_user || ""} onChange={set("end_user")} /></Field>
          <Field label="Responsible designer (name & company)"><input className="input" value={f.designer || ""} onChange={set("designer")} /></Field>
          <Field label="Responsible installer (name & company)"><input className="input" value={f.installer || ""} onChange={set("installer")} /></Field>
          <Field label="Responsible commissioning engineer (name & company)"><input className="input" value={f.commissioner || ""} onChange={set("commissioner")} /></Field>
          <Field label="System category" hint="M, L1–L5, P1, P2 — combinations allowed, e.g. L1/P1">
            <input className="input" value={f.system_category || ""} onChange={set("system_category")} placeholder="e.g. L1/P1" />
          </Field>
          <Field label="No. of automatic fire detectors" hint="More than 50 → soak test mandatory (cl. 33.5)">
            <input className="input" type="number" value={f.num_auto_detectors ?? 0} onChange={set("num_auto_detectors")} />
          </Field>
          <Field label="No. of manual call points" hint="Determines spare MCP elements at handover (cl. 47.1j)">
            <input className="input" type="number" value={f.num_mcps ?? 0} onChange={set("num_mcps")} />
          </Field>
          <Field label="Project start date"><input className="input" type="date" value={f.start_date || ""} onChange={set("start_date")} /></Field>
          <Field label="Target handover date"><input className="input" type="date" value={f.target_handover_date || ""} onChange={set("target_handover_date")} /></Field>
          <Field label="Soak test duration (weeks)" hint="Minimum 1 week (cl. 33.5)">
            <input className="input" type="number" min="1" value={f.soak_duration_weeks ?? 1} onChange={set("soak_duration_weeks")} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-sm text-slate-700">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!!f.arc_required} onChange={set("arc_required")} />
            Alarm Receiving Centre (ARC) connection required
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!!f.soak_required || soakForced} disabled={soakForced} onChange={set("soak_required")} />
            Soak test required {soakForced && <span className="text-xs text-amber-600">(auto-flagged — more than 50 automatic detectors, cl. 33.5)</span>}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!!f.verification_required} onChange={set("verification_required")} />
            Third-party verification required (cl. 41)
          </label>
        </div>
        {summary.soak.required && (
          <Alert tone="amber">
            Soak test is required: minimum {Math.max(1, project.soak_duration_weeks)} week(s); the ARC connection must be
            disabled and manual call points must carry a "NOT IN USE" indication during the soak period (cl. 33.5).
            Manage the soak test on the <b>Commissioning</b> page.
          </Alert>
        )}
      </Section>

      <Section title="Danger zone">
        <button className="btn-2 !border-red-300 !text-red-700" onClick={del}>Delete this project</button>
      </Section>
    </div>
  );
}
