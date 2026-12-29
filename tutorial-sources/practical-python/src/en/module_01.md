---
title: Turn a row of text into an observation
part: 1
minutes: 60
needs: Computer Science Fundamentals Module 3, Python 3.10 or later
lead: A night observer typed the letter O in place of zero. Decide what one valid observation looks like, and tell the caller exactly why a row fails.
goals:
  - Unpack three fields and preserve the original input
  - Define a data class and explain what its annotations guarantee
  - Validate the spelling and range of a duration before returning a record
---

## What entered the log? {#record}

A club collects sky observations. The station 西湖 reports 25 minutes. A second station called “Ridge, West” reports 30. The last entry from 西湖 looks like 20, so someone writes down a total of 75. Look closer at the last field in `["c", "西湖", "2O"]`. The second character is a capital O. Should a program silently decide what the observer meant?

Our program, Skylog, rejects that entry. Its first function takes the fields of **one** record. Assume a reader has already separated them, even if a station name contains a comma. [Module 2](module_02_EN.html) builds that reader. For now we can test all the rules with lists, without opening a file.

If loops or functions are unfamiliar, start with [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html). Run the example with Python 3.10 or later. It uses only the standard library.

## Unpack by position, then use names {#unpack}

In `identifier, station, raw = fields`, Python takes one item for each name, from left to right. Three names require exactly three items. A fourth field could mean that someone forgot to quote a comma. Keeping just the first three would hide the problem. Checking `len(fields) != 3` first lets us report the same clear error for missing and extra fields.

For a valid shape, replace the right side with `(field.strip() for field in fields)`. This generator expression supplies one stripped string at a time as the assignment requests it. The call `strip()` removes surrounding whitespace and leaves internal spaces alone. The names receive the cleaned values. The original list still holds the original strings.

Both the identifier and the station are required. In a condition, an empty string counts as false. A station of three spaces therefore becomes `""` after trimming, and `if not identifier or not station` rejects the row even when the identifier is present.

| Field | Supplied | After stripping | Stored |
| --- | --- | --- | --- |
| Identifier | `" b "` | `"b"` | `"b"` |
| Station | `" 西湖 "` | `"西湖"` | `"西湖"` |
| Minutes | `" 0025 "` | `"0025"` | `25` |

An identifier is a label. If we converted `"007"` to an integer, we would lose its distinction from `"7"`. We also preserve case. A duration is a quantity, so we want arithmetic to work. For example, `"25" + "5"` gives `"255"`, while `25 + 5` gives `30`.

## What does the type promise? {#model}

The signature `parse_row(fields: list[str]) -> Observation` tells a reader that the argument should be a list of strings and a successful call returns one observation. These [type annotations](https://docs.python.org/3/library/typing.html) guide people and tools. Python does not inspect each list element on entry. Our contract assumes the strings a CSV reader supplies.

The [data class](https://docs.python.org/3/library/dataclasses.html) decorator `@dataclass(frozen=True)` uses the annotated fields to generate an initialiser, a readable representation and equality by field values for instances of the same class. The frozen setting blocks ordinary field reassignment. Here all three fields have immutable values. In general, freezing a record does not freeze a list stored inside it.

A caller can still construct `Observation("x", "Hill", 0)` directly. The last argument is an integer and violates the duration rule. Make `parse_row` the entry point for incoming text so the program checks the rule before constructing a record.

## Check spelling before conversion {#digits}

We accept decimal digits from `0` through `9` only, allowing leading zeros. Python can convert `"+1"`, `"1_0"` and `"２"` to integers. Each spelling violates our format. The [string tests](https://docs.python.org/3/library/stdtypes.html#str.isdecimal) complement one another.

| Text | `isascii()` | `isdecimal()` | Decision |
| --- | --- | --- | --- |
| `""` | `True` | `False` | Missing digits |
| `"２"` | `False` | `True` | Full-width digit |
| `"2O"` | `True` | `False` | Contains a letter |
| `"000"` | `True` | `True` | Outside the range |
| `"01440"` | `True` | `True` | Accept 1440 |

Next check the value. Our limit is one day, or 24 × 60 = 1440 minutes, **per observation**. The expression `raw.lstrip("0") or "0"` discards leading zeros and keeps one zero if the string consisted entirely of zeros. After this step any string longer than four digits represents at least 10000. It cannot fit. The `or` in the range test short-circuits, so a long significant part never reaches `int`. Four digits still need the comparison because 1441 also has four digits. This bounds the conversion, while the program still has to read and examine the text.

::: widget name=duration
Try a full-width digit under all three policies. Then try a sign, an underscore and a value above 1440. The first two policies check the length after dropping extra leading zeros. The third attempts conversion immediately. All three check the range after a successful conversion.
:::

## Make a rejection visible {#parse}

`LogError` is our own kind of `ValueError`. The statement `raise` interrupts the current call. Inside a `try` block, a successful call continues to the next statement, while a rejection transfers control to the matching `except LogError` handler. The test loop catches each rejection separately to let us inspect all the examples. A report for a whole file will need a different policy.

::: compute Follow both paths through the parser
```python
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


fields = [" b ", " 西湖 ", " 0025 "]
item = parse_row(fields)
print(item)
print(item.minutes + 5, fields)

for sample in [
    ["a", "Ridge, West", "30"],
    ["c", "西湖", "2O"],
    ["d", "Hill"],
    [" ", "Hill", "0"],
    ["e", "Hill", "２"],
    ["f", "Hill", "0000"],
    ["g", "Hill", "01440"],
    ["h", "Hill", "1441"],
]:
    try:
        print(parse_row(sample))
    except LogError as error:
        print("rejected:", error)

assert item == Observation("b", "西湖", 25)
assert fields == [" b ", " 西湖 ", " 0025 "]
assert parse_row(["i", "Hill", "0" * 5000 + "1"]).minutes == 1
```
```output
Observation(identifier='b', station='西湖', minutes=25)
30 [' b ', ' 西湖 ', ' 0025 ']
Observation(identifier='a', station='Ridge, West', minutes=30)
rejected: minutes must use digits 0 to 9
rejected: expected three fields
rejected: id and station must be non-empty
rejected: minutes must use digits 0 to 9
rejected: minutes must be between 1 and 1440
Observation(identifier='g', station='Hill', minutes=1440)
rejected: minutes must be between 1 and 1440
```
The first line shows the generated representation. The expression `item.minutes` reads the named field, so later calculations need no column numbers. The next line checks the arithmetic and shows that the input is intact. The assertions compare complete records, check the source list and exercise an unusually long prefix of zeros. Run with assertions enabled. The parser uses explicit exceptions for its rules because Python can disable assertions.
:::

The case with a blank identifier and a zero duration fails the **identifier and station** check first. This is a deliberate choice. The caller receives one explanation for this row. Detecting two records with the same identifier, in contrast, takes information about more than one row.

## Exercises {#exercises}

:::: exercise Follow a label through the parser {#ex-1-1} ★
Predict the three stored values for `[" 007 ", " North Hill ", "0009"]`. How many spaces remain between the two words?
::: solution
The result is `Observation("007", "North Hill", 9)`. The label keeps its zeros, the one internal space survives, and the duration becomes an integer.
```check
labels = [" 007 ", " North Hill ", "0009"]
ident, place, duration = (v.strip() for v in labels)
holds((ident, place, int(duration)) == ("007", "North Hill", 9))
```
:::
::::

:::: exercise Catch two incomplete tests {#ex-1-2} ★★
One developer checks just `isdecimal()` before conversion and range checking. Another checks only that conversion succeeds and the value is in range. Give one input that fools both and one that fools only the second.
::: solution
The full-width digit `"２"` is decimal and converts to 2. Both accept it. The signed spelling `"+1"` converts to 1 but fails the decimal test. Only the second accepts it. Both values fit, so range checking cannot repair the missing spelling rule.
```check
holds("２".isdecimal() and not "２".isascii() and int("２") == 2)
holds(not "+1".isdecimal() and int("+1") == 1)
```
:::
::::

:::: exercise Defend the boundary {#ex-1-3} ★★★
A proposed shortcut rejects every input with more than four characters and accepts every non-empty string of up to four ASCII digits. Give one false rejection and two false acceptances on opposite sides of the valid range.
::: solution
`"01440"` has five characters but denotes the permitted maximum. `"0"` is below the minimum and `"1441"` is above the maximum, yet both pass the shortcut. Check spelling, remove redundant zeros, then apply both value bounds.
```check
short = lambda v: len(v) <= 4 and v.isascii() and v.isdecimal()
holds(not short("01440") and int("01440") == 1440)
holds(short("0") and short("1441") and int("0") < 1 <= 1440 < int("1441"))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What preserves the spaces in the caller’s original list?
- [ ] Freezing the result also freezes the input list.
- [x] The parser binds cleaned strings to local names.
- [ ] Unpacking removes the spaces and restores them on return.
> No step assigns a new string to a slot of the input list.

? A station sends a duration of 1441 minutes. What rejects it?
- [ ] The integer annotation
- [ ] The four-digit length test
- [x] The upper bound comparison
> The spelling and length are acceptable, but a day has only 1440 minutes.

? Why test the number of fields before unpacking?
- [x] To give the caller a specific error for an unexpected field count
- [ ] To make Python trim each field automatically
- [ ] To tell a numeric identifier from a duration
> The assignment requires exactly three values. Checking first lets the parser raise its own error.
```
