import React, { useState } from "react";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Alert, Badge, Field } from "../components/ui.jsx";
import { api } from "../api.js";

const CATEGORIES = ["Malicious", "Negligent", "Apparatus fault", "System fault", "False alarm with good intent", "Unknown"];

export default function FalseAlarms() {
  const { project, collections, summary, reload } = useProject();
  const fa = summary.false_alarms;
  const [f, setF] = useState({ date_time: "", device_id: "", location: "", category: "Unknown", cause: "", investigation_notes: "", remedial_action: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async () => {
    await api.post(`/api/projects/${project.id}/false_alarms`, { ...f, date_time: f.date_time || new Date().toISOString() });
    setF({ ...f, device_id: "", location: "", cause: "", investigation_notes: "", remedial_action: "" });
    reload();
  };
  const save = async (id, fields) => { await api.put(`/api/items/false_alarms/${id}`, fields); reload(); };
  const del = async (id) => { await api.del(`/api/items/false_alarms/${id}`); reload(); };

  return (
    <div>
      <Section title="False alarm rate" clause="31 / Annex F">
        <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded border border-slate-200 p-3 text-center">
            <p className="text-2xl font-bold text-slate-800">{fa.last12mo}</p>
            <p className="text-xs text-slate-500">false alarms — last 12 months</p>
          </div>
          <div className="rounded border border-slate-200 p-3 text-center">
            <p className="text-2xl font-bold text-slate-800">{project.num_auto_detectors || 0}</p>
            <p className="text-xs text-slate-500">automatic detectors</p>
          </div>
          <div className={`rounded border p-3 text-center ${fa.alerts.length ? "border-red-300 bg-red-50" : "border-green-300 bg-green-50"}`}>
            <p className="text-2xl font-bold text-slate-800">{fa.ratePer100}</p>
            <p className="text-xs text-slate-500">per 100 detectors / year</p>
          </div>
          <div className="rounded border border-slate-200 p-3 text-center text-xs text-slate-500">
            <p>Thresholds (cl. 31.4 / 31.5):</p>
            <p>&gt;4/100 → preliminary investigation</p>
            <p>&gt;5/100 → in-depth investigation</p>
            <p>≤40 detectors: &gt;2/year → investigation</p>
          </div>
        </div>
        {fa.alerts.length === 0
          ? <Alert tone="green">No false alarm investigation thresholds exceeded.</Alert>
          : fa.alerts.map((a, i) => <Alert key={i} tone={a.level === "in_depth" ? "red" : "amber"}>{a.text}</Alert>)}
      </Section>

      <Section title="Log a false alarm" intro="Every false alarm must be recorded in the logbook (cl. 33.7.6).">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-7">
          <Field label="Date & time"><input className="input" type="datetime-local" value={f.date_time} onChange={set("date_time")} /></Field>
          <Field label="Device ID"><input className="input" value={f.device_id} onChange={set("device_id")} /></Field>
          <Field label="Location"><input className="input" value={f.location} onChange={set("location")} /></Field>
          <Field label="Category">
            <select className="input" value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Cause"><input className="input" value={f.cause} onChange={set("cause")} /></Field>
          <Field label="Investigation notes"><input className="input" value={f.investigation_notes} onChange={set("investigation_notes")} /></Field>
          <div className="flex items-end"><button className="btn-2 w-full" onClick={add}>Log false alarm</button></div>
        </div>
      </Section>

      <Section title={`False alarm record (${collections.false_alarms.length})`}>
        {collections.false_alarms.length === 0 && <p className="text-sm text-slate-500">No false alarms recorded.</p>}
        <ul className="space-y-2">
          {collections.false_alarms.slice().reverse().map((a) => (
            <li key={a.id} className="rounded border border-slate-200 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <b>{new Date(a.date_time).toLocaleString("en-GB")}</b>
                <Badge tone="amber">{a.category}</Badge>
                <span className="text-slate-600">{a.device_id} {a.location && `— ${a.location}`}</span>
                {fa.flaggedDevices.some((d) => d.device === (a.device_id || "(unspecified)")) && <Badge tone="red">device flagged for review</Badge>}
                <span className="flex-1" />
                <button className="text-xs text-slate-400 underline" onClick={() => del(a.id)}>delete</button>
              </div>
              {a.cause && <p className="mt-1 text-slate-600">Cause: {a.cause}</p>}
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                <input className="input" placeholder="Investigation findings" defaultValue={a.investigation_notes || ""} onBlur={(e) => e.target.value !== (a.investigation_notes || "") && save(a.id, { investigation_notes: e.target.value })} />
                <input className="input" placeholder="Remedial action" defaultValue={a.remedial_action || ""} onBlur={(e) => e.target.value !== (a.remedial_action || "") && save(a.id, { remedial_action: e.target.value })} />
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
