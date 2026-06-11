// Simple JSON file store: whole database held in memory, written atomically
// (temp file + rename) after every mutation.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COLLECTIONS } from "./templates.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = process.env.FIRE_PM_DATA || path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function emptyDb() {
  const db = { projects: [], next_id: 1 };
  for (const c of COLLECTIONS) db[c] = [];
  return db;
}

let db = emptyDb();

export function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    db = { ...emptyDb(), ...JSON.parse(fs.readFileSync(DB_FILE, "utf-8")) };
  }
  return db;
}

export function save() {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
  fs.renameSync(tmp, DB_FILE);
}

export function getDb() {
  return db;
}

export function nextId() {
  return db.next_id++;
}

export function insert(collection, row) {
  row = { id: nextId(), created_at: new Date().toISOString(), ...row };
  db[collection].push(row);
  save();
  return row;
}

export function update(collection, id, fields) {
  const row = db[collection].find((r) => r.id === Number(id));
  if (!row) return null;
  Object.assign(row, fields, { updated_at: new Date().toISOString() });
  save();
  return row;
}

export function remove(collection, id) {
  const i = db[collection].findIndex((r) => r.id === Number(id));
  if (i === -1) return false;
  db[collection].splice(i, 1);
  save();
  return true;
}

export function byProject(collection, projectId) {
  return db[collection].filter((r) => r.project_id === Number(projectId));
}

export function removeProjectRows(projectId) {
  for (const c of COLLECTIONS) {
    db[c] = db[c].filter((r) => r.project_id !== Number(projectId));
  }
  save();
}
