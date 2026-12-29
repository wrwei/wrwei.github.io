"""A small, fixed-size chained table for UTF-8 string keys."""


class Table:
    def __init__(self, buckets=4):
        if type(buckets) is not int or buckets < 1:
            raise ValueError("positive integer bucket count required")
        # Each chain must be a separate list.
        self.buckets = [[] for _ in range(buckets)]

    def slot(self, key):
        if not isinstance(key, str):
            raise TypeError("string key required")
        return sum(key.encode("utf-8")) % len(self.buckets)

    def put(self, key, value):
        chain = self.buckets[self.slot(key)]
        for i, (stored, _) in enumerate(chain):
            if stored == key:
                chain[i] = (key, value)
                return
        chain.append((key, value))

    def get(self, key):
        for stored, value in self.buckets[self.slot(key)]:
            if stored == key:
                return value
        raise KeyError(key)


table = Table()
for key, value in [("ab", 1), ("ba", 2), ("c", 3), ("ab", 4)]:
    table.put(key, value)
print("chains:", table.buckets)
assert table.get("ab") == 4 and table.get("ba") == 2
assert table.get("c") == 3
assert sum(len(chain) for chain in table.buckets) == 3
try:
    table.get("missing")
except KeyError:
    print("missing key rejected")
else:
    raise AssertionError("expected KeyError")
