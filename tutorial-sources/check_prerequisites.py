"""Check that each course says what to study first and links to the lessons that teach it.

Run from the repository root: python -B tutorial-sources/check_prerequisites.py

1. An overview links to a lesson of another course before its module list or in its section on who the
   course is for, unless the course is a starting point.
2. A lesson prerequisite that names another course links to the lesson it means.
3. Both editions name the same lessons.
4. No two courses ask for each other, directly or through others.
"""
from pathlib import Path
import re
import sys

SOURCES = Path(__file__).resolve().parent
# Courses that start from school mathematics or from nothing at all.
STARTING_POINTS = {"precalculus", "calculus", "euclidean-geometry", "mathematical-proof", "web-programming", "formal-methods", "git"}
LINK = re.compile(r"\]\(\.\./([a-z0-9-]+)/(\w+?)(?:_EN|_ZH)?\.html(#[\w-]+)?\)")


def opening(text):
    """The overview up to the module list, and the section on who the course is for if there is one."""
    body = text.split("---", 2)[2]
    audience = re.search(r"^## .*\{#audience\}$(.*?)(?=^## |\Z)", body, re.M | re.S)
    return re.split(r"<!-- (?:modules|lessons)", body)[0] + (audience.group(1) if audience else "")


def targets(text, course):
    return [(other, page, anchor) for other, page, anchor in LINK.findall(text) if other != course]


def front(text, key):
    match = re.search(rf"^{key}: (.*)$", text, re.M)
    return match.group(1).strip() if match else ""


def cycle(edges):
    """Return one circular chain of courses, or None."""
    state, chain = {}, []

    def visit(course):
        state[course] = "open"
        chain.append(course)
        for other in sorted(edges.get(course, ())):
            if state.get(other) == "open":
                return chain[chain.index(other):] + [other]
            if other not in state:
                found = visit(other)
                if found:
                    return found
        chain.pop()
        state[course] = "done"
        return None

    for course in sorted(edges):
        if course not in state:
            found = visit(course)
            if found:
                return found
    return None


def check(sources=SOURCES):
    issues, edges, overviews, lessons = [], {}, 0, 0
    titles = {}
    for page in sources.glob("*/src/*/index.md"):
        title = front(page.read_text(encoding="utf-8"), "title")
        if len(title) > 3:
            titles.setdefault(page.parent.name, {})[title] = page.parents[2].name
    for english in sorted(sources.glob("*/src/en/index.md")):
        course = english.parents[2].name
        pair = [english, english.parents[1] / "zh/index.md"]
        found = [targets(opening(p.read_text(encoding="utf-8")), course) for p in pair]
        overviews += 1
        if sorted(found[0]) != sorted(found[1]):
            issues.append(f"{course}: the overviews link to different lessons: {set(found[0]) ^ set(found[1])}")
        named = {other for other, page, _ in found[0] if page != "index"}
        edges[course] = set(named)
        if course not in STARTING_POINTS and not named:
            issues.append(f"{course}: the overview names no lesson of another course before its module list")
        for lesson in sorted(english.parent.glob("module_*.md")):
            needs = [front((folder / lesson.name).read_text(encoding="utf-8"), "needs") for folder in (p.parent for p in pair)]
            links = [targets(line, course) for line in needs]
            lessons += 1
            if sorted(links[0]) != sorted(links[1]):
                issues.append(f"{course}/{lesson.stem}: the editions link to different prerequisites")
            edges[course].update(other for other, _, _ in links[0])
            for language, line in zip(("en", "zh"), needs):
                plain = re.sub(r"\[[^\]]*\]\([^)]*\)", "", line)
                for title, other in titles[language].items():
                    if other != course and re.search(re.escape(title) + r"[,，]? ?(Modules?|模块) ?\d", plain):
                        issues.append(f"{course}/{lesson.stem} ({language}): {title} is named without a link")
    chain = cycle(edges)
    if chain:
        issues.append("circular prerequisites: " + " -> ".join(chain))
    print(f"Checked prerequisites in {overviews} overviews and {lessons} lessons, {sum(map(len, edges.values()))} links between courses")
    return issues


if __name__ == "__main__":
    problems = check()
    if problems:
        sys.exit("\n".join(problems))
