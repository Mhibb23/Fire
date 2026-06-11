import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Alert, Rag, Badge, Field } from "../components/ui.jsx";
import { api, fmtDate, today } from "../api.js";

const STATUS_OPTS = [
  { key: "pending", label: "Pending" },
  { key: "in_progress", label: "In progress" },
  { key: "complete", label: "Complete" },
];

function UploadControl({ doc, reload }) {
  const onFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const { path } = await api.upload(file);
    await api.put(`/api/items/documents/${doc.row_id}`, { file_path: path, status: "complete" });
    reload();
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input type="file" onChange={onFile} className="text-sm" />
      {doc.file_path && (
        <a className="text-sm text-red-700 underline" href={doc.file_path} target="_blank" rel="noreferrer">
          View uploaded file
        </a>
      )}
    </div>
  );
}

function MetaChecklist({ doc, reload }) {
  const ticked = doc.meta?.checks || [];
  const toggle = async (i) => {
    const next = ticked.includes(i) ? ticked.filter((x) => x !== i) : [...ticked, i];
    await api.put(`/api/items/documents/${doc.row_id}`, { meta: { ...doc.meta, checks: next } });
    reload();
  };
  return (
    <ul className="mt-2 space-y-1">
      {doc.checklist.map((c, i) => (
        <li key={i}>
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" className="mt-0.5" checked={ticked.includes(i)} onChange={() => toggle(i)} />
            {c}
          </label>
        </li>
      ))}
    </ul>
  );
}

function Logbook({ reload }) {
  const { project, collections } = useProject();
  const entries = collections.logbook_entries;
  const [f, setF] = useState({ date_time: "", event_type: "Test", device_location: "", category: "", action_taken: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async () => {
    await api.post(`/api/projects/${project.id}/logbook_entries`, { ...f, date_time: f.date_time || new Date().toISOString() });
    setF({ ...f, device_location: "", category: "", action_taken: "" });
    reload();
  };
  const del = async (id) => { await api.del(`/api/items/logbook_entries/${id}`); reload(); };

  return (
    <div className="mt-2">
      <div className="mb-2 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        <Field label="Premises manager (cl. 47.1a)">
          <input className="input" defaultValue={project.premises_manager || ""}
            onBlur={(e) => api.put(`/api/projects/${project.id}`, { premises_manager: e.target.value }).then(reload)} />
        </Field>
        <Field label="Maintenance arrangements" className="md:col-span-3">
          <input className="input" defaultValue={project.maintenance_arrangements || ""}
            onBlur={(e) => api.put(`/api/projects/${project.id}`, { maintenance_arrangements: e.target.value }).then(reload)} />
        </Field>
      </div>
      <div className="mb-2 grid grid-cols-2 gap-2 md:grid-cols-6">
        <input className="input" type="datetime-local" value={f.date_time} onChange={set("date_time")} />
        <select className="input" value={f.event_type} onChange={set("event_type")}>
          {["Fire alarm", "Fault", "Test", "Maintenance", "False alarm"].map((t) => <option key={t}>{t}</option>)}
        </select>
        <input className="input" placeholder="Device & location" value={f.device_location} onChange={set("device_location")} />
        <input className="input" placeholder="Category of alarm" value={f.category} onChange={set("category")} />
        <input className="input" placeholder="Action taken" value={f.action_taken} onChange={set("action_taken")} />
        <button className="btn-2" onClick={add}>Add entry</button>
      </div>
      {entries.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs text-slate-500"><th className="py-1">Date/time</th><th>Event</th><th>Device & location</th><th>Category</th><th>Action</th><th></th></tr></thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-b border-slate-100">
                <td className="py-1.5">{new Date(e.date_time).toLocaleString("en-GB")}</td>
                <td>{e.event_type}</td><td>{e.device_location}</td><td>{e.category}</td><td>{e.action_taken}</td>
                <td><button className="text-xs text-slate-400 underline" onClick={() => del(e.id)}>delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-1 text-xs text-slate-400">Structured digital logbook per clause 48 / Annex H. Mark the document complete once the logbook is issued to the Responsible Person.</p>
    </div>
  );
}

function CauseEffect({ reload }) {
  const { project, collections } = useProject();
  const rows = collections.cause_effects;
  const [f, setF] = useState({ trigger_zone: "", trigger_device_type: "", outputs_activated: "", notes: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const add = async () => {
    if (!f.trigger_zone.trim()) return alert("Enter the trigger device/zone.");
    await api.post(`/api/projects/${project.id}/cause_effects`, f);
    setF({ trigger_zone: "", trigger_device_type: "", outputs_activated: "", notes: "" });
    reload();
  };
  const del = async (id) => { await api.del(`/api/items/cause_effects/${id}`); reload(); };
  return (
    <div className="mt-2">
      <div className="mb-2 grid grid-cols-2 gap-2 md:grid-cols-5">
        <input className="input" placeholder="Trigger zone / device" value={f.trigger_zone} onChange={set("trigger_zone")} />
        <input className="input" placeholder="Device type" value={f.trigger_device_type} onChange={set("trigger_device_type")} />
        <input className="input md:col-span-2" placeholder="Outputs activated (sounders, ARC, door releases, suppression…)" value={f.outputs_activated} onChange={set("outputs_activated")} />
        <button className="btn-2" onClick={add}>Add row</button>
      </div>
      {rows.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs text-slate-500"><th className="py-1">Trigger</th><th>Device type</th><th>Outputs activated</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5">{r.trigger_zone}</td><td>{r.trigger_device_type}</td><td>{r.outputs_activated}</td>
                <td><button className="text-xs text-slate-400 underline" onClick={() => del(r.id)}>delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function DetectorSelection({ reload }) {
  const { project, collections } = useProject();
  const rows = collections.detector_selections;
  const blank = { area_ref: "", area_type: "", predominant_use: "", fire_phenomena: "", false_alarm_risks: "", detector_type: "", detector_settings: "", certificated_mode: false, acceptable_to_parties: false, fire_strategy_met: false, rationale: "" };
  const [f, setF] = useState(blank);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const add = async () => {
    if (!f.area_ref.trim()) return alert("Enter the zone/area reference.");
    await api.post(`/api/projects/${project.id}/detector_selections`, f);
    setF(blank);
    reload();
  };
  const del = async (id) => { await api.del(`/api/items/detector_selections/${id}`); reload(); };
  return (
    <div className="mt-2">
      <div className="mb-2 grid grid-cols-2 gap-2 md:grid-cols-4">
        <input className="input" placeholder="Zone / area ref" value={f.area_ref} onChange={set("area_ref")} />
        <input className="input" placeholder="Protected area type" value={f.area_type} onChange={set("area_type")} />
        <input className="input" placeholder="Predominant use" value={f.predominant_use} onChange={set("predominant_use")} />
        <input className="input" placeholder="Fire phenomena anticipated" value={f.fire_phenomena} onChange={set("fire_phenomena")} />
        <input className="input" placeholder="False alarm risks" value={f.false_alarm_risks} onChange={set("false_alarm_risks")} />
        <input className="input" placeholder="Detector type selected" value={f.detector_type} onChange={set("detector_type")} />
        <input className="input" placeholder="Detector settings" value={f.detector_settings} onChange={set("detector_settings")} />
        <input className="input" placeholder="Rationale" value={f.rationale} onChange={set("rationale")} />
      </div>
      <div className="mb-2 flex flex-wrap gap-4 text-sm text-slate-700">
        <label className="flex items-center gap-1"><input type="checkbox" checked={f.certificated_mode} onChange={set("certificated_mode")} /> Certificated mode used</label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={f.acceptable_to_parties} onChange={set("acceptable_to_parties")} /> Acceptable to interested parties</label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={f.fire_strategy_met} onChange={set("fire_strategy_met")} /> Fire strategy met</label>
        <button className="btn-2" onClick={add}>Add record</button>
      </div>
      {rows.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs text-slate-500"><th className="py-1">Area</th><th>Type/use</th><th>Detector</th><th>Phenomena / FA risks</th><th>Flags</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5">{r.area_ref}</td>
                <td>{r.area_type} {r.predominant_use && `· ${r.predominant_use}`}</td>
                <td>{r.detector_type} {r.detector_settings && <span className="text-xs text-slate-400">({r.detector_settings})</span>}</td>
                <td className="text-xs">{r.fire_phenomena} {r.false_alarm_risks && `· FA: ${r.false_alarm_risks}`}</td>
                <td className="text-xs">{[r.certificated_mode && "cert. mode", r.acceptable_to_parties && "agreed", r.fire_strategy_met && "strategy met"].filter(Boolean).join(", ")}</td>
                <td><button className="text-xs text-slate-400 underline" onClick={() => del(r.id)}>delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-1 text-xs text-slate-400">Annex D, Figure D.1 — one record per zone/area.</p>
    </div>
  );
}

function BatteryCalc({ reload }) {
  const { project, collections } = useProject();
  const row = collections.battery_calcs[0];
  const [f, setF] = useState(row || { standby_period_h: 24, standby_load_a: "", alarm_period_h: 0.5, alarm_load_a: "", derating_factor: 1.25, capacity_installed: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    if (row) await api.put(`/api/items/battery_calcs/${row.id}`, f);
    else await api.post(`/api/projects/${project.id}/battery_calcs`, f);
    reload();
  };

  return (
    <div className="mt-2">
      <p className="mb-2 text-xs text-slate-500">Annex E formula: <b>C<sub>min</sub> = 1.25 (T₁·I₁ + D·I₂·T₂)</b> — T₁ standby period (h), I₁ standby load (A), T₂ alarm period (h), I₂ alarm load (A), D derating factor.</p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
        <Field label="Standby period T₁ (h)"><input className="input" type="number" value={f.standby_period_h} onChange={set("standby_period_h")} /></Field>
        <Field label="Standby load I₁ (A)"><input className="input" type="number" step="0.001" value={f.standby_load_a} onChange={set("standby_load_a")} /></Field>
        <Field label="Alarm period T₂ (h)"><input className="input" type="number" step="0.1" value={f.alarm_period_h} onChange={set("alarm_period_h")} /></Field>
        <Field label="Alarm load I₂ (A)"><input className="input" type="number" step="0.001" value={f.alarm_load_a} onChange={set("alarm_load_a")} /></Field>
        <Field label="Derating factor D"><input className="input" type="number" step="0.01" value={f.derating_factor} onChange={set("derating_factor")} /></Field>
        <Field label="Capacity installed (Ah)"><input className="input" type="number" step="0.1" value={f.capacity_installed} onChange={set("capacity_installed")} /></Field>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <button className="btn-2" onClick={save}>Calculate & save</button>
        {row && (
          <span className="text-sm">
            C<sub>min</sub> = <b>{row.cmin_calculated} Ah</b> · installed {row.capacity_installed} Ah —{" "}
            <Badge tone={row.pass_fail === "pass" ? "green" : "red"}>{row.pass_fail === "pass" ? "Adequate" : "INSUFFICIENT"}</Badge>
          </span>
        )}
      </div>
    </div>
  );
}

function DocCard({ doc }) {
  const { reload } = useProject();
  const [open, setOpen] = useState(false);

  const setStatus = async (status) => {
    const fields = { status };
    if (status === "complete" && doc.kind === "certificate") {
      fields.sign_date = doc.sign_date || today();
    }
    await api.put(`/api/items/documents/${doc.row_id}`, fields);
    reload();
  };

  return (
    <div className="card mb-3">
      <div className="flex flex-wrap items-center gap-3">
        <Rag rag={doc.rag} size="h-4 w-4" />
        <div className="flex-1 min-w-[220px]">
          <p className="font-medium text-slate-800">{doc.label}</p>
          <p className="text-xs text-slate-400">{doc.ref} {doc.mandatory ? "· mandatory for handover" : "· recommended"}</p>
        </div>
        <select className="input !w-36" value={doc.status} onChange={(e) => setStatus(e.target.value)}>
          {STATUS_OPTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <button className="btn-2" onClick={() => setOpen(!open)}>{open ? "Close" : "Open"}</button>
      </div>
      {open && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          {doc.kind === "certificate" && (
            <p className="text-sm text-slate-600">
              Generate and print this certificate pre-populated from project data:&nbsp;
              <CertLink cert={doc.cert} />
              {doc.sign_date && <span className="ml-2 text-xs text-slate-400">Signed {doc.signed_by && `by ${doc.signed_by}`} {fmtDate(doc.sign_date)}</span>}
            </p>
          )}
          {doc.kind === "upload" && (
            <>
              <UploadControl doc={doc} reload={reload} />
              {doc.checklist && <MetaChecklist doc={doc} reload={reload} />}
            </>
          )}
          {doc.kind === "logbook" && <Logbook reload={reload} />}
          {doc.kind === "cause_effect" && <CauseEffect reload={reload} />}
          {doc.kind === "detector_selection" && <DetectorSelection reload={reload} />}
          {doc.kind === "battery_calc" && <BatteryCalc reload={reload} />}
        </div>
      )}
    </div>
  );
}

function CertLink({ cert }) {
  const { project } = useProject();
  return (
    <Link className="font-semibold text-red-700 underline" to={`/project/${project.id}/certificate/${cert}`}>
      open certificate {cert} →
    </Link>
  );
}

export default function HandoverDocs() {
  const { project, summary, saveProject } = useProject();
  const gate = summary.handover_gate;
  const handedOver = project.status === "handover" || project.status === "maintenance";

  const markHandedOver = async () => {
    if (await saveProject({ status: "handover", handover_date: project.handover_date || today() }))
      alert("Project marked as handed over.");
  };

  return (
    <div>
      <Section
        title="Handover documents — status dashboard"
        clause="38 / 40.2e"
        intro="All mandatory documents must be green before the project can be marked as handed over."
        right={
          handedOver
            ? <Badge tone="green">Handed over {fmtDate(project.handover_date)}</Badge>
            : <button className="btn" disabled={!gate.ready} onClick={markHandedOver}>Mark project as Handed Over</button>
        }
      >
        {!gate.ready && !handedOver && (
          <Alert tone="red">
            <b>Cannot proceed to handover:</b>
            <ul className="ml-4 mt-1 list-disc">{gate.blockers.map((b, i) => <li key={i}>{b}</li>)}</ul>
          </Alert>
        )}
        {gate.ready && !handedOver && <Alert tone="green">All mandatory requirements met — the project can be marked as handed over.</Alert>}
      </Section>
      {summary.documents.map((d) => <DocCard key={d.key} doc={d} />)}
    </div>
  );
}
