import React from "react";
import { Link } from "react-router-dom";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Badge } from "../components/ui.jsx";

const CERTS = [
  { cert: "G1", label: "Design Certificate", fig: "Figure G.1", when: "On completion of design, before installation." },
  { cert: "G2", label: "Installation Certificate", fig: "Figure G.2", when: "When all installation tasks are complete and wiring tested per clause 36." },
  { cert: "G3", label: "Commissioning Certificate", fig: "Figure G.3", when: "When the clause 37.4 commissioning checklist is complete." },
  { cert: "G4", label: "Acceptance Certificate", fig: "Figure G.4", when: "Signed by the purchaser/client representative at handover." },
  { cert: "G5", label: "Verification Certificate", fig: "Figure G.5", when: "Only if third-party verification was required (clause 41)." },
  { cert: "G6", label: "Inspection and Servicing Certificate", fig: "Figure G.6", when: "After each 6-monthly maintenance visit (clause 43)." },
  { cert: "G7", label: "Extensions or Modifications Certificate", fig: "Figure G.7", when: "After any extension or modification to the system." },
];

export default function Certificates() {
  const { project } = useProject();
  return (
    <Section
      title="Certificate generator"
      clause="Annex G"
      intro='Each certificate opens pre-populated from project data in a print-ready format — use your browser&apos;s Print dialog and choose "Save as PDF" to produce the PDF, or print directly for wet signatures.'
    >
      <ul className="space-y-2">
        {CERTS.map((c) => (
          <li key={c.cert} className="flex flex-wrap items-center gap-3 rounded border border-slate-200 p-3">
            <Badge tone="blue">{c.fig}</Badge>
            <div className="flex-1 min-w-[200px]">
              <p className="text-sm font-medium text-slate-800">{c.label}</p>
              <p className="text-xs text-slate-400">{c.when}</p>
            </div>
            {c.cert === "G5" && !project.verification_required && <Badge>not required for this project</Badge>}
            <Link className="btn" to={`/project/${project.id}/certificate/${c.cert}`}>Generate / print</Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
