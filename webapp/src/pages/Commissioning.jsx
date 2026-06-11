import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Alert, Badge } from "../components/ui.jsx";
import Checklist from "../components/Checklist.jsx";
import Variations from "../components/Variations.jsx";
import { api, fmtDate, today } from "../api.js";

function SplLog() {
  const { project, collections, reload } = useProject();
  const [f, setF] = useState({ location: "", measurement_point: "", reading_dba: "", minimum_required: 65, date_measured: today() });
  const rows = collections.spl_readings;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async () => {
    if (!f.location.trim() || f.reading_dba === "") return alert("Enter at least a location and a reading.");
    await api.post(`/api/projects/${project.id}/spl_readings`, f);
    setF({ ...f, location: "", measurement_point: "", reading_dba: "" });
    reload();
  };
  const del = async (id) => { await api.del(`/api/items/spl_readings/${id}`); reload(); };
  const fails = rows.filter((r) => r.pass_fail === "fail").length;

  return (
    <Section
      title="Sound pressure level log"
      clause="15"
      intro="Minimum 65 dB(A) in general areas, 75 dB(A) at bedhead in sleeping premises, maximum 120 dB(A). Pass/fail is calculated automatically against the selected minimum."
    >
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-6">
        <input className="input" placeholder="Location / zone / room" value={f.location} onChange={set("location")} />
        <input className="input" placeholder="Measurement point" value={f.measurement_point} onChange={set("measurement_point")} />
        <input className="input" type="number" placeholder="Reading dB(A)" value={f.reading_dba} onChange={set("reading_dba")} />
        <select className="input" value={f.minimum_required} onChange={set("minimum_required")}>
          <option value={65}>Min 65 dB(A) — general</option>
          <option value={75}>Min 75 dB(A) — bedhead (sleeping)</option>
        </select>
        <input className="input" type="date" value={f.date_measured} onChange={set("date_measured")} />
        <button className="btn-2" onClick={add}>Add reading</button>
      </div>
      {fails > 0 && <Alert tone="red">{fails} reading(s) below the required minimum — remedial action required before commissioning can complete.</Alert>}
      {rows.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs text-slate-500">
            <th className="py-1">Location</th><th>Point</th><th>dB(A)</th><th>Required</th><th>Result</th><th>Date</th><th></th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5">{r.location}</td><td>{r.measurement_point}</td>
                <td>{r.reading_dba}</td><td>≥{r.minimum_required}</td>
                <td><Badge tone={r.pass_fail === "pass" ? "green" : "red"}>{r.pass_fail}</Badge></td>
                <td>{fmtDate(r.date_measured)}</td>
                <td><button className="text-xs text-slate-400 underline" onClick={() => del(r.id)}>delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  );
}

function SoakTest() {
  const { project, collections, summary, reload } = useProject();
  const soak = collections.soak_tests[0];
  const [fa, setFa] = useState("");

  if (!summary.soak.required && !soak) {
    return (
      <Section title="Soak test" clause="33.5">
        <p className="text-sm text-slate-500">
          Not required — the system has {project.num_auto_detectors || 0} automatic detectors (soak test is mandatory above 50).
        </p>
      </Section>
    );
  }

  const start = async () => {
    await api.post(`/api/projects/${project.id}/soak_tests`, {
      start_date: today(), arc_disabled_confirmed: false, mcp_not_in_use_confirmed: false,
      outcome: "in_progress", false_alarm_count: 0, notes: "",
    });
    reload();
  };
  const upd = async (fields) => {
    try {
      await api.put(`/api/items/soak_tests/${soak.id}`, fields);
    } catch (e) { alert(e.message); }
    reload();
  };
  const addFa = async () => {
    if (!fa.trim()) return;
    await upd({
      false_alarm_count: (soak.false_alarm_count || 0) + 1,
      notes: `${soak.notes ? soak.notes + "\n" : ""}${today()}: ${fa}`,
    });
    setFa("");
  };

  return (
    <Section
      title={`Soak test — required (${project.num_auto_detectors} automatic detectors)`}
      clause="33.5"
      intro={`Minimum duration ${Math.max(1, project.soak_duration_weeks)} week(s). The ARC connection must be disabled and all manual call points must carry a "NOT IN USE" indication for the duration of the soak period.`}
    >
      {!soak ? (
        <button className="btn" onClick={start}>Start soak test (record start date today)</button>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="label">Start date</label>
              <input className="input" type="date" value={soak.start_date || ""} onChange={(e) => upd({ start_date: e.target.value })} />
            </div>
            <div>
              <label className="label">Completion date</label>
              <input className="input" type="date" value={soak.end_date || ""} onChange={(e) => upd({ end_date: e.target.value })} />
            </div>
            <div>
              <label className="label">Outcome</label>
              <select className="input" value={soak.outcome || "in_progress"} onChange={(e) => upd({ outcome: e.target.value })}>
                <option value="in_progress">In progress</option>
                <option value="pass">Pass</option>
                <option value="extended">Extended</option>
                <option value="fail">Fail — remedial action</option>
              </select>
            </div>
            <Badge tone={soak.outcome === "pass" ? "green" : soak.outcome === "fail" ? "red" : "amber"}>
              {soak.outcome === "pass" ? "Passed" : soak.outcome === "fail" ? "Failed" : soak.outcome === "extended" ? "Extended" : "In progress"}
            </Badge>
          </div>
          <div className="flex flex-col gap-1 text-sm text-slate-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!soak.arc_disabled_confirmed} onChange={(e) => upd({ arc_disabled_confirmed: e.target.checked })} />
              ARC connection disabled during soak test (mandatory)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!soak.mcp_not_in_use_confirmed} onChange={(e) => upd({ mcp_not_in_use_confirmed: e.target.checked })} />
              Manual call points carry "NOT IN USE" indication (mandatory)
            </label>
          </div>
          <div>
            <p className="label">False alarms during soak period: <b>{soak.false_alarm_count || 0}</b></p>
            <div className="flex gap-2">
              <input className="input flex-1" placeholder="Record a false alarm with investigation notes…" value={fa} onChange={(e) => setFa(e.target.value)} />
              <button className="btn-2" onClick={addFa}>Record false alarm</button>
            </div>
            {soak.notes && <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-2 text-xs text-slate-600">{soak.notes}</pre>}
          </div>
        </div>
      )}
    </Section>
  );
}

export default function Commissioning() {
  const { collections, summary, reload } = useProject();
  const items = collections.checklist_items.filter((i) => i.stage === "commissioning");
  const done = summary.checklists.commissioning.done;
  const batteryItem = items.find((i) => i.rule === "battery_date_label");

  return (
    <div>
      <Section title="Commissioning checklist" clause="37.4">
        {done ? (
          <Alert tone="green">
            Commissioning checklist complete — generate the <b>Commissioning Certificate</b> (Annex G, Figure G.3):&nbsp;
            <Link className="font-semibold underline" to="../certificates">open Certificates →</Link>
          </Alert>
        ) : batteryItem && batteryItem.status !== "complete" && (
          <Alert tone="amber">
            Commissioning cannot be marked complete until the <b>battery date of installation label</b> is confirmed (clause 37.8).
          </Alert>
        )}
        <Checklist items={items} reload={reload} />
      </Section>
      <SplLog />
      <SoakTest />
      <Variations stage="Commissioning" />
    </div>
  );
}
