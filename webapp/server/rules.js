// BS 5839-1:2025 compliance rules engine.
// Computes per-project summaries (stage progress, document RAG, false alarm
// statistics, maintenance schedule) and enforces the hard business rules.

import { byProject } from "./store.js";
import { DOC_TYPES, STAGES, CHECKLIST_TEMPLATES } from "./templates.js";

export const SOAK_DETECTOR_THRESHOLD = 50; // clause 33.5
export const SOAK_MIN_WEEKS = 1; // clause 33.5
export const FA_RATE_PRELIMINARY = 4; // per 100 detectors/year — clause 31.4
export const FA_RATE_INDEPTH = 5; // per 100 detectors/year — clause 31.4
export const FA_SMALL_SYSTEM_DETECTORS = 40; // clause 31.5
export const FA_SMALL_SYSTEM_LIMIT = 2; // false alarms/year — clause 31.5
export const FA_PER_DEVICE_LIMIT = 2; // per single device

export function spareMcpRequirement(numMcps) {
  // clause 47.1j — 6 replaceable MCP elements, or 2 if fewer than 12 MCPs
  return Number(numMcps) >= 12 ? 6 : 2;
}

export function batteryCmin(t1, i1, d, i2, t2) {
  // Annex E: Cmin = 1.25(T1·I1 + D·I2·T2)
  return 1.25 * (Number(t1) * Number(i1) + Number(d) * Number(i2) * Number(t2));
}

export function checklistProgress(items) {
  const total = items.length;
  const closed = items.filter((i) => i.status === "complete" || i.status === "na").length;
  const complete = items.filter((i) => i.status === "complete").length;
  return { total, closed, complete, done: total > 0 && closed === total };
}

function docMandatory(dt, project) {
  if (dt.mandatory) return true;
  if (dt.mandatory_if_verification && project.verification_required) return true;
  return false;
}

export function documentRag(project) {
  const docs = byProject("documents", project.id);
  return DOC_TYPES.map((dt) => {
    const row = docs.find((d) => d.doc_type === dt.key);
    const status = row?.status || "pending";
    const mandatory = docMandatory(dt, project);
    const rag = status === "complete" ? "green" : status === "in_progress" ? "amber" : "red";
    return { ...dt, mandatory, status, rag, row_id: row?.id, file_path: row?.file_path, signed_by: row?.signed_by, sign_date: row?.sign_date, meta: row?.meta || {} };
  });
}

export function falseAlarmStats(project) {
  const alarms = byProject("false_alarms", project.id);
  const yearAgo = Date.now() - 365 * 24 * 3600 * 1000;
  const recent = alarms.filter((a) => new Date(a.date_time).getTime() >= yearAgo);
  const n = Number(project.num_auto_detectors) || 0;
  const rate = n > 0 ? (recent.length / n) * 100 : 0;

  const alerts = [];
  if (n > 0 && n <= FA_SMALL_SYSTEM_DETECTORS) {
    if (recent.length > FA_SMALL_SYSTEM_LIMIT)
      alerts.push({ level: "investigation", text: `System has ≤${FA_SMALL_SYSTEM_DETECTORS} detectors and more than ${FA_SMALL_SYSTEM_LIMIT} false alarms in the last 12 months — investigation required (clause 31.5).` });
  } else if (n > 0) {
    if (rate > FA_RATE_INDEPTH)
      alerts.push({ level: "in_depth", text: `False alarm rate ${rate.toFixed(1)} per 100 detectors/year exceeds ${FA_RATE_INDEPTH} — in-depth investigation required (clause 31.4).` });
    else if (rate > FA_RATE_PRELIMINARY)
      alerts.push({ level: "preliminary", text: `False alarm rate ${rate.toFixed(1)} per 100 detectors/year exceeds ${FA_RATE_PRELIMINARY} — preliminary investigation required (clause 31.4).` });
  }
  // Per-device flag
  const byDevice = {};
  for (const a of recent) {
    const key = (a.device_id || "").trim() || "(unspecified)";
    byDevice[key] = (byDevice[key] || 0) + 1;
  }
  const flaggedDevices = Object.entries(byDevice)
    .filter(([, c]) => c > FA_PER_DEVICE_LIMIT)
    .map(([dev, c]) => ({ device: dev, count: c }));
  for (const f of flaggedDevices)
    alerts.push({ level: "device", text: `Device "${f.device}" has produced ${f.count} false alarms in the last 12 months — flag for review.` });

  return { total: alarms.length, last12mo: recent.length, ratePer100: Math.round(rate * 100) / 100, alerts, flaggedDevices };
}

export function soakStatus(project) {
  const required = !!project.soak_required;
  const soak = byProject("soak_tests", project.id)[0] || null;
  return {
    required,
    test: soak,
    passed: !required || (soak && soak.outcome === "pass"),
  };
}

export function maintenanceSchedule(project) {
  const anchor = project.handover_date || project.acceptance_date;
  const visits = [];
  if (anchor) {
    const base = new Date(anchor);
    for (let i = 1; i <= 4; i++) {
      const d = new Date(base);
      d.setMonth(d.getMonth() + 6 * i);
      visits.push({ due: d.toISOString().slice(0, 10), label: `${i * 6}-monthly service visit`, ref: "43.2" });
    }
  }
  return {
    anchor_date: anchor || null,
    weekly: "System test (user task) — test one MCP in rotation, verify ARC signal, record in logbook (clause 42.1)",
    monthly: "Check vented batteries if fitted (clause 42.2.2); check emergency generator if fitted (clause 42.2.1)",
    annual: "Across two 6-monthly visits: full functional test of every detector, every MCP switch mechanism, all fire alarm devices, cause-and-effect verified, zone plan confirmed at all CIE, standby battery capacity verified, radio signal strengths checked (clause 43.3)",
    scheduled: visits,
    recorded: byProject("maintenance_visits", project.id),
  };
}

export function checklists(project) {
  const items = byProject("checklist_items", project.id);
  const out = {};
  for (const stage of Object.keys(CHECKLIST_TEMPLATES)) {
    const stageItems = items.filter((i) => i.stage === stage);
    out[stage] = { items: stageItems, progress: checklistProgress(stageItems) };
  }
  return out;
}

// Compliance rule 7 — clause 37.8
export function batteryDateLabelConfirmed(project) {
  const items = byProject("checklist_items", project.id);
  const item = items.find((i) => i.rule === "battery_date_label");
  return !item || item.status === "complete";
}

function userRespItemBlockers(project, lists) {
  const blockers = [];
  const items = lists.user_responsibilities.items;
  const find = (rule) => items.find((i) => i.rule === rule);

  const callout = find("callout_agreement");
  if (callout && callout.status !== "complete")
    blockers.push("Emergency call-out agreement (8-hour response, 24 h basis) must be confirmed (clause 44.2.1).");

  if (project.arc_required) {
    const notice = find("false_alarm_notice");
    if (notice && notice.status !== "complete")
      blockers.push("ARC connection fitted — false alarm notice must be confirmed displayed at CIE (clause 14.22).");
  }
  const spares = find("spare_mcp");
  if (spares && spares.status !== "complete" && spares.status !== "na")
    blockers.push(`Spare MCP elements must be handed over: ${spareMcpRequirement(project.num_mcps)} required (clause 47.1j).`);
  return blockers;
}

export function handoverGate(project) {
  const blockers = [];
  const docs = documentRag(project);
  for (const d of docs) {
    if (d.mandatory && d.rag !== "green")
      blockers.push(`${d.label} (${d.ref}) is not complete.`);
  }
  const lists = checklists(project);
  if (!lists.commissioning.progress.done)
    blockers.push("Commissioning checklist (clause 37.4) is not complete.");
  if (!batteryDateLabelConfirmed(project))
    blockers.push("Battery date of installation must be confirmed marked on battery (clause 37.8).");
  const soak = soakStatus(project);
  if (soak.required && !soak.passed)
    blockers.push("Soak test is required (>50 automatic detectors, clause 33.5) and has not passed.");
  if (!lists.user_responsibilities.progress.done)
    blockers.push("User responsibilities handover checklist (clause 40 / Section 8) is not complete.");
  blockers.push(...userRespItemBlockers(project, lists));
  return { ready: blockers.length === 0, blockers: [...new Set(blockers)] };
}

export function applyProjectRules(fields, existing = {}) {
  const merged = { ...existing, ...fields };
  const n = Number(merged.num_auto_detectors) || 0;
  // Rule 1 — soak test mandatory if more than 50 automatic detectors
  if (n > SOAK_DETECTOR_THRESHOLD) merged.soak_required = true;
  // Rule 2 — soak duration at least 1 week
  if (merged.soak_required) {
    const w = Number(merged.soak_duration_weeks) || 0;
    merged.soak_duration_weeks = Math.max(w, SOAK_MIN_WEEKS);
  }
  return merged;
}

export function stageIndex(status) {
  return Math.max(0, STAGES.findIndex((s) => s.key === status));
}

export function summary(project) {
  const lists = checklists(project);
  const docs = documentRag(project);
  const gate = handoverGate(project);
  const fa = falseAlarmStats(project);
  const soak = soakStatus(project);
  return {
    stages: STAGES,
    stage_index: stageIndex(project.status),
    checklists: Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.progress])),
    documents: docs,
    docs_green: docs.filter((d) => d.rag === "green").length,
    docs_mandatory_outstanding: docs.filter((d) => d.mandatory && d.rag !== "green").length,
    handover_gate: gate,
    false_alarms: fa,
    soak,
    maintenance: maintenanceSchedule(project),
    spare_mcp_required: spareMcpRequirement(project.num_mcps),
  };
}
