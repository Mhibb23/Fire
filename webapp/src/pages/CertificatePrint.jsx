import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, fmtDate, today } from "../api.js";

const CERT_DEFS = {
  G1: {
    title: "DESIGN CERTIFICATE", fig: "Figure G.1", docKey: "design_cert", signRole: "Competent designer",
    declaration: "Certificate of design for the fire detection and fire alarm system at the premises below. I/we being the competent person(s) responsible for the design of the system, certify that the design conforms to the recommendations of Section 2 of BS 5839-1:2025 except for the variations stated.",
    checks: [
      "Measures to limit false alarms have been considered and incorporated (clause 32 / Figure G.1 checklist)",
      "A false alarm risk assessment was completed for each major area (clause 32.1)",
      "Detector selection rationale documented per Annex D",
      "Standby battery capacity calculated per Annex E",
      "Sound pressure level design checks completed (clause 15)",
    ],
    extras: ["soak_recommendation", "verification_recommendation"],
  },
  G2: {
    title: "INSTALLATION CERTIFICATE", fig: "Figure G.2", docKey: "install_cert", signRole: "Competent installer",
    declaration: "Certificate of installation for the fire detection and fire alarm system at the premises below. I/we being the competent person(s) responsible for the installation, certify that the work for which I/we have been responsible conforms to the recommendations of Section 4 of BS 5839-1:2025 except for the variations stated.",
    checks: [
      "The wiring has been tested in accordance with clause 36 (insulation resistance, earth continuity, earth fault loop impedance, polarity)",
      "As-fitted drawings have been supplied to the purchaser",
    ],
    extras: ["extent", "spec_ref"],
  },
  G3: {
    title: "COMMISSIONING CERTIFICATE", fig: "Figure G.3", docKey: "comm_cert", signRole: "Competent commissioning engineer",
    declaration: "Certificate of commissioning for the fire detection and fire alarm system at the premises below. I/we being the competent person(s) responsible for commissioning, certify that the system conforms to the recommendations of clause 37 of BS 5839-1:2025 except for the variations stated.",
    checks: [
      "All equipment is operating correctly",
      "The standard of installation work is acceptable",
      "The entire system has been inspected and tested in accordance with clause 37.4",
      "There is no obvious potential for an unacceptable rate of false alarms (clause 33)",
      "The documentation described in clause 38 has been provided to the user",
    ],
    extras: ["extent", "outstanding_works", "fa_causes_review", "soak_period"],
  },
  G4: {
    title: "ACCEPTANCE CERTIFICATE", fig: "Figure G.4", docKey: "acceptance_cert", signRole: "Purchaser / client representative",
    declaration: "Certificate of acceptance of the fire detection and fire alarm system at the premises below. I/we being the purchaser or a person acting on the purchaser's behalf, accept the system on the basis of the confirmations below.",
    checks: [
      "The installation appears satisfactory",
      "The system is capable of giving a fire alarm signal",
      "Transmission of alarm signals to the Alarm Receiving Centre is operating correctly (if applicable)",
      "A zone plan is displayed adjacent to all control and indicating equipment (clause 22.2.5)",
      "As-fitted drawings have been received",
      "Operating and maintenance instructions (O&M manual) have been received",
      "Design, Installation and Commissioning certificates have been received",
      "The logbook has been received",
      "The electrical installation certificate (BS 7671) has been received",
    ],
  },
  G5: {
    title: "VERIFICATION CERTIFICATE", fig: "Figure G.5", docKey: "verification_cert", signRole: "Verifier",
    declaration: "Certificate of verification of the fire detection and fire alarm system at the premises below. I/we certify that, on the basis of the verification process agreed with the purchaser (clause 41), the system complies with the agreed requirements except for the variations stated.",
    checks: ["The scope of verification agreed with the purchaser has been completed"],
    extras: ["extent"],
  },
  G6: {
    title: "INSPECTION AND SERVICING CERTIFICATE", fig: "Figure G.6", docKey: null, signRole: "Service engineer",
    declaration: "Certificate of inspection and servicing of the fire detection and fire alarm system at the premises below, carried out in accordance with clause 43 of BS 5839-1:2025 except for the variations stated.",
    checks: [
      "Logbook reviewed and system history checked",
      "Visual inspection for building changes affecting the system completed",
      "Battery tests and power supply checks completed",
      "CIE functions tested",
      "ARC transmission tested (if applicable)",
      "False alarm rate reviewed (clause 31)",
    ],
    extras: ["extent", "outstanding_works"],
  },
  G7: {
    title: "EXTENSIONS OR MODIFICATIONS CERTIFICATE", fig: "Figure G.7", docKey: null, signRole: "Competent person",
    declaration: "Certificate for an extension or modification to the fire detection and fire alarm system at the premises below. I/we certify that the extension/modification work conforms to the recommendations of BS 5839-1:2025 except for the variations stated.",
    checks: [
      "The modified parts of the system have been tested and operate correctly",
      "Records and as-fitted drawings have been updated",
      "The zone plan remains correct (or has been updated)",
    ],
    extras: ["extent"],
  },
};

const EXTRA_LABELS = {
  extent: "Extent of system / work covered by this certificate",
  spec_ref: "Specification reference",
  outstanding_works: "Outstanding works (to be completed before/after go-live)",
  fa_causes_review: "Potential causes of false alarms to be reviewed at first service visit",
  soak_period: "Soak test period",
  soak_recommendation: "Soak test recommendation",
  verification_recommendation: "Verification recommendation",
};

export default function CertificatePrint() {
  const { id, cert } = useParams();
  const def = CERT_DEFS[cert];
  const [data, setData] = useState(null);
  const [sig, setSig] = useState({ name: "", position: "", company: "", date: today() });
  const [extras, setExtras] = useState({});
  const [ticked, setTicked] = useState([]);

  useEffect(() => {
    api.get(`/api/projects/${id}`).then((d) => {
      setData(d);
      const p = d.project;
      const defaults = {
        G1: p.designer, G2: p.installer, G3: p.commissioner, G4: p.client, G5: "", G6: "", G7: "",
      };
      setSig((s) => ({ ...s, name: defaults[cert] || "" }));
      setExtras({
        soak_period: p.soak_required ? `${Math.max(1, p.soak_duration_weeks)} week(s) minimum (clause 33.5)` : "Not required",
        soak_recommendation: p.soak_required ? `Soak test required — ${p.num_auto_detectors} automatic detectors (clause 33.5)` : "Not required (≤50 automatic detectors)",
        verification_recommendation: p.verification_required ? "Third-party verification required (clause 41)" : "Not required",
        extent: "Entire fire detection and fire alarm system",
      });
      setTicked(def ? def.checks.map((_, i) => i) : []);
    });
  }, [id, cert]);

  if (!def) return <p className="p-8">Unknown certificate type.</p>;
  if (!data) return <p className="p-8 text-slate-500">Loading…</p>;
  const { project, collections, summary } = data;
  const variations = collections.variations;

  const markSigned = async () => {
    if (!def.docKey) return;
    const row = summary.documents.find((d) => d.key === def.docKey);
    if (!row?.row_id) return;
    await api.put(`/api/items/documents/${row.row_id}`, {
      status: "complete", signed_by: sig.name, sign_date: sig.date, generated_date: today(),
    });
    alert(`${def.title} marked as signed & complete in the handover documents dashboard.`);
  };

  return (
    <div className="mx-auto max-w-3xl bg-white p-8 print:p-0">
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <button className="btn" onClick={() => window.print()}>Print / Save as PDF</button>
        {def.docKey && <button className="btn-2" onClick={markSigned}>Mark as signed & complete</button>}
        <Link className="btn-2" to={`/project/${id}/certificates`}>← Back to project</Link>
      </div>

      <div className="border-2 border-slate-800 p-6">
        <header className="mb-4 border-b-2 border-slate-800 pb-3 text-center">
          <h1 className="text-xl font-bold tracking-wide">{def.title}</h1>
          <p className="text-sm">Fire detection and fire alarm system for buildings — BS 5839-1:2025, Annex G ({def.fig})</p>
        </header>

        <table className="mb-4 w-full text-sm">
          <tbody>
            {[
              ["Certificate reference", `${project.reference || project.id}-${cert}`],
              ["Premises / site address", project.address || "—"],
              ["Project", `${project.name}${project.reference ? ` (ref ${project.reference})` : ""}`],
              ["Client / purchaser", project.client || "—"],
              ["System description", `Category ${project.system_category || "—"} fire detection and fire alarm system · ${project.num_auto_detectors || 0} automatic detector(s) · ${project.num_mcps || 0} manual call point(s) · ARC connection: ${project.arc_required ? "Yes" : "No"}`],
            ].map(([k, v]) => (
              <tr key={k} className="border-b border-slate-300">
                <td className="w-56 py-1.5 pr-2 align-top font-semibold">{k}</td>
                <td className="py-1.5">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mb-4 text-sm leading-relaxed">{def.declaration}</p>

        {(def.extras || []).map((key) => (
          <div key={key} className="mb-3 text-sm">
            <p className="font-semibold">{EXTRA_LABELS[key]}:</p>
            <input
              className="mt-1 w-full border-b border-dotted border-slate-400 bg-transparent px-1 py-0.5 text-sm focus:outline-none"
              value={extras[key] || ""}
              onChange={(e) => setExtras({ ...extras, [key]: e.target.value })}
            />
          </div>
        ))}

        <div className="mb-4">
          <p className="mb-1 text-sm font-semibold">Confirmations:</p>
          <ul className="space-y-1 text-sm">
            {def.checks.map((c, i) => (
              <li key={i} className="flex items-start gap-2">
                <input type="checkbox" className="mt-0.5" checked={ticked.includes(i)}
                  onChange={() => setTicked(ticked.includes(i) ? ticked.filter((x) => x !== i) : [...ticked, i])} />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-4">
          <p className="mb-1 text-sm font-semibold">Variations from BS 5839-1:2025 (clause 6):</p>
          {variations.length === 0 ? (
            <p className="text-sm italic text-slate-500">None recorded.</p>
          ) : (
            <table className="w-full border border-slate-300 text-sm">
              <thead><tr className="border-b border-slate-300 bg-slate-50 text-left"><th className="p-1.5">Clause</th><th className="p-1.5">Variation</th><th className="p-1.5">Agreed / signed off</th></tr></thead>
              <tbody>
                {variations.map((v) => (
                  <tr key={v.id} className="border-b border-slate-200">
                    <td className="p-1.5">{v.clause_ref || "—"}</td>
                    <td className="p-1.5">{v.description}</td>
                    <td className="p-1.5">{v.signed_off ? `${v.agreed_by} — ${fmtDate(v.sign_date)}` : "Not yet signed off"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-6 border-t-2 border-slate-800 pt-4 text-sm">
          <p className="mb-2 font-semibold">Signature — {def.signRole}</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            {[["name", "Name"], ["position", "Position"], ["company", "Company"], ["date", "Date"]].map(([k, label]) => (
              <div key={k}>
                <span className="text-xs text-slate-500">{label}:</span>
                <input
                  className="w-full border-b border-dotted border-slate-400 bg-transparent px-1 py-0.5 focus:outline-none"
                  type={k === "date" ? "date" : "text"}
                  value={sig[k]}
                  onChange={(e) => setSig({ ...sig, [k]: e.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="mt-6">
            <span className="text-xs text-slate-500">Signed:</span>
            <div className="mt-6 border-b border-slate-500" />
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-slate-400">
        Model format based on BS 5839-1:2025 Annex G ({def.fig}). Generated {fmtDate(today())} by Fire Alarm PM.
      </p>
    </div>
  );
}
