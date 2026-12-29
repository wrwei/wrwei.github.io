"""Check both editions and build the CPU labs as ordinary, importable scripts."""
import argparse
from html import unescape
import json
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1] / "docs/tutorials/triton"
ARCHIVE = "triton-code"
DOWNLOAD = HERE / "out" / f"{ARCHIVE}.zip"
sys.path.insert(0, str(HERE.parent / "calculus/tools"))
sys.path.insert(0, str(HERE.parent / "computer-science"))
import calc
from check import check_examples, check_tables, lesson_signature

# Only translate the text labels inside formulae. Preserve every operator and variable.
LABELS = {
    "输入数": "inputs", "输出数": "outputs", "元素大小": "element size",
    "字节数": "bytes", "字节": "bytes", "带宽": "bandwidth", "行": "rows",
    "损失": "loss", "部分": "parts", "浮点运算次数": "FLOPs",
    "搬运的字节数": "bytes moved", "融合: ": "fused: ", "SM 数": "SMs", "分支": "branch",
}


def validate(page):
    _, _, checks, tables = page.jobs()
    if checks or tables:
        job = {"mode": "checks", "tools": calc.TOOLS,
               "blocks": [{"code": "\n".join(b.body) + "\n", "label": page.where(b.line)}
                          for b in checks],
               "tables": [{"spec": b.body[:b.body.index("---")] if "---" in b.body else b.body}
                          for b in tables]}
        page.apply_checks(checks, tables, calc.worker(job, calc.CHECKS_TIMEOUT), False)
    if page.problems:
        raise SystemExit("\n".join(page.problems))
    return page.stats["checks"]


def files(build):
    config = json.loads((HERE / "course.json").read_text())
    numpy, torch, triton = config["pythonRequirements"]
    result = {"LICENSE": (HERE.parents[1] / "LICENSE").read_bytes(),
              "README.txt": (f"""GPU Kernels with Triton / 用 Triton 编写 GPU kernel

Tested on Linux arm64, Python 3.12, CPU PyTorch. Use a fresh virtual environment.
系统为 Linux arm64，使用 Python 3.12 和 CPU 版 PyTorch。请新建虚拟环境。

    python -m pip install {numpy} {triton}
    python -m pip install --index-url https://download.pytorch.org/whl/cpu {torch}
    python module_01.py

Run each complete script in a fresh process. The scripts use the CPU interpreter
and compile offline for specific GPU targets. The interpreter cannot reproduce
parallel execution or measure GPU speed. Small differences in rounded output
are expected across machines. See Module 1 for setup and Module 9 for timing.
每个脚本都要在新进程中完整运行。脚本使用 CPU 解释器，并针对指定的 GPU 离线编译。
解释器无法复现并行执行，也无法测量 GPU 速度。不同机器上的舍入结果可能略有差异。
环境设置见模块 1，计时方法见模块 9。
""").encode()}
    pages = {f"module_{i:02}" for i in range(1, 13)} | {"index", "glossary", "formulas", "mistakes"}
    check_tables.check(list((HERE / "src").glob("*/*.md")))
    signatures = {}
    for lang in ("en", "zh"):
        calc.SRC = str(HERE / "src" / lang)
        if {p.stem for p in Path(calc.SRC).glob("*.md")} != pages:
            raise SystemExit(f"Unexpected page list for {lang}")
        count = 0
        for name in sorted(pages):
            page = calc.Page(name)
            text = page.text
            if lang == "zh":
                for cn, en in LABELS.items():
                    text = text.replace(r"\text{" + cn + "}", r"\text{" + en + "}")
            sig = lesson_signature(text, lang, name)
            sig["code and output"] = [(b.kind, b.flags, b.body) for b in page.blocks
                                      if b.kind in {"python", "output", "check"}]
            if lang == "en":
                signatures[name] = sig
            else:
                for key, value in sig.items():
                    if value != signatures[name][key]:
                        raise SystemExit(f"{name}: different {key}")
            if build:
                count += validate(page)
            elif name.startswith("module_"):
                html = SITE / f"{name}_{lang.upper()}.html"
                copied = [unescape(s).rstrip() for s in re.findall(r'data-copy="([^"]*)"', html.read_text())]
                expected = ["\n".join(b.body).rstrip() for b in page.blocks if b.kind == "python"]
                output = [line.rstrip() for b in page.blocks if b.kind == "output"
                          for line in "\n".join(b.body).rstrip().splitlines()]
                if copied != expected or output != check_examples.Output(html).lines():
                    raise SystemExit(f"{html.name}: rendered code or output differs from source")
            if lang == "zh" or not name.startswith("module_"):
                continue
            for suffix, cells in zip(("", "_solutions"), page.export()):
                if cells:
                    path = name + suffix + ".py"
                    head = f'"""GPU Kernels with Triton, Module {int(name[-2:])}. Run python {path}."""\n\n'
                    script = head + "\n\n".join(cells)
                    compile(script, path, "exec")
                    result[path] = script.encode()
        if build:
            print(lang, count, "numerical checks")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", action="store_true", help="run the maths checks and build the download")
    args = parser.parse_args()
    with TemporaryDirectory() as work:
        calc.OUT = work
        content = files(args.pack)
    if args.pack:
        DOWNLOAD.parent.mkdir(exist_ok=True)
        with ZipFile(DOWNLOAD, "w") as archive:
            for name, data in sorted(content.items()):
                entry = ZipInfo(f"{ARCHIVE}/{name}")
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    else:
        with ZipFile(SITE / DOWNLOAD.name) as archive:
            paths = {f"{ARCHIVE}/{k}": v for k, v in content.items()}
            if sorted(archive.namelist()) != sorted(paths) or any(archive.read(k) != v for k, v in paths.items()):
                raise SystemExit("Rebuild the published download from the checked pages")
    print(f"16 bilingual page pairs, {sum(k.endswith('.py') for k in content)} scripts and licence checked")


if __name__ == "__main__":
    main()
