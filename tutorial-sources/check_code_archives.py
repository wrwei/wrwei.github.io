"""Verify the licence in each published tutorial code bundle without running its contents."""
from pathlib import Path
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]


def check(directory):
    notice = (ROOT / "LICENSE").read_bytes()
    archives = sorted(directory.rglob("*.zip"))
    if not archives:
        raise SystemExit(f"No code archives found under {directory}")
    errors = []
    for path in archives:
        with ZipFile(path) as archive:
            copies = [entry for entry in archive.infolist() if Path(entry.filename).name == "LICENSE"]
            if not any(archive.read(entry) == notice for entry in copies):
                errors.append(f"{path} lacks a copy of the repository code licence")
            damaged = archive.testzip()
            if damaged:
                errors.append(f"{path} has a corrupt entry {damaged}")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(archives)} tutorial code archives against {notice.splitlines()[0].decode()}")


if __name__ == "__main__":
    check(ROOT / "docs" / "tutorials")
