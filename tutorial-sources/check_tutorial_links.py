"""Check local links, fragment targets and unique IDs throughout a built tutorial tree."""
from collections import Counter
from pathlib import Path
import sys
from urllib.parse import urljoin, urlsplit

from maths.check_site import page_checks


def check(site):
    root = site.resolve()
    pages = sorted((root / "tutorials").rglob("*.html"))
    if not pages:
        raise SystemExit(f"No tutorial pages under {root}")
    issues, totals = [], Counter()
    require, verify = page_checks(root, issues, totals)
    for page in pages:
        data = verify(page)
        # A wrong-language catalogue link still resolves and would pass a file check.
        if page.name.endswith("_ZH.html"):
            source = "/" + page.relative_to(root).as_posix()
            for href in data.links:
                url = urlsplit(urljoin(source, href))
                if url.scheme or url.netloc:
                    continue
                path = url.path.removesuffix("index.html").rstrip("/")
                if path in ("/tutorials", "/tutorials/zh"):
                    totals["returns"] += 1
                    require(path == "/tutorials/zh", page, f"English directory link {href}")
    print(f"{totals['pages']} tutorial pages, {totals['links']} local links and resources, "
          f"{totals['returns']} Chinese directory links")
    if issues:
        raise SystemExit("\n".join(issues))


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "site"))
