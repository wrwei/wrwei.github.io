"""Maximise the count of jobs occupying half-open intervals [start, finish)."""
from itertools import combinations


def compatible(intervals):
    ordered = sorted(intervals)
    if any(not start < finish for start, finish in ordered):
        return False
    return all(a[1] <= b[0] for a, b in zip(ordered, ordered[1:]))


def schedule(intervals):
    result = []
    end = float("-inf")
    for start, finish in sorted(intervals, key=lambda item: item[1]):
        if not start < finish:
            raise ValueError("positive duration required")
        if start >= end:
            result.append((start, finish))
            end = finish
    return result


jobs = [(0, 4), (1, 2), (2, 3), (3, 5), (4, 6)]
chosen = schedule(jobs)
# Only for small inputs: check all subsets, including the empty one.
optimal = max(
    len(subset)
    for size in range(len(jobs) + 1)
    for subset in combinations(jobs, size)
    if compatible(subset)
)
print("chosen:", chosen, "optimal count:", optimal)
assert compatible(chosen) and all(job in jobs for job in chosen)
assert len(chosen) == optimal == 3
assert schedule([]) == []
