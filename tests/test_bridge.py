"""AAHL Lab Python Bridge — Automated Unit Test Suite (Zero dependencies).

Run with: python3 -m unittest discover -s tests -v
"""
import os
import sqlite3
import tempfile
import unittest
from unittest import mock

from aahl_bridge import analyzer_bridge, backup_sync, clinical_lookup, config, qc_westgard


class TestWestgardQC(unittest.TestCase):
    def test_pass(self):
        res = qc_westgard.evaluate_westgard("Glucose", 100.0, 2.5, [99.0, 100.5, 101.2])
        self.assertEqual(res.status, "PASS")
        self.assertEqual(res.violations, [])
        self.assertEqual(res.warnings, [])

    def test_1_2s_warning(self):
        res = qc_westgard.evaluate_westgard("Glucose", 100.0, 2.5, [100.0, 105.5])
        self.assertEqual(res.status, "WARNING")
        self.assertTrue(any("1-2s" in w for w in res.warnings))

    def test_1_3s_reject(self):
        res = qc_westgard.evaluate_westgard("Glucose", 100.0, 2.5, [100.0, 108.5])
        self.assertEqual(res.status, "REJECT")
        self.assertTrue(any("1-3s" in v for v in res.violations))

    def test_2_2s_reject(self):
        res = qc_westgard.evaluate_westgard("Glucose", 100.0, 2.5, [105.5, 106.0])
        self.assertEqual(res.status, "REJECT")
        self.assertTrue(any("2-2s" in v for v in res.violations))

    def test_r_4s_reject(self):
        res = qc_westgard.evaluate_westgard("Glucose", 100.0, 2.5, [94.5, 105.5])
        self.assertEqual(res.status, "REJECT")
        self.assertTrue(any("R-4s" in v for v in res.violations))

    def test_4_1s_reject(self):
        res = qc_westgard.evaluate_westgard("Glucose", 100.0, 2.5, [103.0, 103.2, 103.5, 103.1])
        self.assertEqual(res.status, "REJECT")
        self.assertTrue(any("4-1s" in v for v in res.violations))

    def test_10x_reject(self):
        res = qc_westgard.evaluate_westgard("Glucose", 100.0, 2.5, [101.0] * 10)
        self.assertEqual(res.status, "REJECT")
        self.assertTrue(any("10x" in v for v in res.violations))


class TestClinicalLookupFallback(unittest.TestCase):
    def test_catalog_fallback_search(self):
        stats = clinical_lookup.get_kb_stats()
        self.assertGreaterEqual(stats["tests"], 296)
        hits = clinical_lookup.search_reference_ranges("HB", sex="female", age_years=29)
        self.assertTrue(any(h["abre"] == "HB" and h["low_val"] == 12 and h["high_val"] == 15.5 for h in hits))

    def test_pt_inr_calculation(self):
        res = clinical_lookup.lookup_pt_inr(15.0, 12.5)
        self.assertIsNotNone(res)
        self.assertAlmostEqual(res["inr"], 1.2, places=1)
        self.assertGreater(res["pt_conc"], 0)

    def test_kb_sqlite_handles_null_and_zero_newborn_age_bounds(self):
        with tempfile.TemporaryDirectory() as td:
            db = os.path.join(td, "kb_mock.db")
            conn = sqlite3.connect(db)
            try:
                conn.executescript(
                    """
                    CREATE TABLE tests (code TEXT, testname TEXT, abre TEXT, tube TEXT, profname TEXT);
                    CREATE TABLE reference_ranges (
                        code TEXT, test_name TEXT, low_val REAL, high_val REAL, unit TEXT,
                        sex TEXT, age_from REAL, age_to REAL, age_unit TEXT, normal_text TEXT
                    );
                    INSERT INTO tests VALUES ('BILI', 'Total Bilirubin', 'TBIL', 'Yellow', 'Chem');
                    INSERT INTO reference_ranges VALUES ('BILI', 'Total Bilirubin', 0.2, 1.2, 'mg/dL', 'all', NULL, NULL, 'years', '');
                    INSERT INTO reference_ranges VALUES ('BILI', 'Total Bilirubin', 1.0, 12.0, 'mg/dL', 'all', 0, 0, 'years', 'Newborn');
                    INSERT INTO reference_ranges VALUES ('BILI', 'Total Bilirubin', 0.1, 1.0, 'mg/dL', 'all', 18, NULL, 'years', 'Adult');
                    """
                )
                conn.commit()
            finally:
                conn.close()

            with mock.patch.object(clinical_lookup, "KB_DB_PATH", db):
                adult_hits = clinical_lookup.search_reference_ranges("TBIL", sex="all", age_years=30)
                adult_labels = {h["normal_text"] for h in adult_hits}
                self.assertIn("", adult_labels)
                self.assertIn("Adult", adult_labels)
                self.assertNotIn("Newborn", adult_labels)

                newborn_hits = clinical_lookup.search_reference_ranges("TBIL", sex="all", age_years=0)
                newborn_labels = {h["normal_text"] for h in newborn_hits}
                self.assertIn("Newborn", newborn_labels)
                self.assertNotIn("Adult", newborn_labels)


class TestBackupSync(unittest.TestCase):
    def test_phase2_collections_and_legacy_sqlite_indexing(self):
        with tempfile.TemporaryDirectory() as td:
            db = os.path.join(td, "aahl_test.db")
            bundle = {
                "snapshot": {
                    "dataJson_parsed": {
                        "patients": [{"id": "P1", "name": "Old", "age": 30, "ageUnit": "Years", "sex": "Male"}],
                        "visits": [{"id": "V0", "patientId": "P1", "status": "approved", "net": 120, "tests": ["FBS"]}],
                    }
                },
                "collections": {
                    "patients": [
                        {"id": "P1", "name": "Updated P1", "age": 31, "ageUnit": "Years", "sex": "Male"},
                        {"id": "P2", "name": "Sara", "age": 26, "ageUnit": "Years", "sex": "Female"},
                    ],
                    "visits": [
                        {"id": "V1", "patientId": "P2", "status": "approved", "net": 350, "tests": ["HB", "WBC"]},
                    ],
                    "micro_records": [{"id": "M1"}],
                },
                "blockchain": {
                    "dataJson_parsed": {
                        "batches": [{"id": "B1"}],
                        "claims": [{"id": "C1", "ref": "CLM-1", "grandTotal": 600, "paid": True}],
                    }
                },
            }
            stats = backup_sync.index_bundle_to_sqlite(bundle, "snap.json", db_path=db)
            self.assertEqual(stats["patients"], 2)
            self.assertEqual(stats["visits"], 2)
            self.assertEqual(stats["micro_records"], 1)

            summary = backup_sync.get_sqlite_summary(db_path=db)
            self.assertTrue(summary["exists"])
            self.assertEqual(summary["patients"], 2)
            self.assertEqual(summary["visits"], 2)
            self.assertEqual(summary["blockchain_paid"], 600.0)
            self.assertEqual(summary["blockchain_due"], 0.0)

    def test_archives_deleted_visit_pruning_safe_float_and_unwrap(self):
        self.assertEqual(backup_sync._safe_float("1,250.5"), 1250.5)
        self.assertEqual(backup_sync._safe_float("N/A"), 0.0)
        self.assertEqual(backup_sync._safe_float(None), 0.0)
        self.assertEqual(backup_sync._safe_float(float("nan")), 0.0)

        unwrapped = backup_sync.unwrap_firestore_doc({
            "fields": {
                "ordersJson": {"stringValue": '[{"id":"RH-1"}]'},
                "monthsJson": {"stringValue": '["2026-10","2026-11"]'},
            }
        })
        self.assertEqual(unwrapped["ordersJson_parsed"], [{"id": "RH-1"}])
        self.assertEqual(unwrapped["monthsJson_parsed"], ["2026-10", "2026-11"])

        with tempfile.TemporaryDirectory() as td:
            old_cwd = os.getcwd()
            try:
                os.chdir(td)
                # Bare relative db_path without directory component must succeed
                bundle1 = {
                    "snapshot": {"dataJson_parsed": {"visits": [{"id": "V_DEL", "patientId": "P1", "net": "1,200"}]}},
                    "collections": {
                        "archives": [
                            {"patients": [{"id": "P_OLD", "name": "Arch"}], "visits": [{"id": "V_ARCH", "patientId": "P_OLD", "net": "N/A"}]}
                        ]
                    },
                }
                stats1 = backup_sync.index_bundle_to_sqlite(bundle1, "b1.json", db_path="local.db")
                self.assertEqual(stats1["visits"], 2)

                bundle2 = {
                    "snapshot": {"dataJson_parsed": {"deletedVisitIds": ["V_DEL"]}},
                    "collections": {
                        "archives": [
                            {"patients": [{"id": "P_OLD", "name": "Arch"}], "visits": [{"id": "V_ARCH", "patientId": "P_OLD", "net": "250"}]}
                        ]
                    },
                }
                stats2 = backup_sync.index_bundle_to_sqlite(bundle2, "b2.json", db_path="local.db")
                self.assertEqual(stats2["visits"], 1)
                summary = backup_sync.get_sqlite_summary(db_path="local.db")
                self.assertEqual(summary["visits"], 1)
            finally:
                os.chdir(old_cwd)

    def test_auth_returns_none_without_credentials(self):
        self.assertIsNone(backup_sync.sign_in_firebase_auth("", "", ""))


class TestAnalyzerParsers(unittest.TestCase):
    def test_code_mapping_and_parsing(self):
        self.assertEqual(analyzer_bridge.map_code("ESR"), "ESR1")
        self.assertEqual(analyzer_bridge.map_code("HGB"), "HB")
        parsed = analyzer_bridge.parse_astm_message(
            "H|\\^&|||Mindray-BC5150\rO|1|LAB-1\rR|1|^^^HGB|14.1|g/dL||N\rR|2|^^^ESR|15|mm/hr||N\rL|1|N\r"
        )
        self.assertEqual(parsed["sample_id"], "LAB-1")
        self.assertEqual(len(parsed["results"]), 2)
        self.assertEqual(parsed["results"][0]["aahl_code"], "HB")
        self.assertEqual(parsed["results"][1]["aahl_code"], "ESR1")
        self.assertIn("patients", config.FIRESTORE_COLLECTIONS)

    def test_multi_sample_astm_batch_and_framing_never_merges_patients(self):
        raw = (
            "\x021H|\\^&|||Mindray-BC5150\r\x03A1\r\n"
            "\x022O|1|SAMPLE-A||^^^CBC\r"
            "R|1|^^^HGB^1|13.5|g/dL||N\r"
            "O|2|SAMPLE-B||^^^CBC\r"
            "R|1|^^^WBC^2|8.4|10^3/uL||N\r"
            "L|1|N\r\x03FF\x04"
        )
        samples = analyzer_bridge.parse_astm_batch(raw)
        self.assertEqual(len(samples), 2)
        self.assertEqual(samples[0]["sample_id"], "SAMPLE-A")
        self.assertEqual([r["aahl_code"] for r in samples[0]["results"]], ["HB"])
        self.assertEqual(samples[1]["sample_id"], "SAMPLE-B")
        self.assertEqual([r["aahl_code"] for r in samples[1]["results"]], ["WBC"])
        self.assertEqual(samples[1]["results"][0]["value"], "8.4")

    def test_multi_sample_hl7_batch_with_mllp_framing(self):
        raw = (
            "\x0bMSH|^~\\&|Cobas|AAHL|LIS|AAHL|20261225||ORU^R01|M1|P|2.5\r"
            "PID|1||PAT-1\r"
            "OBR|1|LAB-101||CHEM\r"
            "OBX|1|NM|GLU^FBS||98|mg/dL|70-99|N\r"
            "PID|1||PAT-2\r"
            "OBR|1|LAB-102||CHEM\r"
            "OBX|1|NM|ALT^GPT||35|U/L|0-41|N\r\x1c\r"
        )
        samples = analyzer_bridge.parse_hl7_batch(raw)
        self.assertEqual(len(samples), 2)
        self.assertEqual(samples[0]["sample_id"], "LAB-101")
        self.assertEqual([r["aahl_code"] for r in samples[0]["results"]], ["FBS"])
        self.assertEqual(samples[1]["sample_id"], "LAB-102")
        self.assertEqual([r["aahl_code"] for r in samples[1]["results"]], ["ALT"])


if __name__ == "__main__":
    unittest.main()
