"""Refresh the two lesson lists from the same metadata as the course pages."""
from html import unescape
import json
from pathlib import Path
import re

SOURCES = Path(__file__).resolve().parent.parent
PATH = SOURCES.parent / "docs/tutorials/computer-science/study-path"
COURSES = (
    "practical-python",
    "web-programming",
    "software-engineering",
    "data-structures-algorithms",
    "formal-languages",
    "computational-complexity",
    "programming-languages",
    "compilers",
    "computer-architecture",
    "operating-systems",
    "concurrency",
    "embedded-systems",
    "databases",
    "computer-networks",
    "distributed-systems",
    "cybersecurity",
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


def existing_links(lang, course):
    """Keep older file names, especially the first English OOD module and the MkDocs project."""
    root = SOURCES.parent / "docs/tutorials"
    zh = lang == "zh"
    suffix = "ZH" if zh else "EN"
    prefix = "../../../" if zh else "../../"
    names = {
        "cs": ("Computer Science Fundamentals", "计算机科学基础"),
        "git": ("Git and GitHub, Step by Step", "一步一步学 Git 与 GitHub"),
        "ood": ("Object-Oriented Design", "面向对象设计"),
        "formal-methods": ("Formal Methods with Isabelle", "用 Isabelle 学形式化方法"),
        "model-verification": ("Isabelle for model verification", "用 Isabelle 验证模型"),
    }
    yield f'<details class="rw-path-check" markdown="1">\n<summary>{names[course][zh]}</summary>\n'
    if course == "model-verification":
        folder = "formal-methods/model-verification/" + ("zh/" if zh else "")
        for n, file in enumerate(("index.md", "exercises.md", "reference.md"), 1):
            heading = re.search(r"^# (.+)$", (root / folder / file).read_text(encoding="utf-8"), re.M)[1]
            yield f"{n}. [{heading}]({prefix}{folder}{file})"
    else:
        for n in range(1, {"cs": 14, "git": 11, "ood": 9, "formal-methods": 14}[course] + 1):
            if course == "ood":
                pattern = "OOD_Module1_Objects_Classes.html" if n == 1 and not zh else f"OOD_Module{n}_*_{suffix}.html"
                page, = (root / course).glob(pattern)
            else:
                kind = "lesson" if course == "git" else "module"
                page = root / course / f"{kind}_{n:02}_{suffix}.html"
            raw = re.search(r"<title>(.*?)</title>", page.read_text(encoding="utf-8"))[1]
            title = unescape(re.sub(r"<[^>]+>", "", raw)).split(" — ", 1)[0]
            title = re.sub(r"^[^:：]*[:：]\s*", "", title, count=1)
            yield f"{n}. [{title}]({prefix}{course}/{page.name})"
    yield "\n</details>\n"


def updated(lang, directory=PATH, courses=COURSES):
    path = directory / ("zh" if lang == "zh" else "") / "index.md"
    before, sep, _ = path.read_text(encoding="utf-8").partition(MARKER)
    if not sep:
        raise ValueError(f"Expected {MARKER} in {path}")
    entries = []
    if directory == PATH:
        for course in ("cs", "git"):
            entries.extend(existing_links(lang, course))
    for course in courses:
        if directory == PATH and course == "software-engineering":
            entries.extend(existing_links(lang, "ood"))
        if directory == PATH and course == "computer-architecture":
            for subject in ("formal-methods", "model-verification"):
                entries.extend(existing_links(lang, subject))
        entries.extend(links(lang, (course,)))
    return path, before + MARKER + "\n\n" + "\n".join(entries)


if __name__ == "__main__":
    for language in ("en", "zh"):
        file, text = updated(language)
        file.write_text(text, encoding="utf-8")
