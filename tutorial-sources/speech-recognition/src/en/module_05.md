---
title: When does red mean red twice?
part: 2
minutes: 55
needs: Modules 3–4 and products of probabilities
lead: A transcript says red red. Nobody labelled the instant between the two words. Learn to score that transcript by adding up every compatible alignment.
goals:
  - Collapse a path in the correct order
  - Count the time steps required by adjacent repeated labels
  - Compute a transcript probability and its training loss
---

## Keep a blank until it has done its job {#collapse}

Connectionist temporal classification (CTC) adds a **blank** to the ordinary output alphabet. At each output step a network gives probabilities for the symbols, including the blank. Its output steps can be fewer than the original acoustic frames. A path chooses one symbol at each step. In the workshop example `R` and `B` stand for whole colour words and `_` denotes a blank.

First merge adjacent runs of identical symbols. Then remove the blanks. Read the rows from left to right. The blank means that no ordinary label is emitted at that step. It need not correspond to acoustic silence. See the [illustrated CTC guide](https://distill.pub/2017/ctc/) for longer alignments.

| Path | Runs merged | Transcript |
| --- | --- | --- |
| `RRR` | `R` | `R` |
| `R_R` | `R_R` | `RR` |
| `R__BB` | `R_B` | `RB` |
| `___` | `_` | Empty |

## Check feasibility before scoring {#minimum}

The target `RRB` needs at least four steps. It needs three ordinary labels and one blank between the first two. More generally the minimum is the target length plus the number of adjacent equal pairs. Each such boundary needs a separator, and inserting precisely those blanks gives a valid path. A recogniser that compresses every input to three steps cannot produce this target at any parameter setting.

## Sum the alternatives {#mass}

Given the full input $x$, CTC assigns path $\pi$ weight $\prod_t p_t(\pi_t\mid x)$. This factorisation is conditional on the input. The encoder may use information across frames. Write the collapse operation as C. To score target $y$, add the weights for all paths satisfying $C(\pi)=y$. The result is $P(y\mid x)$. Only one target transcript is observed for this training example. Its loss is $-\ln P(y\mid x)$ when the probability is positive.

::: compute Enumerate paths for a three-step input
```python
from itertools import groupby, product
from collections import Counter
from math import prod, log

def collapse(path):
    return "".join(s for s, _ in groupby(path) if s != "_")

rows = [{"R":4, "_":6} for _ in range(3)]
mass = Counter()
for path in product(*rows):
    mass[collapse(path)] += prod(row[s] for row,s in zip(rows,path))
assert sum(mass.values()) == 1000
for text in ("", "R", "RR"):
    print(repr(text), mass[text], round(-log(mass[text]/1000), 4))
assert collapse("R_R") == "RR"
assert collapse("RR_BB") == "RB"
```
```output
'' 216 1.5325
'R' 688 0.374
'RR' 96 2.3434
```
We use tenths, with B assigned probability zero. Of the eight paths using R and blank, just one yields two words. Its weight is $0.4\cdot0.6\cdot0.4=0.096$. Another path is all blanks, with weight $0.216$. All six remaining paths yield one word, giving $1-0.096-0.216=0.688$.
:::

::: widget name=tile-blank
Move probability towards R at both ends. What must happen at the middle step to make two words certain?
:::

## Beyond three steps {#cost}

For a fixed target, insert blanks before, after and between its labels. Keep a running weight at each position. A path can stay, advance one position, or skip the intervening blank when moving between **different** ordinary labels. Only the leading blank or first label can start a nonempty target. Finish on its last label or trailing blank. This dynamic programme shares partial alignments and avoids listing exponentially many paths. The next module considers unknown targets.

## Exercises {#exercises}

:::: exercise Check the order {#ex-5-1} ★
What goes wrong if we delete blanks first in `RR__R`?
::: solution
The three copies become adjacent and collapse to one. The correct procedure retains two words.
```check
same("".join(x for i,x in enumerate("RR__R") if x!="_" and (i==0 or x!="RR__R"[i-1])),"RR")
```
:::
::::

:::: exercise Allow three repetitions {#ex-5-2} ★★
How many steps are needed for `RRRB`?
::: solution
Four labels plus two separators give six steps. One shortest path is `R_R_RB`.
```check
same(4+sum(a==b for a,b in zip("RRRB","RRB")),6)
```
:::
::::

:::: exercise Make the middle blank certain {#ex-5-3} ★★★
Keep R at 0.4 on both ends and set the middle blank probability to one. What is the new mass for each output?
::: solution
The empty transcript has probability $0.6^2=0.36$, two words $0.4^2=0.16$, and one word has the remaining $0.48$.
```check
same([6*6,2*4*6,4*4],[36,48,16])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which path can produce two identical words?
- [ ] `_RR`
- [ ] `RRR`
- [x] `R_R`
> A separator must survive between copies during merging.

? Which path is most likely in the original experiment?
- [ ] `RRR`
- [x] `___`
- [ ] `R_R`
> Each individual step favours blank.

? Which transcript is most likely there?
- [x] `R`
- [ ] `RR`
- [ ] Empty
> Six paths support the single word.
```
