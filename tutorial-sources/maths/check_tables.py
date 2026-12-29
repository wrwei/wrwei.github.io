"""Check table widths and balanced lesson blocks before rendering Markdown.

Run from the repository root with python3 -B tutorial-sources/maths/check_tables.py
or supply one or more Markdown files or course source directories.
"""
from pathlib import Path
import re
import sys

from make_topics import MATHS


def markup(lines, path, problems):
    """Check container nesting outside fenced examples and yield text lines."""
    containers = []
    fence = None
    for number, raw in enumerate(lines, 1):
        line = raw.strip()
        if fence:
            if fence.fullmatch(line):
                fence = None
            yield number, ""
            continue
        marker = re.match(r"^(\x60{3,}|~{3,})", line)
        if marker:
            run = marker[1]
            fence = re.compile(re.escape(run[0]) + "{%d,}" % len(run))
            fence_start = number
        block = re.fullmatch(r"(:{3,})(?:\s+(\w+).*)?", line)
        if block:
            delimiter, name = block.groups()
            if name:
                if containers and len(containers[-1][0]) <= len(delimiter):
                    problems.append(f"{path}:{number} {name} inside unclosed {containers[-1][1]} block")
                containers.append((delimiter, name, number))
            elif not containers or containers[-1][0] != delimiter:
                problems.append(f"{path}:{number} unexpected {delimiter}")
            else:
                containers.pop()
        yield number, line
    if fence:
        problems.append(f"{path}:{fence_start} unclosed code fence")
    for _, name, start in containers:
        problems.append(f"{path}:{start} unclosed {name} block")


def rows(lines):
    """Yield groups of pipe-delimited rows."""
    table = []
    for number, line in lines:
        if line.startswith("|") and line.endswith("|"):
            # A pipe escaped in Markdown (including an inline formula) is
            # part of the cell. An escaped backslash does not escape a pipe.
            fields = re.split(r"(?<!\\)\|", line.replace("\\\\", ""))[1:-1]
            table.append((number, fields))
        elif table:
            yield table
            table = []
    if table:
        yield table


def check(files):
    problems = []
    count = 0
    for path in files:
        lines = path.read_text(encoding="utf-8").splitlines()
        for group in rows(markup(lines, path, problems)):
            if len(group) < 2 or not all(re.fullmatch(r"\s*:?-+:?\s*", x) for x in group[1][1]):
                continue
            count += 1
            width = len(group[0][1])
            for line, fields in group:
                if width != len(fields):
                    problems.append(f"{path}:{line} expected {width} columns, found {len(fields)}")
                for field in fields:
                    # Markdown consumes the backslash before the maths renderer runs.
                    if any(r"\|" in expr for expr in re.findall(r"\$([^$]+)\$", field)):
                        problems.append(f"{path}:{line} use \\Vert, \\mid or \\vert in a formula cell")
    if problems:
        raise SystemExit("\n".join(problems))
    if not count:
        raise SystemExit("No tables found")
    print(f"Checked {count} Markdown tables in {len(files)} source files")


if __name__ == "__main__":
    source = Path(__file__).resolve().parent.parent
    paths = list(map(Path, sys.argv[1:])) or [source / name / "src" for name, *_ in MATHS.values()]
    files = set()
    for path in paths:
        if path.is_dir():
            for lang in ("en", "zh"):
                files.update((path / lang).glob("*.md"))
        else:
            files.add(path)
    check(sorted(files))
