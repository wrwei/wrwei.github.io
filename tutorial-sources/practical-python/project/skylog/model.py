"""Validation for a single observation."""
from dataclasses import dataclass


class LogError(ValueError):
    """A problem with a log's format or contents."""


@dataclass(frozen=True)
class Observation:
    identifier: str
    station: str
    minutes: int


def parse_row(fields: list[str]) -> Observation:
    if len(fields) != 3:
        raise LogError("expected three fields")
    identifier, station, raw = (field.strip() for field in fields)
    if not identifier or not station:
        raise LogError("id and station must be non-empty")
    if not (raw.isascii() and raw.isdecimal()):
        raise LogError("minutes must use digits 0 to 9")

    # Bound the size of the conversion, including on Python versions with no digit limit.
    digits = raw.lstrip("0") or "0"
    if len(digits) > 4 or not 1 <= int(digits) <= 1440:
        raise LogError("minutes must be between 1 and 1440")
    return Observation(identifier, station, int(digits))
