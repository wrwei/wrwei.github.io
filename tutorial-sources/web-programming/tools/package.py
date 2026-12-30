"""Build the offline course ZIP or check its contents without extracting or running it."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import re
from textwrap import indent
from zipfile import BadZipFile, ZipFile, ZipInfo

COURSE = Path(__file__).resolve().parents[1]
REPO = COURSE.parents[1]
NAME = "web-programming-code"
OUTPUT = COURSE / "out" / (NAME + ".zip")
FENCE = re.compile(r"^```(\S+)\n(.*?)^```[ \t]*$", re.M | re.S)


def lesson(number, *languages):
    """Both editions teach the same programs. Ignore only the translated quizzes."""

    def blocks(locale):
        path = COURSE / "src" / locale / f"module_{number:02}.md"
        return [(kind, body) for kind, body in FENCE.findall(path.read_text(encoding="utf-8"))
                if kind != "quiz"]

    snippets = blocks("en")
    if snippets != blocks("zh"):
        raise ValueError(f"Module {number}: English and Chinese code blocks differ")
    if tuple(kind for kind, _ in snippets) != languages:
        raise ValueError(f"Module {number}: expected code blocks {languages}")
    return [body for _, body in snippets]


def replace_once(page, old, new):
    if page.count(old) != 1:
        raise ValueError(f"Expected exactly one occurrence of {old!r}")
    return page.replace(old, new)


def lessons(project):
    [page1] = lesson(1, "html")
    [styles] = lesson(2, "css")
    page2 = replace_once(page1, "</title>", '</title>\n  <link rel="stylesheet" href="styles.css">')
    page3, app3 = lesson(3, "html", "javascript")
    page4, app4 = lesson(4, "html", "javascript")
    controls, filters = lesson(5, "html", "javascript")

    # Follow the edits taught in Module 5, leaving the Module 4 renderer intact.
    start = page4.index("</h1>\n") + len("</h1>\n")
    end = page4.index('    <p id="summary"', start)
    page5 = page4[:start] + indent(controls, "    ") + page4[end:]
    page5 = replace_once(page5, 'aria-live="polite"', 'role="status"')
    script = '<script src="app.js" defer></script>'
    page5 = replace_once(page5, script, script + '\n  <script src="filters.js" defer></script>')

    # Module 6 uses the complete viewer instead of a second, partial implementation.
    snippets = lesson(6, "javascript", "javascript", "javascript")
    for body, name in zip(snippets, ("app.js", "model.js", "app.js")):
        if body.encode() not in project[name]:
            raise ValueError(f"Module 6 snippet missing from project/{name}")

    [checks] = lesson(7, "javascript")
    if len(re.findall(r"^checkView\(", checks, re.M)) != 4:
        raise ValueError("Module 7 should call checkView four times")
    return {
        "01/index.html": page1.encode(),
        "02/index.html": page2.encode(),
        "02/styles.css": styles.encode(),
        "03/index.html": page3.encode(),
        "03/app.js": app3.encode(),
        "04/index.html": page4.encode(),
        "04/app.js": app4.encode(),
        "05/index.html": page5.encode(),
        "05/app.js": app4.encode(),
        "05/filters.js": filters.encode(),
        "07/index.html": TEST_PAGE.encode(),
        "07/model.js": project["model.js"],
        "07/checks.js": checks.encode(),
    }


# Classic scripts run in order. Capture both failed loads and thrown errors.
TEST_PAGE = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skylog · Module 7 checks · 第 7 模块自测</title>
  <style>
    main { margin: 3rem auto; padding: 0 1rem; max-width: 38rem;
           font: 1.1rem/1.6 system-ui, sans-serif; overflow-wrap: anywhere; }
    #result { border-inline-start: 0.3rem solid; padding-inline-start: 1rem; }
    [data-state="pass"] { color: #126048; }
    [data-state="fail"] { color: #972831; }
  </style>
</head>
<body>
  <main>
    <h1>Skylog · 07</h1>
    <p id="result" role="status" data-state="pending">Waiting for JavaScript…
      <span lang="zh-CN">等待 JavaScript 运行…</span></p>
    <p>Edit checks.js or model.js in this folder and reload to run the checks again.</p>
    <p lang="zh-CN">修改本文件夹中的 checks.js 或 model.js，刷新页面即可重新测试。</p>
  </main>
  <script>
    const result = document.getElementById("result");
    window.addEventListener("error", event => {
      if (result.dataset.state === "fail") return;
      result.dataset.state = "fail";
      result.textContent = "FAIL · 检查失败 · " +
        (event.message || "Could not load script / 无法加载脚本");
    }, true);
  </script>
  <script src="model.js"></script>
  <script src="checks.js"></script>
  <script>
    if (result.dataset.state === "pending") {
      if (typeof checkView !== "function") throw Error("Missing checkView");
      result.dataset.state = "pass";
      result.textContent = "PASS · All four checks passed. 四项检查全部通过。";
    }
  </script>
</body>
</html>
"""


def fixtures(model):
    expected = (COURSE.parent / "practical-python/project/examples/expected.json").read_bytes()
    if b"const example = " + expected.rstrip() + b";" not in model:
        raise ValueError("project/model.js sample differs from Practical Python")

    def encode(value):
        return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()

    wrong = json.loads(expected)
    wrong["minutes"] += 1
    alternate = {
        "observations": 4,
        "minutes": 130,
        "stations": [
            {"station": "South Hill", "observations": 1, "minutes": 30},
            {"station": "东山", "observations": 2, "minutes": 50},
            {"station": "North Pier", "observations": 1, "minutes": 50},
        ],
    }
    return {
        "expected.json": expected,
        "empty.json": encode({"observations": 0, "minutes": 0, "stations": []}),
        "alternate.json": encode(alternate),
        "malformed.json": b'{"observations": 0, "minutes": 0, "stations": [],}\n',
        "wrong-total.json": encode(wrong),
    }


def files():
    config = json.loads((COURSE / "course.json").read_text(encoding="utf-8"))
    project = {name: (COURSE / "project" / name).read_bytes()
               for name in config["previewFiles"]}
    entries = {
        "LICENSE": (REPO / "LICENSE").read_bytes(),
        "README.md": (COURSE / "tools/archive-readme.md").read_bytes(),
    }
    for directory, contents in (("project", project), ("lessons", lessons(project)),
                                ("examples", fixtures(project["model.js"]))):
        entries.update({f"{directory}/{name}": data for name, data in contents.items()})
    return {f"{NAME}/{name}": data for name, data in entries.items()}


def build(expected):
    # Stored entries, stable paths, fixed permissions and ZIP epoch timestamps.
    data = BytesIO()
    with ZipFile(data, "w") as archive:
        for name, body in sorted(expected.items()):
            entry = ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, body)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_bytes(data.getvalue())


def check(path, expected):
    with ZipFile(path) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)):
            raise ValueError("Duplicate archive member")
        if set(names) != set(expected):
            raise ValueError(f"Missing or extra files: {sorted(set(names) ^ set(expected))}")
        for entry in archive.infolist():
            body = expected[entry.filename]
            if entry.orig_filename != entry.filename or entry.external_attr >> 16 != 0o100644:
                raise ValueError(f"Unexpected member type or permissions: {entry.filename}")
            if entry.file_size != len(body) or archive.read(entry) != body:
                raise ValueError(f"Content mismatch: {entry.filename}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--build", action="store_true", help=f"write and verify out/{NAME}.zip")
    mode.add_argument("--check", type=Path, metavar="ZIP", help="compare an existing ZIP with source")
    args = parser.parse_args()
    try:
        expected = files()
        if args.build:
            build(expected)
        path = OUTPUT if args.build else args.check
        check(path, expected)
    except (OSError, BadZipFile, ValueError, RuntimeError) as error:
        parser.error(str(error))
    print(f"Verified {len(expected)} files including the repository LICENSE in {path}")


if __name__ == "__main__":
    main()
