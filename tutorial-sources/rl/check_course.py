"""Compare the bilingual RL sources, rendered lessons and trusted local NumPy labs."""

from collections import Counter
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "computer-science"))
from check import check_examples, check_tables, lesson_signature, page_checks

# Compare the whole formula after translating only the four text labels.
LABELS = {
    r"T\text{ 步后的遗憾}": r"\text{regret after }T\text{ steps}",
    r"\text{因此}": r"\text{so}",
    r"\text{修理}": r"\text{repair}",
    r"\text{运行}": r"\text{run}",
}


def check(site):
    modules = {f"module_{i:02}" for i in range(1, 13)}
    names = modules | {"index", "glossary", "formulas", "mistakes"}
    folder = site / "tutorials" / "rl"
    errors, totals = [], Counter()
    require, verify = page_checks(site, errors, totals)
    sources = []
    for lang in ("en", "zh"):
        paths = sorted((HERE / "src" / lang).glob("*.md"))
        require({p.stem for p in paths} == names, folder, f"{lang} page list")
        sources.extend(paths)
    check_tables.check(sources)
    for name in sorted(names):
        pair = {}
        for lang in ("en", "zh"):
            text = (HERE / "src" / lang / f"{name}.md").read_text(encoding="utf-8")
            if lang == "zh":
                for label, meaning in LABELS.items():
                    text = text.replace(label, meaning)
            details = lesson_signature(text, lang, name)
            suffix = "" if name == "index" and lang == "en" else "_" + lang.upper()
            file = folder / f"{name}{suffix}.html"
            page = verify(file)
            require((page.lang or "").split("-")[0] == lang, file, "language")
            details["rendered answers"] = page.answers
            pair[lang] = details
            if name in modules:
                require(page.classes["exercise"] == page.classes["solution"] == 3,
                        file, "three solved exercises")
                require(len(page.answers) == 3 and all(page.answers), file, "quiz answers")
        for key, value in pair["en"].items():
            require(value == pair["zh"][key], folder, f"{name} different {key}")

    # The general archive runner skips NumPy courses. Use the active interpreter's
    # site packages inside a fresh directory and run only the twelve known files.
    with ZipFile(folder / "rl-code.zip") as archive, TemporaryDirectory() as scratch:
        paths = {f"rl-code/{name}.py" for name in modules}
        scripts = [name for name in archive.namelist() if name.endswith(".py")]
        require(sorted(paths) == sorted(scripts), folder, "download contents")
        require(archive.read("rl-code/LICENSE") == (HERE.parents[1] / "LICENSE").read_bytes(),
                folder, "download licence")
        for name in sorted(modules):
            path = Path(scratch) / f"{name}.py"
            path.write_bytes(archive.read("rl-code/" + path.name))
            result = subprocess.run([sys.executable, "-I", "-X", "utf8", path],
                                    cwd=scratch, capture_output=True, encoding="utf-8",
                                    check=True, timeout=90)
            actual = [line.rstrip() for line in result.stdout.rstrip().splitlines()]
            for suffix in ("EN", "ZH"):
                html = folder / f"{name}_{suffix}.html"
                require(actual and actual == check_examples.Output(html).lines(),
                        html, "download output differs")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"{len(names)} bilingual pairs, {totals['links']} links, "
          f"{len(modules)} scripts checked against both rendered editions")


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "site").resolve())
