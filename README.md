# Pitts Wilson — Fire Alarm Project Manager

This repository contains **three tools**:

| Tool | Where | What it is |
|---|---|---|
| **BS 5839-1:2025 web application** | [`webapp/`](webapp/) | Full project-lifecycle compliance tool — stage checklists with clause references, wiring/SPL/soak test records, the 12 handover documents with a blocking gate, Annex G certificate generator, false alarm rate tracker and maintenance schedule. **This is the more complete tool** — see [webapp/README.md](webapp/README.md). Run with `Start Fire PM Web.bat` (needs free Node.js). |
| **Desktop programme** (below) | repo root | Lightweight single-window job tracker based on the internal job request form. Run with `Start Fire PM.bat` (needs free Python). |
| **Spine — trip companion** | [`spine/`](spine/) | An unrelated offline-first progressive web app for personal trip planning — see [spine/README.md](spine/README.md). Not part of the fire alarm project management suite. |

---

## Desktop programme

A desktop programme for fire alarm project managers to create, track and
update multiple jobs from a single master page. The job record mirrors the
Pitts Wilson **Fire Alarm — Internal Job Request Form**, and the system
design options and completion documentation checklist follow **BS 5839-1**
(the standard your completion documentation and responsibilities are judged
against).

## What it does

### Master page (dashboard)
- Lists every job with: simPRO job no., job name, client, site, PM, system
  type, BS 5839-1 category, status, progress %, handover date and
  completion-documentation count.
- **Traffic-light highlighting** — red where the handover date has passed on
  an open job, amber where handover is due within 14 days, green when
  complete.
- Search box (job no. / name / client / site / PM) and status filter,
  including an "All open jobs" view.
- Export the master list to CSV for reporting.

### Individual job record (double-click a job)
Six tabs, all savable and editable at any later date:

1. **Job Details** — job name, simPRO job number (contracts linked job no.),
   quote reference(s), phase, PM, site supervisor, status, progress slider,
   order/variations value, scope description and special requirements.
2. **Client & Site** — end user (as billed on simPRO), site name, address,
   and site access / induction notes (permits, parking, hours, restrictions).
3. **System & Design** —
   - System type: Conventional, Two-Wire, Addressable, Analogue Addressable,
     Wireless/Radio (EN 54-25), Hybrid, Aspirating (ASD), Other.
   - **Category per BS 5839-1** as tick boxes so combined categories
     (e.g. L2/P2 + M) can be recorded: M, L1–L5 (life protection),
     P1–P2 (property protection), each with its definition shown.
   - Panel make/model, loops, zones, device count, networked flag, remote
     (ARC) monitoring, battery standby, cable type, interfaces / cause &
     effect, and design notes / agreed variations.
4. **Programme & Dates** — parts due, commissioning start and handover dates
   (DD/MM/YYYY, each with an "Estimated" tick box), plus flags for whether an
   engineer is required at handover and whether those attendance/training
   costs were quoted at tender stage.
5. **Documentation** — two checklists with auto-dated tick boxes:
   - *Pre-Start*: request form, order check, Design Certificate (BS 5839-1
     Section 2), agreed variations, cause & effect agreement, RAMS,
     inductions/permits, parts ordered.
   - *Completion & Handover (BS 5839-1)*: Installation Certificate,
     Commissioning Certificate, Acceptance Certificate, Verification
     Certificate, as-fitted drawings, zone plan at the panel, cause & effect
     test results, sound level results, O&M manual, log book, user training,
     BAFE SP203-1 certificate, Building Control / Fire & Rescue notification,
     final account.
6. **Updates Log** — post date/time-stamped progress updates that build a
   permanent job history (the "ongoing alterations" record).

## Saving your data

Everything is stored in a single file, **`fire_jobs.db`**, created
automatically next to the programme the first time you run it. Jobs can be
re-opened and updated indefinitely. To back up or move your data, copy that
one file. The database upgrades itself automatically if new fields are added
in future versions.

## How to run it

You need Python 3 (free, from [python.org](https://www.python.org/downloads/)
— on Windows, tick **"Add python.exe to PATH"** during install). Nothing
else to install; the programme uses only Python's built-in libraries.

- **Windows**: double-click `Start Fire PM.bat`, or run
  `python fire_pm.py` in a command prompt.
- **macOS / Linux**: run `python3 fire_pm.py`.

### Optional: build a standalone .exe (no Python needed on other PCs)

```
pip install pyinstaller
pyinstaller --onefile --windowed --name "Fire PM" fire_pm.py
```

The executable appears in the `dist` folder; `fire_jobs.db` will be created
next to the .exe.
