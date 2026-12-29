"""Check the two editions and compare the interactive layout model to the local download."""

from contextlib import redirect_stdout
from io import StringIO
from itertools import product
import json
from math import isclose
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "artificial-intelligence"))
from check_numpy import check


def check_layouts(site):
    # Both programs are from a trusted local checkout/build. Only the model runs
    # here. The browser checks cover interaction with the rendered controls.
    with ZipFile(site / "tutorials/ai-systems/ai-systems-code.zip") as archive:
        script = archive.read("ai-systems-code/module_08.py")
    lab = {"__name__": "__main__"}
    with redirect_stdout(StringIO()):
        exec(compile(script, "module_08.py", "exec"), lab)
    budgets = (16, 21, 25, 30, 40, 45, 60, 72, 84, 96)
    cases = [dict(budget=b, achieved=a, network=n, overlap=o)
             for b, a, n, o in product(budgets, (20, 60, 80), (10, 50, 100), (0, 80, 100))]
    model = (HERE / "src/experiments/training-layout.js").read_text(encoding="utf-8")
    runner = "const t = en => en; function experiment() {}\n" + model + """
const cases = JSON.parse(require('node:fs').readFileSync(0, 'utf8'))
console.log(JSON.stringify(cases.map(layoutCosts)))
"""
    result = subprocess.run(["node", "-e", runner], input=json.dumps(cases),
                            capture_output=True, text=True, check=True, timeout=20)
    layouts = [(32, 1, 1, False), (32, 1, 1, True), (4, 8, 1, False),
               (8, 4, 1, False), (8, 1, 4, False)]
    keys = ("compute", "bubble", "tensor", "exposed", "seconds", "mfu", "gb")
    for case, rows in zip(cases, json.loads(result.stdout), strict=True):
        lab["NETWORK"] = case["network"] * 1e9
        lab["ACHIEVED"] = case["achieved"] / 100
        for layout, row in zip(layouts, rows, strict=True):
            times = lab["step"](lab["m13"], 32, *layout, case["overlap"] / 100)
            gb = lab["memory"](lab["m13"], *layout) / 1e9
            expected = (*times[:-1], times[-1] * 100, gb)
            for key, value in zip(keys, expected, strict=True):
                if not isclose(row[key], value, rel_tol=1e-12, abs_tol=1e-14):
                    raise AssertionError((case, layout, key, row[key], value))
            if row["fits"] != (gb <= case["budget"]):
                raise AssertionError((case, layout, gb, row["fits"]))
    print(f"{len(cases) * len(layouts)} layout predictions match the Module 8 download")


if __name__ == "__main__":
    site = Path(sys.argv[1] if len(sys.argv) > 1 else "site").resolve()
    check(site, HERE, {i: 4 if i == 8 else 3 for i in range(1, 9)})
    check_layouts(site)
