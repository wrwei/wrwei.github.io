"""Acceptance tests for the public command. Run python -m unittest discover -s tests."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
HEADER = "id,station,minutes\n"
ROWS = ['a,"Ridge, West",30\n', "b,西湖,25\n", "c,西湖,20\n"]
REPORT = {
    "observations": 3,
    "minutes": 75,
    "stations": [
        {"station": "Ridge, West", "observations": 1, "minutes": 30},
        {"station": "西湖", "observations": 2, "minutes": 45},
    ],
}


class SkylogTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.source = Path(folder.name) / "夜空 log.csv"
        self.target = Path(folder.name) / "report.json"

    def run_cli(self, *options):
        return subprocess.run(
            [sys.executable, "-m", "skylog", self.source, *options],
            cwd=ROOT, capture_output=True, timeout=10,
        )

    def assert_report(self, data, expected):
        # Compare the data independently of indentation and object key order.
        text = data.decode("utf-8")
        self.assertTrue(text.endswith("\n"))
        self.assertEqual(json.loads(text), expected)

    def assert_rejected(self, *options):
        def snapshot():
            return {path: path.read_bytes() for path in (self.source, self.target) if path.exists()}

        originals = snapshot()
        result = self.run_cli(*options)
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertEqual(result.stdout, b"")
        self.assertTrue(result.stderr.strip())
        self.assertEqual(snapshot(), originals)
        return result

    def test_stdout_and_row_order(self):
        for rows in (ROWS, ROWS[::-1]):
            with self.subTest(rows=rows):
                data = (HEADER + "".join(rows)).encode("utf-8")
                self.source.write_bytes(data)
                result = self.run_cli()
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(result.stderr, b"")
                self.assertIn("西湖".encode("utf-8"), result.stdout)
                self.assert_report(result.stdout, REPORT)
                self.assertEqual(self.source.read_bytes(), data)

    def test_replace_report_without_printing_it(self):
        self.source.write_text(HEADER + "".join(ROWS), encoding="utf-8")
        self.target.write_bytes(b"old report\n")
        result = self.run_cli("--output", self.target)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual((result.stdout, result.stderr), (b"", b""))
        data = self.target.read_bytes()
        self.assertIn("西湖".encode("utf-8"), data)
        self.assert_report(data, REPORT)

    def test_header_without_observations(self):
        self.source.write_text(HEADER, encoding="utf-8")
        result = self.run_cli()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assert_report(result.stdout, {"observations": 0, "minutes": 0, "stations": []})

    def test_trimmed_labels_case_sensitive_ids_and_minute_limits(self):
        rows = " a , alpha ,001\n\nA,Z,1440\nb,alpha,1\n"
        self.source.write_text(HEADER + rows, encoding="utf-8")
        result = self.run_cli()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assert_report(result.stdout, {
            "observations": 3, "minutes": 1442,
            "stations": [
                {"station": "Z", "observations": 1, "minutes": 1440},
                {"station": "alpha", "observations": 2, "minutes": 2},
            ],
        })

    def test_missing_input_and_invalid_files(self):
        self.assert_rejected()
        for data in (b"", b"station,id,minutes\n", b"id,station,Minutes\n",
                     b"id,station,minutes,extra\n",
                     HEADER.encode() + b"a,X,30\na,Y,15\n",
                     HEADER.encode() + b"a,\xff,30\n"):
            with self.subTest(data=data):
                self.source.write_bytes(data)
                self.assert_rejected()

    def test_invalid_last_record_preserves_previous_report(self):
        self.target.write_bytes(b"keep these exact bytes\r\n")
        bad_rows = [" a ,X,2", " ,X,2", "d, ,2", "d,X", "d,X,2,extra"]
        bad_rows += ["d,X," + value for value in ("", "0", "1441", "-2", "+1", "1.5", "２", "1_0")]
        for row in bad_rows:
            with self.subTest(row=row):
                self.source.write_text(HEADER + "".join(ROWS) + row + "\n", encoding="utf-8")
                self.assert_rejected("--output", self.target)

    def test_rejection_leaves_missing_destination_absent(self):
        self.assert_rejected("--output", self.target)
        self.source.write_text(HEADER + "a,X,3\nb,Y,2O\n", encoding="utf-8")
        error = self.assert_rejected("--output", self.target)
        self.assertIn(b"line 3: minutes must use digits 0 to 9", error.stderr)

    def test_multiline_name_and_duplicate_after_blank_line(self):
        row = 'r,"East\nBank",' + "0" * 5000 + "2\n"
        self.source.write_bytes((HEADER + row).encode("utf-8"))
        result = self.run_cli()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assert_report(result.stdout, {
            "observations": 1, "minutes": 2,
            "stations": [{"station": "East\nBank", "observations": 1, "minutes": 2}],
        })
        self.source.write_bytes((HEADER + row + "\n r ,Hill,7\n").encode("utf-8"))
        error = self.assert_rejected("--output", self.target)
        self.assertIn(b"line 5: duplicate id 'r'", error.stderr)

    def test_input_cannot_be_the_output(self):
        self.source.write_text(HEADER + "".join(ROWS), encoding="utf-8")
        self.assert_rejected("--output", self.source)
