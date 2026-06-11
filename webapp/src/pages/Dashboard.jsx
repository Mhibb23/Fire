import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, fmtDate } from "../api.js";
import { Badge, Field, StagePipeline, Section } from "../components/ui.jsx";

const CATEGORIES = ["M", "L1", "L2", "L3", "L4", "L5", "P1", "P2"];

function NewProjectForm({ onCreated }) {
  const [f, setF] = useState({ name: "", reference: "", address: "", client: "", system_category: "L1", num_auto_detectors: 0 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const navigate = useNavigate();

  const create = async () => {
    if (!f.name.trim()) return alert("Enter a project name.");
    const p = await api.post("/api/projects", f);
    onCreated();
    navigate(`/project/${p.id}/setup`);
  };

  return (
    <Section title="New project">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Project name *"><input className="input" value={f.name} onChange={set("name")} /></Field>
        <Field label="Unique reference"><input className="input" value={f.reference} onChange={set("reference")} /></Field>
        <Field label="Site address"><input className="input" value={f.address} onChange={set("address")} /></Field>
        <Field label="Client / purchaser"><input className="input" value={f.client} onChange={set("client")} /></Field>
        <Field label="System category (BS 5839-1)">
          <input className="input" value={f.system_category} onChange={set("system_category")} list="cats" placeholder="e.g. L1/P1" />
          <datalist id="cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="No. of automatic detectors" hint="More than 50 → soak test auto-flagged (cl. 33.5)">
          <input className="input" type="number" value={f.num_auto_detectors} onChange={set("num_auto_detectors")} />
        </Field>
      </div>
      <div className="mt-3">
        <button className="btn" onClick={create}>Create project</button>
        <span className="ml-2 text-xs text-slate-400">Full details are completed on the Setup page.</span>
      </div>
    </Section>
  );
}

export default function Dashboard() {
  const [projects, setProjects] = useState(null);
  const [meta, setMeta] = useState(null);
  const [showNew, setShowNew] = useState(false);

  const load = async () => {
    setProjects(await api.get("/api/projects"));
    setMeta(await api.get("/api/meta"));
  };
  useEffect(() => { load(); }, []);

  if (!projects || !meta) return <p className="p-8 text-slate-500">Loading…</p>;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Projects</h1>
          <p className="text-sm text-slate-500">{projects.length} project(s) — stage flow: Setup → Pre-Install → Installation → Commissioning → Soak Test → Handover → Maintenance</p>
        </div>
        <button className="btn" onClick={() => setShowNew(!showNew)}>{showNew ? "Close" : "＋ New project"}</button>
      </div>

      {showNew && <NewProjectForm onCreated={() => { setShowNew(false); load(); }} />}

      {projects.length === 0 && !showNew && (
        <div className="card text-center text-slate-500">
          No projects yet — click <b>＋ New project</b> to start your first supply &amp; commission project.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {projects.map((p) => (
          <Link key={p.id} to={`/project/${p.id}/overview`} className="card block hover:border-red-300 hover:shadow">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-800">{p.name} {p.reference && <span className="text-slate-400 font-normal">· {p.reference}</span>}</h2>
                <p className="text-xs text-slate-500">{p.address || "No address"} {p.client ? `· ${p.client}` : ""}</p>
              </div>
              <div className="flex items-center gap-2">
                {p.system_category && <Badge tone="blue">Cat {p.system_category}</Badge>}
                {p.soak_required && <Badge tone="amber">Soak test</Badge>}
                {p.fa_alerts > 0 && <Badge tone="red">{p.fa_alerts} FA alert(s)</Badge>}
                {p.handover_ready && p.status !== "maintenance" && <Badge tone="green">Handover ready</Badge>}
              </div>
            </div>
            <StagePipeline stages={meta.stages} index={p.stage_index} />
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>Handover docs: <b className={p.docs_green === p.docs_total ? "text-green-600" : "text-slate-700"}>{p.docs_green}/{p.docs_total}</b></span>
              <span>Detectors: {p.num_auto_detectors || 0}</span>
              <span>Target handover: {fmtDate(p.target_handover_date)}</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
