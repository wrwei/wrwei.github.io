"""Check local links, fragment targets and unique IDs throughout a built tutorial tree."""
from collections import Counter
from pathlib import Path
import sys

from maths.check_site import page_checks


def check(site):
    root = site.resolve()
    pages = sorted((root / "tutorials").rglob("*.html"))
    if not pages:
        raise SystemExit(f"No tutorial pages under {root}")
    issues, totals = [], Counter()
    _, verify = page_checks(root, issues, totals)
    for page in pages:
        verify(page)
    print(f"{totals['pages']} tutorial pages, {totals['links']} local links and resources")
    if issues:
        raise SystemExit("\n".join(issues))


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "site"))
