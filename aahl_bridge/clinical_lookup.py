"""AAHL Lab Clinical Knowledge Base & Reagent Inventory.

Uses `biogenius_knowledge.db` when present, and falls back cleanly to the repository's
`catalog.js` (296 tests) + mathematical PT/INR calculation when the optional SQLite DB is not installed.
"""
import json
import os
import re
import sqlite3
from typing import Any, Dict, List, Optional

from .config import BRIDGE_ROOT, REPO_ROOT

KB_DB_PATH = os.path.join(BRIDGE_ROOT, "biogenius_knowledge.db")
CATALOG_JS_PATH = os.path.join(REPO_ROOT, "catalog.js")
_CATALOG_CACHE: Optional[List[Dict[str, Any]]] = None


def has_knowledge_db() -> bool:
    return os.path.exists(KB_DB_PATH)


def _conn() -> sqlite3.Connection:
    if not has_knowledge_db():
        raise FileNotFoundError(f"Clinical knowledge database not found: {KB_DB_PATH}")
    conn = sqlite3.connect(KB_DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _load_catalog_fallback() -> List[Dict[str, Any]]:
    """Parse window.AAHL_DEFAULT_CATALOG array from ../catalog.js as a zero-dependency fallback."""
    global _CATALOG_CACHE
    if _CATALOG_CACHE is not None:
        return _CATALOG_CACHE
    if not os.path.exists(CATALOG_JS_PATH):
        _CATALOG_CACHE = []
        return _CATALOG_CACHE
    try:
        with open(CATALOG_JS_PATH, "r", encoding="utf-8") as f:
            raw = f.read()
        m = re.search(r"window\.AAHL_DEFAULT_CATALOG\s*=\s*", raw)
        if m:
            arr, _ = json.JSONDecoder().raw_decode(raw, m.end())
            if isinstance(arr, list):
                _CATALOG_CACHE = arr
                return _CATALOG_CACHE
    except Exception:
        pass
    _CATALOG_CACHE = []
    return _CATALOG_CACHE


def search_reference_ranges(
    query: str, sex: str = "all", age_years: Optional[float] = None, limit: int = 15
) -> List[Dict[str, Any]]:
    """Search clinical reference ranges by test name or abbreviation, optionally filtering by sex and age."""
    sex_norm = (sex or "all").strip().lower()
    if not has_knowledge_db():
        ql = (query or "").strip().lower()
        if not ql:
            return []
        is_child = age_years is not None and age_years < 14
        out: List[Dict[str, Any]] = []
        for t in _load_catalog_fallback():
            code = str(t.get("code", ""))
            name = str(t.get("name", ""))
            syn = str(t.get("syn", ""))
            if ql not in code.lower() and ql not in name.lower() and ql not in syn.lower():
                continue
            ref = t.get("ref") if isinstance(t.get("ref"), dict) else {}
            if is_child and "C" in ref:
                key, lbl_sex, a_from, a_to = "C", "child", 0, 14
            elif sex_norm.startswith("f") and "F" in ref:
                key, lbl_sex, a_from, a_to = "F", "female", 14, 120
            elif sex_norm.startswith("m") and "M" in ref:
                key, lbl_sex, a_from, a_to = "M", "male", 14, 120
            else:
                key = "M" if "M" in ref else ("F" if "F" in ref else ("C" if "C" in ref else ""))
                lbl_sex, a_from, a_to = ("all", 0, 120)
            pair = ref.get(key) if key else None
            low_v = pair[0] if isinstance(pair, list) and len(pair) == 2 else 0
            high_v = pair[1] if isinstance(pair, list) and len(pair) == 2 else 0
            out.append({
                "test_name": name,
                "abre": code,
                "low_val": low_v,
                "high_val": high_v,
                "unit": t.get("unit", ""),
                "sex": lbl_sex,
                "age_from": a_from,
                "age_to": a_to,
                "age_unit": "years",
                "normal_text": t.get("normalText") or t.get("normal") or "",
                "tube": t.get("tube") or t.get("specimen") or "",
                "profname": t.get("dept", ""),
                "source": "catalog.js",
            })
            if len(out) >= limit:
                break
        return out

    q = f"%{(query or '').strip()}%"
    conn = _conn()
    try:
        rows = conn.execute(
            """SELECT r.test_name, r.low_val, r.high_val, r.unit, r.sex, r.age_from, r.age_to, r.age_unit, r.normal_text,
                      t.abre, t.tube, t.profname
               FROM reference_ranges r
               LEFT JOIN tests t ON t.code = r.code
               WHERE (r.test_name LIKE ? OR t.testname LIKE ? OR t.abre LIKE ?)
                 AND (r.normal_text != '' OR r.low_val != 0 OR r.high_val != 0)
               LIMIT 200""",
            (q, q, q),
        ).fetchall()
    finally:
        conn.close()

    out = []
    seen = set()
    for row in rows:
        r_sex = (row["sex"] or "all").strip().lower()
        if sex_norm != "all" and r_sex not in ("all", "", sex_norm):
            if not (sex_norm.startswith("m") and r_sex.startswith("m")) and not (
                sex_norm.startswith("f") and r_sex.startswith("f")
            ):
                continue
        age_u = (row["age_unit"] or "").strip().lower()
        if age_years is not None and age_u in ("all", "year", "years", "y", ""):
            a_from = row["age_from"]
            a_to = row["age_to"]
            if a_from is not None and a_to is not None:
                # Treat (0, 0) with unit 'all'/'' as unspecified; enforce (0, 0) when unit is explicitly years (newborn)
                if not (a_from == 0 and a_to == 0 and age_u in ("all", "")):
                    if not (a_from <= age_years <= a_to):
                        continue
            elif a_from is not None:
                if age_years < a_from:
                    continue
            elif a_to is not None:
                if age_years > a_to:
                    continue
        key = (row["test_name"], row["low_val"], row["high_val"], row["unit"], row["sex"], row["normal_text"])
        if key in seen:
            continue
        seen.add(key)
        out.append(dict(row))
        if len(out) >= limit:
            break
    return out


def lookup_pt_inr(pt_time: float, pt_control: float = 12.5, isi: float = 1.0) -> Optional[Dict[str, Any]]:
    """Find calibrated PT Concentration (%) and INR from Bio Genius DB, or compute via standard formula."""
    if pt_time <= 0 or pt_control <= 0:
        raise ValueError("PT time and control must be positive numbers")
    if not has_knowledge_db():
        ratio = pt_time / pt_control
        inr = round(ratio ** isi, 2)
        pt_conc = round(min(100.0, max(5.0, (pt_control / pt_time) * 100.0)), 1)
        return {
            "pt_control": round(pt_control, 2),
            "pt_time": round(pt_time, 2),
            "pt_conc": pt_conc,
            "inr": inr,
            "isi": round(isi, 2),
            "source": "formula",
        }
    conn = _conn()
    try:
        row = conn.execute(
            """SELECT pt_control, pt_time, pt_conc, inr, isi
               FROM pt_inr_table
               ORDER BY ABS(pt_control - ?) * 5 + ABS(pt_time - ?) ASC
               LIMIT 1""",
            (pt_control, pt_time),
        ).fetchone()
    finally:
        conn.close()
    return dict(row) if row else None


def list_reagents(query: str = "") -> List[Dict[str, Any]]:
    """List lab reagents/kits from the inventory table (no pricing stored)."""
    if not has_knowledge_db():
        return []
    conn = _conn()
    try:
        if query.strip():
            q = f"%{query.strip()}%"
            rows = conn.execute(
                "SELECT id, material, submaterial, tests_per_kit, packs_in_stock, min_alert_packs FROM reagents WHERE material LIKE ? OR submaterial LIKE ? ORDER BY id",
                (q, q),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT id, material, submaterial, tests_per_kit, packs_in_stock, min_alert_packs FROM reagents ORDER BY id"
            ).fetchall()
    finally:
        conn.close()
    return [dict(r) for r in rows]


def update_reagent_stock(reagent_id: int, new_packs: int) -> bool:
    """Update current kit stock count for a reagent."""
    if not has_knowledge_db():
        return False
    conn = _conn()
    try:
        cur = conn.execute("UPDATE reagents SET packs_in_stock = ? WHERE id = ?", (int(new_packs), int(reagent_id)))
        conn.commit()
        changed = cur.rowcount > 0
    finally:
        conn.close()
    return changed


def get_kb_stats() -> Dict[str, Any]:
    if not has_knowledge_db():
        cat = _load_catalog_fallback()
        return {
            "source": "catalog.js",
            "tests": len(cat),
            "reference_ranges": sum(1 for t in cat if t.get("ref") or t.get("normalText") or t.get("normal")),
            "pt_inr_rows": 0,
            "profiles": 0,
            "reagents": 0,
            "default_results": 0,
        }
    conn = _conn()
    try:
        stats = {
            "source": "biogenius_knowledge.db",
            "tests": conn.execute("SELECT COUNT(*) FROM tests").fetchone()[0],
            "reference_ranges": conn.execute("SELECT COUNT(*) FROM reference_ranges").fetchone()[0],
            "pt_inr_rows": conn.execute("SELECT COUNT(*) FROM pt_inr_table").fetchone()[0],
            "profiles": conn.execute("SELECT COUNT(*) FROM profiles").fetchone()[0],
            "reagents": conn.execute("SELECT COUNT(*) FROM reagents").fetchone()[0],
            "default_results": conn.execute("SELECT COUNT(*) FROM default_results").fetchone()[0],
        }
    finally:
        conn.close()
    return stats


def list_antibiotics(query: str = "") -> List[Dict[str, Any]]:
    """Search the 71 antibiotics with scientific & commercial brand names."""
    if not has_knowledge_db():
        return []
    conn = _conn()
    try:
        if query.strip():
            q = f"%{query.strip()}%"
            rows = conn.execute(
                "SELECT abrev, antibiotic, commercial_name FROM antibiotics WHERE antibiotic LIKE ? OR commercial_name LIKE ? OR abrev LIKE ? ORDER BY antibiotic",
                (q, q, q),
            ).fetchall()
        else:
            rows = conn.execute("SELECT abrev, antibiotic, commercial_name FROM antibiotics ORDER BY antibiotic").fetchall()
    finally:
        conn.close()
    return [dict(r) for r in rows]


def search_clinical_comments(query: str = "") -> List[Dict[str, Any]]:
    """Search ready-made clinical report comments."""
    if not has_knowledge_db():
        return []
    conn = _conn()
    try:
        if query.strip():
            q = f"%{query.strip()}%"
            rows = conn.execute(
                "SELECT category, comment_text FROM clinical_comments WHERE category LIKE ? OR comment_text LIKE ? LIMIT 30",
                (q, q),
            ).fetchall()
        else:
            rows = conn.execute("SELECT category, comment_text FROM clinical_comments LIMIT 30").fetchall()
    finally:
        conn.close()
    return [dict(r) for r in rows]
