---
title: Count once and sort by station
part: 2
minutes: 60
needs: Valid observations and one-pass iterators from Module 3
lead: Three records describe two stations. A plausible report gives the right grand total but assigns each station the other station’s minutes. Build a summary that survives changes in input order, then test the rows as well as the totals.
goals:
  - Choose between a list comprehension, a dictionary comprehension and a generator expression
  - Accumulate counts and minutes in one traversal of an iterable
  - Test ordering, missing keys and the limits of strict pairing
---

## What is being counted? {#group}

The club asks two questions about each station. How many observations were made there? How much observing time did they record? In `examples/night.csv`, two identifiers share the station `西湖`. They must contribute separately. The comma in `Ridge, West` is part of the station name. The CSV reader has already handled the quotes.

| Identifier | Station | Minutes | Running count at that station | Running minutes there |
|---|---|---:|---:|---:|
| b | 西湖 | 25 | 1 | 25 |
| a | Ridge, West | 30 | 1 | 30 |
| c | 西湖 | 20 | 2 | 45 |

Choose the station name as the **grouping key**. An identifier distinguishes individual records. Using it as the grouping key would produce three rows. Grouping by station gives two. The project's parser strips surrounding whitespace and keeps the remaining spelling, including case. Changing the spelling rules here would silently merge or split groups.

::: example Check a report by hand
In report order, `Ridge, West` has 1 observation lasting 30 minutes and `西湖` has 2 observations totalling 45 minutes. Their sums give 3 observations and 75 minutes. If someone swapped the station totals, both sums would still pass. Check at least one quantity attached to a particular name as well.
```check
same(1+2, 3)
same(25+20, 45)
same(30+45, 75)
```
:::

## Choose how much to keep {#comprehensions}

A **comprehension** describes how to produce a result from an iterable. Read it by finding the loop, then the optional filter, then the expression that produces one result.

- `[item.minutes for item in night if item.station == "西湖"]` builds a list containing 25 and 20. Use a list when the caller needs to index or revisit individual values.
- `sum(item.minutes for item in night if item.station == "西湖")` feeds values to a running sum. The generator expression avoids building that list. Its leftmost iterable is evaluated when the expression is created. The elements are processed on demand.
- `{item.station: item.minutes for item in night}` keeps one value per key. Each later visit to the same key overwrites the earlier value. Here the final value for `西湖` is 20.

A single filtered sum is convenient for one known station. Repeating it for every station revisits the data. If `night` is a generator, the first complete traversal exhausts it. With a list of $n$ records and $k$ stations, the repeated scans cost $O(nk)$ comparisons. Give each station an entry and update it as the records arrive. See [Python’s comprehension syntax](https://docs.python.org/3.10/reference/expressions.html#displays-for-lists-sets-and-dictionaries).

## Accumulate two quantities together {#counter}

An ordinary dictionary `d` raises `KeyError` on a missing lookup by brackets. The method `d.get(name, 0)` supplies a default without inserting the missing key. To store a running total, assign the new value back. For a dictionary called `totals`, that gives `totals[name] = totals.get(name, 0) + amount`.

A [Counter](https://docs.python.org/3.10/library/collections.html#collections.Counter) is a dictionary subclass for counts. For a new station, `counts[name]` reads as zero. The update `counts[name] += 1` writes back the incremented result. Use a second counter with `minutes[name] += item.minutes`. Reading a missing key with `counts.get(name)` still gives the dictionary default `None`. The zero behaviour belongs to bracket lookup.

After any prefix of the input, the keys in the two counters agree. For every key, the first counter contains the number of records with that key in the prefix. The second contains their total minutes. This is the loop's **invariant**. It holds for an empty prefix because both counters start empty. One more observation changes exactly one station in each counter, preserving both descriptions. At normal exhaustion, summing each counter's values gives the corresponding total for the whole night.

## Make the output order a decision {#order}

Dictionaries preserve [insertion order](https://docs.python.org/3.10/library/stdtypes.html#mapping-types-dict). A different first encounter with a station can therefore change the order of a loop over keys. Skylog chooses `sorted(counts)`, which gives a new list of station names in ascending order. Python compares strings lexicographically by Unicode code point. In this example `R` precedes `西`. This convention is independent of input order. It makes no promise about how a local dictionary would alphabetise the names.

The list comprehension in `skylog/report.py` constructs a fresh dictionary for each sorted name. Both the count and the minutes come from lookups with that same key. The two calls to `values()` in the totals sum the counters independently. No association between their iteration positions is needed.

::: compute Give the project function all six orders
```python
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass
from itertools import permutations


@dataclass(frozen=True)
class Observation:
    identifier: str
    station: str
    minutes: int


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


night = [
    Observation("b", "西湖", 25),
    Observation("a", "Ridge, West", 30),
    Observation("c", "西湖", 20),
]
expected = {
  "observations": 3,
  "minutes": 75,
  "stations": [
    {
      "station": "Ridge, West",
      "observations": 1,
      "minutes": 30
    },
    {
      "station": "西湖",
      "observations": 2,
      "minutes": 45
    }
  ]
}

checked = 0
for order in permutations(night):
    stream = iter(order)
    result = summarise(stream)
    assert result == expected
    assert next(stream, None) is None
    checked += 1

print("orders", checked)
print("totals", result["observations"], result["minutes"])
for row in result["stations"]:
    print(row["station"], row["observations"], row["minutes"])
print("empty", summarise(iter(())))
```
```output
orders 6
totals 3 75
Ridge, West 1 30
西湖 2 45
empty {'observations': 0, 'minutes': 0, 'stations': []}
```

The test uses the three already parsed observations. The expected report is written out independently, following `examples/expected.json`. Each of the $3! = 6$ orders gets its own iterator. Passing a one-shot iterator makes a second scan fail to recover the input. Two orders begin with the English station name and four with the Chinese station name. Dictionary equality checks each field by key, and list equality checks the order of station rows too.

With a header and no observations, the counters are empty. Both sums are zero and the list comprehension produces an empty list. A missing header is rejected earlier by the reader.
:::

For bounded key lengths and ordinary dictionary performance, the updates take $O(n)$ expected time, followed by $O(k \log k)$ comparisons to sort the station names in the worst case. The two counters, sorted keys and returned station rows occupy $O(k)$ entries. The reader in Module 3 also retains identifiers. Counting only the reporting function's memory would miss that cost.

## Match station names to their totals {#pairing}

Consider two steps that look harmless together. Sort the keys to get the desired display order. Then pair them with the dictionary's values in their original order. The lists are equally long. What happens to the two station totals?

::: widget name=station-order
Read the records one at a time in order `b → a → c`. Follow each arrow from a station in insertion order to the report row that receives its minutes. At which step does `zip` first attach a value to a different name? Keep all three records and set the minutes for `a` to 45. Why do the numbers now agree even though the names still mismatch? Try `a → b → c` and compare the arrows.
:::

::: compute Compare a wrong total with a wrong pairing
```python
rows = [("西湖", 25), ("Ridge, West", 30), ("西湖", 20)]
last = {station: amount for station, amount in rows}
print("last", last["西湖"])
totals = {}
for station, amount in rows:
    totals[station] = totals.get(station, 0) + amount
print("sum", totals["西湖"])

names = sorted(totals)
wrong = dict(zip(names, totals.values(), strict=True))
print("mispaired", wrong)
print("matched", {name: totals[name] for name in names})

pairs = zip(names, [30], strict=True)
print("first pair", next(pairs))
try:
    next(pairs)
except ValueError:
    print("length mismatch")
```
```output
last 20
sum 45
mispaired {'Ridge, West': 45, '西湖': 30}
matched {'Ridge, West': 30, '西湖': 45}
first pair ('Ridge, West', 30)
length mismatch
```

The first dictionary comprehension loses 25 minutes through replacement. The accumulator fixes that. The second error keeps all 75 minutes but gives 45 to the station that recorded 30. The names have changed order while the values have stayed in insertion order. Use a lookup by name, or sort complete pairs from `totals.items()`.

By default, `zip` stops at the shortest input. In Python 3.10 and later, `zip(..., strict=True)` signals a length mismatch during iteration. The final example delivers the first pair successfully before discovering that the second value is absent. Equal lengths say nothing about whether two positions refer to the same station. See the [built-in function reference](https://docs.python.org/3.10/library/functions.html#zip).
:::

The report now consists of plain dictionaries, lists, strings and integers. Module 5 will connect the reader to this function and turn the result into JSON. A parsing exception during the traversal prevents the function from returning a report.

## Exercises {#exercises}

:::: exercise Add an observation {#ex-4-1} ★
Append `d,"Ridge, West",15` to the valid night. Give the two counts, station minutes and both grand totals. Does a tie in minutes change the station order?
::: solution
Both stations now have two records. The first has $30+15=45$ minutes, the other $25+20=45$. There are four observations and 90 minutes. The sort uses the names, so the tie has no effect.
```check
same(30+15,25+20)
same(30+15+25+20,90)
same(2+2,4)
```
:::
::::

:::: exercise Two passes on one iterator {#ex-4-2} ★★
Let `it` yield the three original observations once. A programmer computes `sum(1 for item in it)` followed by `sum(item.minutes for item in it)`. Predict both results and suggest a repair that does not store all observations.
::: solution
The results are 3 and 0. Counting consumes the iterator, and the second sum is over an empty input. Update the record count and minutes inside the same loop. Use separate accumulators for each station if the report needs the breakdown.
```check
times = iter([25, 30, 20])
same(sum(1 for value in times), 3)
same(sum(times), 0)
```
:::
::::

:::: exercise Design a test that can fail {#ex-4-3} ★★★
A faulty report pairs sorted names with unsorted values. Give the smallest input that can expose the bug. Why might checking only reversed input or only the total miss it?
::: solution
Use `Z` with 2 minutes followed by `A` with 7. Sorted names are paired with 2 and 7 respectively, so the first station receives 2 instead of 7. Reversing the input happens to align insertion and display order, and both versions sum to 9. Check both orders against explicit named values. A single station cannot expose a swap.
```check
mapping = {"Z": 2, "A": 7}
mispaired = dict(zip(sorted(mapping), mapping.values(), strict=True))
holds(mispaired["A"] == 2 and mapping["A"] == 7)
same(sum(mispaired.values()),sum(mapping.values()))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation produces the total for a repeated key?
- [ ] Store the latest minutes under the name
- [ ] Count the distinct station names
- [x] Add the new minutes to the previous total for that name
> Each observation contributes its own duration, even when two observations share a station.

? What does strict pairing detect during a complete traversal?
- [x] Unequal lengths
- [ ] A permutation of one column
- [ ] Incorrect station spelling
> The check compares when the inputs end. It cannot infer what the elements mean.

? Why test all six orders with explicit expected station rows?
- [ ] To show that the reader accepts every possible CSV file
- [x] To detect both order dependence and incorrect values on this example
- [ ] To prove every future report correct
> Permutations vary the encounter order. The independent expected report also catches a consistently wrong result.
```
