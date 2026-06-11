import React, { useState } from "react";
import { useProject } from "../pages/ProjectLayout.jsx";
import { Section, Badge } from "./ui.jsx";
import { api, fmtDate, today } from "../api.js";

// Agreed variations from BS 5839-1:2025 (clause 6) — recordable at every
// stage; each variation must be signed off.
export default function Variations({ stage }) {
  const { project, collections, reload } = useProject();
  const [f, setF] = useState({ description: "", clause_ref: "", agreed_by: "" });
  const rows = collections.variations;

  const add = async () => {
    if (!f.description.trim()) return alert("Describe the variation.");
    await api.post(`/api/projects/${project.id}/variations`, { ...f, stage, date: today(), signed_off: false });
    setF({ description: "", clause_ref: "", agreed_by: "" });
    reload();
  };
  const signOff = async (row) => {
    const by = prompt("Signed off by (name / position):", row.agreed_by || "");
    if (by === null) return;
    await api.put(`/api/items/variations/${row.id}`, { signed_off: true, agreed_by: by, sign_date: today() });
    reload();
  };
  const del = async (row) => {
    if (!confirm("Delete this variation record?")) return;
    await api.del(`/api/items/variations/${row.id}`);
    reload();
  };

  return (
    <Section
      title="Agreed variations from BS 5839-1:2025"
      clause="6"
      intro="Record any variation from the recommendations of the standard. Every variation must be agreed and signed off."
    >
      {rows.length > 0 && (
        <ul className="mb-3 space-y-2">
          {rows.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-2 rounded border border-slate-200 px-3 py-2 text-sm">
              <span className="flex-1 min-w-[200px]">
                <b>{v.clause_ref && `cl. ${v.clause_ref} — `}</b>{v.description}
                <span className="ml-2 text-xs text-slate-400">{v.stage} · {fmtDate(v.date)}</span>
              </span>
              {v.signed_off
                ? <Badge tone="green">Signed off by {v.agreed_by} {fmtDate(v.sign_date)}</Badge>
                : <button className="btn-2" onClick={() => signOff(v)}>Sign off</button>}
              <button className="text-xs text-slate-400 underline" onClick={() => del(v)}>delete</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <input className="input w-28" placeholder="Clause ref" value={f.clause_ref} onChange={(e) => setF({ ...f, clause_ref: e.target.value })} />
        <input className="input flex-1 min-w-[220px]" placeholder="Variation description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <button className="btn-2" onClick={add}>Add variation</button>
      </div>
    </Section>
  );
}
