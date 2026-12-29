"""Build the MBSE lab or check that the public archive matches the trusted sources."""
import argparse
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LAB = HERE / "lab"
TARGET = ROOT / "docs/tutorials/mbse/mbse-code.zip"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", action="store_true")
    args = parser.parse_args()
    subprocess.run([sys.executable, "-sB", "test_audit.py"], cwd=LAB, check=True)
    files = [LAB / name for name in ("README.txt", "audit.py", "test_audit.py", "model.json")]
    files.append(ROOT / "LICENSE")
    entries = {f"mbse-code/{path.name}": path.read_bytes() for path in files}
    if args.pack:
        with ZipFile(TARGET, "w") as archive:
            for name, data in sorted(entries.items()):
                entry = ZipInfo(name)
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    with ZipFile(TARGET) as archive:
        if sorted(archive.namelist()) != sorted(entries) or any(
            archive.read(k) != v for k, v in entries.items()
        ):
            raise SystemExit("Rebuild the MBSE download with --pack")
    print("MBSE lab, model, tests and licence checked")


if __name__ == "__main__":
    main()
