---
title: Iterators, generators and the last row
part: 2
minutes: 60
needs: Parsing one observation and reading CSV files with a context manager
lead: The first two observations pass every check. A mistake in the last one should still stop the report. Follow a request for a single record through Skylog and see exactly when the reader can promise success.
goals:
  - Predict when a generator runs, suspends and finishes
  - Catch errors during iteration and release a file after a short preview
  - Detect repeated identifiers and account for the memory that takes
---

## Who asks for the next record? {#pull}

The club wants to preview the first observation in `examples/night.csv` before processing the night. The identifiers in file order are `b`, `a` and `c`. If previewing advances the same reader you later give to the report, the report silently loses 25 minutes. You will get a plausible total of 50.

An **iterable** can supply an iterator through `iter`. An **iterator** is a cursor with a current position. A call to `next` asks for one item and advances that position. At the end it raises `StopIteration`. A `for` loop obtains the iterator once, then keeps asking for items until the iterator signals that it is finished. Other exceptions normally propagate to the caller.

A list can supply a new iterator from the start each time. For an iterator `it`, however, `iter(it) is it`. Giving it another name shares the position. The two callers take turns consuming one sequence.

::: example A preview and a report
Suppose `it = iter(["b", "a", "c"])`. The preview calls `next(it)` and gets `"b"`. The report calls `list(it)` and gets `["a", "c"]`. A second call to `list(it)` gives `[]`. To keep all three, open a fresh reader for the report or arrange for the previewed item to be processed too. Opening a file twice assumes its contents stay unchanged between reads.
```check
preview_cursor = iter(["b", "a", "c"])
holds(next(preview_cursor) == "b")
holds(list(preview_cursor) == ["a", "c"])
holds(list(preview_cursor) == [])
```
:::

::: widget name=stream-preview
Preview two rows. Can you recover all 75 minutes while reading each data row only once? Count how many records you have to keep until the report starts.
:::

## Pause a function at yield {#yield}

A function containing `yield` in its own body is a **generator function**. Calling it constructs a generator iterator. Python evaluates the call arguments immediately, but execution of the function body waits for the first request. At `yield label` the consumer gets the value and the function keeps its locals and place in the loop. The next request resumes immediately after that statement. Reaching the end finishes the iterator.

For an ordinary traversal, `yield from` asks another iterable for its elements in turn. Here a club submits two batches. The second ends with a repeated identifier. Predict whether the first batch is checked before the word `created` appears. See the [Python reference on yield expressions](https://docs.python.org/3.10/reference/expressions.html#yield-expressions).

::: compute Trace two batches through one duplicate check
```python
def audited(labels):
    seen = set()
    for label in labels:
        print("checking", label)
        if label in seen:
            raise ValueError(f"duplicate {label}")
        seen.add(label)
        yield label

def batches():
    yield from ["b", "a"]
    yield from ["c", "b"]

stream = audited(batches())
print("created", iter(stream) is stream)
print("first", next(stream))
try:
    for label in stream:
        print("accepted", label)
except ValueError as error:
    print("rejected", error)
print("remaining", list(stream))
```
```output
created True
checking b
first b
checking a
accepted a
checking c
accepted c
checking b
rejected duplicate b
remaining []
```

The expression inside the first preview print has to finish before the print can run. That explains why `checking b` precedes `first b`. The subsequent loop resumes at the second identifier. The final `b` triggers an exception before it can be yielded. Once that exception has escaped the generator, further requests find it exhausted.
:::

The order of the functions matters. Calling `audited` once around both batches gives them one shared set. Calling it separately for each batch would miss this duplicate. The project checks uniqueness within each input file. For a multi-file import, decide whether identifiers are local to a file or unique across the entire import before choosing where to put the set.

## A file can stay open across a pause {#lifetime}

In `skylog/reader.py`, the `with` block encloses the loop and the yield statement. When the generator suspends inside that block, the file stays open. The CSV reader can therefore continue from the right place. Returning a bare CSV reader from inside a file context would close its source before the caller could read it.

| Event | What the caller knows | File in this reader |
|---|---|---|
| Construct the generator | The arguments were evaluated | Still unopened |
| Receive one item | The header and this prefix passed | Open while suspended |
| Ask again after the final item | Normal exhaustion confirms the whole input passed | Closed |
| A validation error escapes | Earlier items may already have been consumed | Closed on leaving the block |
| Stop a loop early with a live reference | Unread input remains unchecked | May still be open |

A `break` exits the consumer's loop. It does not promise to close a suspended generator. For a preview, [contextlib.closing](https://docs.python.org/3.10/library/contextlib.html#contextlib.closing) calls its `close()` method on exit. This lets the generator unwind the file context without requesting any more records. This pattern requires an object with a close method, which the generator here provides.

## Catch errors where work happens {#validation}

The next lab combines the project's `parse_row` and `observations` functions in one standalone script. The first input matches the supplied night. The second matches `examples/bad.csv`, where `2O` ends in a capital letter. The third adds a record whose identifier becomes `b` after whitespace is stripped. Read the driver at the bottom first. Which operation would fail if the file were still missing?

::: compute Preview, exhaust and reject three versions of the night
```python
import csv
from collections.abc import Iterator
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory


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


night = "id,station,minutes\nb,西湖,25\na,\"Ridge, West\",30\nc,西湖,20\n"
bad = "id,station,minutes\nb,西湖,25\na,\"Ridge, West\",30\nc,西湖,2O\n"
duplicate = night + " b ,Hill,4\n"

with TemporaryDirectory() as folder:
    path = Path(folder) / "night.csv"
    pending = observations(path)
    assert not path.exists()
    path.write_bytes(night.encode("utf-8"))
    with closing(pending) as preview:
        print("preview", next(preview).identifier)
    print("after close", next(pending, None))

    for text in [night, bad, duplicate]:
        path.write_bytes(text.encode("utf-8"))
        accepted = []
        try:
            for item in observations(path):
                accepted.append(item.identifier)
        except LogError as error:
            print(accepted, "failed", error)
        else:
            print(accepted, "complete")
```
```output
preview b
after close None
['b', 'a', 'c'] complete
['b', 'a'] failed line 4: minutes must use digits 0 to 9
['b', 'a', 'c'] failed line 5: duplicate id 'b'
```

The call that creates `pending` succeeds even before the file exists. The first `next` opens it. Were it still absent, that request would raise `FileNotFoundError`. The preview exits after one item and closes its reader. Each full run then uses a fresh generator.

The diagnostic list `accepted` records which values were delivered. It exists to make the timing visible. In the second run, both earlier values reached the loop before the error on line 4. In the third, the entire original night arrived before the duplicate on line 5. When the `try` block completes normally, Python runs the associated `else` block. This loop has no early exit, so that completion means the file has been consumed.
:::

Wrap consumption in the error handler. A handler around the generator call alone misses deferred failures. The reader wraps CSV format and validation errors as `LogError` with `rows.line_num`, the number of physical lines consumed by the CSV reader. A quoted record may span several lines. The project lets file and decoding errors propagate separately. Text decoding can read ahead, so an encoding fault can surface earlier than the request for its apparent row.

## What remains in memory? {#space}

At each yield, `seen` contains exactly the identifiers of the earlier records and the one now being delivered. Start with the empty set. A repeated identifier raises before delivery. A new one is added before the pause. These two cases preserve the rule at every successful yield. The comparison uses the stripped spelling and remains case-sensitive.

For $n$ accepted rows with distinct identifiers, the set contains $n$ entries while suspended after the last yield. With bounded identifier lengths, its storage grows as $O(n)$. With variable lengths, also count the characters retained. Add the current record, input buffers and whatever the consumer saves. The lab's diagnostic list adds another growing collection. A one-pass report can avoid that list, but the reader still has to remember the identifiers. A check limited to recent rows would change which files are accepted.

In Module 4 the consumer will build totals as rows arrive. Keep those totals private until normal exhaustion. If a later record fails, no partial report should reach the club.

## Exercises {#exercises}

:::: exercise Two names, one position {#ex-3-1} ★
Start with `it = iter(["b", "a", "c"])` and `alias = it`. Evaluate `next(alias)`, `list(it)` and `next(alias, None)` in that order.
::: solution
The first call returns `"b"`. The second collects `["a", "c"]` and exhausts the shared iterator. The last call returns the supplied default `None`. The default handles exhaustion only.
```check
cursor = iter(["b", "a", "c"])
alias = cursor
holds(next(alias) == "b" and list(cursor) == ["a", "c"] and next(alias, None) is None)
```
:::
::::

:::: exercise Locate a late duplicate {#ex-3-2} ★★
The header is on line 1. A valid record with identifier `r` spans lines 2 and 3 because its quoted station contains a newline. Line 4 is blank. Line 5 contains ` r ,Hill,7`. How many records are delivered, and what should the diagnostic say?
::: solution
Only the first record is delivered. The blank line contributes to the physical line count but yields no observation. Trimming the second identifier exposes the repetition. The diagnostic is `line 5: duplicate id 'r'`.
```check
import csv
records = csv.reader(["id,station,minutes\n", 'r,"North\n', 'Hill",3\n', "\n", " r ,Hill,7\n"], strict=True)
next(records)
pairs = [(records.line_num, row[0].strip()) for row in records if row]
holds(pairs == [(3, "r"), (5, "r")])
```
:::
::::

:::: exercise One preview, one pass {#ex-3-3} ★★★
Reopening the file is forbidden. The preview must show the first record if present, and the report must count it once. How would you handle an empty body, a cancelled preview and a bad last row?
::: solution
Inside a closing context, request `first = next(stream, None)`. No valid observation is `None`, so the sentinel identifies an empty body. In that case summarise an empty iterable. Otherwise show the first item. On cancellation leave the context without publishing. To continue, pass `itertools.chain((first,), stream)` to the report. This prefixes one saved item to the unread remainder. The original generator still remembers the first identifier. Publish only after the report returns successfully.
```check
import itertools
for original in [[], ["b"], ["b", "a", "c"]]:
    stream = iter(original)
    first = next(stream, None)
    complete = () if first is None else itertools.chain((first,), stream)
    holds(list(complete) == original)
```
:::
::::

## Check yourself {#quiz}

```quiz
? When does this reader attempt to open its file?
- [ ] When the generator function is defined
- [x] When the first item is requested
- [ ] After the first item reaches the caller
> The open operation is in the generator body before the first yield.

? A preview receives one record and closes the generator. What has been established?
- [x] The header and first delivered record passed validation
- [ ] All remaining identifiers are unique
- [ ] The file contains exactly one record
> Closing releases the resource without checking the rest.

? A file has a million distinct identifiers but only two stations. Which structure needs one entry for each record?
- [ ] The three field names in the header
- [ ] The two station totals
- [x] The reader's set of identifiers
> Rejecting a repeat anywhere in the file requires the reader to remember even the earliest identifiers.
```
