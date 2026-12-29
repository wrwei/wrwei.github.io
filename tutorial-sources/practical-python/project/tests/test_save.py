"""Inject a write failure into the real save operation in a temporary folder."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from skylog.__main__ import save_report


class SaveTests(unittest.TestCase):
    def test_interrupted_write_leaves_previous_report_intact(self):
        write = Path.write_bytes

        def interrupted(path, data):
            write(path, data[:4])
            raise OSError("simulated interruption")

        with TemporaryDirectory() as folder:
            report = Path(folder) / "night.json"
            before = b'{"minutes": 40}\n'
            report.write_bytes(before)
            with patch.object(Path, "write_bytes", interrupted):
                with self.assertRaisesRegex(OSError, "simulated interruption"):
                    save_report(report, b'{"minutes": 75}\n')
            self.assertEqual(report.read_bytes(), before)
            self.assertEqual(list(report.parent.iterdir()), [report])
