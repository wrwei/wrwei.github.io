---
title: Read a CSV file and locate a bad record
part: 1
minutes: 65
needs: Module 1 and a working Python 3.10 or later interpreter
lead: A station name contains a comma. Another name occupies two physical lines. Read both correctly, and give the person repairing the file a useful line number.
goals:
  - Open a path as UTF-8 text and explain when the file closes
  - Predict the fields and physical line count produced by a CSV reader
  - Distinguish header, CSV syntax, field and file errors
---

## Count fields before counting minutes {#records}

[Module 1](module_01_EN.html) assumed a list of strings for each observation. The club sends `examples/night.csv` in CSV (comma-separated values) format. The first record, called the header, names the columns.

```text
id,station,minutes
b,西湖,25
a,"Ridge, West",30
c,西湖,20
```

Read the third physical line aloud. It has three commas but only **three fields**. Calling `split(",")` would produce four fragments and leave quotation marks attached. Under the CSV conventions used here, the first comma starts the station field, the comma inside quotes belongs to the station name, and the last comma starts the duration. The reader returns `["a", "Ridge, West", "30"]`.

Quotes also let a field contain a newline. Two quote marks inside a quoted field represent one literal quote. For example, `x,"Hill ""A""",7` describes a station called `Hill "A"`. Removing quotation marks before parsing would lose information. Let the [CSV reader](https://docs.python.org/3/library/csv.html#csv.reader) identify the boundaries, then let the row parser strip surrounding whitespace.

## From a path to an open file {#open}

A [`Path`](https://docs.python.org/3/library/pathlib.html#pathlib.Path.open) describes a location. The expression `Path(folder) / "night.csv"` joins a directory and a file name using the platform’s path rules. It does not create a file. A relative path is interpreted against the process’s current working directory when opened. Check `Path.cwd()` if a file exists but the program cannot find it.

Our example creates its own folder with `TemporaryDirectory()`. It encodes known text as UTF-8 and writes those bytes so that each test starts with exactly the intended contents. The next write replaces the previous **test** file. Do this only inside the temporary folder. Leaving the outer `with` block removes that folder and its contents.

Inside the reader, `path.open(encoding="utf-8", newline="")` opens a text file for reading. The encoding tells Python how to decode the bytes, including 西湖. The newline setting keeps the line endings available to the CSV parser, which handles its own newline rules. In particular a line ending inside quotes can belong to a field. The file acts as a **context manager**. The name after `as` gives us the open file inside the block. Leaving the inner `with` closes it, including when an exception leaves the block.

## Check the header before skipping blanks {#header}

The first call to `next(rows, None)` requests one **logical record**. If none exists it returns the supplied default `None`. Compare the result directly with `["id", "station", "minutes"]`. Order, case and spaces matter. A quoted column name that decodes to the same string is fine. We check parsed fields, so `id, station,minutes` fails because the second name begins with a space.

| File contents | First result | Outcome |
| --- | --- | --- |
| Zero bytes | `None` | Missing header |
| A blank line before the header | `[]` | First record is wrong |
| Header followed by end of file | Three expected names | Valid, no observations |
| Header followed by a blank line | Three expected names | Skip the blank record |
| Header followed by `,,` | Three expected names | Three empty strings reach the field checks |

The condition `if not fields` skips a list with no elements. The list `["", "", ""]` has three elements, even though each string is empty. A line containing just spaces also produces a field. Skipping either record would silently discard malformed data. Blank physical lines **inside** a quoted field are part of that field.

## Trace a file that spans lines {#lines}

The [reader’s line counter](https://docs.python.org/3/library/csv.html#csv.csvreader.line_num) counts lines consumed from the source. With a text file, `rows.line_num` after a successful read identifies the last physical line of that record. It includes the header and any skipped blank lines. A counter incremented once per accepted observation cannot supply this location.

This diagnostic version keeps a list of pairs, each containing a line number and the original fields. In `list[tuple[int, list[str]]]` the outer list holds successive records. Each tuple has two positions. Use the first for the location and the second for the strings. The helper inspects file structure only. It deliberately shows malformed field values so you can decide what `parse_row` will do.

::: compute Inspect three file contents and diagnose three failures
```python
import csv
from pathlib import Path
from tempfile import TemporaryDirectory


class LogError(ValueError):
    """A problem with a log's format or contents."""


def inspect_log(path: Path) -> list[tuple[int, list[str]]]:
    records = []
    with path.open(encoding="utf-8", newline="") as source:
        rows = csv.reader(source, strict=True)
        try:
            if next(rows, None) != ["id", "station", "minutes"]:
                raise LogError("expected the header id,station,minutes")
            for fields in rows:
                if not fields:
                    continue
                records.append((rows.line_num, fields))
        except (csv.Error, LogError) as error:
            raise LogError(f"line {rows.line_num}: {error}") from error
    return records


header = "id,station,minutes\n"
night = header + 'b,西湖,25\na,"Ridge, West",30\nc,西湖,20\n'
extra = header + '\na,"Ridge,\nWest",30\n,,\n'

with TemporaryDirectory() as folder:
    path = Path(folder) / "night.csv"
    for sample in [night, extra, header]:
        path.write_bytes(sample.encode("utf-8"))
        print(inspect_log(path))

    for sample in ["", "id, station,minutes\n", header + 'a,"Hill,25\n']:
        path.write_bytes(sample.encode("utf-8"))
        try:
            inspect_log(path)
        except LogError as error:
            location = str(error).split(":", 1)[0]
            print(location, type(error.__cause__).__name__)
        else:
            raise AssertionError("expected rejection")
```
```output
[(2, ['b', '西湖', '25']), (3, ['a', 'Ridge, West', '30']), (4, ['c', '西湖', '20'])]
[(4, ['a', 'Ridge,\nWest', '30']), (5, ['', '', ''])]
[]
line 0 LogError
line 1 LogError
line 2 Error
```
The successful reads show the club file, a file with a multiline name and empty fields, then a header alone. The three failures show the number of lines consumed and the original exception type. In the final line, `Error` is the short class name of `csv.Error`. The script prints these stable facts because a library’s diagnostic wording can vary.
:::

Reconstruct the second result. Line 1 contains the header. Line 2 is blank. The quote opened on line 3 closes on line 4, so the first returned pair starts with `4`. The printed `\n` in the station name represents an actual newline. Line 5 supplies the three empty fields. Passing those fields to the row parser would fail the non-empty label test.

## How many records fit in five lines? {#csv-lines}

The diagram starts with the second sample above. Follow the lines on the left to see which ones the reader consumes together. Count every record that `csv.reader` yields, including the header and each `[]`. The pair count includes only records kept by `inspect_log`. A dash means the function raised an exception and returned no list.

::: widget name=csv-lines
Which count will change if you move the blank line inside the quoted name? Make a prediction, then set the number of blank lines after the header to zero and choose **Blank line inside**. Now try **Missing closing quote**. Does the final line still form its own record?
:::

Moving the blank line keeps the file at five physical lines and the result at two pairs. The reader yields three records instead of four because the station now contains two consecutive newlines. Without a closing quote, the reader consumes the final line while still looking for the end of the station field.

## Decide which layer can explain the failure {#errors}

The option `strict=True` asks the reader to raise `csv.Error` for malformed CSV that it detects. Here an opening quote has no closing quote before end of file. Strict parsing still accepts a different number of columns, and it has no knowledge of station names or durations. The [CSV field size limit](https://docs.python.org/3/library/csv.html#csv.field_size_limit) applies before the row parser runs. Even a valid number with enough leading zeros can exceed that limit.

In the last row of `examples/bad.csv` the duration is `2O`. That is legal CSV, so the inspector would return the row at line 4. Only the duration check in `parse_row` can explain this particular error. In the full reader that call belongs inside the same `try` block, after the blank-line check.

The handler catches a CSV error or a `LogError` and raises a new error with the line count. Writing `raise ... from error` preserves the original exception as `__cause__`. This lets us see both the location and what went wrong. On an empty file the count is zero because no line was read. On malformed input the count tells you how far the reader got. The opening mistake may be earlier.

A missing file can raise `FileNotFoundError`, a kind of `OSError`. Invalid UTF-8 can raise `UnicodeDecodeError`, a kind of `UnicodeError`. This helper lets both reach the caller. A path error needs a path, and decoding may read ahead. Attaching the CSV counter to either could mislead the person repairing the input.

[Module 3](module_03_EN.html) will process observations as they arrive and check identifiers across records. This inspector holds the entire result in memory so we can examine it after the file closes.

## Exercises {#exercises}

:::: exercise Count what the reader returns {#ex-2-1} ★
After a valid header, compare a blank line, `""` on a line of its own, and `,,`. How many fields does each supply? Which does the loop skip?
::: solution
They supply zero, one and three fields. Only the first gives an empty list. The second gives one empty string and fails the field count check. The third has enough fields but fails the label check.
```check
import csv
parsed = list(csv.reader(["\n", '""\n', ",,\n"], strict=True))
holds(parsed == [[], [""], ["", "", ""]])
holds([v for v in parsed if v] == [[""], ["", "", ""]])
```
:::
::::

:::: exercise Locate the second observation {#ex-2-2} ★★
A header occupies line 1. The next record is `a,Peak,7`. A blank line follows. The final record starts with `b,"East` and continues on the next line with `Bank",2O`. What location should accompany the duration error? Where does that record begin?
::: solution
The first observation ends on line 2. The blank line counts as line 3. The second observation starts on line 4 and closes on line 5, so attach line 5 to the error. The letter O is invalid in the minutes field even though the quoted station spans two lines legally.
```check
import csv
parts = ["id,station,minutes\n", "a,Peak,7\n", "\n", 'b,"East\n', 'Bank",2O\n']
reader = csv.reader(parts, strict=True)
hits = [(reader.line_num, row) for row in reader if row]
holds(hits[-1] == (5, ["b", "East\nBank", "2O"]))
holds(not hits[-1][1][-1].isdecimal())
```
:::
::::

:::: exercise Repair the order of operations {#ex-2-3} ★★★
A teammate strips each physical line before sending it to the reader, then skips empty records before checking the header. Describe two inputs on which this changes the result. Give a corrected order.
::: solution
With a leading blank line, skipping first accepts a header that should have failed. Inside a quoted field spread across lines, stripping removes the newline and can join two words. Pass the file directly to the reader, check the first record exactly, skip later empty lists, then clean the fields of each remaining record.
```check
import csv
lines = ["\n", "id,station,minutes\n", 'x,"North\n', 'Hill",8\n']
actual = list(csv.reader(lines, strict=True))
changed = [row for row in csv.reader([v.strip() for v in lines], strict=True) if row]
holds(actual[0] == [] and changed[0] == ["id", "station", "minutes"])
holds(actual[-1][1] == "North\nHill" and changed[-1][1] == "NorthHill")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why open the text file with `newline=""`?
- [ ] To skip every empty line
- [ ] To force one record per physical line
- [x] To let the CSV reader handle line endings
> A newline can occur inside a quoted field.

? Which input passes the header rule and yields no observations?
- [x] A file containing only the exact header
- [ ] A zero-byte file
- [ ] A blank line followed by the header
> The header must come first. No data record is required after it.

? A row contains four ordinary fields with valid quoting. Which check rejects it?
- [ ] UTF-8 decoding
- [x] The number of fields in the row parser
- [ ] Strict CSV syntax alone
> CSV syntax permits a varying field count. Our observation format requires three.
```
