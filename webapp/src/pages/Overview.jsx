import React from "react";
import { Link } from "react-router-dom";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Alert, ProgressBar, Rag, Badge } from "../components/ui.jsx";
import { fmtDate } from "../api.js";

const STAGE_ORDER = ["setup", "pre_install", "installation", "commissioning", "soak_test", "handover", "maintenance"];

export default function Overview() {
  const { project, summary, saveProject } = useProject();
  const g = summary.handover_gate;

  const advance = async () => {
    const i = STAGE_ORDER.indexOf(project.status);
    if (i < STAGE_ORDER.length - 1) {
      let next = STAGE_ORDER[i + 1];
      if (next === "soak_test" && !summary.soak.required) next = "handover";
      await saveProject({ status: next });
    }
  };
  const back = async () => {
    const i = STAGE_ORDER.indexOf(project.status);
    if (i > 0) await saveProject({ status: STAGE_ORDER[i - 1] });
  };

  return (
    <div>
      <Section
        title="Project stage"
        right={
          <div className="flex gap-2">
            <button className="btn-2" onClick={back} disabled={project.status === "setup"}>← Previous stage</button>
            <button className="btn" onClick={advance} disabled={project.status === "maintenance"}>Advance stage →</button>
          </div>
        }
        intro={`Current stage: ${project.status.replace("_", " ")} · Start ${fmtDate(project.start_date)} · Target handover ${fmtDate(project.target_handover_date)}${project.handover_date ? ` · Handed over ${fmtDate(project.handover_date)}` : ""}`}
      >
        {project.status !== "maintenance" && (
          g.ready
            ? <Alert tone="green">All mandatory handover requirements are met — the project can be marked as handed over.</Alert>
            : (
              <Alert tone="red">
                <b>Handover is blocked until the following are resolved (clause 38 / 40):</b>
                <ul className="ml-4 mt-1 list-disc">{g.blockers.map((b, i) => <li key={i}>{b}</li>)}</ul>
              </Alert>
            )
        )}
        {summary.false_alarms.alerts.map((a, i) => <Alert key={i} tone="amber">{a.text}</Alert>)}
      </Section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Section title="Checklist progress">
          {[
            ["Pre-installation (cl. 34.1 / 5)", summary.checklists.pre_install, "pre-install"],
            ["Installation (cl. 34–36)", summary.checklists.installation, "installation"],
            ["Commissioning (cl. 37.4)", summary.checklists.commissioning, "commissioning"],
            ["User responsibilities (cl. 40 / Sec. 8)", summary.checklists.user_responsibilities, "user-responsibilities"],
          ].map(([label, p, path]) => (
            <Link to={`../${path}`} key={label} className="mb-3 block">
              <p className="mb-1 text-sm text-slate-600">{label}</p>
              <ProgressBar value={p.closed} total={p.total} />
            </Link>
          ))}
        </Section>

        <Section title="Handover documents" right={<Link className="text-sm text-red-700 underline" to="../handover-docs">Open module →</Link>}>
          <ul className="space-y-1.5">
            {summary.documents.map((d) => (
              <li key={d.key} className="flex items-center gap-2 text-sm">
                <Rag rag={d.rag} />
                <span className="flex-1 text-slate-700">{d.label}</span>
                {d.mandatory && <Badge tone={d.rag === "green" ? "green" : "red"}>mandatory</Badge>}
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Key facts">
        <div className="grid grid-cols-2 gap-3 text-sm text-slate-700 md:grid-cols-4">
          <div><p className="label">Automatic detectors</p>{project.num_auto_detectors || 0}</div>
          <div><p className="label">Manual call points</p>{project.num_mcps || 0} <span className="text-xs text-slate-400">(spares req'd: {summary.spare_mcp_required})</span></div>
          <div><p className="label">ARC connection</p>{project.arc_required ? "Yes" : "No"}</div>
          <div><p className="label">Soak test</p>{summary.soak.required ? `Required — ${project.soak_duration_weeks} week(s) min` : "Not required"}</div>
          <div><p className="label">Third-party verification</p>{project.verification_required ? "Required (cl. 41)" : "No"}</div>
          <div><p className="label">Designer</p>{project.designer || "—"}</div>
          <div><p className="label">Installer</p>{project.installer || "—"}</div>
          <div><p className="label">Commissioning engineer</p>{project.commissioner || "—"}</div>
        </div>
      </Section>
    </div>
  );
}
