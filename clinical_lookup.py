"""AAHL Lab Clinical Knowledge Base & Reagent Inventory (powered by Bio Genius SQLite extract, zero prices)."""
import os
import sqlite3
from typing import Any, Dict, List, Optional

KB_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "biogenius_knowledge.db")


def _conn() -> sqlite3.Connection:
    if not os.path.exists(KB_DB_PATH):
        raise FileNotFoundError(f"Clinical knowledge database not found: {KB_DB_PATH}")
    conn = sqlite3.connect(KB_DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def search_reference_ranges(query: str, sex: str = "all", age_years: Optional[float] = None, limit: int = 15) -> List[Dict[str, Any]]:
    """Search clinical reference ranges by test name or abbreviation, optionally filtering by sex and age."""
    q = f"%{(query or '').strip()}%"
    conn = _conn()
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
    conn.close()

    sex_norm = (sex or "all").strip().lower()
    out = []
    seen = set()
    for row in rows:
        r_sex = (row["sex"] or "all").strip().lower()
        if sex_norm != "all" and r_sex not in ("all", "", sex_norm):
            if not (sex_norm.startswith("m") and r_sex.startswith("m")) and not (sex_norm.startswith("f") and r_sex.startswith("f")):
                continue
        if age_years is not None and (row["age_unit"] or "").lower() in ("all", "year", "years", "y", ""):
            if row["age_to"] and not (row["age_from"] <= age_years <= row["age_to"]):
                continue
        key = (row["test_name"], row["low_val"], row["high_val"], row["unit"], row["sex"], row["normal_text"])
        if key in seen:
            continue
        seen.add(key)
        out.append(dict(row))
        if len(out) >= limit:
            break
    return out


def lookup_pt_inr(pt_time: float, pt_control: float = 12.5) -> Optional[Dict[str, Any]]:
    """Find the closest calibrated PT Concentration (%) and INR from the 582-row Bio Genius curve."""
    conn = _conn()
    row = conn.execute(
        """SELECT pt_control, pt_time, pt_conc, inr, isi
           FROM pt_inr_table
           ORDER BY ABS(pt_control - ?) * 5 + ABS(pt_time - ?) ASC
           LIMIT 1""",
        (pt_control, pt_time),
    ).fetchone()
    conn.close()
    return dict(row) if row else None


def list_reagents(query: str = "") -> List[Dict[str, Any]]:
    """List lab reagents/kits from the inventory table (no pricing stored)."""
    conn = _conn()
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
    conn.close()
    return [dict(r) for r in rows]


def update_reagent_stock(reagent_id: int, new_packs: int) -> bool:
    """Update current kit stock count for a reagent."""
    conn = _conn()
    cur = conn.execute("UPDATE reagents SET packs_in_stock = ? WHERE id = ?", (int(new_packs), int(reagent_id)))
    conn.commit()
    changed = cur.rowcount > 0
    conn.close()
    return changed


def get_kb_stats() -> Dict[str, int]:
    conn = _conn()
    stats = {
        "tests": conn.execute("SELECT COUNT(*) FROM tests").fetchone()[0],
        "reference_ranges": conn.execute("SELECT COUNT(*) FROM reference_ranges").fetchone()[0],
        "pt_inr_rows": conn.execute("SELECT COUNT(*) FROM pt_inr_table").fetchone()[0],
        "profiles": conn.execute("SELECT COUNT(*) FROM profiles").fetchone()[0],
        "reagents": conn.execute("SELECT COUNT(*) FROM reagents").fetchone()[0],
        "default_results": conn.execute("SELECT COUNT(*) FROM default_results").fetchone()[0],
    }
    conn.close()
    return stats


def list_antibiotics(query: str = "") -> List[Dict[str, Any]]:
    """Search the 71 antibiotics with scientific & commercial brand names."""
    conn = _conn()
    if query.strip():
        q = f"%{query.strip()}%"
        rows = conn.execute(
            "SELECT abrev, antibiotic, commercial_name FROM antibiotics WHERE antibiotic LIKE ? OR commercial_name LIKE ? OR abrev LIKE ? ORDER BY antibiotic",
            (q, q, q),
        ).fetchall()
    else:
        rows = conn.execute("SELECT abrev, antibiotic, commercial_name FROM antibiotics ORDER BY antibiotic").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def search_clinical_comments(query: str = "") -> List[Dict[str, Any]]:
    """Search ready-made clinical report comments."""
    conn = _conn()
    if query.strip():
        q = f"%{query.strip()}%"
        rows = conn.execute(
            "SELECT category, comment_text FROM clinical_comments WHERE category LIKE ? OR comment_text LIKE ? LIMIT 30",
            (q, q),
        ).fetchall()
    else:
        rows = conn.execute("SELECT category, comment_text FROM clinical_comments LIMIT 30").fetchall()
    conn.close()
    return [dict(r) for r in rows]
