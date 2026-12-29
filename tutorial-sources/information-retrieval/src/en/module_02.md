---
title: Build an index that remembers positions
part: 1
minutes: 40
needs: Module 1 and ordered lists
lead: A technician wants to find the words rain owl next to one another. Scanning every description answers the question once. Build something the next query can reuse.
goals:
  - Invert the mapping from documents to terms
  - Prove when it is safe to advance a pointer
  - Use offsets to distinguish order from co-occurrence
---

## Read the collection backwards {#postings}

For each term, make a sorted list of document identifiers. Each entry, called a posting, also records the zero-based positions of that term in this document. Each document occurs once in a term's list, even when the term occurs three times. Together the dictionary and lists form an **inverted index**.

| Term | Postings with positions |
| --- | --- |
| `rain` | `A[3] B[0,1,2] C[3] E[0]` |
| `owl` | `A[0] C[0] D[1] E[1]` |

## Intersect the lists by hand {#merge}

Start at A on both lists. Emit A and advance both pointers. Now B faces C. Every remaining ID on the second list is at least C, so B cannot match. Advance the first pointer. C matches, then E faces D. Advance the second pointer to E and emit the final match.

At each comparison at least one pointer advances. For lists of lengths $m,n$, the merge takes $O(m+n)$ comparisons or fewer. This bound covers the document intersection. Checking positions takes additional work that depends on the number of occurrences in the shared documents.

## Check the next position {#offsets}

To match `rain owl`, find a rain position $p$ with an owl at $p+1$ in the same document. A and C both have the owl first. E alone has the required adjacency. Compare the [Stanford lecture on positional indexes (PDF)](https://web.stanford.edu/class/cs276/19handouts/lecture2-intro-boolean-1per.pdf).

::: compute Build once and issue two phrase queries
```python
docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")
index = {}
for doc in sorted(docs):
    for pos, term in enumerate(docs[doc].split()):
        index.setdefault(term, {}).setdefault(doc, []).append(pos)

def common(a, b):
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            yield a[i]
            i += 1
            j += 1
        elif a[i] < b[j]:
            i += 1
        else:
            j += 1

def phrase(x, y):
    left, right = index.get(x, {}), index.get(y, {})
    for d in common(list(left), list(right)):
        ends = set(right[d])
        if any(p+1 in ends for p in left[d]):
            yield d

print(list(phrase("rain", "owl")))
print(list(phrase("rain", "rain")))
assert list(phrase("rain", "rain")) == ["B"]
assert not list(phrase("missing", "owl"))
```
```output
['E']
['B']
```
The text is already normalised. Insertion in ID order keeps each dictionary's keys in the order the merge needs. For B the second query has two matching starts, yet the generator yields one document. A concordance showing each occurrence would instead return both offsets.
:::

## Exercises {#exercises}

:::: exercise Count the comparisons {#ex-2-1} ★
How many pairs of current IDs are inspected in the first merge?
::: solution
Five pairs, in order `AA BC CC ED EE`.
```check
same(len("AA BC CC ED EE".split()),5)
```
:::
::::

:::: exercise Remove a common word {#ex-2-2} ★★
Delete `in` before numbering C. Which new two-word phrase appears?
::: solution
`call rain` becomes adjacent. Retain the original offsets to preserve the gap, and index the missing word too if the user must be able to search for it.
```check
same("call rain" in "owl call in rain".replace("in ",""),True)
```
:::
::::

:::: exercise Extend the phrase {#ex-2-3} ★★★
Would finding both adjacent pairs of a three-word phrase in the same document suffice?
::: solution
No. `a b x b c` has both pairs but lacks `a b c`. Check positions $p,p+1,p+2$ for a common start.
```check
same([p in "a b x b c" for p in ["a b","b c","a b c"]],[True,True,False])
```
:::
::::

## Check yourself {#quiz}

```quiz
? How many postings does rain have?
- [ ] 6
- [ ] 3
- [x] 4
> Count documents with the term.

? Which property justifies discarding the smaller unmatched ID?
- [ ] Descriptions have equal length.
- [x] Both lists use the same ascending order.
- [ ] The term is rare.
> The opposite pointer cannot return to a smaller ID.

? Where does the phrase rain rain start in B?
- [x] 0 and 1
- [ ] Only 0
- [ ] Only 2
> The two occurrences overlap.
```
