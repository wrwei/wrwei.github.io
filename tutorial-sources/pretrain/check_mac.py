"""Reproduce the Module 7 macOS instructions against the published download.

Use a trusted checkout and the packages from the lesson. Checks copyable text
in both editions. On macOS also runs the adapted script on loopback and
compares its CPU results with both published reference outputs.
"""
import ast
from html import unescape
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from textwrap import indent
from zipfile import ZipFile


SOURCE = Path(__file__).resolve().parent
SITE = SOURCE.parents[1] / "docs/tutorials/pretrain"


def example(lang):
    name = f"module_07_{lang.upper()}.html"
    src = (SOURCE / "src" / lang / "module_07.md").read_text(encoding="utf-8")
    section = src.split("{#mac-launch}", 1)[1]
    launcher = section.split("```python norun\n", 1)[1].split("\n```", 1)[0]
    expected = src.split("```output\n", 1)[1].split("```", 1)[0]
    page = (SITE / name).read_text(encoding="utf-8")
    copied = unescape(page.split('id="mac-launch"', 1)[1].split('data-copy="', 1)[1].split('"', 1)[0])
    if copied.rstrip() != launcher:
        raise ValueError(f"Check the launch code copied from {name}")
    return launcher, expected


def adapt(script, launcher):
    nodes = ast.parse(script).body
    original, = [n for n in nodes if isinstance(n, ast.FunctionDef) and n.name == "launch"]
    lines = script.splitlines(keepends=True)
    # Leave data preparation and configuration at module scope for spawned workers.
    boundary = lines.index("torch.manual_seed(0)\n")
    setup = "".join(lines[:original.lineno - 1]) + launcher + "\n"
    setup += "".join(lines[original.end_lineno:boundary])
    main = indent("".join(lines[boundary:]), "    ")
    return setup + 'if __name__ == "__main__":\n' + main


def main():
    launcher, expected = example("en")
    if (launcher, expected) != example("zh"):
        raise ValueError("Different launcher or reference output in the two editions")
    with ZipFile(SITE / "pretrain-code.zip") as bundle, tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        source = bundle.read("pretrain-code/module_07.py").decode()
        data = "fineweb-edu-sample.jsonl.gz"
        (directory / data).write_bytes(bundle.read("pretrain-code/" + data))
        script = directory / "module_07_mac.py"
        script.write_text(adapt(source, launcher), encoding="utf-8")
        compile(script.read_bytes(), str(script), "exec")
        if sys.platform != "darwin":
            print("Editions and download checked. The lo0 runtime test requires macOS.")
            return
        output = subprocess.check_output([sys.executable, "-IB", script.name],
                                         cwd=directory, text=True, timeout=480)
        if output != expected:
            raise ValueError(f"Unexpected output from the macOS launcher\n{output}")
        print(f"Module 7 passed. All {len(output.splitlines())} lines match both editions.")


if __name__ == "__main__":
    main()
