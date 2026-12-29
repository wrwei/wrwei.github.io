---
title: Which combinations open the gate?
part: 2
minutes: 55
needs: Sets, Boolean AND and OR, and the mosaic handover
lead: Two checks guard the Clear button. A single shared preview can still fool them together. Build a fault tree and find combinations that are just sufficient.
goals:
  - Define a top event with its operating context
  - Translate a gate structure into Boolean logic
  - Enumerate and minimise cut sets
---

## Start with an unwanted result {#top}

A **fault tree** works backwards from a top event through sufficient combinations of causes. Fix one handover request with an incomplete current copy. The top event T is a false permission on that request. This is H1 in the chosen context. A subsequent press and loss belong to a separate question. Keep the board fixed while evaluating this static tree. For background see the [Fault Tree Handbook](https://s3vi.ndc.nasa.gov/ssri-kb/static/resources/Fault%20Tree%20Handbook_NASA.pdf).

The revised panel requires both a revision check and a cell comparison. A legacy mode can omit the first check. Both checks can also be misled by a shared preview. Model four basic events. Each letter refers to one event wherever it appears. Define A and B by how the local checks **would** respond if run without the shared preview. For example, an early receipt can carry the current number even when a tile is missing. It would pass a revision-only check even if legacy mode skips that check on this request. A and D can therefore occur together.

| Event | Meaning under the fixed request |
| --- | --- |
| A | The local revision check would accept an incomplete save |
| B | The local cell comparison would wrongly report a match |
| C | Shared preview would force approval on both checks |
| D | Legacy mode skips the revision check |

## Expand the gates {#gates}

An OR gate needs any input. An AND gate needs every input. Revision approval is $A\lor C\lor D$, cell approval is $B\lor C$. The panel requires both. Distribute AND over OR, use $C\land C=C$ and absorb every term that contains C together with other events.

$$T=(A\lor C\lor D)\land(B\lor C)=C\lor(A\land B)\lor(B\land D).$$

A **cut set** is a set of basic events sufficient for T. A minimal cut set has no sufficient proper subset. The pair AB remains minimal even though C is a smaller cut elsewhere. No probability assumptions enter this reduction.

## Check by exhaustive search {#enumerate}

::: compute Inspect all sixteen subsets in increasing size
```python
from itertools import combinations

def top(events):
    return bool(events & set('ACD')) and bool(events & set('BC'))

minimal = []
for size in range(5):
    for members in combinations('ABCD', size):
        events = set(members)
        if top(events) and not any(cut <= events for cut in minimal):
            minimal.append(events)
            print(''.join(members))

assert minimal == [set('C'), set('AB'), set('BD')]
```
```output
C
AB
BD
```
This tree is monotone. Adding a basic event cannot turn T off. Therefore a true row with only the listed events active identifies a sufficient set. Searching smaller sets first lets us discard every superset of a recorded cut. A rule containing a negated event would need separate reasoning.
:::

## Exercises {#exercises}

:::: exercise A single event {#ex-3-1} ★
Activate only D. Which check stops T?
::: solution nocheck
The revision check is skipped, but neither B nor C holds. Cell comparison still rejects.
:::
::::

:::: exercise An extra event {#ex-3-2} ★★
Is ABC a minimal cut set? Show two reductions.
::: solution
It suffices, but deleting A and B leaves C. Alternatively delete C to obtain AB. Both reduced sets still cause T.
```check
same((a | c | k) & (b | c), c | (a & b) | (k & b))
```
:::
::::

:::: exercise Remove the legacy path {#ex-3-3} ★★★
Fix D false. Now suppose a redesign removes all use of the shared preview, making C impossible too. Derive the minimal cuts after each change and state a remaining limitation.
::: solution nocheck
With D removed the minimal cuts are C and AB. With C also excluded only AB remains. This relies on the assumptions actually eliminating these paths. The tree does not cover an edit after approval.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the top event?
- [ ] Actual loss of a turn
- [x] False permission on the fixed request
- [ ] Any edit
> The request already lacks a complete copy.

? Which set is minimal?
- [ ] AC
- [ ] ABD
- [x] BD
> Removing either B or D stops this combination.

? How many distinct shared preview events occur in the model?
- [x] One
- [ ] Two
- [ ] Four
> Both uses of C denote the same event.
```
