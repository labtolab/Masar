"""Clinical Analyzer Interface Bridge (ASTM E1394 & HL7 v2.x).

Parses raw frames from CBC, Chemistry, and Hormone analyzers (Mindray, Sysmex, Cobas, Dirui, etc.),
maps test codes to AAHL Lab catalog.js codes, and stores structured results in SQLite + JSON inbox.
"""
import json
import os
import re
import socket
import sqlite3
from datetime import datetime
from typing import Any, Dict, List

from .backup_sync import init_sqlite_db
from .config import ANALYZER_CODE_MAP, INBOX_RESULTS_DIR, SQLITE_DB_PATH


def map_code(raw_code: str) -> str:
    """Normalize analyzer test code to AAHL Lab catalog.js code."""
    clean = re.sub(r"[^A-Za-z0-9%_-]", "", (raw_code or "").upper().strip())
    return ANALYZER_CODE_MAP.get(clean, clean)


def parse_astm_message(raw_text: str) -> Dict[str, Any]:
    """Parse an ASTM E1394 message (H/P/O/R/L records) into AAHL Lab result structure."""
    analyzer_name = "ASTM Analyzer"
    sample_id = "UNKNOWN"
    results: List[Dict[str, Any]] = []

    for line in raw_text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = line.strip()
        if not line:
            continue
        # Strip optional leading frame number (e.g., "1H|...")
        if len(line) > 2 and line[0].isdigit() and line[1] in "HPORL":
            line = line[1:]
        parts = line.split("|")
        rec = parts[0].upper()

        if rec == "H" and len(parts) > 4:
            analyzer_name = parts[4].split("^")[0].strip() or analyzer_name
        elif rec == "O" and len(parts) > 2:
            sample_id = parts[2].split("^")[0].strip() or sample_id
        elif rec == "R" and len(parts) > 3:
            test_field = parts[2]
            raw_code = test_field.split("^")[-1].strip() if "^" in test_field else test_field.strip()
            val = parts[3].strip()
            unit = parts[4].strip() if len(parts) > 4 else ""
            flag = parts[6].strip() if len(parts) > 6 else ""
            results.append({
                "raw_code": raw_code,
                "aahl_code": map_code(raw_code),
                "value": val,
                "unit": unit,
                "flag": flag,
            })

    return {
        "protocol": "ASTM",
        "analyzer": analyzer_name,
        "sample_id": sample_id,
        "received_at": datetime.now().isoformat(timespec="seconds"),
        "results": results,
    }


def parse_hl7_message(raw_text: str) -> Dict[str, Any]:
    """Parse an HL7 v2.x ORU^R01 message (MSH/PID/OBR/OBX segments) into AAHL Lab result structure."""
    analyzer_name = "HL7 Analyzer"
    sample_id = "UNKNOWN"
    results: List[Dict[str, Any]] = []

    for line in raw_text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = line.strip()
        if not line:
            continue
        parts = line.split("|")
        seg = parts[0].upper()

        if seg == "MSH" and len(parts) > 3:
            analyzer_name = parts[2].strip() or parts[3].strip() or analyzer_name
        elif seg == "OBR" and len(parts) > 3:
            sample_id = (parts[2] or parts[3]).split("^")[0].strip() or sample_id
        elif seg == "PID" and sample_id == "UNKNOWN" and len(parts) > 3:
            sample_id = parts[3].split("^")[0].strip() or sample_id
        elif seg == "OBX" and len(parts) > 5:
            obs_id = parts[3]
            raw_code = obs_id.split("^")[1].strip() if len(obs_id.split("^")) > 1 and obs_id.split("^")[1].strip() else obs_id.split("^")[0].strip()
            val = parts[5].strip()
            unit = parts[6].split("^")[0].strip() if len(parts) > 6 else ""
            flag = parts[8].strip() if len(parts) > 8 else ""
            results.append({
                "raw_code": raw_code,
                "aahl_code": map_code(raw_code),
                "value": val,
                "unit": unit,
                "flag": flag,
            })

    return {
        "protocol": "HL7",
        "analyzer": analyzer_name,
        "sample_id": sample_id,
        "received_at": datetime.now().isoformat(timespec="seconds"),
        "results": results,
    }


def save_parsed_result(parsed: Dict[str, Any], db_path: str = SQLITE_DB_PATH) -> str:
    """Save parsed analyzer result to JSON inbox and SQLite archive."""
    os.makedirs(INBOX_RESULTS_DIR, exist_ok=True)
    safe_id = re.sub(r"[^A-Za-z0-9_-]+", "_", parsed["sample_id"])
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    out_file = os.path.join(INBOX_RESULTS_DIR, f"{safe_id}_{stamp}.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(parsed, f, ensure_ascii=False, indent=2)

    conn = init_sqlite_db(db_path)
    conn.execute(
        """INSERT INTO analyzer_imports (imported_at, protocol, sample_id, analyzer_name, results_json)
           VALUES (?, ?, ?, ?, ?)""",
        (
            parsed["received_at"],
            parsed["protocol"],
            parsed["sample_id"],
            parsed["analyzer"],
            json.dumps(parsed["results"], ensure_ascii=False),
        ),
    )
    conn.commit()
    conn.close()
    return out_file


def run_simulator() -> Dict[str, Any]:
    """Run a realistic CBC (ASTM) + Chemistry (HL7) simulation to test parsing without hardware."""
    sample_astm = (
        "H|\\^&|||Mindray-BC5150|||||||P|1\r"
        "P|1||PAT-2026-101\r"
        "O|1|LAB-2026-2001||^^^CBC\r"
        "R|1|^^^WBC|7.4|10^3/uL|4.0-11.0|N\r"
        "R|2|^^^HGB|13.8|g/dL|12.0-16.0|N\r"
        "R|3|^^^RBC|4.72|10^6/uL|4.2-5.4|N\r"
        "R|4|^^^HCT|41.2|%|37.0-47.0|N\r"
        "R|5|^^^PLT|265|10^3/uL|150-450|N\r"
        "L|1|N\r"
    )
    sample_hl7 = (
        "MSH|^~\\&|Cobas-c311|AAHL-LAB|LIS|AAHL|202612172100||ORU^R01|MSG001|P|2.5\r"
        "PID|1||PAT-2026-102\r"
        "OBR|1|LAB-2026-2002||CHEM^Chemistry Panel\r"
        "OBX|1|NM|GLU^FBS||104|mg/dL|70-99|H|||F\r"
        "OBX|2|NM|ALT^GPT||28|U/L|0-41|N|||F\r"
        "OBX|3|NM|CREA^CREAT||0.92|mg/dL|0.7-1.2|N|||F\r"
    )
    p1 = parse_astm_message(sample_astm)
    f1 = save_parsed_result(p1)
    p2 = parse_hl7_message(sample_hl7)
    f2 = save_parsed_result(p2)
    return {"astm": p1, "astm_file": f1, "hl7": p2, "hl7_file": f2}


def start_tcp_listener(host: str = "0.0.0.0", port: int = 5000) -> None:
    """Listen on LAN TCP/IP port for live HL7 or ASTM analyzer frames."""
    print(f"[AAHL Bridge] Listening for analyzer data on TCP {host}:{port} (Ctrl+C to stop)...")
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind((host, port))
        srv.listen(5)
        while True:
            conn, addr = srv.accept()
            with conn:
                data = conn.recv(65536).decode("utf-8", errors="ignore")
                if not data.strip():
                    continue
                parsed = parse_hl7_message(data) if "MSH|" in data else parse_astm_message(data)
                out_path = save_parsed_result(parsed)
                print(f"[OK] {addr[0]} -> {parsed['protocol']} | Sample: {parsed['sample_id']} | {len(parsed['results'])} tests -> {out_path}")
