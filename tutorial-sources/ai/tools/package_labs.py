"""Package the same sequential Python blocks as labrun.py, without executing them."""
import argparse
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from labrun import ROOT, scan

COURSE = Path(ROOT).resolve()
COUNT = (5, 5, 6, 5, 5, 6, 6, 5, 6, 6)
README = """From Machine Learning to Large Language Models · 从机器学习到大语言模型
Ran Wei · https://wrwei.github.io/tutorials/ai/

Each file contains one lab in page order, including its setup. Run a lab in a
fresh Python process. The optional extensions, exercises, models, datasets and
sample outputs stay outside this archive. Read LICENSE for the code terms.

每个文件对应一个实验，按网页顺序收录代码，包括初始化步骤。每次用新的 Python
进程运行一个实验。压缩包不含可选扩展、习题、模型、数据集和示例输出。代码许可条款
见 LICENSE。

Follow the instructions for your operating system at
https://wrwei.github.io/tutorials/ai/index.html#setup
请按操作系统选择环境配置步骤，见
https://wrwei.github.io/tutorials/ai/index_ZH.html#setup

After activating a virtual environment, start in the extracted ai-labs directory.
激活虚拟环境后，进入解压得到的 ai-labs 目录，先试第一个实验。

python -m pip install numpy scipy scikit-learn matplotlib
python module_01/lab1.py

Close each plot window to continue. On a headless machine use a non-interactive
Matplotlib backend. Install PyTorch for Modules 02–06. For Modules 07–10, see
the additional dependencies and download estimates on the course pages. Labs
may download model weights, tokenizers or datasets into the Hugging Face cache.
Timing, output text and some numerical results depend on hardware and versions.

关闭图窗即可继续。在没有图形界面的机器上请使用 Matplotlib 的非交互式后端。
第 02–06 模块需安装 PyTorch。第 07–10 模块的额外依赖和预计下载量见课程网页。
实验可能将模型权重、分词器或数据集下载到 Hugging Face 缓存。运行时间、输出文本
和部分数值结果会随硬件或软件版本变化。
"""


def code(fences):
    return [f["body"] for f in fences if f["kind"] == "code"]


def contents():
    yield "LICENSE", (COURSE.parents[1] / "LICENSE").read_bytes()
    yield "README.txt", README.encode()
    for module, count in enumerate(COUNT, 1):
        en, zh = (scan(module, lang) for lang in ("en", "zh"))
        stem = f"module_{module:02d}"
        names = [f"lab{i}" for i in range(1, count + 1)]
        if list(en) != names or list(zh) != names:
            raise ValueError(f"{stem}: missing, extra or reordered labs")
        for lab in names:
            blocks = code(en[lab])
            name = f"{stem}/{lab}.py"
            if not blocks or blocks != code(zh[lab]):
                raise ValueError(f"{name}: empty or different Python blocks")
            links = "".join(f"# https://wrwei.github.io/tutorials/ai/{stem}_{lang}.html#{lab}\n"
                            for lang in ("EN", "ZH"))
            source = links + "\n" + "\n\n".join(blocks) + "\n"
            compile(source, name, "exec")
            yield name, source.encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--check", action="store_true", help="compare an existing download")
    args = parser.parse_args()
    files = {f"ai-labs/{name}": data for name, data in contents()}
    if args.check:
        with ZipFile(args.archive) as archive:
            if archive.namelist() != list(files):
                raise ValueError("Unexpected lab archive entries")
            for name, data in files.items():
                if data != archive.read(name):
                    raise ValueError(f"{name} differs from source")
    else:
        args.archive.parent.mkdir(parents=True, exist_ok=True)
        with ZipFile(args.archive, "w") as archive:
            for name, data in files.items():
                info = ZipInfo(name)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    print(f"{args.archive.name}: {sum(COUNT)} Python labs match both editions")


if __name__ == "__main__":
    main()
