// Domain definitions for BS 5839-1:2025.
// Clause references are surfaced in the UI so engineers can see the
// requirement behind each task.

export const SYSTEM_CATEGORIES = ["M", "L1", "L2", "L3", "L4", "L5", "P1", "P2"];

export const STAGES = [
  { key: "setup", label: "Setup" },
  { key: "pre_install", label: "Pre-Install" },
  { key: "installation", label: "Installation" },
  { key: "commissioning", label: "Commissioning" },
  { key: "soak_test", label: "Soak Test" },
  { key: "handover", label: "Handover" },
  { key: "maintenance", label: "Maintenance" },
];

export const CHECKLIST_TEMPLATES = {
  pre_install: [
    { ref: "34.1", text: "System specification issued to installer" },
    { ref: "5", text: "Responsibilities for design, installation and commissioning clearly defined in writing" },
    { ref: "14.1", text: "Purchaser / user informed of arrangements for summoning fire and rescue service" },
    { ref: "13", text: "ARC provider confirmed (if required) and conformity to BS EN 50518 / BS 9518 confirmed" },
    { ref: "32.1", text: "False alarm risk assessment completed for each major area" },
    { ref: "Annex D", text: "Detector selection rationale documented per Annex D (Figure D.1 template)" },
    { ref: "6", text: "Agreed variations from BS 5839-1:2025 documented" },
    { ref: "25", text: "Cable specification confirmed (fire-resisting cable type)" },
    { ref: "Annex E", text: "Standby battery capacity calculated per Annex E formula" },
    { ref: "15.1.1", text: "Sound pressure level design checks completed (min 65 dB(A) general areas, 75 dB(A) at bedhead where sleeping)" },
    { ref: "16.1", text: "Visual alarm device areas identified where ambient noise exceeds 90 dB(A)" },
    { ref: "22.2.5", text: "Zone plan design confirmed" },
  ],
  installation: [
    { ref: "19.5–19.10", text: "Manual call points installed" },
    { ref: "21.2", text: "Point detectors installed" },
    { ref: "21.4", text: "Beam detectors installed (if applicable)", na_ok: true },
    { ref: "21.5", text: "Line heat detectors installed (if applicable)", na_ok: true },
    { ref: "21.9", text: "Duct smoke detectors installed (if applicable)", na_ok: true },
    { ref: "24.1", text: "Mains power supply installed" },
    { ref: "35", text: "Cables installed — fire-resisting, no joints outside junction boxes, labelled \"FIRE ALARM\"" },
    { ref: "35.3", text: "Cable support is non-combustible" },
    { ref: "35.16", text: "Fire stopping made good where cables pass through walls/floors" },
    { ref: "34.10", text: "All metallic parts separated from lightning protection system" },
    { ref: "34.9", text: "Equipment requiring routine maintenance sited in accessible locations" },
  ],
  commissioning: [
    { ref: "37.4", text: "All manual call points and detectors function correctly" },
    { ref: "37.4", text: "Every device produces correct zone indication (and correct addressable text if applicable) at all indicating equipment" },
    { ref: "15", text: "Sound pressure levels measured and conform to clause 15 throughout all accessible areas (≥65 dB(A) general; ≥75 dB(A) bedhead if sleeping premises; ≤120 dB(A) max)" },
    { ref: "13", text: "ARC remote transmission tested and operating correctly (if applicable)", na_ok: true },
    { ref: "37.4", text: "Cause-and-effect requirements correctly implemented (staged alarms, door releases, sprinkler interfaces, etc.)" },
    { ref: "37.4", text: "All alarm, control, indicating and ancillary functions correctly labelled" },
    { ref: "37.4", text: "No building changes since design have compromised system" },
    { ref: "19.7 / 19.8", text: "Siting of manual call points conforms" },
    { ref: "21.2", text: "Siting of point detectors conforms" },
    { ref: "21.4", text: "Siting of beam detectors conforms (if applicable)", na_ok: true },
    { ref: "21 / mfr", text: "Siting of aspirating systems conforms to manufacturer guidance (if applicable)", na_ok: true },
    { ref: "22.2.5", text: "Zone plan displayed adjacent to all CIE" },
    { ref: "24.1", text: "Mains power supply verified" },
    { ref: "24.3", text: "Standby power supply verified and actual load currents checked against battery design calculation" },
    { ref: "25", text: "Correct cable type confirmed throughout" },
    { ref: "35", text: "Workmanship conforms to clause 35" },
    { ref: "33", text: "False alarm potential assessed — no obvious unacceptable risk" },
    { ref: "36", text: "Insulation resistance, earth continuity and earth loop impedance records confirmed to exist" },
    { ref: "37.8", text: "Battery date of installation marked on battery", rule: "battery_date_label" },
    { ref: "26", text: "Radio signal strengths checked (radio-linked systems only)", na_ok: true },
    { ref: "37.5", text: "All fault indicators and circuits tested by simulation of fault conditions" },
    { ref: "38", text: "All documentation listed in clause 38 confirmed provided to user" },
  ],
  user_responsibilities: [
    { ref: "47.1", text: "Named premises manager appointed and recorded in logbook" },
    { ref: "40.2g", text: "Sufficient user representatives trained in system operation — how to trigger fire alarm, how to silence and reset, avoidance of false alarms" },
    { ref: "Section 8", text: "Premises management advised of responsibilities under Section 8" },
    { ref: "47.1j", text: "Spare parts handed over: 6 replaceable MCP elements and tools (or 2 if fewer than 12 MCPs)", rule: "spare_mcp" },
    { ref: "44.2.2", text: "Maintenance organisation name and telephone number displayed at main CIE" },
    { ref: "44.2.1", text: "Emergency call-out agreement in place (8-hour response, 24 h basis)", rule: "callout_agreement" },
    { ref: "14.22 / Fig 5", text: "False alarm notice displayed at CIE (required if ARC connection fitted)", rule: "false_alarm_notice" },
    { ref: "42.1", text: "Weekly test schedule agreed with user — every week in normal working hours, rotating through all MCPs, duration 5–60 seconds" },
    { ref: "33.7.6", text: "User informed that all false alarms must be recorded in logbook" },
    { ref: "47.1g", text: "User informed that building changes must not compromise detector coverage" },
  ],
};

// The 12 handover document categories (clause 38.1 and 40.2e).
// `mandatory: true` items block handover (compliance rule 8);
// verification_cert becomes mandatory when the project requires verification.
export const DOC_TYPES = [
  { key: "design_cert", label: "Design Certificate", ref: "Annex G, Fig G.1", mandatory: true, kind: "certificate", cert: "G1" },
  { key: "install_cert", label: "Installation Certificate", ref: "Annex G, Fig G.2", mandatory: true, kind: "certificate", cert: "G2" },
  { key: "comm_cert", label: "Commissioning Certificate", ref: "Annex G, Fig G.3", mandatory: true, kind: "certificate", cert: "G3" },
  { key: "acceptance_cert", label: "Acceptance Certificate", ref: "Annex G, Fig G.4", mandatory: true, kind: "certificate", cert: "G4" },
  { key: "as_fitted", label: "As-Fitted Drawings", ref: "38.1", mandatory: true, kind: "upload",
    checklist: [
      "Positions of all CIE and power supply equipment shown",
      "Positions of all manual call points, detectors and fire alarm devices shown",
      "Positions of all equipment requiring routine attention shown (isolators, remote indicators)",
      "Cable types, sizes and actual routes shown",
    ] },
  { key: "om_manual", label: "Operation & Maintenance Manual", ref: "38.1", mandatory: true, kind: "upload",
    checklist: [
      "Detector type, selection and configuration (Annex D Figure D.1 records)",
      "Equipment provided and its configuration",
      "Use of all controls",
      "Recommendations for investigation after fire alarm or fault signal",
      "Recommendations for investigation in event of false alarm",
      "Weekly and monthly routine testing instructions (clause 42)",
      "Service and maintenance schedule (clause 43 — 6-monthly visits)",
      "Avoidance of false alarms guidance",
      "500 mm clear space requirement around all detectors",
      "Avoidance of detector contamination during contractor activities",
      "User responsibilities (Section 8)",
    ] },
  { key: "logbook", label: "Logbook", ref: "48 / Annex H", mandatory: true, kind: "logbook" },
  { key: "cause_effect", label: "Cause-and-Effect Matrix", ref: "38.1d", mandatory: true, kind: "cause_effect" },
  { key: "electrical_cert", label: "Electrical Installation Certificate (BS 7671)", ref: "BS 7671:2018+A3", mandatory: false, kind: "upload" },
  { key: "verification_cert", label: "Verification Certificate", ref: "Annex G, Fig G.5", mandatory: false, kind: "certificate", cert: "G5", mandatory_if_verification: true },
  { key: "detector_selection", label: "Detector Selection Records", ref: "Annex D, Fig D.1", mandatory: false, kind: "detector_selection" },
  { key: "battery_calc", label: "Standby Battery Calculation Record", ref: "Annex E", mandatory: false, kind: "battery_calc" },
];

export const WIRING_TEST_TYPES = [
  { key: "insulation_resistance", label: "Insulation resistance (≥2 MΩ at 500 V DC)", ref: "36" },
  { key: "earth_continuity", label: "Earth continuity", ref: "36" },
  { key: "earth_loop_impedance", label: "Earth fault loop impedance (mains supply circuits)", ref: "36" },
  { key: "circuit_resistance", label: "Circuit resistance (if specified by manufacturer)", ref: "36" },
  { key: "polarity", label: "Polarity check", ref: "36" },
];

export const FALSE_ALARM_CATEGORIES = [
  "Malicious",
  "Negligent",
  "Apparatus fault",
  "System fault",
  "False alarm with good intent",
  "Unknown",
];

export const LOGBOOK_EVENT_TYPES = ["Fire alarm", "Fault", "Test", "Maintenance", "False alarm"];

export const CERTIFICATES = [
  { cert: "G1", label: "Design Certificate", fig: "Figure G.1" },
  { cert: "G2", label: "Installation Certificate", fig: "Figure G.2" },
  { cert: "G3", label: "Commissioning Certificate", fig: "Figure G.3" },
  { cert: "G4", label: "Acceptance Certificate", fig: "Figure G.4" },
  { cert: "G5", label: "Verification Certificate", fig: "Figure G.5" },
  { cert: "G6", label: "Inspection and Servicing Certificate", fig: "Figure G.6" },
  { cert: "G7", label: "Extensions or Modifications Certificate", fig: "Figure G.7" },
];

export const COLLECTIONS = [
  "checklist_items",
  "wiring_tests",
  "spl_readings",
  "soak_tests",
  "documents",
  "false_alarms",
  "maintenance_visits",
  "cause_effects",
  "detector_selections",
  "battery_calcs",
  "variations",
  "logbook_entries",
];
