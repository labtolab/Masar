# AAHL Lab — Clinical Diagnostic Laboratory Information System (LIS v4.10)

**Powered & Supervised by Dr. Ahmed Saleh · 01150045554**

AAHL Lab is an offline-first, cloud-synced Clinical Laboratory Information System (LIS) built for rapid reception, bench result entry, microbiology culture reporting, Lab-to-Lab partner portals, and automated multi-page PDF reporting — paired with a local **Python Bridge (`aahl_bridge`)** for analyzer interfacing, SQLite archiving, and Westgard QC.

## Architecture
- **Web LIS & Portals (`HTML / CSS / JavaScript` — GitHub Pages + PWA)**:
  - `index.html`, `styles.css`, `catalog.js`, `js/cloud-auth.js`, `js/qr-code.js`, `js/lis-core.js`, `js/auth-gate.js` — Main Command Pro LIS (Reception, Bench, ISO/IEC 18004 QR Verification, CBC/Chemistry/Hormones PDFs, Lab-to-Lab Hub).
  - `micro.html` — Microbiology Culture & Antibiogram Reporting Suite.
  - `b.html` — Blockchain Medical Laboratory Partner Portal (Results & Claims with direct WhatsApp A4 PDF sharing).
  - `r.html` — Al-Rahma Partner Portal (Smart keyboard search & instant case dispatch).
  - `p.html` — Dynamic Lab-to-Lab Partner Portal (`p.html?lab=<partnerId>`).
  - `v.html` — Patient Digital Report Verification & Results Portal (`v.html?id=<visitId>&t=<token>`, scanned from the real ISO/IEC 18004 QR code on every approved A4 report).
- **Quality, Finance & Security**:
  - Salted **PBKDF2-SHA256 (100k iterations)** master lock (`js/auth-gate.js`) protecting both `index.html` and standalone `micro.html`, plus role-escalation password lock when leaving `Reception`.
  - **Incremental Firestore Sync** (`:runQuery` by `updatedAt`) + ID/timestamp merging for auxiliary modules & `auditLog`.
  - **ISO 15189 TAT (Turnaround Time)** per-department dashboard + UTF-8 BOM Excel/CSV exports + Reagent auto-deduction on visit approval.
- **Local Lab Engine (`Python` — `aahl_bridge/`)**:
  - `backup_sync.py` — Automated Firebase Firestore backup (Phase 2 Auth + scalable collections & legacy snapshot) to timestamped JSON + local **SQLite** database.
  - `qc_westgard.py` — Clinical **Westgard Multi-Rule QC Engine** (`1-2s`, `1-3s`, `2-2s`, `R-4s`, `4-1s`, `10x`, Mean/SD/CV%).
  - `analyzer_bridge.py` — **ASTM E1394 & HL7 v2.x** analyzer parser & TCP/IP listener (CBC/Chemistry/Hormones) with built-in simulator.
  - `clinical_lookup.py` — Reference ranges & PT/INR lookup (uses optional `biogenius_knowledge.db` with automatic fallback to `catalog.js` & formula calculation).

## Running the Python Bridge (Windows / Linux)
1. Ensure **Python 3.9+** is installed.
2. Double-click `aahl_bridge/run_bridge.bat` (or run `python -m aahl_bridge.main` from the project root).

## Running Automated Tests
```bash
node --test tests/test_lis.mjs
python3 -m unittest discover -s tests -v
```
