"""Update the Systems Engineering lesson lists or check a local site build."""
import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "computer-science"))
from lessons import SOURCES, updated
from check import check

SUBJECT = "systems-engineering"
EXISTING = ("mbse", "sysml", "mde")
COURSES = (
    "systems-thinking",
    "requirements-engineering",
    "systems-architecture",
    "decision-analysis",
    "systems-simulation",
    "engineering-management",
    "systems-integration",
    "reliability-engineering",
    "system-safety",
    "human-factors",
    "lifecycle-support",
    "systems-of-systems",
)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--update", action="store_true", help="refresh both study paths")
    parser.add_argument("site", type=Path, nargs="?", default=Path("site"))
    args = parser.parse_args()
    if args.update:
        directory = SOURCES.parent / "docs/tutorials" / SUBJECT / "study-path"
        for lang in ("en", "zh"):
            file, content = updated(lang, directory, COURSES)
            file.write_text(content, encoding="utf-8")
    else:
        check(args.site, SUBJECT, COURSES, EXISTING)
