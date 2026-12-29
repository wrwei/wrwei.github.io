"""Run the published CPU scripts, including their real multiprocessing launchers.

Use a trusted checkout with CPU PyTorch, Gloo, NumPy and tokenizers. The default
runs Module 7 as before. Use --all to include the other labs and both solutions.
"""
import argparse
import ast
from io import BytesIO
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "maths"))
from check_examples import Output

SITE = HERE.parents[1] / "docs/tutorials/pretrain"
DECIMAL = re.compile(r"\d+\.\d+")
SMALL = re.compile(r"\b\d(?:\.\d+)?e-\d+\b")


def close_fields(pattern, expected, actual, limit):
    """The non-numeric fields, including any printed truth values, must match."""
    x, y = pattern.findall(expected), pattern.findall(actual)
    return (bool(x) and len(x) == len(y) and pattern.sub("#", expected) == pattern.sub("#", actual)
            and all(abs(float(a) - float(b)) <= limit for a, b in zip(x, y)))


def variation(module, expected, actual):
    if module == 3 and "bf16 autocast: loss" in expected:
        return close_fields(DECIMAL, expected, actual, 0.00011)
    if module == 4:
        if "width 128 SP" in expected or "held-out, step 512" in expected:
            return close_fields(DECIMAL, expected, actual, 0.0011)
        # Sampling can diverge after a tiny change in probabilities.
        if expected.startswith("'Students should"):
            sample = ast.literal_eval(actual)
            return isinstance(sample, str) and sample.startswith("Students should") and len(sample) >= 60
    if module in (5, 6) and ("largest differences:" in expected or "within" in expected):
        return close_fields(SMALL, expected, actual, 0.00003)
    if module == 8:
        # On macOS some peers miss the grace period after the injected rank-2 fault.
        if "rank 2 #37 gloo:all_reduce completed" in expected:
            return (actual.startswith("               flight recorder, last collective: ") and
                    "rank 2 #37 gloo:all_reduce completed" in actual and
                    all(entry in expected for entry in actual.split("collective: ")[1].split(" | ")))
        if "no report, killed: none; resumes at the step-10 checkpoint" in expected:
            return any(actual == expected.replace("none", str(ranks))
                       for ranks in ([0], [1], [3], [0, 1], [0, 3], [1, 3], [0, 1, 3]))
    # A single changed answer among 254 items also changes the printed interval.
    if module in (11, 12) and ("pmi (acc_mutual_info)" in expected or
                               "bits/byte, accuracy" in expected or expected.startswith("(0.332-0.451)")):
        return close_fields(DECIMAL, expected, actual, 0.0041)
    return False


def compare(module, actual):
    stem = f"module_{module:02}"
    en, zh = [Output(SITE / f"{stem}_{lang}.html").lines() for lang in ("EN", "ZH")]
    if not en or en != zh or len(en) != len(actual):
        raise ValueError(f"{stem}: output lengths EN {len(en)}, ZH {len(zh)}, CPU {len(actual)}")
    changed = []
    for line, (ref, value) in enumerate(zip(en, actual), 1):
        if ref != value:
            if not variation(module, ref, value):
                raise ValueError(f"{stem}:{line}\nExpected {ref!r}\nReceived {value!r}")
            changed.append(line)
    print(f"{stem}: {len(actual)} lines checked, platform differences at {changed}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="run all 14 scripts")
    args = parser.parse_args()
    # Take one snapshot so a concurrent site build cannot replace it halfway through a run.
    download = (SITE / "pretrain-code.zip").read_bytes()
    with TemporaryDirectory() as tmp, ZipFile(BytesIO(download)) as archive:
        work = Path(tmp)
        for name in ("DATA.md", "fineweb-edu-sample.jsonl.gz"):
            (work / name).write_bytes(archive.read("pretrain-code/" + name))
        for number in (range(1, 13) if args.all else [7]):
            paths = [f"module_{number:02}.py"]
            if number in (2, 10):
                paths.append(f"module_{number:02}_solutions.py")
            lines = []
            for name in paths:
                script = work / name
                script.write_bytes(archive.read("pretrain-code/" + name))
                process = subprocess.run([sys.executable, "-IB", script], cwd=work, timeout=360,
                                         capture_output=True, encoding="utf-8")
                if process.returncode:
                    raise RuntimeError(f"{name}\n{process.stderr[-2400:]}")
                lines.extend(row.rstrip() for row in process.stdout.rstrip().splitlines())
            compare(number, lines)


if __name__ == "__main__":
    main()
