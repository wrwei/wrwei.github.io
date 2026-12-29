"""Search a nondecreasing list for the first occurrence of a target."""


def lower_bound(items, target):
    """Return the first index with item >= target (or len(items)) and probe count."""
    lo, hi, probes = 0, len(items), 0
    while lo < hi:
        # items before lo are < target, and items from hi onward are >= target.
        mid = (lo + hi) // 2
        probes += 1
        if items[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo, probes


def binary_search(items, target):
    position, probes = lower_bound(items, target)
    found = position if position < len(items) and items[position] == target else -1
    return found, probes


for size in [0, 1, 8, 16, 32]:
    items = list(range(size))
    position, probes = lower_bound(items, size)
    assert position == size
    assert binary_search(items, size) == (-1, probes)
    print(f"n={size:2}, absent insertion point={position:2}, probes={probes}")
assert lower_bound([1, 2, 2, 4], 3)[0] == 3
assert binary_search([1, 2, 2, 4], 3)[0] == -1
assert binary_search([1, 2, 2, 4], 2)[0] == 1
assert binary_search([], 1) == (-1, 0)
assert binary_search([1, 2], 2)[0] == 1
print("duplicate case returns first match")
