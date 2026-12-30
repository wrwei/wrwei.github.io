"""Run the local standard-library course downloads and compare both rendered editions.

Only run this against a trusted local build. Does not fetch third-party code.
Usage: python3 -B tutorial-sources/maths/check_examples.py [docs/tutorials]
"""
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from make_topics import MATHS


class Output(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.capture = False
        self.blocks = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "pre" and "pyout-body" in dict(attrs).get("class", "").split():
            self.blocks.append("")
            self.capture = True

    def handle_endtag(self, tag):
        if tag == "pre":
            self.capture = False

    def handle_data(self, data):
        if self.capture:
            self.blocks[-1] += data

    def lines(self):
        return [line.rstrip() for block in self.blocks for line in block.rstrip().splitlines()]


def check(directory, folders=None):
    source = Path(__file__).resolve().parent.parent
    scripts = courses = 0
    errors = []
    if folders is None:
        folders = [row[0] for row in MATHS.values()]
    for folder in folders:
        config = source / folder / "course.json"
        # Include courses using the shared renderer with standard-library-only examples.
        if not config.is_file():
            continue
        metadata = json.loads(config.read_text(encoding="utf-8"))
        # Browser projects run in Chrome via web-programming/tools/check-labs.mjs.
        if metadata.get("labLanguage") == "web" or metadata["pythonRequirements"]:
            continue
        site = directory / folder
        courses += 1
        with ZipFile(site / f"{folder}-code.zip") as archive, TemporaryDirectory() as scratch:
            prefix = f"{folder}-code/"
            if archive.read(prefix + "LICENSE") != (source.parent / "LICENSE").read_bytes():
                errors.append(f"{folder} has a stale code licence")
            expected = {p.stem for p in (config.parent / "src" / "en").glob("module_*.md")}
            found = {Path(name).stem for name in archive.namelist() if name.endswith(".py")}
            if expected != found:
                errors.append(f"{folder} script mismatch {expected ^ found}")
            for name in sorted(expected & found):
                if not re.fullmatch(r"module_\d+", name):
                    raise ValueError(name)
                path = Path(scratch) / f"{name}.py"
                path.write_bytes(archive.read(prefix + path.name))
                result = subprocess.run([sys.executable, "-I", "-S", "-X", "utf8", path],
                                        cwd=scratch, text=True, encoding="utf-8",
                                        capture_output=True, timeout=30)
                scripts += 1
                if result.returncode:
                    errors.append(f"{folder}/{name} {result.stderr}")
                    continue
                actual = [line.rstrip() for line in result.stdout.rstrip().splitlines()]
                for lang in ("EN", "ZH"):
                    target = site / f"{name}_{lang}.html"
                    displayed = Output(target).lines()
                    if actual != displayed or not displayed:
                        errors.append(f"{target} expected {displayed!r}, got {actual!r}")
    if not scripts:
        raise SystemExit("No course scripts found")
    print(f"Checked {scripts} scripts in {courses} downloads against {2 * scripts} rendered lessons")
    if errors:
        raise SystemExit("\n".join(errors))


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "docs/tutorials"))
