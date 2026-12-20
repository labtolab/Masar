"""Central configuration for AAHL Lab Python Bridge."""
import os

PROJECT_ID = os.environ.get("AAHL_FIREBASE_PROJECT", "aahl-lab")
NAMESPACE = os.environ.get("AAHL_FIREBASE_NAMESPACE", "lis_labs/aahl-lab-v1")

FIRESTORE_BASE = (
    f"https://firestore.googleapis.com/v1/projects/{PROJECT_ID}"
    f"/databases/(default)/documents/{NAMESPACE}"
)

FIRESTORE_DOCS = {
    "snapshot": f"{FIRESTORE_BASE}/meta/snapshot",
    "blockchain": f"{FIRESTORE_BASE}/lab_to_lab/blockchain",
    "elrahma": f"{FIRESTORE_BASE}/lab_to_lab/elrahma",
    "elrahma_inbox": f"{FIRESTORE_BASE}/lab_to_lab/elrahma_inbox",
}

BRIDGE_ROOT = os.path.dirname(os.path.abspath(__file__))
BACKUP_DIR = os.path.join(BRIDGE_ROOT, "backups")
SQLITE_DB_PATH = os.path.join(BACKUP_DIR, "aahl_lab.db")
INBOX_RESULTS_DIR = os.path.join(BRIDGE_ROOT, "analyzer_inbox")

# Mapping common CBC / Chemistry / Hormone analyzer codes to AAHL Lab catalog.js codes
ANALYZER_CODE_MAP = {
    "WBC": "WBC", "TLC": "WBC",
    "RBC": "RBC",
    "HGB": "HB", "HB": "HB",
    "HCT": "HCT", "PCV": "HCT",
    "MCV": "MCV", "MCH": "MCH", "MCHC": "MCHC",
    "RDW": "RDW", "RDW-CV": "RDW",
    "PLT": "PLT", "MPV": "MPV",
    "NEUT%": "NEUT", "NEU%": "NEUT", "NEUT": "NEUT",
    "LYMPH%": "LYMPH", "LYM%": "LYMPH", "LYMPH": "LYMPH",
    "MONO%": "MONO", "MON%": "MONO", "MONO": "MONO",
    "EOS%": "EOS", "EOS": "EOS",
    "BASO%": "BASO", "BAS%": "BASO", "BASO": "BASO",
    "GLU": "FBS", "GLUC": "FBS", "FBS": "FBS",
    "HBA1C": "HBA1C", "A1C": "HBA1C",
    "ALT": "ALT", "GPT": "ALT", "SGPT": "ALT",
    "AST": "AST", "GOT": "AST", "SGOT": "AST",
    "ALP": "ALP", "GGT": "GGT",
    "TBIL": "TBIL", "DBIL": "DBIL",
    "ALB": "ALB", "TP": "TP",
    "UREA": "UREA", "BUN": "UREA",
    "CREA": "CREAT", "CREAT": "CREAT", "CR": "CREAT",
    "UA": "URIC", "URIC": "URIC",
    "CHOL": "CHOL", "TC": "CHOL",
    "TG": "TG", "TRIG": "TG",
    "HDL": "HDL", "LDL": "LDL",
    "TSH": "TSH", "FT3": "FT3", "FT4": "FT4",
    "CRP": "CRP", "ESR": "ESR",
}
