"""Check and optionally rebuild the introductory AI Agents Python download.

Run on trusted course HTML. Python 3.12 is sufficient for the default tests.
Use --write after editing a data-lab example, then commit the updated ZIP.
The optional --sdk check uses installed provider SDKs with a mock transport.
"""
import argparse
from html import unescape
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[2]
COURSE = ROOT / "docs/tutorials/agent"
ARCHIVE = COURSE / "library-agent.zip"
LABS = ("catalogue", "settings", "routing", "first_call")


def extract(lang):
    files = {}
    for number, name in enumerate(LABS, 1):
        path = COURSE / f"module_{number:02}_{lang}.html"
        page = path.read_text(encoding="utf-8")
        matches = re.findall(
            r'<pre data-lab="([^"]+)"><code class="language-python">(.*?)</code></pre>',
            page, re.DOTALL)
        expected = "reference" if name == "catalogue" else name
        if not matches or any(tag != expected for tag, _ in matches):
            raise ValueError(f"Unexpected lab in {path.name}")
        if len(matches) != page.count('class="language-python"'):
            raise ValueError(f"Missing lab marker in {path.name}")
        script = "\n\n\n".join(unescape(body) for _, body in matches) + "\n"
        compile(script, path.name, "exec")
        files[name + ".py"] = script.encode()
    return files


def check_lessons():
    """Compare every published code block and check Python and JSON syntax."""
    counts = {"Python": 0, "JSON": 0, "other": 0}
    for n in range(1, 16):
        pair = []
        for lang in ("EN", "ZH"):
            page = COURSE / f"module_{n:02}_{lang}.html"
            text = page.read_text(encoding="utf-8")
            snippets = re.findall(
                r'<pre[^>]*><code([^>]*)>(.*?)</code></pre>', text, re.DOTALL)
            if not snippets or len(snippets) != text.count("<pre"):
                raise ValueError(f"Unrecognised code block in {page.name}")
            pair.append([(tag, unescape(body)) for tag, body in snippets])
        if pair[0] != pair[1]:
            raise ValueError(f"Check code differences between editions of module {n}")
        for tag, code in pair[0]:
            if n <= 4 and 'language-python' not in tag:
                counts["other"] += 1
            elif code.startswith(("python -m pip ", "mcp dev ", "ARG BASE_IMAGE", "services:")):
                counts["other"] += 1
            elif code.lstrip().startswith(("{", "[")):
                json.loads(code)
                counts["JSON"] += 1
            else:
                compile(code, f"module_{n:02}", "exec")
                counts["Python"] += 1
    print("Matching example blocks per edition", counts)


def package():
    files = extract("EN")
    if files != extract("ZH"):
        raise ValueError("The two language editions have different Python programs")
    files["LICENSE"] = (ROOT / "LICENSE").read_bytes()
    files["README.txt"] = """Library enquiry lab · 图书馆咨询练习
Python 3.12 · https://wrwei.github.io/tutorials/agent/

Unzip into a new folder. From that folder run these commands in order.
解压到新文件夹，在该目录中依次运行以下命令。

python catalogue.py
python settings.py
python routing.py
python first_call.py

Keep assertions enabled. These commands need no API keys or third-party packages.
请开启断言。以上命令不需要 API 密钥或第三方包。
The optional --live mode sends a request and may incur charges. Read Modules 2–4 first.
可选的 --live 模式会发送请求，可能产生费用。请先阅读模块 2–4。
""".encode()
    return files


def check_archive(files, write):
    if write:
        data = io.BytesIO()
        with ZipFile(data, "w") as bundle:
            for name, content in files.items():
                info = ZipInfo(name)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                bundle.writestr(info, content)
        ARCHIVE.write_bytes(data.getvalue())
    with ZipFile(ARCHIVE) as bundle:
        if (sorted(bundle.namelist()) != sorted(files)
                or any(bundle.read(name) != data for name, data in files.items())):
            raise ValueError("Download is stale. Verify the examples and rebuild with --write.")


def run(files, sdk):
    with tempfile.TemporaryDirectory() as folder:
        for name in LABS:
            filename = name + ".py"
            (Path(folder) / filename).write_bytes(files[filename])
            # Keep the temporary project importable while excluding site packages
            # and any local API credentials or interpreter customisation.
            subprocess.run([sys.executable, "-BS", filename], cwd=folder, env={},
                           check=True, timeout=10)
        if sdk:
            mock = Path(__file__).with_name("mock_providers.py").resolve()
            subprocess.run([sys.executable, "-IB", str(mock)], cwd=folder,
                           env={}, check=True, timeout=30)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--sdk", action="store_true")
    args = parser.parse_args()
    check_lessons()
    files = package()
    run(files, args.sdk)
    check_archive(files, args.write)
    print("Both editions agree with all four programs in the download.")
