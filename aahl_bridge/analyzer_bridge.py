"""Clinical Analyzer Interface Bridge (ASTM E1394 & HL7 v2.x).

Parses raw frames from CBC, Chemistry, and Hormone analyzers (Mindray, Sysmex, Cobas, Dirui, etc.),
maps test codes to AAHL Lab catalog.js codes, and stores structured results in SQLite + JSON inbox.
"""
import json
import os
import re
import socket
import sqlite3
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from .backup_sync import init_sqlite_db
from .config import ANALYZER_CODE_MAP, INBOX_RESULTS_DIR, SQLITE_DB_PATH

MAX_TCP_BUFFER_BYTES = 1024 * 1024  # 1 MB safety cap per connection


def map_code(raw_code: str) -> str:
    """Normalize analyzer test code to AAHL Lab catalog.js code."""
    clean = re.sub(r"[^A-Za-z0-9%_-]", "", (raw_code or "").upper().strip())
    return ANALYZER_CODE_MAP.get(clean, clean)


def _strip_transport_framing(raw_text: str) -> str:
    """Strip MLLP (\x0b, \x1c\x0d) and ASTM STX/ETX/ETB/EOT/checksum wrappers."""
    if not raw_text:
        return ""
    # Splice ASTM intermediate frames terminated by ETB (\x17 + 2 hex checksum + CRLF + STX + frame#)
    text = re.sub(r"\x17[0-9A-Fa-f]{2}\r?\n?\x02[0-7]?", "", raw_text)
    # Strip ASTM ETX + 2-char hex checksum
    text = re.sub(r"\x03[0-9A-Fa-f]{2}", "", text)
    # Strip STX + optional ASTM frame digit (0-7) right before a record header
    text = re.sub(r"\x02([0-7])?(?=[A-Za-z]{1,3}\|)", "", text)
    # Strip remaining control framing bytes (VT, FS, STX, ETX, ETB, EOT, ENQ, ACK)
    text = re.sub(r"[\x02\x03\x04\x05\x06\x0b\x17\x1c]", "", text)
    return text


def _extract_astm_test_code(test_field: str) -> str:
    """Extract ASTM Universal Test ID component 4 (^^^CODE^...) when present."""
    parts = test_field.split("^")
    if len(parts) >= 4 and parts[3].strip():
        return parts[3].strip()
    for token in reversed(parts):
        if token.strip():
            return token.strip()
    return test_field.strip()


def parse_astm_batch(raw_text: str) -> List[Dict[str, Any]]:
    """Parse an ASTM E1394 stream into separate per-sample dicts (splitting cleanly on each O| record)."""
    cleaned = _strip_transport_framing(raw_text)
    analyzer_name = "ASTM Analyzer"
    now_iso = datetime.now().isoformat(timespec="seconds")
    batches: List[Dict[str, Any]] = []
    current: Optional[Dict[str, Any]] = None

    for line in cleaned.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = line.strip()
        if not line:
            continue
        # Strip optional leading frame number (e.g., "1H|...")
        if len(line) > 2 and line[0].isdigit() and line[1] in "HPORLC":
            line = line[1:]
        parts = line.split("|")
        rec = parts[0].upper()

        if rec == "H" and len(parts) > 4:
            analyzer_name = parts[4].split("^")[0].strip() or analyzer_name
        elif rec == "O":
            sid = parts[2].split("^")[0].strip() if len(parts) > 2 and parts[2].strip() else "UNKNOWN"
            current = {
                "protocol": "ASTM",
                "analyzer": analyzer_name,
                "sample_id": sid,
                "received_at": now_iso,
                "results": [],
            }
            batches.append(current)
        elif rec == "R" and len(parts) > 3:
            if current is None:
                current = {
                    "protocol": "ASTM",
                    "analyzer": analyzer_name,
                    "sample_id": "UNKNOWN",
                    "received_at": now_iso,
                    "results": [],
                }
                batches.append(current)
            raw_code = _extract_astm_test_code(parts[2])
            val = parts[3].strip()
            unit = parts[4].strip() if len(parts) > 4 else ""
            flag = parts[6].strip() if len(parts) > 6 else ""
            current["results"].append({
                "raw_code": raw_code,
                "aahl_code": map_code(raw_code),
                "value": val,
                "unit": unit,
                "flag": flag,
            })

    if not batches:
        batches.append({
            "protocol": "ASTM",
            "analyzer": analyzer_name,
            "sample_id": "UNKNOWN",
            "received_at": now_iso,
            "results": [],
        })
    return batches


def parse_astm_message(raw_text: str) -> Dict[str, Any]:
    """Parse a single ASTM E1394 message (H/P/O/R/L records) into AAHL Lab result structure."""
    return parse_astm_batch(raw_text)[0]


def parse_hl7_batch(raw_text: str) -> List[Dict[str, Any]]:
    """Parse one or more HL7 v2.x ORU^R01 messages into separate per-sample dicts (never merging patients)."""
    cleaned = _strip_transport_framing(raw_text)
    analyzer_name = "HL7 Analyzer"
    now_iso = datetime.now().isoformat(timespec="seconds")
    batches: List[Dict[str, Any]] = []
    current: Optional[Dict[str, Any]] = None
    pending_pid_sid: Optional[str] = None

    for line in cleaned.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = line.strip()
        if not line:
            continue
        parts = line.split("|")
        seg = parts[0].upper()

        if seg == "MSH" and len(parts) > 3:
            analyzer_name = parts[2].strip() or parts[3].strip() or analyzer_name
            if current is not None and current["results"]:
                current = None
                pending_pid_sid = None
        elif seg == "PID":
            pid_sid = parts[3].split("^")[0].strip() if len(parts) > 3 else ""
            if current is not None:
                current = None
            pending_pid_sid = pid_sid or None
        elif seg == "OBR":
            obr_raw = ""
            if len(parts) > 3:
                obr_raw = parts[2] or parts[3]
            elif len(parts) > 2:
                obr_raw = parts[2]
            obr_sid = obr_raw.split("^")[0].strip()
            sid = obr_sid or pending_pid_sid or "UNKNOWN"
            if current is None or current["sample_id"] != sid:
                current = {
                    "protocol": "HL7",
                    "analyzer": analyzer_name,
                    "sample_id": sid,
                    "received_at": now_iso,
                    "results": [],
                }
                batches.append(current)
            pending_pid_sid = None
        elif seg == "OBX" and len(parts) > 5:
            if current is None:
                current = {
                    "protocol": "HL7",
                    "analyzer": analyzer_name,
                    "sample_id": pending_pid_sid or "UNKNOWN",
                    "received_at": now_iso,
                    "results": [],
                }
                batches.append(current)
                pending_pid_sid = None
            obs_id = parts[3]
            obs_parts = obs_id.split("^")
            raw_code = obs_parts[1].strip() if len(obs_parts) > 1 and obs_parts[1].strip() else obs_parts[0].strip()
            val = parts[5].strip()
            unit = parts[6].split("^")[0].strip() if len(parts) > 6 else ""
            flag = parts[8].strip() if len(parts) > 8 else ""
            current["results"].append({
                "raw_code": raw_code,
                "aahl_code": map_code(raw_code),
                "value": val,
                "unit": unit,
                "flag": flag,
            })

    if not batches:
        batches.append({
            "protocol": "HL7",
            "analyzer": analyzer_name,
            "sample_id": pending_pid_sid or "UNKNOWN",
            "received_at": now_iso,
            "results": [],
        })
    return batches


def parse_hl7_message(raw_text: str) -> Dict[str, Any]:
    """Parse a single HL7 v2.x ORU^R01 message (MSH/PID/OBR/OBX segments) into AAHL Lab result structure."""
    return parse_hl7_batch(raw_text)[0]


def save_parsed_result(parsed: Dict[str, Any], db_path: str = SQLITE_DB_PATH) -> str:
    """Save parsed analyzer result to JSON inbox and SQLite archive."""
    os.makedirs(INBOX_RESULTS_DIR, exist_ok=True)
    safe_id = re.sub(r"[^A-Za-z0-9_-]+", "_", parsed["sample_id"])
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    uniq = uuid.uuid4().hex[:4]
    out_file = os.path.join(INBOX_RESULTS_DIR, f"{safe_id}_{stamp}_{uniq}.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(parsed, f, ensure_ascii=False, indent=2)

    conn = init_sqlite_db(db_path)
    try:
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
    finally:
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


def _build_hl7_ack(raw_data: str) -> bytes:
    """Build a minimal MLLP-framed HL7 MSA|AA acknowledgement for received messages."""
    msg_ctrl_id = "1"
    m = re.search(r"MSH\|[^\r\n]*", raw_data)
    if m:
        fields = m.group(0).split("|")
        if len(fields) > 9 and fields[9].strip():
            msg_ctrl_id = fields[9].strip()
    ts = datetime.now().strftime("%Y%m%d%H%M%S")
    ack = f"\x0bMSH|^~\\&|LIS|AAHL|||{ts}||ACK|{msg_ctrl_id}|P|2.5\rMSA|AA|{msg_ctrl_id}\r\x1c\r"
    return ack.encode("utf-8")


def _recv_analyzer_frame(conn: socket.socket) -> str:
    """Read framed analyzer data with timeout and size cap until MLLP FS, ASTM EOT, or EOF."""
    conn.settimeout(10.0)
    chunks: List[bytes] = []
    total = 0
    while total < MAX_TCP_BUFFER_BYTES:
        try:
            chunk = conn.recv(65536)
        except socket.timeout:
            break
        if not chunk:
            break
        chunks.append(chunk)
        total += len(chunk)
        if b"\x1c" in chunk or b"\x04" in chunk:
            break
    return b"".join(chunks).decode("utf-8", errors="ignore")


def start_tcp_listener(host: str = "127.0.0.1", port: int = 5000) -> None:
    """Listen on TCP/IP port for live HL7 or ASTM analyzer frames (defaults to localhost)."""
    print(f"[AAHL Bridge] Listening for analyzer data on TCP {host}:{port} (Ctrl+C to stop)...")
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind((host, port))
        srv.listen(5)
        while True:
            conn, addr = srv.accept()
            with conn:
                try:
                    data = _recv_analyzer_frame(conn)
                    if not data.strip():
                        continue
                    is_hl7 = "MSH|" in data
                    samples = parse_hl7_batch(data) if is_hl7 else parse_astm_batch(data)
                    for parsed in samples:
                        if not parsed["results"] and len(samples) > 1:
                            continue
                        out_path = save_parsed_result(parsed)
                        print(
                            f"[OK] {addr[0]} -> {parsed['protocol']} | Sample: {parsed['sample_id']} "
                            f"| {len(parsed['results'])} tests -> {out_path}"
                        )
                    try:
                        conn.sendall(_build_hl7_ack(data) if is_hl7 else b"\x06")
                    except OSError:
                        pass
                except Exception as exc:
                    print(f"[!] Error handling connection from {addr[0]}: {exc}")

