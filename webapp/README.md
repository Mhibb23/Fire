# Fire Alarm PM — BS 5839-1:2025 Web Application

A project management web app that guides a project manager through a full
supply-and-commission fire alarm installation in compliance with
**BS 5839-1:2025**, structured around the project stages and tracking every
document required at handover.

## Modules

1. **Project Setup** — site/client/responsible persons, system category
   (M, L1–L5, P1, P2, combinations), detector & MCP counts, ARC, soak test
   (auto-flagged when >50 automatic detectors, cl. 33.5), third-party
   verification (cl. 41), key dates.
2. **Pre-Installation Checklist** — cl. 34.1 / 5 responsibilities, each with
   status (pending/complete/N/A), notes and completion date.
3. **Installation** — cl. 34–36 task checklist, wiring test records
   (insulation resistance ≥2 MΩ, earth continuity, loop impedance,
   polarity), Installation Certificate prompt when complete.
4. **Commissioning** — full cl. 37.4 checklist, sound pressure level log with
   automatic pass/fail (65/75 dB(A)), soak test management (ARC-disabled and
   MCP "NOT IN USE" confirmations enforced before a pass can be recorded).
5. **Handover Documents** — RAG dashboard of the 12 document categories
   (cl. 38.1 / 40.2e) including generated certificates, uploads (as-fitted
   drawings, O&M manual, BS 7671 certificate), digital logbook (Annex H),
   cause-and-effect matrix, detector selection records (Annex D Fig D.1) and
   the Annex E battery calculation. **Handover is blocked until every
   mandatory document is green.**
6. **User Responsibilities** — cl. 40 / Section 8 handover checklist with
   spare-MCP quantities and ARC notices enforced.
7. **Maintenance** — auto-generated schedule from the handover date
   (weekly/monthly/6-monthly/annual, cl. 42–43) with visit records and
   certificate attachments.
8. **Certificate Generator** — print-ready Annex G certificates (Figures
   G.1–G.7) pre-populated from project data; use the browser's
   *Print → Save as PDF*.
9. **False Alarm Rate Tracker** — cl. 31 / Annex F categories, automatic
   rate calculation and investigation alerts (>4 and >5 per 100
   detectors/year, small-system and per-device rules).

Clause references are shown throughout the UI. Variations from the standard
(cl. 6) can be recorded at every stage and require sign-off; they appear on
every generated certificate.

## Running it

Requires [Node.js](https://nodejs.org) (LTS). Then:

```
cd webapp
npm install --omit=dev     # first time only — installs the server dependency
npm start                  # then open http://localhost:5839
```

On Windows you can simply double-click **`Start Fire PM Web.bat`** in this
folder — it installs (first run), starts the server and opens your browser.

The frontend is pre-built in `dist/`, so no build step is needed. All data is
stored in `webapp/data/` (a `db.json` file plus uploaded documents) — back up
that folder to back up your projects.

## Development

```
npm install        # full dev dependencies
npm start          # backend on :5839
npm run dev        # Vite dev server on :5173 (proxies /api)
npm run build      # rebuild dist/
npm test           # API + compliance-rule smoke tests
```
