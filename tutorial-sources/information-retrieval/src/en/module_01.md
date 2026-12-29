---
title: What should the search return?
part: 1
minutes: 35
needs: Fractions and Python sets
lead: A listener types two words into a sound archive. One recording contains both words in its description and no owl at all. A much better recording contains neither word in its description.
goals:
  - Distinguish a need, a query and a judgement
  - Apply one text processing rule to documents and queries
  - Trace one false match and one miss to their causes
---

## Write the listening test first {#need}

A radio producer wants **a clip in which an owl can be heard during or just after rain**. Drizzle counts. Her query is `rain owl`. She wants to play the clip, so one result should identify one recording. For a two-hour tape we might instead return a time span. That would change the set of units to judge and the meaning of a duplicate.

Here are all six recordings in a fictional collection. The search program sees the ID and the English description only. The last column records an independent listening panel's decisions. These judgements let us check a search rule without feeding the answers into it.

| ID | Indexed description | Listening judgement |
| --- | --- | --- |
| A | `owl calls after rain` | Relevant, calls just after the shower, no rain audible |
| B | `rain rain rain on roof` | Irrelevant, roof noise only |
| C | `owl call in rain` | Relevant, both audible |
| D | `barn owl field guide` | Irrelevant, spoken guide |
| E | `rain owl recorder test` | Irrelevant, technician says the words |
| F | `tawny hoot in drizzle` | Relevant, a tawny owl in light rain |

## Decide what counts as the same word {#tokens}

For this controlled vocabulary, fold case and take each maximal run of the letters a through z. The query `Rain, OWL!` yields the same two terms. Keep `call` and `calls` distinct for now. Splitting, folding and reducing word variants each change which distinctions the index retains. Chapter 2 of [Introduction to Information Retrieval](https://www.cambridge.org/highereducation/books/introduction-to-information-retrieval/669D108D20F556C5C30957D63B5AB65C) discusses these choices.

::: compute Require every query term
```python
import re

docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")

def terms(s):
    return re.findall("[a-z]+", s.casefold())

q = set(terms("Rain, OWL!"))
if not q:
    raise ValueError("Empty query after analysis")
found = {i for i, s in docs.items() if q <= set(terms(s))}
relevant = set("ACF")
print(sorted(found), sorted(found - relevant), sorted(relevant - found))
print(len(found & relevant), len(found), len(relevant))
assert found == set("ACE")
```
```output
['A', 'C', 'E'] ['E'] ['F']
2 3 3
```
The first line gives results, false matches and misses, in that order. The second counts useful results, returned clips and relevant clips. **Precision** divides the first count by the second, **recall** by the third. Both are $2/3$ here. A set loses order and repetition. This rule gives no extra credit to B for repeating a word.
:::

## Make one change and predict the errors {#diagnose}

Accepting **either** term adds B and D. Precision falls to $2/5$. Recall stays at $2/3$ because F uses different vocabulary for both concepts. A new ranker operating on just these five candidates has no opportunity to place F first. We will revisit that constraint in Module 5.

Try the query “雨中鸮鸣”. The demonstration analyser discards every character. Detect the empty result before testing inclusion, since the empty set is a subset of every set. A Chinese-language collection needs a different analyser, perhaps overlapping pairs of characters. Searching the English descriptions in Chinese would also require a bridge between languages.

## Exercises {#exercises}

:::: exercise Count the terms {#ex-1-1} ★
How many occurrences and how many distinct words does B contribute?
::: solution
Five occurrences and three distinct words. The first three occurrences collapse into a single set member.
```check
same((len("rain rain rain on roof".split()),len(set("rain rain rain on roof".split()))),(5,3))
```
:::
::::

:::: exercise A different need {#ex-1-2} ★★
A producer now wants spoken examples of the exact words in the query. Should E keep its old label?
::: solution
E is a positive example for this new need. Keep the old judgement with the original task and assess each clip again for the new one.
```check
same("rain owl" in "rain owl recorder test",True)
```
:::
::::

:::: exercise Recover the missing clip {#ex-1-3} ★★★
Require one of `rain` and `drizzle` together with one of `owl` and `hoot`. What changes?
::: solution
F joins A, C and E. Precision becomes $3/4$ and recall reaches one. A car horn might also hoot. Test the expansion on more queries before adopting it.
```check
same([i for i,d in zip("ABCDEF",["owl calls after rain","rain rain rain on roof","owl call in rain","barn owl field guide","rain owl recorder test","tawny hoot in drizzle"]) if set(d.split()) & {"rain","drizzle"} and set(d.split()) & {"owl","hoot"}],list("ACEF"))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which object is judged here?
- [ ] An isolated word
- [x] A recording for a particular need
- [ ] An analyser's running time
> Listeners check entire clips against the stated task.

? Which clip is missed even with either term allowed?
- [x] F
- [ ] C
- [ ] A
> Neither term appears in its description.

? What does a high recall guarantee on a fully judged set with relevant items?
- [ ] Most returned items are useful.
- [ ] The first result is relevant.
- [x] A large share of relevant items is returned.
> The denominator includes every relevant item.
```
