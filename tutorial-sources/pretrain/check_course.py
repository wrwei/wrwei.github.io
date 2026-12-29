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
SITE = HERE.parents[1] / "docs/tutorials/pretrain"
ARCHIVE = "pretrain-code"
DOWNLOAD = HERE / "out" / f"{ARCHIVE}.zip"
sys.path.insert(0, str(HERE.parent / "calculus/tools"))
sys.path.insert(0, str(HERE.parent / "computer-science"))
import calc
from check import check_examples, check_tables, lesson_signature

# Only translate the text labels inside formulae. Preserve every operator and variable.
LABELS = {
    "每字节比特数": "bits per byte", "每词元字节数": "bytes per token",
    "词元数": "tokens", "字节数": "bytes", "每秒词元数": "tokens/s",
    "峰值": "peak", "写入带宽": "write bandwidth", "宽限期": "grace",
    "中位数": "median", "字符数": "characters", "每词元奈特数": "nats per token",
    "峰值 FLOP/s": "peak FLOP/s",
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
    packages = " ".join(config["pythonRequirements"])
    result = {"LICENSE": (HERE.parents[1] / "LICENSE").read_bytes(),
              "README.txt": (f"""Pretraining in Practice / 预训练实战

Use a virtual environment with CPU PyTorch and Gloo. Tested with Python 3.12 and PyTorch 2.16.
请在虚拟环境中使用支持 Gloo 的 CPU 版 PyTorch。测试版本为 Python 3.12 和 PyTorch 2.16。

    python -m pip install {packages}
    python module_01.py

Run whole scripts from this directory, keeping the data alongside them.
Modules 5–8 and 12 use local loopback communication. See Module 7 for details.
在本目录中运行完整脚本，数据文件要放在同一目录中。
模块 5–8 和 12 需要本地回环通信。详见模块 7。
""").encode()}
    for name in ("DATA.md", "fineweb-edu-sample.jsonl.gz"):
        result[name] = (HERE / "data" / name).read_bytes()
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
            for block in page.blocks:
                if block.kind == "python" and "norun" in block.flags:
                    compile("\n".join(block.body), page.where(block.line), "exec")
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
                    head = f'"""Pretraining in Practice, Module {int(name[-2:])}. Run python {path}."""\n\n'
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
    print(f"16 bilingual page pairs, {sum(k.endswith('.py') for k in content)} scripts, data and licence checked")


if __name__ == "__main__":
    main()
