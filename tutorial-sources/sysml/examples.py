"""Extract the original SysML examples from the static lessons and verify the public ZIP."""
import argparse
from html import escape, unescape
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PAGES = ROOT / "docs/tutorials/sysml"
ARCHIVE = PAGES / "sysml-code.zip"
LISTING = re.compile(r'<figure class="listing" id="example-(\d+)">\s*'
                     r'<figcaption><a href="#example-\1">([^<]+)</a></figcaption>\s*'
                     r'<pre tabindex="0"><code>([^<]+)</code></pre>\s*</figure>')
# Keep quoted strings and unrestricted names. Translate only notes and documentation.
LEXEME = re.compile(r'''"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|//[^\n]*|/\*.*?\*/|\w+|[^\s]''', re.S)


def tokens(source):
    return [v for v in LEXEME.findall(source) if not v.startswith(("//", "/*"))]


def models():
    files = {}
    for module in range(1, 10):
        pair = []
        for lang in ("EN", "ZH"):
            path, = PAGES.glob(f"SysMLv2_Module{module}_*_{lang}.html")
            html = path.read_text(encoding="utf-8")
            items = LISTING.findall(html)
            if not items or len(items) != html.count("<pre"):
                raise ValueError(f"Unrecognised or missing listing in {path}")
            code = []
            for index, (anchor, name, content) in enumerate(items, 1):
                expected = f"{module:02}-{lang}-{index:02}.sysml"
                if name != expected or anchor != f"{index:02}":
                    raise ValueError(f"Expected {expected} in {path}")
                source = unescape(content)
                files[name] = (source + "\n").encode()
                code.append(tokens(source))
            pair.append(code)
        en, zh = pair
        if len(en) != len(zh):
            raise ValueError(f"Different example counts in Module {module}")
        for index, (left, right) in enumerate(zip(en, zh), 1):
            if left != right:
                raise ValueError(f"Different SysML tokens in Module {module}, listing {index}")
    return files


def catalogue(lang, files, update):
    """Generate direct links to the examples from their nearest lesson headings."""
    entries = []
    for n in range(1, 10):
        lesson, = PAGES.glob(f"SysMLv2_Module{n}_*_{lang}.html")
        text = lesson.read_text(encoding="utf-8")
        title = re.search(r'<h1 class="module-title">(.*?)</h1>', text)[1]
        entries.append(f'<section class="collection" id="m{n}">\n'
                       f'<h2><a href="{lesson.name}">{n:02} · {title}</a></h2>\n<ol>')
        for m in LISTING.finditer(text):
            anchor, name, _ = m.groups()
            section = re.findall(r'<h[23][^>]*>(.*?)</h[23]>', text[:m.start()], re.S)[-1]
            heading = escape(unescape(re.sub('<[^>]*>', '', section)).strip())
            symbols = tokens(files[name].decode())
            package = symbols[symbols.index("package")+1]
            keywords = sorted({word for word in symbols if word.isidentifier()})
            terms = escape(" ".join([name, *keywords]))
            entries.append(f'<li data-terms="{terms}"><a href="{lesson.name}#example-{anchor}">'
                           f'<b>{n}.{int(anchor)}</b>{heading}<code>{escape(package)}</code></a></li>')
        entries.append('</ol>\n</section>')
    page = PAGES / f"examples_{lang}.html"
    original = page.read_text(encoding="utf-8")
    before, marker, body = original.partition('<!-- listings -->')
    _, end, after = body.partition('<!-- end listings -->')
    if not marker or not end:
        raise ValueError(f"Missing catalogue markers in {page}")
    rendered = "\n".join([before + marker, *entries, end + after])
    if update:
        page.write_text(rendered, encoding="utf-8")
    elif rendered != original:
        raise SystemExit(f"Use --pack to refresh {page.name}")


def validate(directory, files):
    jar, = directory.glob("jupyter-sysml-kernel-*-all.jar")
    libraries = directory / "sysml.library"
    if not (libraries / "Systems Library").is_dir():
        raise ValueError(f"Missing SysML model library under {directory}")
    with TemporaryDirectory() as folder:
        for name, content in files.items():
            (Path(folder) / name).write_bytes(content)
        subprocess.run(["javac", "-proc:none", "-cp", jar, "-d", folder,
                        HERE / "CheckExamples.java"], check=True)
        process = subprocess.run(["java", "-cp", os.pathsep.join([folder, str(jar)]),
                                  "CheckExamples", libraries, *files],
                                 cwd=folder, text=True, stdout=subprocess.PIPE)
        for line in process.stdout.splitlines():
            if not line.startswith("Reading "):
                print(line)
        process.check_returncode()


def bundle(files, pack):
    entries = {"sysml-code/" + name: content for name, content in files.items()}
    entries["sysml-code/README.txt"] = (HERE / "HOWTO.txt").read_bytes()
    entries["sysml-code/LICENSE"] = (ROOT / "LICENSE").read_bytes()
    if pack:
        with ZipFile(ARCHIVE, "w") as archive:
            for name, data in sorted(entries.items()):
                entry = ZipInfo(name)
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    with ZipFile(ARCHIVE) as archive:
        if sorted(archive.namelist()) != sorted(entries) or any(
            archive.read(name) != data for name, data in entries.items()
        ):
            raise SystemExit("Use --pack to refresh the SysML archive")
    print(f"Checked {len(files)//2} bilingual listing pairs and the downloadable archive")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--kernel", type=Path, help="directory containing the Pilot kernel JAR and sysml.library")
    parser.add_argument("--pack", action="store_true", help="rebuild the ZIP")
    options = parser.parse_args()
    sources = models()
    if options.kernel:
        validate(options.kernel.resolve(), sources)
    for language in ("EN", "ZH"):
        catalogue(language, sources, options.pack)
    bundle(sources, options.pack)
