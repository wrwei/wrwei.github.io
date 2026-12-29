"""Check the teaching model's links, observations and selected evidence. Python 3.10+."""
import argparse
import json
from pathlib import Path

# A separate review checklist catches requirements dropped on export.
SCOPE = {"R-TIME": "direction-delay", "R-KIT": "kit-contents", "R-HOLD": "release-during-review"}
LABELS = {"unlinked": "缺少链接", "dangling": "目标不存在", "mismatch": "观测属性不符",
          "untested": "未运行", "stale": "版本不符", "failed": "未通过", "passed": "通过"}


def unique_fields(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate field / 字段重复 {key}")
        result[key] = value
    return result


def load(path):
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_fields)


def record(item, keys):
    if not isinstance(item, dict) or set(item) != set(keys):
        raise ValueError(f"expected fields / 所需字段 {keys}")
    for key, value in item.items():
        if key == "checkedBy" and value is None:
            continue
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"expected text / 应为文本 {key}")


def index(rows, keys, identity):
    if not isinstance(rows, list):
        raise ValueError("expected list / 应为列表")
    result = {}
    for row in rows:
        record(row, keys)
        key = identity(row)
        if key in result:
            raise ValueError(f"duplicate key / 键重复 {key}")
        result[key] = row
    return result


def audit(model):
    """Return one finding per requirement. An earlier failed check takes precedence."""
    if not isinstance(model, dict) or set(model) != {"build", "requirements", "tests", "runs"}:
        raise ValueError("invalid top-level fields / 顶层字段有误")
    build = model["build"]
    record({"build": build}, ["build"])
    requirements = index(model["requirements"], ["id", "property", "checkedBy"], lambda r: r["id"])
    if {key: row["property"] for key, row in requirements.items()} != SCOPE:
        raise ValueError("review scope changed / 评审范围有变")
    tests = index(model["tests"], ["id", "observes"], lambda r: r["id"])
    runs = index(model["runs"], ["test", "build", "verdict"], lambda r: (r["test"], r["build"]))
    for (test, _), run in runs.items():
        if test not in tests or run["verdict"] not in ("PASS", "FAIL"):
            raise ValueError(f"invalid run / 运行记录有误 {run}")

    def finding(req):
        test = req["checkedBy"]
        if test is None:
            return "unlinked"
        if test not in tests:
            return "dangling"
        if tests[test]["observes"] != req["property"]:
            return "mismatch"
        if (test, build) not in runs:
            return "stale" if any(t == test for t, _ in runs) else "untested"
        return "passed" if runs[test, build]["verdict"] == "PASS" else "failed"

    return {req: finding(requirements[req]) for req in SCOPE}


def totals(findings):
    states = list(findings.values())
    linked = sum(state not in ("unlinked", "dangling") for state in states)
    aligned = linked - states.count("mismatch")
    return linked, aligned, states.count("passed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path, nargs="?", default=Path(__file__).with_name("model.json"))
    parser.add_argument("--zh", action="store_true", help="中文输出")
    parser.add_argument("--require-pass", action="store_true", help="exit 1 if any finding needs attention")
    args = parser.parse_args()
    try:
        model = load(args.file)
        findings = audit(model)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print("版本" if args.zh else "Build", model["build"])
    for key, state in findings.items():
        print(key, LABELS[state] if args.zh else state)
    labels = ("有效链接", "属性相符", "本版通过") if args.zh else ("Linked", "Aligned", "Passed on build")
    for label, count in zip(labels, totals(findings)):
        print(label, f"{count}/{len(findings)}")
    if args.require_pass and any(state != "passed" for state in findings.values()):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
