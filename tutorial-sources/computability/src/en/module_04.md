---
title: Recognisers, deciders and fair search
part: 2
minutes: 60
needs: Tape configurations, complements of sets and quantifiers
lead: A search that always finds an existing witness can run forever when there is none. Learn how to combine such searches without getting stuck on the first one.
goals:
  - Specify what each possible outcome tells us
  - Decide a language from two complementary recognisers
  - Enumerate a recognisable language using finite stages
---

## What did silence tell us? {#semantics}

Write $L(M)$ for all binary words on which machine $M$ eventually enters its accepting state. A machine **recognises** $L$ if $L(M)=L$. It **decides** $L$ if in addition it halts on every input. A language is recognisable or decidable when some machine with the corresponding guarantee exists.

| Input | Recogniser of $L$ | Decider of $L$ |
| --- | --- | --- |
| $w\in L$ | Eventually accepts | Eventually accepts |
| $w\notin L$ | Rejects or runs forever | Eventually rejects |

Consider binary representations of natural numbers with leading zeros allowed and $\varepsilon$ read as zero. To recognise perfect squares, try $j=0,1,\ldots$ until $j^2=n$ and accept. On 2 the search runs forever. This describes one procedure. The language itself has a decider, since passing $n$ with $j^2>n$ rules out all future witnesses.

## Two complementary searches {#complement}

For a language $L\subseteq\Sigma^*$ let $\overline L=\Sigma^*\setminus L$. Swapping accept and reject works to complement a decider. Applied to a recogniser it leaves every infinite run infinite, possibly missing members of the complement.

::: theorem Two recognisers suffice
$L$ is decidable exactly when $L$ and $\overline L$ are both recognisable.
:::

::: proof
A decider and its swapped version give the two recognisers. Conversely keep separate configurations for recognisers of $L$ and its complement on the given input. Alternate single steps, skipping any run already halted in rejection. Stop when a run accepts and return yes for the first machine, no for the second.

Every input lies on exactly one side, whose recogniser must accept after finitely many of its own steps. That many rounds suffice. Keeping two configurations is possible on a single tape by separating finite records and marking both head positions. Each update needs only finitely many scans, even if a record has to grow.
:::

::: compute A witness for each side
A nonnegative integer is a nonsquare precisely when it lies strictly between two consecutive squares. Try this witness at the same pace as the equality test. Each generator gives one answer per round.
```python
from itertools import count

def yes(n):
    for j in count():
        yield j*j == n

def no(n):
    for j in count():
        yield j*j < n < (j+1)**2

def decide(n):
    for turn, (hit, gap) in enumerate(zip(yes(n), no(n)), start=1):
        if hit or gap:
            assert hit != gap
            return hit, turn

for n in [0, 2, 8, 9, 99, 100]:
    print(n, *decide(n))
```
```output
0 True 1
2 False 2
8 False 3
9 True 4
99 False 10
100 True 11
```
:::

## Start infinitely many searches, finitely many at a time {#enumerate}

An **enumerator** prints complete words with separators, possibly with repeats, in no prescribed order. It may run forever without printing another word. Its language is the set of words ever printed. To recognise that language on input $w$, simulate the printer until it emits $w$.

Conversely list all possible words $w_0,w_1,\ldots$ by increasing length and then alphabetically. Given a recogniser, at stage $s=0,1,\ldots$ simulate it from the start on each of $w_0,\ldots,w_s$ for at most $s$ transitions. Print each of these words accepted within the bound. Each stage finishes, and a word $w_i$ accepted in $t$ steps will appear by stage $\max(i,t)$. Every word printed has an accepting run. This is **dovetailing**.

An empty language needs a printer that stays silent. Waiting for its first output would lose the empty case. The procedure above handles empty and finite languages without a separate test.

## Exercises {#exercises}

:::: exercise When does the search finish? {#ex-4-1} ★
How many rounds does the code need for $n=224$ and $225$?
::: solution
$14^2<224<15^2$ gives a gap at $j=14$, in round 15. The equality for 225 arrives in round 16, since counting starts at zero.
```check
from math import isqrt
same(isqrt(224)+1,15)
same(isqrt(225)+1,16)
```
:::
::::

:::: exercise A stage bound {#ex-4-2} ★★
If the recogniser accepts $w_{12}$ in 9 steps, in which stage will the printer first emit it? How many runs start up through that stage?
::: solution
The printer first emits $w_{12}$ at stage 12, when the word first appears in the list and the budget already exceeds nine steps. There have been $1+2+\cdots+13=91$ runs including restarted simulations.
```check
same(sum(range(1,14)),91)
```
:::
::::

:::: exercise Recognise an intersection {#ex-4-3} ★★★
Given recognisers of $U,V$, can one run them sequentially to recognise $U\cap V$? Would this also work for union?
::: solution nocheck
For the intersection run the second only after the first accepts, and accept exactly if the second accepts. A member gets through both. A nonmember can safely wait forever. For union a member of $V$ outside $U$ might wait forever on the first run. Alternate steps and accept on either success instead.
:::
::::

## Check yourself {#quiz}

```quiz
? A recogniser has taken a million steps with no answer. What follows?
- [ ] The input is a nonmember.
- [ ] It will eventually accept.
- [x] It has not yet halted.
> A step count alone gives no guarantee about later steps.

? Which word must an enumerator for the empty language print?
- [ ] $\varepsilon$
- [x] No word.
- [ ] $0$
> Printing the empty word would give a nonempty language.

? Why are finite stages useful?
- [x] Every fixed stage will eventually be reached.
- [ ] All recognisers then become deciders.
- [ ] Unsuccessful runs eventually halt.
> A finite sum of finite running times is finite.
```
