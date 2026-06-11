// End-to-end API smoke test exercising the BS 5839-1:2025 compliance rules.
// Run with: npm test   (starts the server on a scratch data dir, port 5841)

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const PORT = 5841;
const BASE = `http://localhost:${PORT}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "firepm-test-"));

const server = spawn(process.execPath, ["server/index.js"], {
  env: { ...process.env, PORT, FIRE_PM_DATA: dataDir },
  stdio: "pipe",
});

const req = async (method, url, body) => {
  const res = await fetch(BASE + url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
};

let failures = 0;
const check = (name, cond) => {
  console.log(`${cond ? "  ✓" : "  ✗ FAIL"} ${name}`);
  if (!cond) failures++;
};

async function main() {
  // wait for server
  for (let i = 0; i < 40; i++) {
    try { await fetch(BASE + "/api/meta"); break; } catch { await new Promise((r) => setTimeout(r, 250)); }
  }

  console.log("Project setup & seeding");
  let { data: p } = await req("POST", "/api/projects", {
    name: "Test Tower", reference: "TT-01", client: "Acme", num_auto_detectors: 80, num_mcps: 14,
    arc_required: true, system_category: "L1/P1", verification_required: false,
  });
  check("rule 1: soak auto-flagged for >50 detectors", p.soak_required === true);
  check("rule 2: soak duration forced to ≥1 week", p.soak_duration_weeks >= 1);

  let { data: full } = await req("GET", `/api/projects/${p.id}`);
  check("checklists seeded (4 stages)", full.collections.checklist_items.length === 12 + 11 + 22 + 10);
  check("12 document categories seeded", full.collections.documents.length === 12);
  check("spare MCP requirement = 6 for ≥12 MCPs (rule 10)", full.summary.spare_mcp_required === 6);

  console.log("Handover gate blocks early handover (rule 8)");
  let r = await req("PUT", `/api/projects/${p.id}`, { status: "handover" });
  check("handover rejected with 409", r.status === 409);
  check("blockers mention mandatory documents", /Design Certificate/.test(r.data.error));

  console.log("Battery calculation (Annex E)");
  r = await req("POST", `/api/projects/${p.id}/battery_calcs`, {
    standby_period_h: 24, standby_load_a: 0.5, alarm_period_h: 0.5, alarm_load_a: 2, derating_factor: 1, capacity_installed: 16,
  });
  // Cmin = 1.25(24*0.5 + 1*2*0.5) = 1.25*13 = 16.25
  check("Cmin = 16.25", r.data.cmin_calculated === 16.25);
  check("insufficient capacity flagged", r.data.pass_fail === "fail");

  console.log("SPL auto pass/fail (clause 15)");
  r = await req("POST", `/api/projects/${p.id}/spl_readings`, { location: "Corridor", reading_dba: 68, minimum_required: 65 });
  check("68 dB(A) vs 65 → pass", r.data.pass_fail === "pass");
  r = await req("POST", `/api/projects/${p.id}/spl_readings`, { location: "Bedroom", reading_dba: 70, minimum_required: 75 });
  check("70 dB(A) vs 75 (bedhead) → fail", r.data.pass_fail === "fail");

  console.log("Soak test rules 3 & 4 (clause 33.5)");
  r = await req("POST", `/api/projects/${p.id}/soak_tests`, { start_date: "2026-06-01", arc_disabled_confirmed: false, mcp_not_in_use_confirmed: false, outcome: "in_progress" });
  const soakId = r.data.id;
  r = await req("PUT", `/api/items/soak_tests/${soakId}`, { outcome: "pass" });
  check("soak pass rejected without ARC-disabled + NOT IN USE confirmations", r.status === 409);
  r = await req("PUT", `/api/items/soak_tests/${soakId}`, { arc_disabled_confirmed: true, mcp_not_in_use_confirmed: true, outcome: "pass", end_date: "2026-06-08" });
  check("soak pass accepted with confirmations", r.status === 200);

  console.log("False alarm thresholds (rule 5, clause 31)");
  for (let i = 0; i < 4; i++)
    await req("POST", `/api/projects/${p.id}/false_alarms`, { date_time: new Date().toISOString(), device_id: "D-7", location: "Kitchen", category: "Apparatus fault" });
  ({ data: full } = await req("GET", `/api/projects/${p.id}`));
  // 4 alarms / 80 detectors *100 = 5 → not >5, but >4 → preliminary; device D-7 has 4 > 2 → device flag
  const levels = full.summary.false_alarms.alerts.map((a) => a.level);
  check("rate 5.0/100 → preliminary investigation alert", levels.includes("preliminary"));
  check(">2 false alarms from one device → device flag", levels.includes("device"));
  await req("POST", `/api/projects/${p.id}/false_alarms`, { date_time: new Date().toISOString(), device_id: "D-9", category: "Unknown" });
  ({ data: full } = await req("GET", `/api/projects/${p.id}`));
  check("rate 6.25/100 → in-depth investigation alert", full.summary.false_alarms.alerts.some((a) => a.level === "in_depth"));

  console.log("Completing everything opens the handover gate");
  for (const item of full.collections.checklist_items)
    await req("PUT", `/api/items/checklist_items/${item.id}`, { status: item.na_ok ? "complete" : "complete", completed_by: "Tester" });
  for (const doc of full.collections.documents)
    await req("PUT", `/api/items/documents/${doc.id}`, { status: "complete", signed_by: "Tester" });
  ({ data: full } = await req("GET", `/api/projects/${p.id}`));
  check("rule 7: battery date label confirmed via checklist", full.summary.handover_gate.blockers.every((b) => !/37\.8/.test(b)));
  check("handover gate ready", full.summary.handover_gate.ready === true);

  r = await req("PUT", `/api/projects/${p.id}`, { status: "handover" });
  check("handover now accepted", r.status === 200);
  check("handover date auto-set", !!r.data.project.handover_date);

  console.log("Maintenance schedule (rule 12, clause 43.2)");
  ({ data: full } = await req("GET", `/api/projects/${p.id}`));
  const first = full.summary.maintenance.scheduled[0];
  check("first 6-monthly visit scheduled from handover date", !!first && first.due > full.project.handover_date);

  console.log("Checklist auto-dates completion");
  const item = full.collections.checklist_items[0];
  check("date_completed auto-set on complete", !!item.date_completed);

  console.log(failures === 0 ? "\nALL SMOKE TESTS PASSED" : `\n${failures} TEST(S) FAILED`);
  server.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); server.kill(); process.exit(1); });
