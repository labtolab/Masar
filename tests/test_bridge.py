"""AAHL Lab Python Bridge — Automated Unit Test Suite (Zero dependencies).

Run with: python3 -m unittest discover -s tests -v
"""
import os
import tempfile
import unittest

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


if __name__ == "__main__":
    unittest.main()
