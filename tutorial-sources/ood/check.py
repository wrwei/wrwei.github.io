"""Run the Python examples embedded in the two live OOD editions.

Use Python 3.10+ and a trusted checkout. The HTML in docs/tutorials/ood is
the source. Only the Python blocks are executed. Several examples illustrate
bad designs or incomplete collaborators, so loading a definition does not
mean its methods have been tested.
"""
import ast
from html import unescape
from pathlib import Path
import re
import subprocess
import sys
import tempfile


COURSE = Path(__file__).resolve().parents[2] / "docs/tutorials/ood"


def examples(module, lang):
    page, = [p for p in COURSE.glob(f"OOD_Module{module}_*.html")
             if p.stem.endswith("_ZH") == (lang == "zh")]
    text = page.read_text(encoding="utf-8")
    blocks = re.findall(r'<span class="lang">([^<]+)</span>\s*</div>\s*<pre[^>]*>(.*?)</pre>',
                        text, re.DOTALL)
    if len(blocks) != text.count("<pre>"):
        raise ValueError(f"Unlabelled example in {page.name}")
    return [unescape(re.sub(r'</?span\b[^>]*>', '', body))
            for label, body in blocks if label.startswith("Python")]


def add_discount_methods(book_classes, methods):
    """Follow Module 8's instruction to replace the discount code in Book."""
    book = next(node for node in ast.parse(book_classes).body
                if isinstance(node, ast.ClassDef) and node.name == "Book")
    original = next(node for node in book.body
                    if isinstance(node, ast.FunctionDef) and node.name == "apply_discount")
    lines = book_classes.splitlines()
    lines[original.lineno - 1:original.end_lineno] = methods.splitlines()
    return "\n".join(lines)


def run(lang):
    lessons = {n: examples(n, lang) for n in range(1, 10)}
    counts = [len(blocks) for blocks in lessons.values()]
    if counts != [4, 8, 5, 6, 2, 4, 4, 5, 13]:
        raise ValueError(f"Review the example dependencies in {lang}: {counts}")
    book_classes = lessons[3][0]
    # Each module is a separate session. Only import the prerequisites
    # named in the lesson, since later examples redefine several classes.
    customer, = [block for block in lessons[2] if block.startswith("class Customer:")]
    lessons[3].insert(0, customer)
    methods, *practice = lessons[8]
    lessons[8] = [add_discount_methods(book_classes, methods), *lessons[7], *practice]
    lessons[7].insert(0, book_classes)
    lessons[1].append('''
assert bookA is alias and bookA is not bookB
assert round(bookA.price, 3) == 36.792 and bookB.price == 45.99
assert round(book1.price, 3) == 41.391 and book2.price == 39.99
assert customer1.email == "chen.updated@example.org"
''')
    with tempfile.TemporaryDirectory() as directory:
        for number, blocks in lessons.items():
            script = Path(directory) / f"module{number}_{lang}.py"
            script.write_text("\n\n".join(blocks), encoding="utf-8")
            result = subprocess.run([sys.executable, "-IS", str(script)], cwd=directory,
                                    capture_output=True, text=True, timeout=15)
            if result.returncode:
                raise RuntimeError(f"{script.name}\n{result.stdout}\n{result.stderr}")
            if number == 8 and "Ran 9 tests" not in result.stderr:
                raise RuntimeError(f"{script.name} did not run the expected contract tests")
    print(f"{lang}: 9 modules, {sum(counts)} Python blocks, 9 unit and contract tests, "
          "approved and declined checkout")


if __name__ == "__main__":
    for language in ("en", "zh"):
        run(language)
