"""Cloud-to-Local Backup & SQLite Archive Engine for AAHL Lab LIS.

Uses Python standard library only (urllib, json, sqlite3) so it runs out of the box on Windows/Linux/macOS.
Supports both Phase 2 Firebase Auth + Scalable Collections (`patients/`, `visits/`, `archives/`, `micro_records`)
and legacy `meta/snapshot` documents.
"""
import json
import logging
import math
import os
import sqlite3
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from typing import Any, Dict, List, Optional, Set, Tuple

from .config import (
    BACKUP_DIR,
    FIREBASE_API_KEY,
    FIREBASE_EMAIL,
    FIREBASE_PASSWORD,
    FIRESTORE_COLLECTIONS,
    FIRESTORE_DOCS,
    PROJECT_ID,
    SQLITE_DB_PATH,
)

logger = logging.getLogger(__name__)


def _safe_float(val: Any) -> float:
    """Safely coerce string/number values (including thousands commas or 'N/A') to finite float."""
    if val is None or isinstance(val, bool):
        return 0.0
    if isinstance(val, (int, float)):
        return float(val) if math.isfinite(val) else 0.0
    try:
        cleaned = str(val).replace(",", "").strip()
        if not cleaned:
            return 0.0
        num = float(cleaned)
        return num if math.isfinite(num) else 0.0
    except (ValueError, TypeError):
        return 0.0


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
    # Many AAHL Lab docs store serialized JSON inside these keys
    for key in ("dataJson", "payload", "data", "json", "ordersJson", "monthsJson"):
        if isinstance(out.get(key), str):
            try:
                out[key + "_parsed"] = json.loads(out[key])
            except Exception:
                pass
    return out


def sign_in_firebase_auth(
    api_key: Optional[str] = None,
    email: Optional[str] = None,
    password: Optional[str] = None,
    timeout: int = 20,
) -> Optional[str]:
    """Sign in via Firebase Identity Toolkit (Email/Password) and return an ID token.

    Reads AAHL_FIREBASE_API_KEY, AAHL_FIREBASE_EMAIL, and AAHL_FIREBASE_PASSWORD from the
    environment if arguments are omitted. Returns None when credentials are not configured.
    """
    key = (api_key if api_key is not None else os.environ.get("AAHL_FIREBASE_API_KEY", FIREBASE_API_KEY)).strip()
    em = (email if email is not None else os.environ.get("AAHL_FIREBASE_EMAIL", FIREBASE_EMAIL)).strip()
    pw = (password if password is not None else os.environ.get("AAHL_FIREBASE_PASSWORD", FIREBASE_PASSWORD)).strip()
    if not (key and em and pw):
        return None

    url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={urllib.parse.quote(key, safe='')}"
    body = json.dumps({"email": em, "password": pw, "returnSecureToken": True}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json", "Accept": "application/json", "User-Agent": "AAHL-Lab-Bridge/1.1"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            token = data.get("idToken")
            if not token:
                raise RuntimeError("Firebase Auth succeeded but returned no idToken")
            return str(token)
    except urllib.error.HTTPError as e:
        err_msg = e.reason
        try:
            err_body = json.loads(e.read().decode("utf-8"))
            err_msg = err_body.get("error", {}).get("message", err_msg)
        except Exception:
            pass
        raise RuntimeError(f"Firebase Auth failed (HTTP {e.code}): {err_msg}") from e
    except urllib.error.URLError as e:
        raise RuntimeError(f"Network error reaching Firebase Auth: {e.reason}") from e


def _firestore_headers(id_token: Optional[str] = None) -> Dict[str, str]:
    headers = {"Accept": "application/json", "User-Agent": "AAHL-Lab-Bridge/1.1"}
    if id_token:
        headers["Authorization"] = f"Bearer {id_token}"
    return headers


def fetch_firestore_doc(url: str, timeout: int = 20, id_token: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Fetch a single Firestore document via REST API."""
    req = urllib.request.Request(url, headers=_firestore_headers(id_token))
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
            return unwrap_firestore_doc(raw)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        if e.code in (401, 403):
            raise RuntimeError(
                f"Firestore HTTP {e.code} (Permission Denied) — تأكد من ضبط AAHL_FIREBASE_API_KEY و AAHL_FIREBASE_EMAIL و AAHL_FIREBASE_PASSWORD"
            ) from e
        raise RuntimeError(f"Firestore HTTP {e.code}: {e.reason}") from e
    except urllib.error.URLError as e:
        raise RuntimeError(f"Network error reaching Firestore: {e.reason}") from e


def fetch_firestore_collection(
    url: str,
    timeout: int = 20,
    id_token: Optional[str] = None,
    page_size: int = 300,
    max_pages: int = 50,
) -> List[Dict[str, Any]]:
    """Fetch all documents from a Firestore collection via REST API pagination."""
    items: List[Dict[str, Any]] = []
    page_token = ""
    for _ in range(max_pages):
        params = {"pageSize": str(page_size)}
        if page_token:
            params["pageToken"] = page_token
        full_url = f"{url}?{urllib.parse.urlencode(params)}"
        req = urllib.request.Request(full_url, headers=_firestore_headers(id_token))
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return items
            if e.code in (401, 403):
                raise RuntimeError(
                    f"Firestore HTTP {e.code} (Permission Denied) on collection — تأكد من بيانات Firebase Auth"
                ) from e
            raise RuntimeError(f"Firestore HTTP {e.code}: {e.reason}") from e
        except urllib.error.URLError as e:
            raise RuntimeError(f"Network error reaching Firestore: {e.reason}") from e

        for doc in raw.get("documents", []) or []:
            unwrapped = unwrap_firestore_doc(doc)
            parsed = unwrapped.get("dataJson_parsed") or unwrapped.get("payload_parsed") or unwrapped.get("data_parsed")
            if isinstance(parsed, dict):
                items.append(parsed)
            else:
                items.append(unwrapped)
        page_token = raw.get("nextPageToken", "")
        if not page_token:
            break
    if page_token:
        logger.warning(
            "Firestore pagination reached max_pages=%d for %s with more documents remaining (loaded %d).",
            max_pages,
            url,
            len(items),
        )
    return items


def init_sqlite_db(db_path: str = SQLITE_DB_PATH) -> sqlite3.Connection:
    """Create local SQLite schema for fast lab analytics and permanent offline archiving."""
    parent_dir = os.path.dirname(db_path)
    if parent_dir:
        os.makedirs(parent_dir, exist_ok=True)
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


def _extract_entities_from_bundle(
    bundle: Dict[str, Any],
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Set[str]]:
    """Merge patients and visits from archives, legacy snapshot, and Phase 2 collections, pruning deletedVisitIds."""
    patients_by_id: Dict[str, Dict[str, Any]] = {}
    visits_by_id: Dict[str, Dict[str, Any]] = {}
    deleted_visit_ids: Set[str] = set()

    cols = bundle.get("collections") or {}

    # 1. Archived monthly buckets (base historical layer)
    for arch in cols.get("archives") or []:
        if not isinstance(arch, dict):
            continue
        arch_data = arch.get("dataJson_parsed") or arch.get("payload_parsed") or arch.get("data_parsed") or arch
        if not isinstance(arch_data, dict):
            continue
        for p in arch_data.get("patients") or []:
            if isinstance(p, dict) and p.get("id"):
                patients_by_id[str(p["id"])] = p
        for v in arch_data.get("visits") or []:
            if isinstance(v, dict) and v.get("id"):
                visits_by_id[str(v["id"])] = v

    # 2. Legacy/meta snapshot layer
    snap_doc = bundle.get("snapshot") or {}
    snap = (
        snap_doc.get("dataJson_parsed")
        or snap_doc.get("payload_parsed")
        or snap_doc.get("data_parsed")
        or snap_doc
    )
    if isinstance(snap, dict):
        for dv in snap.get("deletedVisitIds") or []:
            if dv:
                deleted_visit_ids.add(str(dv))
        for p in snap.get("patients") or []:
            if isinstance(p, dict) and p.get("id"):
                patients_by_id[str(p["id"])] = p
        for v in snap.get("visits") or []:
            if isinstance(v, dict) and v.get("id"):
                visits_by_id[str(v["id"])] = v

    # 3. Phase 2 per-entity collections override older layers
    for p in cols.get("patients") or []:
        if isinstance(p, dict) and p.get("id"):
            patients_by_id[str(p["id"])] = p
    for v in cols.get("visits") or []:
        if isinstance(v, dict) and v.get("id"):
            visits_by_id[str(v["id"])] = v

    # 4. Prune tombstoned visits
    for dv in deleted_visit_ids:
        visits_by_id.pop(dv, None)

    return list(patients_by_id.values()), list(visits_by_id.values()), deleted_visit_ids


def index_bundle_to_sqlite(bundle: Dict[str, Any], backup_file: str, db_path: str = SQLITE_DB_PATH) -> Dict[str, int]:
    """Index downloaded cloud bundle into local SQLite tables."""
    conn = init_sqlite_db(db_path)
    try:
        cur = conn.cursor()
        now_iso = datetime.now().isoformat(timespec="seconds")

        patients, visits, deleted_visit_ids = _extract_entities_from_bundle(bundle)

        for p in patients:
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
            cur.execute(
                """INSERT OR REPLACE INTO visits (id, patient_id, status, created_at, approved_at, total_price, tests_json)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (
                    str(v.get("id", "")),
                    str(v.get("patientId", "")),
                    str(v.get("status", "")),
                    str(v.get("createdAt", "")),
                    str(v.get("approvedAt", "")),
                    _safe_float(v.get("net", v.get("total", v.get("netTotal", 0)))),
                    json.dumps(v.get("tests", []), ensure_ascii=False),
                ),
            )

        if deleted_visit_ids:
            cur.executemany("DELETE FROM visits WHERE id = ?", [(dv,) for dv in deleted_visit_ids])

        bc_doc = bundle.get("blockchain") or {}
        bc = bc_doc.get("dataJson_parsed") or bc_doc.get("payload_parsed") or bc_doc.get("data_parsed") or bc_doc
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
                    _safe_float(cl.get("grandTotal", 0)),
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
    finally:
        conn.close()

    micro_cnt = len((bundle.get("collections") or {}).get("micro_records") or [])
    return {
        "patients": len(patients),
        "visits": len(visits),
        "blockchain_batches": len(bc_batches),
        "blockchain_claims": len(bc_claims),
        "micro_records": micro_cnt,
    }


def run_cloud_backup() -> Dict[str, Any]:
    """Download all AAHL Lab Firestore documents & Phase 2 collections, save JSON snapshot, and update SQLite."""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    id_token = sign_in_firebase_auth()
    bundle: Dict[str, Any] = {
        "exported_at": datetime.now().isoformat(timespec="seconds"),
        "project": PROJECT_ID,
        "authenticated": bool(id_token),
        "collections": {},
    }
    for name, url in FIRESTORE_DOCS.items():
        bundle[name] = fetch_firestore_doc(url, id_token=id_token)
    for col_name, col_url in FIRESTORE_COLLECTIONS.items():
        bundle["collections"][col_name] = fetch_firestore_collection(col_url, id_token=id_token)

    stamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    json_path = os.path.join(BACKUP_DIR, f"aahl_backup_{stamp}.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(bundle, f, ensure_ascii=False, indent=2)

    stats = index_bundle_to_sqlite(bundle, os.path.basename(json_path))
    return {
        "backup_file": json_path,
        "sqlite_db": SQLITE_DB_PATH,
        "authenticated": bool(id_token),
        "stats": stats,
    }


def get_sqlite_summary(db_path: str = SQLITE_DB_PATH) -> Dict[str, Any]:
    """Read quick financial and operational summary from the local SQLite database."""
    if not os.path.exists(db_path):
        return {"exists": False}
    conn = sqlite3.connect(db_path)
    try:
        cur = conn.cursor()
        patients_cnt = cur.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
        visits_cnt = cur.execute("SELECT COUNT(*) FROM visits").fetchone()[0]
        claims_tot, claims_paid = cur.execute(
            "SELECT COALESCE(SUM(grand_total),0), COALESCE(SUM(CASE WHEN paid=1 THEN grand_total ELSE 0 END),0) FROM blockchain_claims"
        ).fetchone()
        last_sync = cur.execute("SELECT synced_at, backup_file FROM sync_runs ORDER BY id DESC LIMIT 1").fetchone()
        imports_cnt = cur.execute("SELECT COUNT(*) FROM analyzer_imports").fetchone()[0]
    finally:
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
