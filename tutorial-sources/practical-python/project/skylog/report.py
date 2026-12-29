"""Summarise a single pass over validated observations."""
from collections import Counter
from collections.abc import Iterable

from .model import Observation


def summarise(items: Iterable[Observation]) -> dict:
    counts = Counter()
    minutes = Counter()
    for item in items:
        counts[item.station] += 1
        minutes[item.station] += item.minutes

    return {
        "observations": sum(counts.values()),
        "minutes": sum(minutes.values()),
        "stations": [
            {"station": name, "observations": counts[name], "minutes": minutes[name]}
            for name in sorted(counts)
        ],
    }
