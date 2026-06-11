import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Alert, Badge } from "../components/ui.jsx";
import Checklist from "../components/Checklist.jsx";
import Variations from "../components/Variations.jsx";
import { api, fmtDate, today } from "../api.js";

const TEST_TYPES = [
  { key: "insulation_resistance", label: "Insulation resistance", unit: "MΩ", hint: "≥2 MΩ at 500 V DC (cl. 36)" },
  { key: "earth_continuity", label: "Earth continuity", unit: "Ω" },
  { key: "earth_loop_impedance", label: "Earth fault loop impedance", unit: "Ω", hint: "mains supply circuits" },
  { key: "circuit_resistance", label: "Circuit resistance", unit: "Ω", hint: "if specified by manufacturer" },
  { key: "polarity", label: "Polarity check", unit: "" },
];

function WiringTests() {
  const { project, collections, reload } = useProject();
  const [f, setF] = useState({ circuit_ref: "", test_type: "insulation_resistance", result_value: "", pass_fail: "pass", test_date: today(), engineer_name: "" });
  const rows = collections.wiring_tests;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async () => {
    if (!f.circuit_ref.trim()) return alert("Enter the circuit / zone reference.");
    await api.post(`/api/projects/${project.id}/wiring_tests`, f);
    setF({ ...f, circuit_ref: "", result_value: "" });
    reload();
  };
  const del = async (id) => { await api.del(`/api/items/wiring_tests/${id}`); reload(); };
  const type = TEST_TYPES.find((t) => t.key === f.test_type);

  return (
    <Section
      title="Wiring test records"
      clause="36"
      intro="Insulation resistance (minimum 2 MΩ at 500 V DC between conductors and to earth), earth continuity, earth fault loop impedance, circuit resistance and polarity."
    >
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-6">
        <input className="input" placeholder="Circuit / zone ref" value={f.circuit_ref} onChange={set("circuit_ref")} />
        <select className="input" value={f.test_type} onChange={set("test_type")}>
          {TEST_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
        <input className="input" placeholder={`Result ${type.unit && `(${type.unit})`}`} value={f.result_value} onChange={set("result_value")} />
        <select className="input" value={f.pass_fail} onChange={set("pass_fail")}>
          <option value="pass">Pass</option><option value="fail">Fail</option>
        </select>
        <input className="input" type="date" value={f.test_date} onChange={set("test_date")} />
        <input className="input" placeholder="Engineer" value={f.engineer_name} onChange={set("engineer_name")} />
      </div>
      {type?.hint && <p className="mb-2 -mt-1 text-xs text-slate-400">{type.hint}</p>}
      <button className="btn-2 mb-3" onClick={add}>Add test record</button>

      {rows.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs text-slate-500">
            <th className="py-1">Circuit/Zone</th><th>Test</th><th>Result</th><th>Pass/Fail</th><th>Date</th><th>Engineer</th><th></th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5">{r.circuit_ref}</td>
                <td>{TEST_TYPES.find((t) => t.key === r.test_type)?.label || r.test_type}</td>
                <td>{r.result_value}</td>
                <td><Badge tone={r.pass_fail === "pass" ? "green" : "red"}>{r.pass_fail}</Badge></td>
                <td>{fmtDate(r.test_date)}</td>
                <td>{r.engineer_name}</td>
                <td><button className="text-xs text-slate-400 underline" onClick={() => del(r.id)}>delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  );
}

export default function Installation() {
  const { collections, summary, reload } = useProject();
  const items = collections.checklist_items.filter((i) => i.stage === "installation");
  const done = summary.checklists.installation.done;
  return (
    <div>
      <Section title="Installation tasks" clause="Section 4 / 34–36">
        {done && (
          <Alert tone="green">
            All installation tasks are complete — generate the <b>Installation Certificate</b> (Annex G, Figure G.2) now:&nbsp;
            <Link className="font-semibold underline" to="../certificates">open Certificates →</Link>
          </Alert>
        )}
        <Checklist items={items} reload={reload} />
      </Section>
      <WiringTests />
      <Variations stage="Installation" />
    </div>
  );
}
