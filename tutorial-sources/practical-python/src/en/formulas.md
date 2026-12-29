---
title: Python quick reference
lead: Trace one value across the program. Each row shows the operation, the result and a boundary worth testing.
---

## From bytes to fields {#read}

| Operation | Result | Check |
| --- | --- | --- |
| `path.open(encoding="utf-8", newline="")` | A text stream for the CSV reader | Use a `with` block to close the file. |
| `csv.reader(source, strict=True)` | An iterator yielding lists of strings | A quoted comma belongs to the field. Check the field count separately. |
| `next(rows, None)` | Next row, or `None` at exhaustion | A blank line yields `[]`. The first record must be the header. |
| `rows.line_num` | Number of source lines consumed | After a successful read this is the record’s last line in our file. |
| `field.strip()` | Text without surrounding whitespace | Preserve zeros in identifiers and spaces inside station names. |

For a duration, require `raw.isascii() and raw.isdecimal()` after stripping. Set `digits = raw.lstrip("0") or "0"`. Reject more than four remaining digits before converting. Then require `1 <= int(digits) <= 1440`. Compare [the spelling tests](module_01_EN.html#digits) with [the header check](module_02_EN.html#header).

## From records to totals {#stream}

| Expression | When it works | What it keeps |
| --- | --- | --- |
| `[r.minutes for r in items]` | Reads the iterable now | A list with one value per observation |
| `{r.station for r in items}` | Reads the iterable now | A set of distinct station names |
| `(r.minutes for r in items)` | Gets an iterator now, requests elements on demand | A generator with its current position |
| `sum(r.minutes for r in items)` | Consumes the remaining records now | One total on success |

Each expression assumes a fresh source. If `items` is an iterator, the first complete traversal leaves the next one empty. Try the [preview experiment](module_03_EN.html#pull).

Let $n$ count the observations and $k$ the stations. At each step update `counts[name] += 1` and `minutes[name] += item.minutes` using two counters. After a successful pass, the counts sum to $n$ and the station totals sum to the overall minutes. The reader keeps $n$ distinct identifiers by the last yield when $n>0$. The two counters each have $k$ entries. Sorting just the keys takes $O(k\log(k+1))$ comparisons for $k>0$.

For the sample, the running pairs (count, minutes) for 西湖 are $(1,25)$ and $(2,45)$. The other station contributes $(1,30)$. The combined result is $(3,75)$. If the station rows are swapped, both sums can still agree. [Check every row by name](module_04_EN.html#pairing).

## From a command to evidence {#test}

Run these commands from the extracted [project](skylog.zip) directory with Python 3.10 or later. Use a fresh filename for `trial.json`.

| Command | What to inspect |
| --- | --- |
| `python -m skylog --help` | Usage and options, status 0 |
| `python -m skylog examples/night.csv` | A JSON document on standard output, status 0 |
| `python -m skylog examples/night.csv --output trial.json` | New file contents, empty standard output, status 0 |
| `python -m skylog examples/bad.csv --output trial.json` | Diagnostic on standard error, empty standard output, same file bytes as before, status 2 |
| `python -m unittest discover -s tests -v` | Names of the tests that ran and their results |

Follow [the package entry point](module_05_EN.html#package), [the comparison rules](module_06_EN.html#oracle) and [the file replacement](module_07_EN.html#stage). A report can pass a JSON comparison after reformatting. For the preservation test compare `path.read_bytes()` before and after the failure.
