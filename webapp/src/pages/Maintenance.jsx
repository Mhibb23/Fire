import React, { useState } from "react";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Alert, Badge, Field } from "../components/ui.jsx";
import { api, fmtDate, today } from "../api.js";

const VISIT_TYPES = ["6-monthly service", "Annual tasks", "Weekly user test", "Monthly check", "Call-out"];

export default function Maintenance() {
  const { project, summary, reload } = useProject();
  const m = summary.maintenance;
  const [f, setF] = useState({ scheduled_date: "", visit_type: "6-monthly service", completed_date: "", engineer: "", certificate_ref: "", notes: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async () => {
    await api.post(`/api/projects/${project.id}/maintenance_visits`, f);
    setF({ ...f, completed_date: "", engineer: "", certificate_ref: "", notes: "" });
    reload();
  };
  const complete = async (v) => {
    await api.put(`/api/items/maintenance_visits/${v.id}`, { completed_date: today() });
    reload();
  };
  const attachCert = async (v, e) => {
    const file = e.target.files[0];
    if (!file) return;
    const { path } = await api.upload(file);
    await api.put(`/api/items/maintenance_visits/${v.id}`, { certificate_file: path });
    reload();
  };
  const del = async (v) => { await api.del(`/api/items/maintenance_visits/${v.id}`); reload(); };

  return (
    <div>
      <Section title="Post-handover maintenance schedule" clause="43">
        {!m.anchor_date ? (
          <Alert tone="amber">The schedule is generated from the handover/acceptance date — it will appear once the project has been handed over.</Alert>
        ) : (
          <Alert tone="blue">Schedule anchored to handover date <b>{fmtDate(m.anchor_date)}</b>. First 6-monthly service visit due <b>{fmtDate(m.scheduled[0]?.due)}</b> (clause 43.2).</Alert>
        )}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded border border-slate-200 p-3">
            <Badge tone="blue">Weekly</Badge>
            <p className="mt-1 text-sm text-slate-600">{m.weekly}</p>
          </div>
          <div className="rounded border border-slate-200 p-3">
            <Badge tone="blue">Monthly</Badge>
            <p className="mt-1 text-sm text-slate-600">{m.monthly}</p>
          </div>
          <div className="rounded border border-slate-200 p-3">
            <Badge tone="blue">Annual (cl. 43.3)</Badge>
            <p className="mt-1 text-sm text-slate-600">{m.annual}</p>
          </div>
        </div>
        {m.scheduled.length > 0 && (
          <table className="mt-4 w-full text-left text-sm">
            <thead><tr className="border-b text-xs text-slate-500"><th className="py-1">Scheduled visit</th><th>Due date</th><th>Status</th></tr></thead>
            <tbody>
              {m.scheduled.map((v, i) => {
                const done = m.recorded.some((r) => r.visit_type === "6-monthly service" && r.completed_date && Math.abs(new Date(r.completed_date) - new Date(v.due)) < 95 * 24 * 3600 * 1000 && new Date(r.completed_date) <= new Date(v.due).setMonth(new Date(v.due).getMonth() + 3));
                const overdue = !done && new Date(v.due) < new Date();
                return (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="py-1.5">{v.label} <span className="clause">cl. {v.ref}</span></td>
                    <td>{fmtDate(v.due)}</td>
                    <td>{done ? <Badge tone="green">Recorded</Badge> : overdue ? <Badge tone="red">Overdue</Badge> : <Badge>Upcoming</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Section>

      <Section title="Record a maintenance visit" intro="An inspection and servicing certificate (Annex G, Figure G.6) should be issued after each service visit — print one from the Certificates page and attach it here.">
        <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-6">
          <Field label="Scheduled date"><input className="input" type="date" value={f.scheduled_date} onChange={set("scheduled_date")} /></Field>
          <Field label="Visit type">
            <select className="input" value={f.visit_type} onChange={set("visit_type")}>{VISIT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Completed date"><input className="input" type="date" value={f.completed_date} onChange={set("completed_date")} /></Field>
          <Field label="Engineer"><input className="input" value={f.engineer} onChange={set("engineer")} /></Field>
          <Field label="Certificate ref"><input className="input" value={f.certificate_ref} onChange={set("certificate_ref")} /></Field>
          <div className="flex items-end"><button className="btn-2 w-full" onClick={add}>Add visit</button></div>
        </div>
        {summary.maintenance.recorded.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b text-xs text-slate-500"><th className="py-1">Type</th><th>Scheduled</th><th>Completed</th><th>Engineer</th><th>Certificate</th><th></th></tr></thead>
            <tbody>
              {summary.maintenance.recorded.map((v) => (
                <tr key={v.id} className="border-b border-slate-100">
                  <td className="py-1.5">{v.visit_type}</td>
                  <td>{fmtDate(v.scheduled_date)}</td>
                  <td>{v.completed_date ? fmtDate(v.completed_date) : <button className="btn-2 !py-0.5" onClick={() => complete(v)}>Mark complete</button>}</td>
                  <td>{v.engineer}</td>
                  <td>
                    {v.certificate_file
                      ? <a className="text-red-700 underline" href={v.certificate_file} target="_blank" rel="noreferrer">{v.certificate_ref || "view"}</a>
                      : <label className="cursor-pointer text-xs text-slate-500 underline">attach<input type="file" className="hidden" onChange={(e) => attachCert(v, e)} /></label>}
                  </td>
                  <td><button className="text-xs text-slate-400 underline" onClick={() => del(v)}>delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </div>
  );
}
