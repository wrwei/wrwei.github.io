"""Reproduce the extra trace tables. Run python labs/walkthroughs.py 7, or omit 7 for all.
重现实验轨迹。运行 python labs/walkthroughs.py 7 可查看模块 7，省略编号可查看全部。
"""
from collections import deque
from contextlib import closing
from fractions import Fraction
import json
from pathlib import Path
import sqlite3
import sys
from tempfile import TemporaryDirectory

from m14_capstone import Catalogue, Conflict


def copies(mode):
    original = [["A"]]
    if mode == "alias":
        other = original
    elif mode == "outer":
        other = original.copy()
    else:
        other = [row.copy() for row in original]
    yield "other = …", repr(original), repr(other)
    other[0].append("B")
    yield "other[0].append('B')", repr(original), repr(other)
    other.append(["C"])
    yield "other.append(['C'])", repr(original), repr(other)


def dice(condition):
    # Count ordered pairs with sum 7 among equally likely pairs satisfying a condition.
    favourable = possible = 0
    for a in range(1, 7):
        for b in range(1, 7):
            if condition(a, b):
                possible += 1
                favourable += int(a + b == 7)
        fraction = str(Fraction(favourable, possible)) if possible else "—"
        yield a, favourable, possible, fraction


def search(target):
    values = [1, 2, 2, 4]
    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2
        before = f"[{lo}, {hi})"
        if values[mid] < target:
            lo = mid + 1
        else:
            hi = mid
        yield before, mid, values[mid], f"[{lo}, {hi})"
    answer = lo if lo < len(values) and values[lo] == target else -1
    yield f"[{lo}, {hi})", "—", values[lo] if lo < len(values) else "—", f"return {answer}"


def chains(size):
    buckets = [[] for _ in range(size)]
    for key, value in [("ab", 1), ("ba", 2), ("c", 3), ("ab", 4)]:
        index = sum(key.encode("utf-8")) % size
        chain = buckets[index]
        for i, (stored, _) in enumerate(chain):
            if stored == key:
                chain[i] = (key, value)
                break
        else:
            chain.append((key, value))
        yield f"{key} ← {value}", index, " · ".join(f"{k}={v}" for k, v in chain)


def breadth(neighbours, goal):
    graph = {"A": neighbours, "B": "AD", "C": "AD", "D": "BC", "E": ""}
    paths = {"A": "A"}
    queue = deque("A")
    while queue:
        node = queue.popleft()
        if node != goal:
            for v in graph[node]:
                if v not in paths:
                    paths[v] = paths[node] + " → " + v
                    queue.append(v)
        yield node, " ".join(queue) or "∅", paths[node]
        if node == goal:
            return
    yield "—", "∅", "None"


def change(coins):
    best = [[]]
    for amount in range(1, 7):
        candidates = [[c] + best[amount - c] for c in coins
                      if c <= amount and best[amount - c] is not None]
        best.append(min(candidates, key=len, default=None))
        remainder, greedy = amount, []
        for coin in sorted(coins, reverse=True):
            count, remainder = divmod(remainder, coin)
            greedy += [coin] * count
        yield amount, greedy if remainder == 0 else "—", best[amount]


def counter(schedule):
    # Two workers each read once and then write their private value plus one.
    value = 0
    saved = {}
    for worker in schedule:
        if worker in saved:
            value = saved[worker] + 1
            op = f"{worker} → x"
        else:
            saved[worker] = value
            op = f"x → {worker}"
        yield op, saved.get("A", "—"), saved.get("B", "—"), value


def frame(chunks):
    # The four-byte header has already announced FOUR payload bytes.
    pending = b""
    for part in chunks:
        pending += part
        yield repr(part), repr(pending), 4 - len(pending)
        if not part:
            return


def checkout(requests):
    with closing(sqlite3.connect(":memory:")) as db:
        db.executescript("""
          CREATE TABLE books (copies INTEGER NOT NULL CHECK(copies >= 0));
          INSERT INTO books VALUES(2);
          CREATE TABLE loans (request_id TEXT PRIMARY KEY);
        """)
        for request in requests:
            try:
                with db:
                    if db.execute("UPDATE books SET copies=copies-1 WHERE copies>0").rowcount == 0:
                        raise ValueError
                    db.execute("INSERT INTO loans VALUES(?)", (request,))
                result = "COMMIT"
            except sqlite3.IntegrityError:
                result = "ROLLBACK"
            except ValueError:
                result = "0 rows"
            yield request, result, db.execute("SELECT copies FROM books").fetchone()[0], db.execute("SELECT count(*) FROM loans").fetchone()[0]


def parity(text):
    state = count = 0
    yield "ε", state, count
    for i, digit in enumerate(text):
        if digit == "1":
            state = 1 - state
            count += 1
        yield text[:i + 1], state, count


def retry(requests):
    # Exercise the same application layer as the capstone without opening a socket.
    with TemporaryDirectory() as directory:
        catalogue = Catalogue(Path(directory) / "catalogue.sqlite")
        for request, member in requests:
            try:
                status, _ = catalogue.borrow(request, 1, member)
            except Conflict:
                status = 409
            yield f"{request} / {member}", status, catalogue.search("Dune")[0]["copies"]


def cases():
    return {
        3: [copies(mode) for mode in ("alias", "outer", "rows")],
        4: [dice(lambda a, b: True), dice(lambda a, b: a == 1), dice(lambda a, b: a == 1 or b == 1)],
        5: [search(n) for n in (2, 3, 5)],
        6: [chains(n) for n in (4, 5, 1)],
        7: [breadth("BC", "D"), breadth("CB", "D"), breadth("BC", "E")],
        8: [change(coins) for coins in ([1, 3, 4], [2, 4], [3, 4])],
        10: [counter(s) for s in ("ABAB", "AABB", "ABBA")],
        11: [frame(parts) for parts in ([b"Du", b"ne"], [b"D", b"un", b"e"], [b"Du", b""])],
        12: [checkout(ids) for ids in ("AAB", "ABC", "AAA")],
        13: [parity(word) for word in ("1010", "1011", "")],
        14: [retry([("A", "Li"), second]) for second in (("A", "Li"), ("B", "Li"), ("A", "Wu"))],
    }


if __name__ == "__main__":
    examples = cases()
    requested = [int(sys.argv[1])] if len(sys.argv) > 1 else list(examples)
    print(json.dumps({n: [list(seq) for seq in examples[n]] for n in requested},
                     ensure_ascii=False, indent=2))
