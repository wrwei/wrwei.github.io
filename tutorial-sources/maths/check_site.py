"""Check the bilingual mathematics catalogue and the generated lessons in a built MkDocs site.

Run after mkdocs build: python3 tutorial-sources/maths/check_site.py site
"""
from collections import Counter
from functools import lru_cache
from html.parser import HTMLParser
from itertools import zip_longest
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile


class Outline(HTMLParser):
    """Read catalogue headings or the equivalent labels in the tutorial menu."""

    def __init__(self, path, menu=False, category="mathematics"):
        super().__init__()
        self.items = []
        self.menu = menu
        self.category = category
        self.in_category = False
        self.in_branch = False
        self.pending = None
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if not self.menu:
            if tag in ("h2", "h3", "h4", "h5", "h6"):
                self.pending = tag
            return
        attributes = dict(attrs)
        if tag == "section":
            self.in_category = attributes.get("id") == self.category
        if not self.in_category:
            return
        if tag == "details":
            self.in_branch = "rw-branch" in attributes.get("class", "").split()
        if self.in_branch:
            if tag == "summary":
                self.pending = "h2"
            elif tag == "a" and "hreflang" not in attributes:
                self.pending = "h3"

    def handle_endtag(self, tag):
        if tag == "section":
            self.in_category = False
        if tag == "details":
            self.in_branch = False

    def handle_data(self, data):
        # Only the first text node is the title. Omit counts and permalinks.
        if self.pending and data.strip():
            self.items.append((self.pending, data.strip()))
            self.pending = None


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = Counter()
        self.classes = Counter()
        self.links = []
        self.answers = []
        self.lang = None
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        classes = attr.get("class", "").split()
        if tag == "html":
            self.lang = attr.get("lang")
        self.classes.update(classes)
        if "id" in attr:
            self.ids[attr["id"]] += 1
        if "quiz-q" in classes:
            self.answers.append(attr.get("data-answer"))
        for key in ("href", "src"):
            if attr.get(key):
                self.links.append(attr[key])


@lru_cache(maxsize=None)
def parse(path):
    return Page(path)


def page_checks(root, issues, checked):
    """Build link and markup checks shared by subject catalogues."""

    def require(condition, where, problem):
        if not condition:
            issues.append(f"{where.relative_to(root)} {problem}")

    def verify(path):
        data = parse(path)
        checked["pages"] += 1
        require(not data.classes["katex-error"], path, "KaTeX error")
        for name, count in data.ids.items():
            require(count == 1, path, f"duplicate id {name}")
        for href in data.links:
            url = urlsplit(href)
            if url.scheme or url.netloc:
                continue
            name = unquote(url.path)
            dest = path
            if name:
                dest = (root / name[1:] if name.startswith("/") else path.parent / name).resolve()
            if dest.is_dir():
                dest /= "index.html"
            checked["links"] += 1
            if not dest.is_relative_to(root) or not dest.is_file():
                require(False, path, f"missing {href}")
            elif url.fragment and dest.suffix == ".html":
                require(unquote(url.fragment) in parse(dest).ids, path, f"missing anchor {href}")
        return data

    return require, verify


def check_catalogue(site):
    root = site.resolve()
    base = root / "tutorials"
    issues = []
    checked = Counter()
    require, verify = page_checks(root, issues, checked)

    # The generated topic index is the catalogue of active series. The other
    # courses linked in the index are related examples and have separate checks.
    from make_topics import MATHS, TABLE
    guides = [base / folder / "index.html" for folder in (
        "", "mathematics", "mathematics/zh", "mathematics/study-path", "mathematics/study-path/zh",
        "maths-topics", "maths-topics/zh")]
    for guide in guides:
        verify(guide)
    expected = Outline(guides[0], menu=True).items
    actual = Outline(guides[1]).items
    require(sum(tag == "h3" for tag, _ in expected) == len(MATHS),
            guides[0], "unexpected number of courses in the maths menu")
    for position, (want, got) in enumerate(zip_longest(expected, actual), 1):
        if want != got:
            require(False, guides[1], f"heading {position} expected {want}, got {got}")
            break
    translated = {english: chinese for _, _, _, english, chinese in MATHS.values()}
    zh = Outline(guides[2]).items
    require([level for level, _ in zh] == [level for level, _ in expected],
            guides[2], "course group sizes differ between catalogues")
    require([name for level, name in zh if level == "h3"] ==
            [translated.get(name) for level, name in expected if level == "h3"],
            guides[2], "Chinese course names or order differ from the topic index and menu")

    refs = {key: set() for key in MATHS}
    for _, _, rows in TABLE:
        for _, _, items in rows:
            for key, modules in items:
                if key in refs:
                    refs[key].update(m[0] if isinstance(m, tuple) else m for m in modules)

    for key, (folder, *_) in MATHS.items():
        course = base / folder
        for first in ("index.html", "index_ZH.html"):
            for guide in guides[:3]:
                links = {(guide.parent / urlsplit(href).path).resolve()
                         for href in parse(guide).links if not urlsplit(href).scheme}
                target = course / first
                reachable = target in links or (first == "index.html" and course in links)
                require(reachable, guide, f"missing course link {folder}/{first}")
        pages = {p.name: verify(p) for p in sorted(course.glob("*.html"))}
        modules = sorted(course.glob("module_*_EN.html"))
        numbers = {int(p.name.split("_")[1]) for p in modules}
        require(numbers == refs[key], course, f"topic map mismatch {numbers ^ refs[key]}")
        require(len(modules) == len(list(course.glob("module_*_ZH.html"))),
                course, "unpaired module count")
        checked["series"] += 1
        checked["numbered modules"] += len(numbers - {0})
        for enfile in modules:
            en, zh = pages[enfile.name], pages[enfile.name.replace("_EN", "_ZH")]
            require(en.lang == "en" and zh.lang in ("zh", "zh-CN", "zh-Hans"), enfile, "language tag")
            require(en.answers == zh.answers, enfile, "different answer keys")
            require(en.classes["exercise"] == zh.classes["exercise"], enfile, "different exercise counts")
            if enfile.name != "module_00_EN.html":
                for metric in ("exercise", "quiz-q"):
                    checked[metric] += en.classes[metric]
            if folder not in ("calculus", "math"):
                require(en.classes["exercise"] == en.classes["solution"] >= 3 and
                        zh.classes["exercise"] == zh.classes["solution"] >= 3, enfile, "solutions")
                require(len(en.answers) >= 3 and all(x is not None for x in en.answers), enfile, "quiz")
        archive = course / f"{folder}-code.zip"
        if folder != "math":
            with ZipFile(archive) as z:
                require(z.testzip() is None, archive, "corrupt download")
                names = {Path(item).name for item in z.namelist()}
                for n in numbers:
                    require(f"module_{n:02}.py" in names, archive, f"missing script for {n}")
                checked["downloads"] += 1
    print(", ".join(f"{count} {key}" for key, count in checked.items()))
    if issues:
        raise SystemExit("\n".join(issues))


if __name__ == "__main__":
    check_catalogue(Path(sys.argv[1] if len(sys.argv) > 1 else "site"))
