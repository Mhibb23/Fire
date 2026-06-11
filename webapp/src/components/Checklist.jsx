import React, { useState } from "react";
import { api, fmtDate } from "../api.js";
import { Clause, ProgressBar } from "./ui.jsx";

const STATUSES = [
  { key: "pending", label: "Pending", cls: "bg-slate-100 text-slate-600" },
  { key: "complete", label: "Complete", cls: "bg-green-600 text-white" },
  { key: "na", label: "N/A", cls: "bg-slate-400 text-white" },
];

function Item({ item, onChange }) {
  const [notes, setNotes] = useState(item.notes || "");
  const [by, setBy] = useState(item.completed_by || "");
  const [open, setOpen] = useState(false);

  const setStatus = (status) => onChange(item.id, { status });
  const saveNotes = () => onChange(item.id, { notes, completed_by: by });

  return (
    <li className="border-b border-slate-100 py-2 last:border-0">
      <div className="flex flex-wrap items-start gap-2">
        <div className="flex-1 min-w-[220px]">
          <p className={`text-sm ${item.status === "complete" ? "text-slate-400 line-through" : item.status === "na" ? "text-slate-400 italic" : "text-slate-800"}`}>
            {item.description}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <Clause>{item.item_ref}</Clause>
            {item.date_completed && <span>done {fmtDate(item.date_completed)}</span>}
            {item.completed_by && <span>by {item.completed_by}</span>}
            {item.notes && !open && <span className="italic truncate max-w-[300px]">“{item.notes}”</span>}
            <button className="underline" onClick={() => setOpen(!open)}>{open ? "hide notes" : "notes"}</button>
          </div>
        </div>
        <div className="flex gap-1">
          {STATUSES.map((s) => (
            <button
              key={s.key}
              onClick={() => setStatus(s.key)}
              className={`rounded px-2 py-1 text-xs font-medium ${item.status === s.key ? s.cls : "bg-white border border-slate-200 text-slate-500 hover:bg-slate-50"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {open && (
        <div className="mt-2 flex flex-wrap gap-2">
          <input className="input flex-1 min-w-[200px]" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <input className="input w-44" placeholder="Completed by" value={by} onChange={(e) => setBy(e.target.value)} />
          <button className="btn-2" onClick={saveNotes}>Save notes</button>
        </div>
      )}
    </li>
  );
}

export default function Checklist({ items, reload }) {
  const onChange = async (id, fields) => {
    await api.put(`/api/items/checklist_items/${id}`, fields);
    reload();
  };
  const closed = items.filter((i) => i.status === "complete" || i.status === "na").length;
  return (
    <div>
      <div className="mb-2"><ProgressBar value={closed} total={items.length} /></div>
      <ul>{items.map((i) => <Item key={i.id} item={i} onChange={onChange} />)}</ul>
    </div>
  );
}
