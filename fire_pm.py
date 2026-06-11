#!/usr/bin/env python3
"""
Pitts Wilson — Fire Alarm Project Manager
==========================================
Desktop programme for creating and tracking fire alarm jobs.

Based on the Pitts Wilson "Fire Alarm — Internal Job Request Form" and the
completion documentation / responsibilities defined in BS 5839-1 (Fire
detection and fire alarm systems for buildings — design, installation,
commissioning and maintenance of systems in non-domestic premises).

All data is stored in a single SQLite database file (fire_jobs.db) created
alongside this script, so jobs can be saved, re-opened and updated at any
later date.  Back the .db file up like any other document.

Requires only a standard Python 3 installation (tkinter + sqlite3 are
included with Python on Windows and macOS).

Run with:   python fire_pm.py
"""

import json
import os
import sqlite3
import sys
from datetime import datetime, date

# ---------------------------------------------------------------------------
# Domain constants
# ---------------------------------------------------------------------------

APP_TITLE = "Pitts Wilson — Fire Alarm Project Manager"
DB_FILENAME = "fire_jobs.db"

JOB_STATUSES = [
    "Enquiry / Quoted",
    "Pre-Start",
    "Design",
    "Installation — 1st Fix",
    "Installation — 2nd Fix",
    "Commissioning",
    "Handover",
    "Complete",
    "On Hold",
    "Cancelled",
]

# Statuses that should not raise overdue warnings on the master page
CLOSED_STATUSES = {"Complete", "Cancelled"}

SYSTEM_TYPES = [
    "Conventional",
    "Two-Wire",
    "Addressable",
    "Analogue Addressable",
    "Wireless / Radio (EN 54-25)",
    "Hybrid (Wired + Wireless)",
    "Aspirating Smoke Detection (ASD)",
    "Other (see design notes)",
]

# System categories as defined in BS 5839-1.  More than one may apply
# (e.g. a combined L2/P2 system with Category M coverage), so these are
# presented as tick boxes on the System & Design tab.
BS5839_CATEGORIES = [
    ("M",  "Manual system — manual call points and sounders only"),
    ("L1", "Life protection — AFD throughout all areas of the building"),
    ("L2", "Life protection — escape routes plus specified high-risk rooms"),
    ("L3", "Life protection — escape routes plus rooms opening onto them"),
    ("L4", "Life protection — escape routes (circulation areas) only"),
    ("L5", "Life protection — custom category for a specific fire safety objective"),
    ("P1", "Property protection — AFD throughout all areas of the building"),
    ("P2", "Property protection — AFD in defined parts of the building only"),
]

MONITORING_OPTIONS = [
    "None / on-site only",
    "ARC monitored (Alarm Receiving Centre)",
    "Monitored — to be confirmed",
]

# Pre-start documents and responsibilities
PRESTART_DOCS = [
    "Internal Job Request Form completed",
    "Quote / order received & checked against scope",
    "Design Certificate issued (BS 5839-1 Section 2)",
    "Agreed variations from BS 5839-1 documented & accepted",
    "Cause & Effect matrix agreed with client / consultant",
    "RAMS submitted & approved",
    "Site induction / permits arranged",
    "Parts / equipment ordered",
]

# Completion documentation per BS 5839-1 (certificates and handover items)
COMPLETION_DOCS = [
    "Installation Certificate issued (BS 5839-1 Section 3)",
    "Commissioning Certificate issued (BS 5839-1 Section 4)",
    "Acceptance Certificate signed by client / premises management",
    "Verification Certificate (where required by purchaser)",
    "As-fitted drawings issued",
    "Zone plan / chart provided adjacent to control panel (CIE)",
    "Cause & Effect tested and results recorded",
    "Sound level / audibility test results recorded",
    "Operation & Maintenance (O&M) manual issued",
    "Log book issued to the Responsible Person",
    "User training / demonstration completed",
    "BAFE SP203-1 Certificate of Compliance issued (if applicable)",
    "Building Control / Fire & Rescue notification (if applicable)",
    "Final account / variations agreed",
]

DATE_FORMAT = "%d/%m/%Y"
DATE_HINT = "DD/MM/YYYY"
DUE_SOON_DAYS = 14

# ---------------------------------------------------------------------------
# Database layer
# ---------------------------------------------------------------------------

JOB_FIELDS = [
    # field name, default
    ("job_name", ""),
    ("simpro_job_no", ""),
    ("quote_refs", ""),
    ("phase", ""),
    ("description", ""),
    ("pm_name", ""),
    ("supervisor", ""),
    ("status", JOB_STATUSES[0]),
    ("progress", 0),
    ("order_value", ""),
    ("variations_value", ""),
    ("client", ""),
    ("site_name", ""),
    ("site_address", ""),
    ("access_notes", ""),
    ("system_type", ""),
    ("categories", "[]"),          # JSON list of BS 5839-1 category codes
    ("panel_make", ""),
    ("panel_model", ""),
    ("num_loops", ""),
    ("num_zones", ""),
    ("num_devices", ""),
    ("networked", 0),
    ("monitoring", MONITORING_OPTIONS[0]),
    ("battery_standby", ""),
    ("cable_type", ""),
    ("interfaces", ""),
    ("design_notes", ""),
    ("parts_due", ""),
    ("parts_due_est", 0),
    ("comm_start", ""),
    ("comm_start_est", 0),
    ("handover", ""),
    ("handover_est", 0),
    ("engineer_at_handover", 0),
    ("handover_costs_quoted", 0),
    ("additional_info", ""),
]


def db_path():
    """Database file lives next to the script/executable."""
    if getattr(sys, "frozen", False):  # PyInstaller bundle
        base = os.path.dirname(sys.executable)
    else:
        base = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(base, DB_FILENAME)


def connect(path=None):
    con = sqlite3.connect(path or db_path())
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def init_db(con):
    cols = ",\n".join(
        "{} {}".format(name, "INTEGER DEFAULT 0" if isinstance(default, int) else "TEXT DEFAULT ''")
        for name, default in JOB_FIELDS
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS jobs (\n"
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,\n"
        + cols + ",\n"
        "  created_at TEXT,\n"
        "  updated_at TEXT\n"
        ")"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS updates (\n"
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,\n"
        "  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,\n"
        "  ts TEXT NOT NULL,\n"
        "  author TEXT DEFAULT '',\n"
        "  body TEXT NOT NULL\n"
        ")"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS docs (\n"
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,\n"
        "  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,\n"
        "  section TEXT NOT NULL,\n"
        "  name TEXT NOT NULL,\n"
        "  done INTEGER DEFAULT 0,\n"
        "  done_date TEXT DEFAULT ''\n"
        ")"
    )
    # Add any job columns introduced after the table was first created, so
    # existing databases keep working after the programme is updated.
    existing = {r["name"] for r in con.execute("PRAGMA table_info(jobs)")}
    for name, default in JOB_FIELDS:
        if name not in existing:
            coltype = "INTEGER DEFAULT 0" if isinstance(default, int) else "TEXT DEFAULT ''"
            con.execute("ALTER TABLE jobs ADD COLUMN {} {}".format(name, coltype))
    con.commit()


def create_job(con, values=None):
    """Insert a new job (with defaults) and its document checklist rows."""
    data = {name: default for name, default in JOB_FIELDS}
    if values:
        data.update(values)
    now = datetime.now().isoformat(timespec="seconds")
    data["created_at"] = now
    data["updated_at"] = now
    cols = ", ".join(data.keys())
    marks = ", ".join("?" for _ in data)
    cur = con.execute(
        "INSERT INTO jobs ({}) VALUES ({})".format(cols, marks), list(data.values())
    )
    job_id = cur.lastrowid
    for name in PRESTART_DOCS:
        con.execute(
            "INSERT INTO docs (job_id, section, name) VALUES (?, 'Pre-Start', ?)",
            (job_id, name),
        )
    for name in COMPLETION_DOCS:
        con.execute(
            "INSERT INTO docs (job_id, section, name) VALUES (?, 'Completion', ?)",
            (job_id, name),
        )
    con.commit()
    return job_id


def save_job(con, job_id, values):
    values = dict(values)
    values["updated_at"] = datetime.now().isoformat(timespec="seconds")
    sets = ", ".join("{} = ?".format(k) for k in values)
    con.execute(
        "UPDATE jobs SET {} WHERE id = ?".format(sets), list(values.values()) + [job_id]
    )
    con.commit()


def get_job(con, job_id):
    return con.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()


def list_jobs(con):
    return con.execute("SELECT * FROM jobs ORDER BY id DESC").fetchall()


def delete_job(con, job_id):
    con.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    con.commit()


def get_docs(con, job_id, section):
    return con.execute(
        "SELECT * FROM docs WHERE job_id = ? AND section = ? ORDER BY id",
        (job_id, section),
    ).fetchall()


def save_doc(con, doc_id, done, done_date):
    con.execute(
        "UPDATE docs SET done = ?, done_date = ? WHERE id = ?",
        (1 if done else 0, done_date, doc_id),
    )
    con.commit()


def doc_completion(con, job_id):
    """Return (done, total) across the completion section only."""
    row = con.execute(
        "SELECT COUNT(*) AS total, COALESCE(SUM(done), 0) AS done "
        "FROM docs WHERE job_id = ? AND section = 'Completion'",
        (job_id,),
    ).fetchone()
    return row["done"], row["total"]


def add_update(con, job_id, body, author=""):
    ts = datetime.now().strftime("%d/%m/%Y %H:%M")
    con.execute(
        "INSERT INTO updates (job_id, ts, author, body) VALUES (?, ?, ?, ?)",
        (job_id, ts, author, body),
    )
    con.execute(
        "UPDATE jobs SET updated_at = ? WHERE id = ?",
        (datetime.now().isoformat(timespec="seconds"), job_id),
    )
    con.commit()


def list_updates(con, job_id):
    return con.execute(
        "SELECT * FROM updates WHERE job_id = ? ORDER BY id DESC", (job_id,)
    ).fetchall()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def parse_uk_date(text):
    """Return a date for DD/MM/YYYY text, or None if blank/invalid."""
    text = (text or "").strip()
    if not text:
        return None
    try:
        return datetime.strptime(text, DATE_FORMAT).date()
    except ValueError:
        return None


def validate_date_field(text):
    """True if blank or a valid DD/MM/YYYY date."""
    return not (text or "").strip() or parse_uk_date(text) is not None


def job_rag(job):
    """Traffic-light status for the master page based on the handover date.

    Returns 'complete', 'overdue', 'due_soon' or ''.
    """
    if job["status"] in CLOSED_STATUSES:
        return "complete" if job["status"] == "Complete" else ""
    handover = parse_uk_date(job["handover"])
    if handover is None:
        return ""
    today = date.today()
    if handover < today:
        return "overdue"
    if (handover - today).days <= DUE_SOON_DAYS:
        return "due_soon"
    return ""


def categories_label(json_text):
    try:
        cats = json.loads(json_text or "[]")
    except (ValueError, TypeError):
        cats = []
    return "/".join(cats)


# ---------------------------------------------------------------------------
# GUI
# ---------------------------------------------------------------------------

def run_gui():
    import tkinter as tk
    from tkinter import ttk, messagebox, filedialog

    con = connect()
    init_db(con)

    root = tk.Tk()
    root.title(APP_TITLE)
    root.geometry("1250x720")
    root.minsize(1000, 600)

    style = ttk.Style(root)
    if "clam" in style.theme_names():
        style.theme_use("clam")
    style.configure("Header.TLabel", font=("Segoe UI", 16, "bold"))
    style.configure("Sub.TLabel", foreground="#555555")
    style.configure("Section.TLabelframe.Label", font=("Segoe UI", 10, "bold"))

    open_windows = {}  # job_id -> Toplevel, to avoid duplicate editors

    # ------------------------------------------------------------------ #
    # Master page (dashboard)
    # ------------------------------------------------------------------ #
    header = ttk.Frame(root, padding=(12, 10, 12, 0))
    header.pack(fill="x")
    ttk.Label(header, text="Fire Alarm Projects — Master Page", style="Header.TLabel").pack(anchor="w")
    ttk.Label(
        header,
        text="All jobs are saved automatically to {} — double-click a job to open it.".format(DB_FILENAME),
        style="Sub.TLabel",
    ).pack(anchor="w")

    toolbar = ttk.Frame(root, padding=(12, 8))
    toolbar.pack(fill="x")

    search_var = tk.StringVar()
    status_var = tk.StringVar(value="All statuses")

    ttk.Label(toolbar, text="Search:").pack(side="left")
    search_entry = ttk.Entry(toolbar, textvariable=search_var, width=28)
    search_entry.pack(side="left", padx=(4, 12))

    ttk.Label(toolbar, text="Status:").pack(side="left")
    status_filter = ttk.Combobox(
        toolbar, textvariable=status_var, state="readonly", width=24,
        values=["All statuses", "All open jobs"] + JOB_STATUSES,
    )
    status_filter.pack(side="left", padx=(4, 12))

    btn_new = ttk.Button(toolbar, text="＋ New Job")
    btn_open = ttk.Button(toolbar, text="Open Job")
    btn_delete = ttk.Button(toolbar, text="Delete Job")
    btn_export = ttk.Button(toolbar, text="Export CSV")
    for b in (btn_new, btn_open, btn_delete, btn_export):
        b.pack(side="left", padx=3)

    summary_var = tk.StringVar()
    ttk.Label(toolbar, textvariable=summary_var, style="Sub.TLabel").pack(side="right")

    table_frame = ttk.Frame(root, padding=(12, 0, 12, 6))
    table_frame.pack(fill="both", expand=True)

    columns = (
        "job_no", "job_name", "client", "site", "pm", "system",
        "category", "status", "progress", "handover", "docs",
    )
    headings = {
        "job_no": ("Job No.", 80),
        "job_name": ("Job Name", 190),
        "client": ("Client / End User", 150),
        "site": ("Site", 140),
        "pm": ("PM", 100),
        "system": ("System Type", 140),
        "category": ("Category", 80),
        "status": ("Status", 150),
        "progress": ("Progress", 70),
        "handover": ("Handover", 90),
        "docs": ("Completion Docs", 110),
    }
    tree = ttk.Treeview(table_frame, columns=columns, show="headings", selectmode="browse")
    for col in columns:
        text, width = headings[col]
        tree.heading(col, text=text)
        tree.column(col, width=width, anchor="w")
    tree.column("progress", anchor="center")
    tree.column("docs", anchor="center")
    tree.column("handover", anchor="center")

    vsb = ttk.Scrollbar(table_frame, orient="vertical", command=tree.yview)
    tree.configure(yscrollcommand=vsb.set)
    tree.pack(side="left", fill="both", expand=True)
    vsb.pack(side="right", fill="y")

    tree.tag_configure("overdue", background="#fcd9d9")
    tree.tag_configure("due_soon", background="#fdf3d1")
    tree.tag_configure("complete", background="#ddf0dd")

    legend = ttk.Frame(root, padding=(12, 0, 12, 10))
    legend.pack(fill="x")
    for colour, text in (
        ("#fcd9d9", "Red — handover date passed, job still open"),
        ("#fdf3d1", "Amber — handover due within {} days".format(DUE_SOON_DAYS)),
        ("#ddf0dd", "Green — job complete"),
    ):
        sw = tk.Label(legend, width=2, background=colour, relief="solid", borderwidth=1)
        sw.pack(side="left", padx=(0, 4))
        ttk.Label(legend, text=text, style="Sub.TLabel").pack(side="left", padx=(0, 16))

    def matches_filters(job):
        needle = search_var.get().strip().lower()
        if needle:
            haystack = " ".join(
                str(job[k] or "")
                for k in ("simpro_job_no", "job_name", "client", "site_name", "pm_name")
            ).lower()
            if needle not in haystack:
                return False
        choice = status_var.get()
        if choice == "All open jobs":
            return job["status"] not in CLOSED_STATUSES
        if choice != "All statuses" and job["status"] != choice:
            return False
        return True

    def refresh_dashboard(*_args):
        tree.delete(*tree.get_children())
        jobs = list_jobs(con)
        shown = 0
        open_count = 0
        for job in jobs:
            if job["status"] not in CLOSED_STATUSES:
                open_count += 1
            if not matches_filters(job):
                continue
            done, total = doc_completion(con, job["id"])
            tag = job_rag(job)
            tree.insert(
                "", "end", iid=str(job["id"]),
                values=(
                    job["simpro_job_no"],
                    job["job_name"],
                    job["client"],
                    job["site_name"],
                    job["pm_name"],
                    job["system_type"],
                    categories_label(job["categories"]),
                    job["status"],
                    "{}%".format(job["progress"]),
                    job["handover"] or "—",
                    "{}/{}".format(done, total),
                ),
                tags=(tag,) if tag else (),
            )
            shown += 1
        summary_var.set("{} job(s) shown · {} total · {} open".format(shown, len(jobs), open_count))

    search_var.trace_add("write", refresh_dashboard)
    status_filter.bind("<<ComboboxSelected>>", refresh_dashboard)

    def selected_job_id():
        sel = tree.selection()
        return int(sel[0]) if sel else None

    def export_csv():
        import csv
        path = filedialog.asksaveasfilename(
            title="Export master list",
            defaultextension=".csv",
            filetypes=[("CSV files", "*.csv")],
            initialfile="fire_jobs_master_{}.csv".format(date.today().strftime("%Y-%m-%d")),
        )
        if not path:
            return
        with open(path, "w", newline="", encoding="utf-8-sig") as f:
            writer = csv.writer(f)
            writer.writerow([headings[c][0] for c in columns] + ["Parts Due", "Commissioning Start"])
            for job in list_jobs(con):
                done, total = doc_completion(con, job["id"])
                writer.writerow([
                    job["simpro_job_no"], job["job_name"], job["client"],
                    job["site_name"], job["pm_name"], job["system_type"],
                    categories_label(job["categories"]), job["status"],
                    "{}%".format(job["progress"]), job["handover"],
                    "{}/{}".format(done, total), job["parts_due"], job["comm_start"],
                ])
        messagebox.showinfo("Export complete", "Master list exported to:\n{}".format(path))

    # ------------------------------------------------------------------ #
    # Job editor window
    # ------------------------------------------------------------------ #
    def open_job_window(job_id):
        if job_id in open_windows and open_windows[job_id].winfo_exists():
            open_windows[job_id].lift()
            open_windows[job_id].focus_force()
            return
        job = get_job(con, job_id)
        if job is None:
            return

        win = tk.Toplevel(root)
        open_windows[job_id] = win
        win.geometry("980x680")
        win.minsize(860, 560)

        def set_title():
            j = get_job(con, job_id)
            name = j["job_name"] or "(untitled job)"
            no = j["simpro_job_no"]
            win.title("{}{} — {}".format(name, " [{}]".format(no) if no else "", APP_TITLE))

        set_title()

        nb = ttk.Notebook(win)
        nb.pack(fill="both", expand=True, padx=10, pady=(10, 4))

        svars = {}    # field -> StringVar
        ivars = {}    # field -> IntVar (checkboxes)
        texts = {}    # field -> Text widget

        def add_entry(parent, row, label, field, width=40, hint=None):
            ttk.Label(parent, text=label).grid(row=row, column=0, sticky="w", padx=(0, 8), pady=3)
            var = tk.StringVar(value=str(job[field] or ""))
            svars[field] = var
            ttk.Entry(parent, textvariable=var, width=width).grid(row=row, column=1, sticky="we", pady=3)
            if hint:
                ttk.Label(parent, text=hint, style="Sub.TLabel").grid(row=row, column=2, sticky="w", padx=(8, 0))

        def add_combo(parent, row, label, field, values, width=38):
            ttk.Label(parent, text=label).grid(row=row, column=0, sticky="w", padx=(0, 8), pady=3)
            var = tk.StringVar(value=str(job[field] or ""))
            svars[field] = var
            ttk.Combobox(parent, textvariable=var, values=values, state="readonly", width=width)\
                .grid(row=row, column=1, sticky="w", pady=3)

        def add_text(parent, row, label, field, height=4):
            ttk.Label(parent, text=label).grid(row=row, column=0, sticky="nw", padx=(0, 8), pady=3)
            txt = tk.Text(parent, height=height, width=60, wrap="word")
            txt.insert("1.0", str(job[field] or ""))
            txt.grid(row=row, column=1, columnspan=2, sticky="we", pady=3)
            texts[field] = txt

        def add_check(parent, row, label, field, column=1):
            var = tk.IntVar(value=int(job[field] or 0))
            ivars[field] = var
            ttk.Checkbutton(parent, text=label, variable=var)\
                .grid(row=row, column=column, sticky="w", pady=3)

        # --- Tab 1: Job details -------------------------------------- #
        t1 = ttk.Frame(nb, padding=14)
        nb.add(t1, text="Job Details")
        t1.columnconfigure(1, weight=1)
        add_entry(t1, 0, "Job name", "job_name")
        add_entry(t1, 1, "simPRO job number", "simpro_job_no", hint="Contracts linked job no.")
        add_entry(t1, 2, "Quote reference(s)", "quote_refs", hint="simPRO quote number(s)")
        add_entry(t1, 3, "Phase (if applicable)", "phase")
        add_entry(t1, 4, "Project manager", "pm_name")
        add_entry(t1, 5, "Site supervisor", "supervisor")
        add_combo(t1, 6, "Job status", "status", JOB_STATUSES)

        ttk.Label(t1, text="Progress").grid(row=7, column=0, sticky="w", padx=(0, 8), pady=3)
        prog_var = tk.IntVar(value=int(job["progress"] or 0))
        prog_label = ttk.Label(t1, text="{}%".format(prog_var.get()), width=5)
        def on_prog(val):
            prog_var.set(int(float(val)))
            prog_label.configure(text="{}%".format(prog_var.get()))
        prog_scale = ttk.Scale(t1, from_=0, to=100, value=prog_var.get(), command=on_prog, length=300)
        prog_scale.grid(row=7, column=1, sticky="w", pady=3)
        prog_label.grid(row=7, column=2, sticky="w", padx=(8, 0))

        add_entry(t1, 8, "Order value (£)", "order_value", width=20)
        add_entry(t1, 9, "Variations value (£)", "variations_value", width=20)
        add_text(t1, 10, "Job description / scope", "description", height=5)
        add_text(t1, 11, "Additional information /\nspecial requirements", "additional_info", height=4)

        # --- Tab 2: Client & site ------------------------------------- #
        t2 = ttk.Frame(nb, padding=14)
        nb.add(t2, text="Client & Site")
        t2.columnconfigure(1, weight=1)
        add_entry(t2, 0, "End user (as billed on simPRO)", "client", hint="e.g. builder / main contractor")
        add_entry(t2, 1, "Site name", "site_name")
        add_text(t2, 2, "Site address", "site_address", height=3)
        add_text(t2, 3, "Site access / induction notes", "access_notes", height=5)
        ttk.Label(
            t2, style="Sub.TLabel",
            text="Include permits, inductions, parking, working hours and any restrictions.",
        ).grid(row=4, column=1, sticky="w")

        # --- Tab 3: System & design ----------------------------------- #
        t3_outer = ttk.Frame(nb)
        nb.add(t3_outer, text="System & Design")
        t3 = ttk.Frame(t3_outer, padding=14)
        t3.pack(fill="both", expand=True)
        t3.columnconfigure(1, weight=1)

        add_combo(t3, 0, "System type", "system_type", SYSTEM_TYPES)

        cat_frame = ttk.Labelframe(
            t3, text="System category — BS 5839-1 (tick all that apply, e.g. combined L2/P2 + M)",
            padding=10, style="Section.TLabelframe",
        )
        cat_frame.grid(row=1, column=0, columnspan=3, sticky="we", pady=(8, 8))
        try:
            current_cats = set(json.loads(job["categories"] or "[]"))
        except (ValueError, TypeError):
            current_cats = set()
        cat_vars = {}
        for i, (code, desc) in enumerate(BS5839_CATEGORIES):
            var = tk.IntVar(value=1 if code in current_cats else 0)
            cat_vars[code] = var
            ttk.Checkbutton(cat_frame, text="{} — {}".format(code, desc), variable=var)\
                .grid(row=i, column=0, sticky="w", pady=1)

        add_entry(t3, 2, "Panel manufacturer", "panel_make", width=28)
        add_entry(t3, 3, "Panel model", "panel_model", width=28)
        add_entry(t3, 4, "No. of loops", "num_loops", width=10)
        add_entry(t3, 5, "No. of zones", "num_zones", width=10)
        add_entry(t3, 6, "No. of devices (approx.)", "num_devices", width=10)
        add_check(t3, 7, "Networked / multi-panel system", "networked")
        add_combo(t3, 8, "Remote monitoring", "monitoring", MONITORING_OPTIONS)
        add_entry(t3, 9, "Battery standby", "battery_standby", width=28,
                  hint="e.g. 24 h standby + 30 min alarm")
        add_entry(t3, 10, "Cable type", "cable_type", width=28,
                  hint="e.g. FP200 Gold / enhanced fire-rated")
        add_text(t3, 11, "Interfaces / cause & effect", "interfaces", height=3)
        ttk.Label(
            t3, style="Sub.TLabel",
            text="e.g. AOVs, dampers, door holders, lifts, access control, gas suppression, BMS.",
        ).grid(row=12, column=1, sticky="w")
        add_text(t3, 13, "Design notes / agreed variations", "design_notes", height=3)

        # --- Tab 4: Programme & key dates ------------------------------ #
        t4 = ttk.Frame(nb, padding=14)
        nb.add(t4, text="Programme & Dates")
        t4.columnconfigure(1, weight=0)

        ttk.Label(t4, text="Milestone", font=("Segoe UI", 10, "bold")).grid(row=0, column=0, sticky="w")
        ttk.Label(t4, text="Date ({})".format(DATE_HINT), font=("Segoe UI", 10, "bold")).grid(row=0, column=1, sticky="w", padx=8)
        ttk.Label(t4, text="Estimated?", font=("Segoe UI", 10, "bold")).grid(row=0, column=2, sticky="w", padx=8)

        milestones = [
            ("Parts due date", "parts_due", "parts_due_est"),
            ("Commissioning start date", "comm_start", "comm_start_est"),
            ("Handover date", "handover", "handover_est"),
        ]
        for i, (label, dfield, efield) in enumerate(milestones, start=1):
            ttk.Label(t4, text=label).grid(row=i, column=0, sticky="w", pady=4)
            var = tk.StringVar(value=str(job[dfield] or ""))
            svars[dfield] = var
            ttk.Entry(t4, textvariable=var, width=14).grid(row=i, column=1, sticky="w", padx=8, pady=4)
            evar = tk.IntVar(value=int(job[efield] or 0))
            ivars[efield] = evar
            ttk.Checkbutton(t4, text="Est.", variable=evar).grid(row=i, column=2, sticky="w", padx=8)

        add_check(t4, 4, "Engineer required to attend handover", "engineer_at_handover", column=0)
        add_check(t4, 5, "Handover attendance / training costs included at tender stage",
                  "handover_costs_quoted", column=0)
        note = ttk.Label(
            t4, style="Sub.TLabel", wraplength=700, justify="left",
            text=("Note: if an engineer is required to attend handover, additional costs may be "
                  "incurred for staff training / attendance if this was not quoted at tender stage."),
        )
        note.grid(row=6, column=0, columnspan=3, sticky="w", pady=(10, 0))

        # --- Tab 5: Documentation -------------------------------------- #
        t5_outer = ttk.Frame(nb)
        nb.add(t5_outer, text="Documentation")
        canvas = tk.Canvas(t5_outer, highlightthickness=0)
        t5_scroll = ttk.Scrollbar(t5_outer, orient="vertical", command=canvas.yview)
        t5 = ttk.Frame(canvas, padding=14)
        t5.bind("<Configure>", lambda e: canvas.configure(scrollregion=canvas.bbox("all")))
        canvas.create_window((0, 0), window=t5, anchor="nw")
        canvas.configure(yscrollcommand=t5_scroll.set)
        canvas.pack(side="left", fill="both", expand=True)
        t5_scroll.pack(side="right", fill="y")

        doc_widgets = []  # (doc_id, IntVar done, StringVar date)
        docs_summary = tk.StringVar()

        def refresh_docs_summary():
            done = sum(1 for _id, dv, _dt in doc_widgets if dv.get())
            docs_summary.set("{} of {} items complete".format(done, len(doc_widgets)))

        ttk.Label(t5, textvariable=docs_summary, font=("Segoe UI", 10, "bold"))\
            .grid(row=0, column=0, sticky="w", pady=(0, 8))

        def build_doc_section(parent_row, title, section):
            frame = ttk.Labelframe(t5, text=title, padding=10, style="Section.TLabelframe")
            frame.grid(row=parent_row, column=0, sticky="we", pady=(0, 10))
            for i, doc in enumerate(get_docs(con, job_id, section)):
                dv = tk.IntVar(value=int(doc["done"]))
                datev = tk.StringVar(value=doc["done_date"] or "")

                def on_toggle(dv=dv, datev=datev):
                    if dv.get() and not datev.get().strip():
                        datev.set(date.today().strftime(DATE_FORMAT))
                    refresh_docs_summary()

                ttk.Checkbutton(frame, text=doc["name"], variable=dv, command=on_toggle)\
                    .grid(row=i, column=0, sticky="w", pady=1)
                ttk.Entry(frame, textvariable=datev, width=12)\
                    .grid(row=i, column=1, sticky="w", padx=(12, 0))
                doc_widgets.append((doc["id"], dv, datev))
            frame.columnconfigure(0, weight=1)

        build_doc_section(1, "Pre-Start / Job Set-up", "Pre-Start")
        build_doc_section(2, "Completion Documentation & Handover (BS 5839-1)", "Completion")
        refresh_docs_summary()

        # --- Tab 6: Updates log ----------------------------------------- #
        t6 = ttk.Frame(nb, padding=14)
        nb.add(t6, text="Updates Log")
        t6.columnconfigure(0, weight=1)
        t6.rowconfigure(3, weight=1)

        ttk.Label(t6, text="Add an update (date & time recorded automatically):").grid(row=0, column=0, sticky="w")
        new_update = tk.Text(t6, height=3, wrap="word")
        new_update.grid(row=1, column=0, sticky="we", pady=(4, 4))

        upd_list = tk.Text(t6, wrap="word", state="disabled", background="#f8f8f8")
        upd_scroll = ttk.Scrollbar(t6, orient="vertical", command=upd_list.yview)
        upd_list.configure(yscrollcommand=upd_scroll.set)
        upd_list.grid(row=3, column=0, sticky="nsew", pady=(8, 0))
        upd_scroll.grid(row=3, column=1, sticky="ns", pady=(8, 0))
        upd_list.tag_configure("ts", font=("Segoe UI", 9, "bold"))

        def refresh_updates():
            upd_list.configure(state="normal")
            upd_list.delete("1.0", "end")
            for u in list_updates(con, job_id):
                header_line = u["ts"] + ("  —  " + u["author"] if u["author"] else "")
                upd_list.insert("end", header_line + "\n", "ts")
                upd_list.insert("end", u["body"].strip() + "\n\n")
            upd_list.configure(state="disabled")

        def post_update():
            body = new_update.get("1.0", "end").strip()
            if not body:
                messagebox.showwarning("Empty update", "Type the update text first.", parent=win)
                return
            author = svars["pm_name"].get().strip()
            add_update(con, job_id, body, author)
            new_update.delete("1.0", "end")
            refresh_updates()
            refresh_dashboard()

        ttk.Button(t6, text="Post Update", command=post_update).grid(row=2, column=0, sticky="w")
        refresh_updates()

        # --- Save bar ---------------------------------------------------- #
        savebar = ttk.Frame(win, padding=(10, 6))
        savebar.pack(fill="x")
        saved_var = tk.StringVar()
        ttk.Label(savebar, textvariable=saved_var, style="Sub.TLabel").pack(side="right", padx=8)

        def collect_values():
            values = {}
            for field, var in svars.items():
                values[field] = var.get().strip()
            for field, var in ivars.items():
                values[field] = var.get()
            for field, txt in texts.items():
                values[field] = txt.get("1.0", "end").strip()
            values["progress"] = prog_var.get()
            values["categories"] = json.dumps(
                [code for code, _ in BS5839_CATEGORIES if cat_vars[code].get()]
            )
            return values

        def save(close_after=False):
            # Validate dates before saving
            bad = []
            for label, dfield, _e in milestones:
                if not validate_date_field(svars[dfield].get()):
                    bad.append(label)
            for _id, _dv, datev in doc_widgets:
                if not validate_date_field(datev.get()):
                    bad.append("Documentation date '{}'".format(datev.get()))
            if bad:
                messagebox.showerror(
                    "Invalid date", "These dates must be {} (or blank):\n\n• ".format(DATE_HINT)
                    + "\n• ".join(bad), parent=win,
                )
                return
            save_job(con, job_id, collect_values())
            for doc_id, dv, datev in doc_widgets:
                save_doc(con, doc_id, dv.get(), datev.get().strip())
            set_title()
            refresh_dashboard()
            saved_var.set("Saved at {}".format(datetime.now().strftime("%H:%M:%S")))
            if close_after:
                win.destroy()

        ttk.Button(savebar, text="Save", command=save).pack(side="left")
        ttk.Button(savebar, text="Save & Close", command=lambda: save(close_after=True)).pack(side="left", padx=6)
        ttk.Button(savebar, text="Close Without Saving", command=win.destroy).pack(side="left", padx=6)

    # ------------------------------------------------------------------ #
    # Dashboard actions
    # ------------------------------------------------------------------ #
    def new_job():
        job_id = create_job(con)
        refresh_dashboard()
        open_job_window(job_id)

    def open_selected(*_args):
        job_id = selected_job_id()
        if job_id is None:
            messagebox.showinfo("Open job", "Select a job in the list first.")
            return
        open_job_window(job_id)

    def delete_selected():
        job_id = selected_job_id()
        if job_id is None:
            messagebox.showinfo("Delete job", "Select a job in the list first.")
            return
        job = get_job(con, job_id)
        name = job["job_name"] or "(untitled job)"
        if messagebox.askyesno(
            "Delete job",
            "Permanently delete '{}' and all of its updates and documentation records?\n\n"
            "This cannot be undone.".format(name),
            icon="warning",
        ):
            if job_id in open_windows and open_windows[job_id].winfo_exists():
                open_windows[job_id].destroy()
            delete_job(con, job_id)
            refresh_dashboard()

    btn_new.configure(command=new_job)
    btn_open.configure(command=open_selected)
    btn_delete.configure(command=delete_selected)
    btn_export.configure(command=export_csv)
    tree.bind("<Double-1>", open_selected)
    tree.bind("<Return>", open_selected)

    refresh_dashboard()
    root.mainloop()
    con.close()


if __name__ == "__main__":
    run_gui()
