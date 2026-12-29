"""Check the Computer Science study paths, course pairs and trusted local lab downloads."""
from collections import Counter
from pathlib import Path
import sys
from urllib.parse import urlsplit

from lessons import COURSES, SOURCES, updated

sys.path.insert(0, str(SOURCES / "maths"))
import check_examples
import check_tables
from check_pairs import signature
from check_site import Outline, page_checks


def check(site):
    root = site.resolve()
    base = root / "tutorials"
    cs = base / "computer-science"
    issues, totals = [], Counter()
    require, verify = page_checks(root, issues, totals)
    menu = base / "index.html"
    catalogue = cs / "index.html"
    expected = Outline(menu, menu=True, category="computer-science").items
    require(expected and expected == Outline(catalogue).items, catalogue, "menu and headings differ")

    def destinations(page):
        targets = set()
        for link in verify(page).links:
            url = urlsplit(link)
            if not url.scheme and not url.netloc and url.path:
                target = (page.parent / url.path).resolve()
                targets.add(target / "index.html" if target.is_dir() else target)
        return targets

    directory = destinations(menu)
    guide = [destinations(catalogue), destinations(cs / "zh/index.html")]
    paths = {}
    for lang, folder in (("en", ""), ("zh", "zh")):
        source, text = updated(lang)
        if source.read_text(encoding="utf-8") != text:
            issues.append(f"Run lessons.py to update {source}")
        paths[lang] = destinations(cs / "study-path" / folder / "index.html")

    files = []
    for course in COURSES:
        folder = base / course
        source = SOURCES / course / "src"
        pair = {}
        for lang, suffix in (("en", ""), ("zh", "_ZH")):
            first = folder / f"index{suffix}.html"
            require(first in directory,
                    menu, f"missing {first.name} for {course}")
            for links in guide:
                require(first in links, catalogue, f"missing {first.name} for {course}")
            require(first in paths[lang], cs, f"study path missing {course} in {lang}")
            pair[lang] = {p.stem: p for p in (source / lang).glob("*.md")}
            files.extend(pair[lang].values())
        require(pair["en"].keys() == pair["zh"].keys(), folder, "unpaired Markdown")
        modules = {k for k in pair["en"] if k.startswith("module_")}
        require(modules == {f"module_{i:02}" for i in range(1, 8)}, folder, "module sequence")
        require(set(pair["en"]) == modules | {"index", "formulas", "mistakes", "glossary"},
                folder, "missing or unexpected lesson files")
        for name in sorted(pair["en"].keys() & pair["zh"].keys()):
            pages, signatures = {}, {}
            for lang in ("en", "zh"):
                text = pair[lang][name].read_text(encoding="utf-8")
                signatures[lang] = signature(text, lang)
                suffix = "" if name == "index" and lang == "en" else "_" + lang.upper()
                file = folder / f"{name}{suffix}.html"
                page = pages[lang] = verify(file)
                require((page.lang or "").split("-")[0] == lang, file, "language")
                if name in modules:
                    require(file in paths[lang], file, "missing from study path")
                    require(page.classes["solution"] == page.classes["exercise"] >= 3,
                            file, "solutions")
                    require(len(page.answers) >= 3 and all(page.answers), file, "quiz keys")
            for key, value in signatures["en"].items():
                require(value == signatures["zh"][key], folder, f"{name} different {key}")
            require(pages["en"].answers == pages["zh"].answers, folder, f"{name} answers")
            totals["page pairs"] += 1
            for kind in ("exercise", "quiz-q"):
                totals[kind] += pages["en"].classes[kind]
        totals["modules"] += len(modules)
    print(", ".join(f"{count} {key}" for key, count in totals.items()))
    if issues:
        raise SystemExit("\n".join(issues))
    check_tables.check(sorted(files))
    check_examples.check(base, COURSES)


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "site"))
