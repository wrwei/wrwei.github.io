---
title: Decode before the transcript is known
part: 3
minutes: 55
needs: Module 5 and Python dictionaries
lead: The best path says blue. The best transcript says red blue. Build an exact decoder, then watch what it forgets when you give it less space.
goals:
  - Find sufficient information for extending a prefix
  - Compare exhaustive decoding with a bounded beam
  - Explain why a surviving score can be too small
---

## Start with a fast guess {#greedy}

The workshop recogniser now emits both colours and blank. Each row contains probabilities in tenths and refers to one step of the same utterance. A **greedy decoder** takes the most probable symbol in each row and collapses the resulting path. Since path weight is a product of independent choices given the input, this maximises path probability.

| Step | R | B | Blank |
| --- | --- | --- | --- |
| 1 | 4 | 1 | 5 |
| 2 | 4 | 1 | 5 |
| 3 | 1 | 6 | 3 |

The greedy path is `__B` with probability $0.5\cdot0.5\cdot0.6=0.15$. To maximise transcript probability we need contributions from other paths too. Even just the paths `RRB`, `R_B` and `_RB` jointly give `RB` mass $0.096+0.120+0.120=0.336$. We still have to count the alternatives for B before declaring a winner.

## Remember the last raw symbol {#state}

After two steps, paths `RR` and `R_` both read as R. Append R to the first and the output stays at one word. Append it to the second and you get two. Merging the two weights permanently would lose a distinction required by the next step.

Keep a key consisting of the **collapsed prefix** and the **last raw symbol**. When extending, append a word to the prefix only if the new symbol is neither blank nor equal to the previous raw symbol. Every path with the same key has the same update for a given next symbol, so their weights can be added.

## Keep only a few competing prefixes {#beam}

For beam width $K$, combine the weights temporarily by text, keep the top $K$ distinct texts and retain **all** their ending states. Break ties by string order. A finite beam can discard a prefix that would have won later. Compare this example with [CTC prefix search](https://distill.pub/2017/ctc/).

::: compute Check the full decoder against all 27 paths
```python
from collections import Counter
from itertools import groupby, product
from math import prod

rows = [dict(R=4,B=1,_=5), dict(R=4,B=1,_=5), dict(R=1,B=6,_=3)]

def decode(width=None):
    states = Counter({("", "_"):1})
    for row in rows:
        out = Counter()
        for (text,last), mass in states.items():
            for token, weight in row.items():
                add = token if token != "_" and token != last else ""
                out[text+add,token] += mass*weight
        totals = Counter()
        for (text,last), mass in out.items():
            totals[text] += mass
        keep = sorted(totals, key=lambda s: (-totals[s],s))[:width]
        states = {k:v for k,v in out.items() if k[0] in keep}
    return {s:totals[s] for s in keep}

exact = Counter()
for path in product(*rows):
    text = "".join(k for k,_ in groupby(path) if k != "_")
    exact[text] += prod(r[s] for r,s in zip(rows,path))
assert decode() == exact and sum(exact.values()) == 1000
for width in [1,2,None]:
    print(width, decode(width))
```
```output
1 {'B': 150}
2 {'RB': 336, 'R': 229}
None {'RB': 372, 'R': 229, 'B': 219, '': 75, 'BB': 30, 'BR': 27, 'BRB': 24, 'RR': 20, 'RBR': 4}
```
Read the weights in thousandths. The exact transcript mass for `B` is 219 and for `RB` it is 372 in those units. Width one retains only the greedy path here. Width two returns the correct winner but drops the two-step prefix `RB`. This loses `RBB` and `RB_`, worth $24+12=36$ units together. Their absence explains the entire gap.
:::

## What can the scores tell us? {#read}

All retained weights are sums over subsets of the original paths, so before any renormalisation they are lower bounds on the corresponding model masses. Renormalising the two surviving scores to sum to one changes the question. Even exact model probabilities need checking against real outcomes before being used to decide which rows can skip review. A colour-pattern preference could also change the ranking. Keep any such extra score visible so a reviewer can separate speech evidence from pattern assumptions.

## Exercises {#exercises}

:::: exercise Reconstruct a prefix {#ex-6-1} ★
What is the mass for a single R after the first two steps?
::: solution
The paths `RR`, `R_` and `_R` have weights 16, 20 and 20 in hundredths. The total is $56/100$.
```check
same(4*4+4*5+5*4,56)
```
:::
::::

:::: exercise Reconcile the path count {#ex-6-2} ★★
How many full paths collapse to `RB`?
::: solution
Five. Use one extra step to repeat either label or to place a blank before, between or after the labels.
```check
same(len({"RRB","RBB","_RB","R_B","RB_"}),5)
```
:::
::::

:::: exercise Trace a tail probability {#ex-6-3} ★★★
Why does `RR` have mass 20 in thousandths?
::: solution
Its unique path `R_R` has product $4\cdot5\cdot1=20$ in the integer calculation. It is absent from the final beam of width two.
```check
same(4*5*1,20)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What must survive when two prefixes have the same text?
- [x] Their weights by last raw symbol
- [ ] Only the larger path weight
- [ ] Only their length
> The next symbol can extend them differently.

? How many paths exist before merging in this example?
- [ ] 9
- [ ] 6
- [x] 27
> Choose one of three symbols at each of three steps.

? What does a correct winner at width two prove here?
- [ ] All its probabilities are exact.
- [x] It agrees with the exact decision for this input.
- [ ] Width two always suffices.
> The reported mass differs even for the winning transcript.
```
