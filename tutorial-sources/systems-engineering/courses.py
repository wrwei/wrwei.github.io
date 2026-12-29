"""Update the Systems Engineering lesson lists or check a local site build."""
import argparse
from html import unescape
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "computer-science"))
from lessons import MARKER, SOURCES, links
from check import check

SUBJECT = "systems-engineering"
EXISTING = {
    "mbse": ("Model-Based Systems Engineering", "基于模型的系统工程", 12),
    "sysml": ("SysML v2", "SysML v2", 9),
    "mde": ("Model-Driven Engineering with Eclipse Epsilon", "基于 Eclipse Epsilon 的模型驱动工程", 10),
}
DOCS = SOURCES.parent / "docs/tutorials"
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


def modelling_links(lang):
    zh = lang == "zh"
    prefix, suffix = ("../../../", "ZH") if zh else ("../../", "EN")
    for name, (en_title, zh_title, count) in EXISTING.items():
        yield f'<details class="rw-path-check" markdown="1">\n<summary>{zh_title if zh else en_title}</summary>\n'
        for n in range(1, count + 1):
            pattern = f"module_{n:02}_{suffix}.html" if name == "mde" else f"*_Module{n}_*_{suffix}.html"
            path, = (DOCS / name).glob(pattern)
            title = unescape(re.search(r"<title>(.*?)</title>", path.read_text(encoding="utf-8"))[1])
            if name == "mde":
                title = title.rsplit(" — ", 1)[0]
            elif name == "mbse":
                title = title.split(" · ", 2)[2]
            else:
                title = re.sub(r"^SysML v2 (?:Module|模块) \d+[:：]\s*", "", title)
            yield f"{n}. [{title}]({prefix}{name}/{path.name})"
        yield "\n</details>\n"


def updated(lang):
    path = DOCS / SUBJECT / "study-path" / ("zh" if lang == "zh" else "") / "index.md"
    before, marker, _ = path.read_text(encoding="utf-8").partition(MARKER)
    if not marker:
        raise ValueError(f"Missing {MARKER} in {path}")
    entries = [*links(lang, COURSES[:3]), *modelling_links(lang), *links(lang, COURSES[3:])]
    return path, before + marker + "\n\n" + "\n".join(entries)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--update", action="store_true", help="refresh both study paths")
    parser.add_argument("site", type=Path, nargs="?", default=Path("site"))
    args = parser.parse_args()
    if args.update:
        for lang in ("en", "zh"):
            file, content = updated(lang)
            file.write_text(content, encoding="utf-8")
    else:
        check(args.site, SUBJECT, COURSES, EXISTING, guide_source=updated)
