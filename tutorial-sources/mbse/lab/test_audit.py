"""Run with python test_audit.py from this directory."""
import json
from pathlib import Path
import unittest

from audit import audit, load, totals, unique_fields


class AuditTest(unittest.TestCase):
    def setUp(self):
        self.model = load(Path(__file__).with_name("model.json"))

    def test_baseline(self):
        self.assertEqual(audit(self.model), {"R-TIME": "passed", "R-KIT": "mismatch", "R-HOLD": "stale"})
        self.assertEqual(totals(audit(self.model)), (3, 2, 1))

    def test_exchange_order_is_irrelevant(self):
        for key in ("runs", "tests", "requirements"):
            self.model[key].reverse()
        self.test_baseline()

    def test_missing_and_dangling_links(self):
        for link, status in [(None, "unlinked"), ("T-ABSENT", "dangling")]:
            self.model["requirements"][1]["checkedBy"] = link
            self.assertEqual(audit(self.model)["R-KIT"], status)
            self.assertEqual(totals(audit(self.model)), (2, 2, 1))

    def test_new_run_preserves_old_result(self):
        self.model["requirements"][1]["checkedBy"] = "T-KIT"
        self.assertEqual(totals(audit(self.model)), (3, 3, 2))
        self.model["runs"].append({"test": "T-HOLD", "build": "B", "verdict": "FAIL"})
        self.assertEqual(audit(self.model)["R-HOLD"], "failed")
        self.model["runs"][-1]["verdict"] = "PASS"  # alternative fixture
        self.assertEqual(totals(audit(self.model)), (3, 3, 3))
        self.model["build"] = "A"
        self.assertEqual(totals(audit(self.model)), (3, 3, 1))

    def test_missing_run(self):
        self.model["runs"].pop()
        self.assertEqual(audit(self.model)["R-HOLD"], "untested")

    def test_dropped_requirement(self):
        self.model["requirements"].pop()
        with self.assertRaises(ValueError):
            audit(self.model)

    def test_relabelled_property(self):
        self.model["requirements"][1]["property"] = "lamp-colour"
        with self.assertRaises(ValueError):
            audit(self.model)

    def test_invalid_run(self):
        for key, value in [("test", "T-UNKNOWN"), ("verdict", "OK"), ("build", "")]:
            with self.subTest(field=key), self.assertRaises(ValueError):
                self.model["runs"][-1] = {"test": "T-HOLD", "build": "A", "verdict": "PASS", key: value}
                audit(self.model)

    def test_duplicate_identity(self):
        for key in ("tests", "requirements", "runs"):
            rows = self.model[key]
            rows.append(rows[0].copy())
            with self.assertRaises(ValueError):
                audit(self.model)
            rows.pop()

    def test_duplicate_field(self):
        with self.assertRaises(ValueError):
            json.loads('{"id": "A", "id": "B"}', object_pairs_hook=unique_fields)


if __name__ == "__main__":
    unittest.main()
