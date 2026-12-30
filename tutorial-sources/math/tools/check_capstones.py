"""Check the six local capstone downloads with the course's Python environment."""
from contextlib import redirect_stdout
from io import StringIO
from itertools import permutations
from pathlib import Path
import json
import runpy
import subprocess
import sys
from tempfile import TemporaryDirectory

if not __debug__:
    raise RuntimeError("Run the checks with assertions enabled.")

ROOT = Path(__file__).resolve().parents[1]
SITE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT.parents[1] / "docs/tutorials"


def check_planner(script):
    with redirect_stdout(StringIO()):
        planner = runpy.run_path(str(script))
    plan = planner["plan"]
    names = "ABCD"
    weights = dict(zip(names, (2, 1, 3, 2)))
    paths = [p for n in range(1, 5) for p in permutations(names, n)]
    acyclic = 0
    for mask in range(1 << 16):
        # Four bits for each vertex's outgoing edges, including self-loops.
        rows = [(mask >> (4 * i)) & 15 for i in range(4)]
        pred = {v: [u for i, u in enumerate(names) if rows[i] & (1 << j)]
                for j, v in enumerate(names)}
        records = [dict(id=v, duration=weights[v], requires=pred[v]) for v in names]
        # A diagonal entry of the transitive closure witnesses a cycle.
        for k in range(4):
            for i in range(4):
                if rows[i] & (1 << k):
                    rows[i] |= rows[k]
        cyclic = any(row & (1 << i) for i, row in enumerate(rows))
        try:
            result = plan(records)
        except planner["CycleError"] as error:
            walk = error.witness
            assert cyclic and len(walk) >= 2 and walk[0] == walk[-1]
            assert len(set(walk[:-1])) == len(walk) - 1
            assert all(u in pred[v] for u, v in zip(walk, walk[1:]))
            continue

        acyclic += 1
        assert not cyclic and sorted(result["order"]) == list(names)
        position = result["order"].index
        assert all(position(u) < position(v) for v in names for u in pred[v])
        lengths = {p: sum(weights[v] for v in p) for p in paths
                   if all(u in pred[v] for u, v in zip(p, p[1:]))}
        assert result["finish"] == {
            v: max(t for p, t in lengths.items() if p[-1] == v) for v in names
        }
        assert lengths[tuple(result["critical_path"])] == result["makespan"] == max(lengths.values())
    assert acyclic == 543

    chain = [dict(id="A", duration=2**53 + 1, requires=[]),
             dict(id="B", duration=1, requires=["A"])]
    assert plan(chain)["makespan"] == 2**53 + 2
    chain[1]["duration"] = 0.5
    try:
        plan(chain)
    except ValueError as error:
        assert "precision loss" in str(error)
    else:
        raise AssertionError("A positive duration must advance the clock")
    print("Checked 65,536 graphs, weighted paths, cycle witnesses and loss of precision.")


def launch(script, *args, status=0, optimise=False):
    command = [sys.executable, "-I", "-B", "-X", "utf8"]
    if optimise:
        command.append("-O")
    with TemporaryDirectory() as tmp:
        result = subprocess.run(command + [str(script), *args], capture_output=True,
                                text=True, encoding="utf-8", cwd=tmp, timeout=30)
        assert result.returncode == status, (script.name, args, result.stderr)
        files = {p.name: p.read_bytes() for p in Path(tmp).iterdir()}
        if optimise:
            assert "assertions enabled" in result.stderr
        return result.stdout, files


def check_selection(script):
    help_text, files = launch(script, "--help")
    assert "--validation-only" in help_text and "FROZEN" not in help_text and not files
    assert launch(script, "--validation-only", "--output", "early.svg", status=2) == ("", {})
    selected, files = launch(script, "--validation-only")
    assert selected.count("validation NLL=") == 13 and selected.count("FROZEN") == 3
    assert "Validation complete." in selected and not files
    for token in ("test NLL=", "test TP/", "calibration bin 0:", "primary-minus-baseline"):
        assert token not in selected and token not in help_text, token
    full, files = launch(script, "--output", "diagnostics.svg")
    assert full.partition("primary test NLL=")[0] == selected.partition("Validation complete.")[0]
    assert full.count("test NLL=") == 3
    assert launch(script) == (full, {})
    assert set(files) == {"diagnostics.svg"} and b"<svg" in files["diagnostics.svg"]
    print("Checked help, validation-only, conflicting options, full output and diagnostics.")


def check_downloads():
    for number in (31, 32):
        name = f"module_{number}"
        info = json.loads((ROOT / "plan" / (name + ".json")).read_text(encoding="utf-8"))
        for lab in info["labs"]:
            rel = Path("labs") / name / lab["file"]
            script = SITE / "math" / rel
            # Only execute scripts identical to the trusted local source.
            if script.read_bytes() != (ROOT / rel).read_bytes():
                raise ValueError(f"Out-of-date download {script}")
            assert launch(script, status=1, optimise=True) == ("", {})
            if number == 31 and lab["id"] == "lab1":
                check_planner(script)
            elif number == 32 and lab["id"] == "lab2":
                check_selection(script)
            else:
                stdout, files = launch(script)
                assert stdout and not files
    print("All six downloads match the source and reject disabled assertions.")


if __name__ == "__main__":
    check_downloads()
