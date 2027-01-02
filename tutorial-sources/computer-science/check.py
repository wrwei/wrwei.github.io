"""Check bilingual study paths, course pairs and trusted local lab downloads."""
from collections import Counter
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

from lessons import COURSES, SOURCES, updated

sys.path.insert(0, str(SOURCES / "maths"))
import check_examples
import check_tables
from check_pairs import FENCE, signature
from check_site import Outline, page_checks


def lesson_signature(text, lang, name):
    """Compare technical notation within each section, exercise and quiz option."""
    details = signature(text, lang)
    # The common checker handles executable blocks and quiz keys. Keep quiz
    # content here so a formula moved to the wrong answer also fails the check.
    prose = FENCE.sub(lambda m: m[2] if m[1] == "quiz" else "", text)
    parts = re.split(r"(?m)^(?=## |:::: exercise |::: solution|\? |- \[[ x]\] |> )", prose)
    for label, pattern in (
        ("formulae", r"\$\$[\s\S]*?\$\$|\$[^$\n]+\$"),
        ("inline code", r"`[^`\n]+`"),
    ):
        # Allow terms to move within a translation while retaining multiplicity.
        details[label] = [Counter(re.findall(pattern, part)) for part in parts]
    details["text and terminal examples"] = [(kind, body) for kind, body in FENCE.findall(text)
                                             if kind in {"text", "terminal"}]
    if name == "glossary":
        details["bilingual terms"] = [
            tuple(cell.strip() for cell in line.split("|")[1:3])
            for line in prose.splitlines() if line.startswith("|")
        ]
    return details


# Numbered lessons in the courses that have more than six and a project.
LENGTHS = {"software-engineering": 12}


def check(site, category="computer-science", courses=COURSES, existing=(), *, guide_source=None):
    root = site.resolve()
    base = root / "tutorials"
    subject = base / category
    issues, totals = [], Counter()
    require, verify = page_checks(root, issues, totals)
    menu = base / "index.html"
    catalogue = subject / "index.html"
    expected = Outline(menu, menu=True, category=category).items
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
    guide = [destinations(catalogue), destinations(subject / "zh/index.html")]
    paths = {}
    for lang, folder in (("en", ""), ("zh", "zh")):
        if guide_source is None:
            source, text = updated(lang, SOURCES.parent / "docs/tutorials" / category / "study-path", courses)
        else:
            source, text = guide_source(lang)
        if source.read_text(encoding="utf-8") != text:
            issues.append(f"Refresh lesson links in {source}")
        paths[lang] = destinations(subject / "study-path" / folder / "index.html")

    files = []
    for course in (*existing, *courses):
        folder = base / course
        source = SOURCES / course / "src"
        pair = {}
        for lang, suffix in (("en", ""), ("zh", "_ZH")):
            first = folder / f"index{suffix}.html"
            require(first in directory,
                    menu, f"missing {first.name} for {course}")
            for links in guide:
                require(first in links, catalogue, f"missing {first.name} for {course}")
            require(first in paths[lang], subject, f"study path missing {course} in {lang}")
            if course in existing:
                continue
            pair[lang] = {p.stem: p for p in (source / lang).glob("*.md")}
            files.extend(pair[lang].values())
        if course in existing:
            continue
        require(pair["en"].keys() == pair["zh"].keys(), folder, "unpaired Markdown")
        modules = {k for k in pair["en"] if k.startswith("module_")}
        count = LENGTHS.get(course, 7)
        require(modules == {f"module_{i:02}" for i in range(1, count+1)}, folder, "module sequence")
        labs = {"handoff"} if course == "web-programming" else set()
        require(set(pair["en"]) == modules | labs | {"index", "formulas", "mistakes", "glossary"},
                folder, "missing or unexpected lesson files")
        for name in sorted(pair["en"].keys() & pair["zh"].keys()):
            pages, signatures = {}, {}
            for lang in ("en", "zh"):
                text = pair[lang][name].read_text(encoding="utf-8")
                signatures[lang] = lesson_signature(text, lang, name)
                suffix = "" if name == "index" and lang == "en" else "_" + lang.upper()
                file = folder / f"{name}{suffix}.html"
                page = pages[lang] = verify(file)
                require((page.lang or "").split("-")[0] == lang, file, "language")
                if name in modules or name in labs:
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
    check_examples.check(base, courses)


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "site"))
