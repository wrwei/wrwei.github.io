"""Check a tutorial course's examples and build its Python download."""

import argparse
import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

default_root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(default_root.parent / "calculus" / "tools"))
import calc


def example_readme(course):
    requirements = course["pythonRequirements"]
    english = "The examples use the Python standard library."
    chinese = "示例仅使用 Python 标准库。"
    if requirements:
        command = "python -m pip install " + " ".join(requirements)
        english = f"Install the dependencies with\n    {command}"
        chinese = f"用以下命令安装依赖\n    {command}"
    return (
        f"{course['en']['title']} / {course['zh']['title']}\n\n"
        f"Run an example with python module_01.py.\n{english}\n\n"
        f"用 python module_01.py 运行一个示例。\n{chinese}\n"
    ).encode()


parser = argparse.ArgumentParser(add_help=False)
parser.add_argument("--course", type=Path, default=default_root)
parser.add_argument("--lang", choices=("en", "zh"), default="en")
args, remaining = parser.parse_known_args()
root = args.course.resolve()
course = json.loads((root / "course.json").read_text())
archive_name = f"{course['id']}-code"
output = root / "out"
if args.lang == "zh":
    output /= "zh"

calc.ROOT = str(root)
calc.SRC = str(root / "src" / args.lang)
calc.OUT = str(output)
calc.ZIP = f"{archive_name}.zip"
if (root / "data").is_dir():
    calc.DATA = str(root / "data")
sys.argv = [sys.argv[0], *remaining]

try:
    calc.main()
except SystemExit as result:
    if result.code == 0 and not remaining:
        archive = output / calc.ZIP
        with ZipFile(archive) as source:
            files = {Path(name).name: source.read(name) for name in source.namelist()}
        # These scripts are distributed separately from the site. Carry the
        # repository's permission notice with the original example programs.
        licence = default_root.parents[1] / "LICENSE"
        if licence.is_file():
            files["LICENSE"] = licence.read_bytes()
        temporary = archive.with_suffix(".tmp")
        with ZipFile(temporary, "w") as target:
            for name, content in sorted(files.items()):
                if name == "README.txt":
                    content = example_readme(course)
                elif name.endswith(".py"):
                    content = content.replace(b'"""Calculus,', f'"""{course[args.lang]["title"]},'.encode(), 1)
                # Avoid recording the build time in otherwise identical downloads.
                entry = ZipInfo(f"{archive_name}/{name}")
                entry.external_attr = 0o100644 << 16
                target.writestr(entry, content, compress_type=ZIP_DEFLATED)
        temporary.replace(archive)
    raise
