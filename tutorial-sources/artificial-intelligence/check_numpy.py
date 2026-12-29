"""Compare the bilingual lesson sources, rendered lessons and trusted local NumPy labs."""

from collections import Counter
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "computer-science"))
from check import FENCE, check_examples, check_tables, lesson_signature, page_checks


def check(site, source, counts, labels=None):
    """Run only the named course archive in a trusted local MkDocs build."""
    course = source.name
    prefix = f"{course}-code"
    modules = {f"module_{i:02}" for i in counts}
    names = modules | {"index", "glossary", "formulas", "mistakes"}
    folder = site / "tutorials" / course
    errors, totals = [], Counter()
    require, verify = page_checks(site, errors, totals)
    sources = []
    for lang in ("en", "zh"):
        paths = sorted((source / "src" / lang).glob("*.md"))
        require({p.stem for p in paths} == names, folder, f"{lang} page list")
        sources.extend(paths)
    check_tables.check(sources)
    for name in sorted(names):
        pair = {}
        for lang in ("en", "zh"):
            text = (source / "src" / lang / f"{name}.md").read_text(encoding="utf-8")
            if lang == "zh":
                for label, meaning in (labels or {}).items():
                    text = text.replace(label, meaning)
            details = lesson_signature(text, lang, name)
            blocks = FENCE.findall(text)
            details["C++ examples"] = [body for kind, body in blocks if kind == "cpp"]
            for kind, body in blocks:
                header, _, example = body.partition("\n")
                if kind == "python" and header.strip() == "norun":
                    compile(example, name, "exec")
                    totals["optional scripts"] += 1
            suffix = "" if name == "index" and lang == "en" else "_" + lang.upper()
            file = folder / f"{name}{suffix}.html"
            page = verify(file)
            require((page.lang or "").split("-")[0] == lang, file, "language")
            details["rendered answers"] = page.answers
            pair[lang] = details
            if name in modules:
                expected = counts[int(name[-2:])]
                require(page.classes["exercise"] == page.classes["solution"] == expected,
                        file, f"{expected} solved exercises")
                require(len(page.answers) == expected and all(page.answers), file, "quiz answers")
        for key, value in pair["en"].items():
            require(value == pair["zh"][key], folder, f"{name} different {key}")

    # The general archive runner skips NumPy courses. Use the active interpreter's
    # site packages inside a fresh directory and run only the expected files.
    with ZipFile(folder / f"{prefix}.zip") as archive, TemporaryDirectory() as scratch:
        paths = {f"{prefix}/{name}.py" for name in modules}
        scripts = [name for name in archive.namelist() if name.endswith(".py")]
        require(sorted(paths) == sorted(scripts), folder, "download contents")
        require(archive.read(f"{prefix}/LICENSE") == (source.parents[1] / "LICENSE").read_bytes(),
                folder, "download licence")
        for name in sorted(modules):
            path = Path(scratch) / f"{name}.py"
            path.write_bytes(archive.read(f"{prefix}/{path.name}"))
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
    if totals["optional scripts"]:
        print(f"Syntax checked {totals['optional scripts']} optional Python blocks")
    print(f"{course}: {len(names)} bilingual pairs, {totals['links']} links, "
          f"{len(modules)} scripts checked against both rendered editions")
