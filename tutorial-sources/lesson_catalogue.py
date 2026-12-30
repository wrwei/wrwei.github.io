"""Collect paired tutorial pages and generate the bilingual lesson finder.
From the repository root, run without options for a summary, use --json for
compact data, or use --write DIR or --check DIR for the two MkDocs sources.
The published DIR must be one directory below tutorials, e.g. docs/tutorials/lessons.

collect() returns subjects -> courses -> lessons, each with en and zh text.
url_en and url_zh are browser URLs relative to the *tutorials directory*.
Use those URLs in raw HTML with a page-relative prefix. Topics are alternate
search terms attached to existing lessons, including non-maths lessons.
Refresh the three study-path lesson lists and render the courses first.
"""
import argparse
from collections import Counter
from html import escape, unescape
import json
from pathlib import Path
import re
from runpy import run_path

SUBJECTS = {
    "mathematics": ("Mathematics", "数学"),
    "computer-science": ("Computer Science", "计算机科学"),
    "systems-engineering": ("Systems Engineering", "系统工程"),
    "artificial-intelligence": ("Artificial Intelligence", "人工智能"),
}
# Standalone activities and navigation tools outside the numbered sequences.
EXTRAS = {
    "math": [("diagnostic", "diagnostic"), ("python_primer", "primer"), ("numpy_primer", "primer"),
             ("numpy_batches", "primer")],
    "mbse": [("case", "case")],
    "sysml": [("examples", "tool")],
    "mde": [("locker", "lab")],
    "web-programming": [("handoff", "lab")],
}
PROJECT = "formal-methods/model-verification"
LINE = re.compile(r"(\d+)\. \[(.+)\]\(([^ )]+)\)(?: · \d+ (?:min|分钟))?")


def page_title(page, course):
    # Read only the head. Some complete lessons contain large inline figures.
    with page.open(encoding="utf-8") as f:
        title = unescape(re.search(r"<title>(.*?)</title>", f.read(8192), re.S)[1]).strip()
    title = title.removesuffix(" — " + course).removesuffix(" · " + course)
    if page.parent.name == "calculus":
        title = re.sub(r"^(Module|模块) \d+[:：]\s*", "", title)
    return title.removeprefix("MBSE · ")


def published(path):
    if path.name == "index.md":
        return path.parent.as_posix() + "/"
    if path.suffix == ".md":
        return path.with_suffix("").as_posix() + "/"
    return path.as_posix()


def pair(en, zh, kind, number=None):
    title, path = en
    translation, other = zh
    if path.suffix == ".md":
        target = path.parent / "zh" / path.name
    elif path.name == "OOD_Module1_Objects_Classes.html":
        target = path.with_name(path.stem + "_ZH.html")
    else:
        target = path.with_name(path.name.removesuffix("_EN.html") + "_ZH.html")
    if target != other or not title or not translation:
        raise ValueError(f"Unpaired pages {path}, {other}")
    return dict(en=title, zh=translation, url_en=published(path), url_zh=published(other),
                number=number, kind=kind)


def listed_courses(docs, subject, lang):
    """Read only the generated block, excluding repeated prerequisite links."""
    path = docs / subject / "study-path" / ("zh" if lang == "zh" else "") / "index.md"
    text = path.read_text(encoding="utf-8").partition("<!-- course links -->")[2]
    if not text.strip():
        raise ValueError(f"Missing lesson list in {path}")
    for group in text.strip().split("</details>"):
        if not group.strip():
            continue
        lines = group.strip().splitlines()
        title = re.fullmatch(r"<summary>(.+)</summary>", lines[1])
        if not lines[0].startswith("<details ") or not title:
            raise ValueError(f"Unexpected course header in {path}")
        rows = []
        for line in filter(None, lines[2:]):
            match = LINE.fullmatch(line)
            if not match or int(match[1]) != len(rows) + 1:
                raise ValueError(f"Unexpected lesson in {path}: {line}")
            page = (path.parent / match[3]).resolve()
            rel = page.relative_to(docs)
            if not page.is_file():
                raise FileNotFoundError(page)
            rows.append((unescape(match[2]), rel))
        if not rows:
            raise ValueError(f"Empty course in {path}")
        yield unescape(title[1]), rows


def guided(docs, subject):
    editions = (listed_courses(docs, subject, lang) for lang in ("en", "zh"))
    for (en, left), (zh, right) in zip(*editions, strict=True):
        folder = left[0][1].parent.as_posix()
        if any(path.parent.as_posix() != folder for _, path in left):
            raise ValueError(f"Mixed course directories for {en}")
        project = folder == PROJECT
        lessons = [pair(a, b, "project" if project else "lesson", n)
                   for n, (a, b) in enumerate(zip(left, right, strict=True), 1)]
        yield dict(id=folder, en=en, zh=zh, lessons=lessons)


def static_pair(docs, course, stem, kind, number=None):
    def read(lang):
        page = docs / course["id"] / f"{stem}_{lang.upper()}.html"
        return page_title(page, course[lang]), page.relative_to(docs)
    return pair(read("en"), read("zh"), kind, number)


def mathematics(docs, topics):
    # Include long series and Module 00. The topic map is many-to-many.
    for folder, _, _, en, zh in topics["MATHS"].values():
        course = dict(id=folder, en=en, zh=zh, lessons=[])
        for file in sorted((docs / folder).glob("module_*_EN.html")):
            stem = file.stem.removesuffix("_EN")
            n = int(stem.split("_")[1])
            kind = "lesson" if n else "refresher"
            course["lessons"].append(static_pair(docs, course, stem, kind, n))
        if not course["lessons"]:
            raise ValueError(f"No maths lessons in {folder}")
        yield course


def add_headings(docs, pages):
    """Index section titles without repeating the shared exercises and study prompts."""
    all_titles = {}
    counts = Counter()
    for url in pages:
        if not url.endswith(".html"):
            continue
        page = (docs / url).read_text(encoding="utf-8")
        headings = re.findall(r"<h2\b[^>]*>(.*?)</h2>", page, re.S)
        titles = [unescape(re.sub(r"<[^>]+>", "", h)).strip() for h in headings]
        all_titles[url] = [t for t in titles if t and "|" not in t and len(t) <= 160]
        counts.update(set(all_titles[url]))
    for url, titles in all_titles.items():
        # Exclude boilerplate headings shared by many lessons, in either language.
        pages[url].setdefault("sections", []).extend(t for t in titles if counts[t] < 12)


def collect(root="."):
    root = Path(root).resolve()
    docs = root / "docs/tutorials"
    meta = run_path(str(root / "tutorial-sources/maths/make_topics.py"))
    short_names = {item[0]: item[1:3] for item in meta["SERIES"].values()}
    subjects, pages, folders = [], {}, set()
    for subject, (en, zh) in SUBJECTS.items():
        groups = mathematics(docs, meta) if subject == "mathematics" else guided(docs, subject)
        courses = list(groups)
        subjects.append(dict(id=subject, en=en, zh=zh, courses=courses))
        for course in courses:
            folder = course["id"]
            if folder in folders:
                raise ValueError(f"Duplicate course {folder}")
            folders.add(folder)
            if folder in short_names:
                course["short_en"], course["short_zh"] = short_names[folder]
            extra = [static_pair(docs, course, stem, kind) for stem, kind in EXTRAS.get(folder, [])]
            if folder == "math":
                course["lessons"][:0] = extra
            else:
                course["lessons"].extend(extra)
            for row in course["lessons"]:
                for url in (row["url_en"], row["url_zh"]):
                    if url in pages:
                        raise ValueError(f"Duplicate URL {url}")
                    pages[url] = row

    # Keep one row per lesson even when several topic entries or anchors point to it.
    for _, _, entries in meta["TABLE"]:
        for english, chinese, targets in entries:
            for key, modules in targets:
                folder = meta["SERIES"][key][0]
                for ref in modules:
                    n = ref[0] if isinstance(ref, tuple) else ref
                    row = pages[f"{folder}/module_{n:02}_EN.html"]
                    tags = row.setdefault("topics", [])
                    if [english, chinese] not in tags:
                        tags.append([english, chinese])
    for course in subjects[0]["courses"]:
        for row in course["lessons"]:
            if row["number"] is not None and not row.get("topics"):
                raise ValueError(f"Missing maths topic for {row['url_en']}")
    # A stale guide must not silently hide a published lesson. Ignore old redirects.
    for path in docs.glob("*/*.html"):
        if path.parent.name == "devops":
            continue
        numbered = re.fullmatch(r"(?:module_\d+|lesson_\d+|(?:OOD|MBSE|SysMLv2)_Module\d+_.+)_(?:EN|ZH)\.html", path.name)
        if numbered or path.name == "OOD_Module1_Objects_Classes.html":
            if path.relative_to(docs).as_posix() not in pages:
                raise ValueError(f"Published lesson missing from catalogue: {path}")
    add_headings(docs, pages)
    return subjects


INTRO = {
    "en": """# Find a lesson

[Tutorials](../index.md) · [中文](zh/index.md){ hreflang=zh-CN }

Open a course to browse its lessons. Search titles, sections and maths topics in English or Chinese. Try **binary search**, **特征值** (eigenvalues) or **attention**.""",
    "zh": """# 查找课程模块

[教程目录](../../zh/index.md) · [English](../index.md){ hreflang=en }

展开课程即可浏览各模块。可以用中文或英文搜索标题、小节和数学主题。试试“二分查找”“特征值”或“attention”（注意力）。""",
}


def aliases(*terms):
    """Retain each distinct name once, in a reproducible order."""
    return escape(" ".join(dict.fromkeys(term for term in terms if term)))


def number_label(course, row, lang):
    n = row["number"]
    if n is None:  # Unnumbered tools and primers have their own descriptive titles.
        return ""
    if row["kind"] == "project":
        label = f"Page {n}" if lang == "en" else f"第 {n} 页"
    elif course["id"] == "git":
        label = f"Lesson {n}" if lang == "en" else f"第 {n} 课"
    else:
        label = f"Module {n}" if lang == "en" else f"模块 {n}"
    return label


def render(catalogue, lang):
    """Keep the catalogue in one raw HTML block. Only the intro uses Markdown."""
    other, locale, prefix = ("zh", "en", "../") if lang == "en" else ("en", "zh-CN", "../../")
    lines = ["---", "template: lesson-finder.html", f"lang: {locale}", "---", "",
             INTRO[lang], "", f'<div class="rw-lessons" lang="{locale}">']
    for subject in catalogue:
        lines.append(f'<section data-subject="{escape(subject["id"])}" data-alias="{escape(subject[other])}">')
        lines.append(f'<h2>{escape(subject[lang])}</h2>')
        for course in subject["courses"]:
            slug = course["id"].replace("/", "-")
            names = aliases(course[other], course.get("short_en"), course.get("short_zh"))
            lines.append(f'<details data-course="{escape(slug)}" data-alias="{names}">')
            lines.append(f'<summary>{escape(course[lang])} <span>{len(course["lessons"])}</span></summary>')
            lines.append("<ul>")
            for row in course["lessons"]:
                topics = (term for pair in row.get("topics", []) for term in pair)
                alias = aliases(number_label(course, row, other), row[other], *topics)
                sections = escape("|".join(dict.fromkeys(row.get("sections", []))))
                href = escape(prefix + row["url_" + lang])
                number = number_label(course, row, lang)
                label = f"<span>{number}</span> " if number else ""
                text = label + escape(row[lang])
                lines.append(f'<li data-alias="{alias}" data-headings="{sections}"><a href="{href}">{text}</a></li>')
            lines.extend(["</ul>", "</details>"])
        lines.append("</section>")
    lines.append("</div>")
    return "\n".join(lines) + "\n"


def generate(catalogue, directory, check=False):
    stale = []
    for lang, name in (("en", "index.md"), ("zh", "zh/index.md")):
        path = directory / name
        expected = render(catalogue, lang).encode("utf-8")
        if check:
            if not path.is_file() or path.read_bytes() != expected:
                stale.append(str(path))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(expected)
            print(f"Wrote {path}")
    if stale:
        raise SystemExit("Missing or stale lesson finder pages: " + ", ".join(stale))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument("--json", action="store_true", help="print the data instead of a summary")
    mode.add_argument("--write", type=Path, metavar="DIR", help="write both Markdown sources")
    mode.add_argument("--check", type=Path, metavar="DIR", help="fail for missing or stale sources")
    args = cli.parse_args()
    catalogue = collect()
    if args.write or args.check:
        generate(catalogue, args.write or args.check, check=args.check is not None)
    elif args.json:
        print(json.dumps(catalogue, ensure_ascii=False, separators=(",", ":")))
    else:
        totals = Counter()
        for subject in catalogue:
            courses = subject["courses"]
            counts = Counter(r["kind"] for c in courses for r in c["lessons"])
            totals.update(counts)
            print(subject["en"], len(courses), "courses,", sum(counts.values()), "pages", dict(counts))
        print(sum(totals.values()), "bilingual page pairs")
