"""Stream a UTF-8 CSV file, including records that span several physical lines."""
import csv
from collections.abc import Iterator
from pathlib import Path

from .model import LogError, Observation, parse_row


def observations(path: Path) -> Iterator[Observation]:
    with path.open(encoding="utf-8", newline="") as source:
        rows = csv.reader(source, strict=True)
        try:
            if next(rows, None) != ["id", "station", "minutes"]:
                raise LogError("expected the header id,station,minutes")
            seen = set()
            for fields in rows:
                if not fields:  # A blank line. A record such as ,, has three empty fields.
                    continue
                item = parse_row(fields)
                if item.identifier in seen:
                    raise LogError(f"duplicate id {item.identifier!r}")
                seen.add(item.identifier)
                yield item
        except (csv.Error, LogError) as error:
            raise LogError(f"line {rows.line_num}: {error}") from error
