"""Refresh the two lesson lists from the same metadata as the course pages."""
import json
from pathlib import Path
import re

SOURCES = Path(__file__).resolve().parent.parent
PATH = SOURCES.parent / "docs/tutorials/computer-science/study-path"
COURSES = (
    "software-engineering",
    "data-structures-algorithms",
    "formal-languages",
    "computational-complexity",
    "programming-languages",
    "compilers",
    "computer-architecture",
    "operating-systems",
    "concurrency",
    "databases",
    "computer-networks",
    "distributed-systems",
)
MARKER = "<!-- course links -->"


def links(lang, courses=COURSES):
    prefix, unit = ("../../../", "分钟") if lang == "zh" else ("../../", "min")
    for course in courses:
        folder = SOURCES / course
        title = json.loads((folder / "course.json").read_text(encoding="utf-8"))[lang]["title"]
        yield f'<details class="rw-path-check" markdown="1">\n<summary>{title}</summary>\n'
        for i, path in enumerate(sorted((folder / "src" / lang).glob("module_*.md")), 1):
            meta = dict(re.findall(r"^(title|minutes): (.+)$", path.read_text(encoding="utf-8"), re.M))
            url = f"{prefix}{course}/{path.stem}_{lang.upper()}.html"
            yield f"{i}. [{meta['title']}]({url}) · {meta['minutes']} {unit}"
        yield "\n</details>\n"


def updated(lang, directory=PATH, courses=COURSES):
    path = directory / ("zh" if lang == "zh" else "") / "index.md"
    before, sep, _ = path.read_text(encoding="utf-8").partition(MARKER)
    if not sep:
        raise ValueError(f"Expected {MARKER} in {path}")
    return path, before + MARKER + "\n\n" + "\n".join(links(lang, courses))


if __name__ == "__main__":
    for language in ("en", "zh"):
        file, text = updated(language)
        file.write_text(text, encoding="utf-8")
