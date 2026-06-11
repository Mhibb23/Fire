// Fire Alarm Project Management — BS 5839-1:2025
// Express backend + JSON file store; serves the built React app from ../dist.

import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as store from "./store.js";
import * as rules from "./rules.js";
import { CHECKLIST_TEMPLATES, DOC_TYPES, COLLECTIONS, STAGES } from "./templates.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5839;

store.load();
const app = express();
app.use(express.json({ limit: "2mb" }));

const ok = (res, data) => res.json(data);
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

// ---------------------------------------------------------------- projects

function projectBrief(p) {
  const s = rules.summary(p);
  return {
    ...p,
    stage_index: s.stage_index,
    docs_green: s.docs_green,
    docs_total: s.documents.length,
    handover_ready: s.handover_gate.ready,
    fa_alerts: s.false_alarms.alerts.length,
  };
}

app.get("/api/meta", (_req, res) =>
  ok(res, { stages: STAGES, doc_types: DOC_TYPES, templates: CHECKLIST_TEMPLATES })
);

app.get("/api/projects", (_req, res) =>
  ok(res, store.getDb().projects.map(projectBrief))
);

app.post("/api/projects", (req, res) => {
  const fields = rules.applyProjectRules(req.body || {});
  if (!fields.name) return bad(res, "Project name is required");
  const project = store.insert("projects", {
    status: "setup",
    soak_required: false,
    arc_required: false,
    verification_required: false,
    soak_duration_weeks: 1,
    num_auto_detectors: 0,
    num_mcps: 0,
    ...fields,
  });
  // Seed stage checklists
  for (const [stage, items] of Object.entries(CHECKLIST_TEMPLATES)) {
    for (const t of items) {
      store.insert("checklist_items", {
        project_id: project.id, stage, item_ref: t.ref, description: t.text,
        rule: t.rule || null, status: "pending", notes: "", date_completed: null, completed_by: "",
      });
    }
  }
  // Seed the 12 handover document categories
  for (const dt of DOC_TYPES) {
    store.insert("documents", {
      project_id: project.id, doc_type: dt.key, status: "pending",
      file_path: null, generated_date: null, signed_by: "", sign_date: null, meta: {},
    });
  }
  ok(res, project);
});

function fullProject(id) {
  const project = store.getDb().projects.find((p) => p.id === Number(id));
  if (!project) return null;
  const collections = {};
  for (const c of COLLECTIONS) collections[c] = store.byProject(c, id);
  return { project, collections, summary: rules.summary(project) };
}

app.get("/api/projects/:id", (req, res) => {
  const data = fullProject(req.params.id);
  return data ? ok(res, data) : bad(res, "Project not found", 404);
});

app.put("/api/projects/:id", (req, res) => {
  const project = store.getDb().projects.find((p) => p.id === Number(req.params.id));
  if (!project) return bad(res, "Project not found", 404);
  const fields = rules.applyProjectRules(req.body || {}, project);

  // Stage-transition enforcement
  if (fields.status && fields.status !== project.status) {
    if (fields.status === "handover" || fields.status === "maintenance") {
      const probe = { ...project, ...fields };
      const gate = rules.handoverGate(probe);
      if (!gate.ready)
        return bad(res, "Cannot mark as handed over:\n• " + gate.blockers.join("\n• "), 409);
      if (!fields.handover_date && !project.handover_date)
        fields.handover_date = new Date().toISOString().slice(0, 10);
    }
    if (fields.status === "soak_test" && !rules.batteryDateLabelConfirmed(project))
      return bad(res, "Commissioning cannot be completed until the battery installation date label is confirmed (clause 37.8).", 409);
  }
  store.update("projects", project.id, fields);
  ok(res, fullProject(project.id));
});

app.delete("/api/projects/:id", (req, res) => {
  store.removeProjectRows(req.params.id);
  store.remove("projects", req.params.id);
  ok(res, { deleted: true });
});

// ------------------------------------------------------- nested collections

const assertCollection = (name) => COLLECTIONS.includes(name) && name !== "projects";

app.post("/api/projects/:id/:collection", (req, res) => {
  const { collection } = req.params;
  if (!assertCollection(collection)) return bad(res, "Unknown collection", 404);
  const projectId = Number(req.params.id);
  if (!store.getDb().projects.some((p) => p.id === projectId)) return bad(res, "Project not found", 404);

  const row = { ...req.body, project_id: projectId };

  // Domain niceties
  if (collection === "spl_readings") {
    const min = Number(row.minimum_required) || 65;
    row.pass_fail = Number(row.reading_dba) >= min ? "pass" : "fail";
  }
  if (collection === "battery_calcs") {
    row.cmin_calculated = Math.round(
      rules.batteryCmin(row.standby_period_h, row.standby_load_a, row.derating_factor, row.alarm_load_a, row.alarm_period_h) * 100
    ) / 100;
    row.pass_fail = Number(row.capacity_installed) >= row.cmin_calculated ? "pass" : "fail";
  }
  if (collection === "soak_tests") {
    const existing = store.byProject("soak_tests", projectId);
    if (existing.length) return bad(res, "Soak test record already exists for this project");
  }
  ok(res, store.insert(collection, row));
});

app.put("/api/items/:collection/:rowId", (req, res) => {
  const { collection, rowId } = req.params;
  if (!assertCollection(collection)) return bad(res, "Unknown collection", 404);
  const fields = { ...req.body };

  if (collection === "checklist_items" && fields.status === "complete" && !fields.date_completed)
    fields.date_completed = new Date().toISOString().slice(0, 10);
  if (collection === "spl_readings" && fields.reading_dba !== undefined) {
    const row = store.getDb().spl_readings.find((r) => r.id === Number(rowId));
    const min = Number(fields.minimum_required ?? row?.minimum_required) || 65;
    fields.pass_fail = Number(fields.reading_dba) >= min ? "pass" : "fail";
  }
  if (collection === "battery_calcs") {
    const row = store.getDb().battery_calcs.find((r) => r.id === Number(rowId)) || {};
    const m = { ...row, ...fields };
    fields.cmin_calculated = Math.round(
      rules.batteryCmin(m.standby_period_h, m.standby_load_a, m.derating_factor, m.alarm_load_a, m.alarm_period_h) * 100
    ) / 100;
    fields.pass_fail = Number(m.capacity_installed) >= fields.cmin_calculated ? "pass" : "fail";
  }
  if (collection === "soak_tests") {
    const row = store.getDb().soak_tests.find((r) => r.id === Number(rowId)) || {};
    const m = { ...row, ...fields };
    // Rules 3 & 4 — ARC disabled and MCPs labelled during soak
    if (m.outcome === "pass" && (!m.arc_disabled_confirmed || !m.mcp_not_in_use_confirmed))
      return bad(res, "Soak test cannot pass unless ARC was disabled and MCPs carried a \"NOT IN USE\" indication during the soak period (clause 33.5).", 409);
  }
  const updated = store.update(collection, rowId, fields);
  return updated ? ok(res, updated) : bad(res, "Row not found", 404);
});

app.delete("/api/items/:collection/:rowId", (req, res) => {
  const { collection, rowId } = req.params;
  if (!assertCollection(collection)) return bad(res, "Unknown collection", 404);
  return store.remove(collection, rowId) ? ok(res, { deleted: true }) : bad(res, "Row not found", 404);
});

// --------------------------------------------------------------- uploads

app.post("/api/upload", express.raw({ type: "*/*", limit: "50mb" }), (req, res) => {
  const name = (req.query.name || "file").toString().replace(/[^\w.\- ()]/g, "_");
  const fname = `${Date.now()}_${name}`;
  fs.writeFileSync(path.join(store.UPLOADS_DIR, fname), req.body);
  ok(res, { path: `/uploads/${fname}`, name });
});

app.use("/uploads", express.static(store.UPLOADS_DIR));

// ----------------------------------------------------------- static client

const dist = path.join(__dirname, "..", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.listen(PORT, () => {
  console.log(`Fire Alarm PM (BS 5839-1:2025) running:  http://localhost:${PORT}`);
  console.log(`Data stored in: ${store.DATA_DIR}`);
});
