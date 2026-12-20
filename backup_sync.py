"""Cloud-to-Local Backup & SQLite Archive Engine for AAHL Lab LIS.

Uses Python standard library only (urllib, json, sqlite3) so it runs out of the box on Windows/Linux/macOS.
"""
import json
import os
import sqlite3
import urllib.request
import urllib.error
from datetime import datetime
from typing import Any, Dict, List, Optional

from .config import BACKUP_DIR, FIRESTORE_DOCS, SQLITE_DB_PATH


def unwrap_firestore_value(val: Dict[str, Any]) -> Any:
    """Recursively convert a Firestore REST API typed value into a native Python object."""
    if not isinstance(val, dict):
        return val
    if "stringValue" in val:
        return val["stringValue"]
    if "integerValue" in val:
        return int(val["integerValue"])
    if "doubleValue" in val:
        return float(val["doubleValue"])
    if "booleanValue" in val:
        return bool(val["booleanValue"])
    if "nullValue" in val:
        return None
    if "timestampValue" in val:
        return val["timestampValue"]
    if "arrayValue" in val:
        return [unwrap_firestore_value(v) for v in val["arrayValue"].get("values", [])]
    if "mapValue" in val:
        fields = val["mapValue"].get("fields", {})
        return {k: unwrap_firestore_value(v) for k, v in fields.items()}
    return val


def unwrap_firestore_doc(raw_doc: Dict[str, Any]) -> Dict[str, Any]:
    """Unwrap top-level Firestore document fields and decode embedded JSON payloads."""
    fields = raw_doc.get("fields", {})
    out = {k: unwrap_firestore_value(v) for k, v in fields.items()}
    # Many AAHL Lab docs store compressed/serialized JSON inside `payload` or `data`
    for key in ("payload", "data", "json"):
        if isinstance(out.get(key), str):
            try:
                out[key + "_parsed"] = json.loads(out[key])
            except Exception:
                pass
    return out


def fetch_firestore_doc(url: str, timeout: int = 20) -> Optional[Dict[str, Any]]:
    """Fetch a single Firestore document via REST API."""
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "AAHL-Lab-Bridge/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
            return unwrap_firestore_doc(raw)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise RuntimeError(f"Firestore HTTP {e.code}: {e.reason}") from e
    except urllib.error.URLError as e:
        raise RuntimeError(f"Network error reaching Firestore: {e.reason}") from e


def init_sqlite_db(db_path: str = SQLITE_DB_PATH) -> sqlite3.Connection:
    """Create local SQLite schema for fast lab analytics and permanent offline archiving."""
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS sync_runs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            synced_at TEXT NOT NULL,
            backup_file TEXT NOT NULL,
            patients_count INTEGER DEFAULT 0,
            visits_count INTEGER DEFAULT 0,
            blockchain_batches INTEGER DEFAULT 0,
            blockchain_claims INTEGER DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS patients (
            id TEXT PRIMARY KEY,
            name TEXT,
            age TEXT,
            sex TEXT,
            phone TEXT,
            updated_at TEXT
        );

        CREATE TABLE IF NOT EXISTS visits (
            id TEXT PRIMARY KEY,
            patient_id TEXT,
            status TEXT,
            created_at TEXT,
            approved_at TEXT,
            total_price REAL DEFAULT 0,
            tests_json TEXT
        );

        CREATE TABLE IF NOT EXISTS blockchain_claims (
            id TEXT PRIMARY KEY,
            ref TEXT,
            date_key TEXT,
            date_ar TEXT,
            cases_count INTEGER DEFAULT 0,
            grand_total REAL DEFAULT 0,
            paid INTEGER DEFAULT 0,
            paid_at TEXT
        );

        CREATE TABLE IF NOT EXISTS analyzer_imports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            imported_at TEXT NOT NULL,
            protocol TEXT NOT NULL,
            sample_id TEXT NOT NULL,
            analyzer_name TEXT,
            results_json TEXT NOT NULL
        );
        """
    )
    conn.commit()
    return conn


def index_bundle_to_sqlite(bundle: Dict[str, Any], backup_file: str, db_path: str = SQLITE_DB_PATH) -> Dict[str, int]:
    """Index downloaded cloud bundle into local SQLite tables."""
    conn = init_sqlite_db(db_path)
    cur = conn.cursor()
    now_iso = datetime.now().isoformat(timespec="seconds")

    snap_doc = bundle.get("snapshot") or {}
    snap = snap_doc.get("payload_parsed") or snap_doc.get("data_parsed") or snap_doc
    patients = snap.get("patients") if isinstance(snap, dict) else []
    visits = snap.get("visits") if isinstance(snap, dict) else []
    if not isinstance(patients, list):
        patients = []
    if not isinstance(visits, list):
        visits = []

    for p in patients:
        if not isinstance(p, dict):
            continue
        cur.execute(
            """INSERT OR REPLACE INTO patients (id, name, age, sex, phone, updated_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                str(p.get("id", "")),
                str(p.get("name", "")),
                f"{p.get('age', '')} {p.get('ageUnit', '')}".strip(),
                str(p.get("sex", "")),
                str(p.get("phone", "")),
                now_iso,
            ),
        )

    for v in visits:
        if not isinstance(v, dict):
            continue
        cur.execute(
            """INSERT OR REPLACE INTO visits (id, patient_id, status, created_at, approved_at, total_price, tests_json)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (
                str(v.get("id", "")),
                str(v.get("patientId", "")),
                str(v.get("status", "")),
                str(v.get("createdAt", "")),
                str(v.get("approvedAt", "")),
                float(v.get("total", v.get("netTotal", 0)) or 0),
                json.dumps(v.get("tests", []), ensure_ascii=False),
            ),
        )

    bc_doc = bundle.get("blockchain") or {}
    bc = bc_doc.get("payload_parsed") or bc_doc.get("data_parsed") or bc_doc
    bc_batches = bc.get("batches", []) if isinstance(bc, dict) else []
    bc_claims = bc.get("claims", []) if isinstance(bc, dict) else []
    if not isinstance(bc_batches, list):
        bc_batches = []
    if not isinstance(bc_claims, list):
        bc_claims = []

    for cl in bc_claims:
        if not isinstance(cl, dict):
            continue
        cur.execute(
            """INSERT OR REPLACE INTO blockchain_claims
               (id, ref, date_key, date_ar, cases_count, grand_total, paid, paid_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                str(cl.get("id", "")),
                str(cl.get("ref", "")),
                str(cl.get("dateKey", "")),
                str(cl.get("dateAr", "")),
                len(cl.get("cases", []) or []),
                float(cl.get("grandTotal", 0) or 0),
                1 if cl.get("paid") else 0,
                str(cl.get("paidAt", "") or ""),
            ),
        )

    cur.execute(
        """INSERT INTO sync_runs
           (synced_at, backup_file, patients_count, visits_count, blockchain_batches, blockchain_claims)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (now_iso, backup_file, len(patients), len(visits), len(bc_batches), len(bc_claims)),
    )
    conn.commit()
    conn.close()

    return {
        "patients": len(patients),
        "visits": len(visits),
        "blockchain_batches": len(bc_batches),
        "blockchain_claims": len(bc_claims),
    }


def run_cloud_backup() -> Dict[str, Any]:
    """Download all AAHL Lab Firestore documents, save JSON snapshot, and update SQLite."""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    bundle: Dict[str, Any] = {
        "exported_at": datetime.now().isoformat(timespec="seconds"),
        "project": "aahl-lab",
    }
    for name, url in FIRESTORE_DOCS.items():
        bundle[name] = fetch_firestore_doc(url)

    stamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    json_path = os.path.join(BACKUP_DIR, f"aahl_backup_{stamp}.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(bundle, f, ensure_ascii=False, indent=2)

    stats = index_bundle_to_sqlite(bundle, os.path.basename(json_path))
    return {"backup_file": json_path, "sqlite_db": SQLITE_DB_PATH, "stats": stats}


def get_sqlite_summary(db_path: str = SQLITE_DB_PATH) -> Dict[str, Any]:
    """Read quick financial and operational summary from the local SQLite database."""
    if not os.path.exists(db_path):
        return {"exists": False}
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    patients_cnt = cur.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
    visits_cnt = cur.execute("SELECT COUNT(*) FROM visits").fetchone()[0]
    claims_tot, claims_paid = cur.execute(
        "SELECT COALESCE(SUM(grand_total),0), COALESCE(SUM(CASE WHEN paid=1 THEN grand_total ELSE 0 END),0) FROM blockchain_claims"
    ).fetchone()
    last_sync = cur.execute("SELECT synced_at, backup_file FROM sync_runs ORDER BY id DESC LIMIT 1").fetchone()
    imports_cnt = cur.execute("SELECT COUNT(*) FROM analyzer_imports").fetchone()[0]
    conn.close()
    return {
        "exists": True,
        "patients": patients_cnt,
        "visits": visits_cnt,
        "blockchain_total": claims_tot,
        "blockchain_paid": claims_paid,
        "blockchain_due": claims_tot - claims_paid,
        "analyzer_imports": imports_cnt,
        "last_sync": last_sync[0] if last_sync else None,
        "last_file": last_sync[1] if last_sync else None,
    }
