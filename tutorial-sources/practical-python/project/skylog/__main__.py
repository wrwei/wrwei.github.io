"""Run from the project directory with python -m skylog INPUT [--output OUTPUT]."""
import argparse
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from .model import LogError
from .reader import observations
from .report import summarise


def save_report(path: Path, data: bytes) -> None:
    # Write beside the destination. A failed write leaves any previous report alone.
    with TemporaryDirectory(dir=path.parent) as folder:
        staged = Path(folder) / "report.json"
        staged.write_bytes(data)
        staged.replace(path)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="skylog", description="Summarise an observation log.")
    parser.add_argument("input", type=Path, help="UTF-8 CSV file")
    parser.add_argument("--output", type=Path, help="replace this JSON file instead of printing")
    args = parser.parse_args(argv)
    try:
        if args.output is not None and args.output.exists() and args.input.samefile(args.output):
            raise LogError("input and output must be different files")
        report = summarise(observations(args.input))
        text = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
        data = text.encode("utf-8")
        if args.output is None:
            sys.stdout.buffer.write(data)
        else:
            save_report(args.output, data)
    except (OSError, UnicodeError, LogError) as error:
        print(f"skylog: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
