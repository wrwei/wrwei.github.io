---
title: Memory bounds and equivalence of automata
part: 1
minutes: 55
needs: States, distinguishing continuations and breadth-first search
lead: A short test suite may miss a difference between two controllers. Find a bound that makes testing conclusive, then meet a counting task that defeats every finite controller.
goals:
  - Construct a product machine that notices disagreement
  - Find a shortest counterexample or prove equivalence
  - Prove a language is nonregular with infinitely many prefixes
---

## Does the replacement preserve behaviour? {#product}

A technician replaces the lamp controller from [Module 1](module_01_EN.html) with a smaller design. It passes every test of length one. Must it work for all words? A design that always stays dark passes those tests yet fails on 01.

Suppose both designs are deterministic finite automata over the same alphabet. Run them side by side. Begin at $(s_1,s_2)$ and set

$$
\delta((p,q),a)=(\delta_1(p,a),\delta_2(q,a)).
$$

Mark a pair if exactly one of its states is accepting. By induction on the input length the two coordinates always record the states reached on the same prefix. A word reaches a marked pair exactly when it distinguishes the designs. Search for a reachable marked pair using [breadth-first search](../graph-theory/module_01_EN.html#layers). Test the initial pair too.

::: theorem A finite test for an infinite claim
Two deterministic complete machines with $m,n$ states accepting different languages disagree on a word of length at most $mn-1$.
:::

::: proof
Choose a shortest path to a marked pair. A repeated pair would let us remove the intervening segment, keeping the same endpoint because subsequent transitions depend only on the pair. At most $mn$ distinct pairs occur, so the path uses at most $mn-1$ edges. If search exhausts the reachable pairs without finding a mark, the two languages agree.
:::

::: compute Find the first disagreement
Each table maps a state to its successors on 0 and 1 in that order. All machines start in A and only C accepts. One candidate ignores the most recent 1 after a match. The other has an unreachable state D.
```python
from collections import deque

def difference(left, right):
    pending = deque([('A', 'A', '')])
    seen = {('A', 'A')}
    while pending:
        p, q, w = pending.popleft()
        if (p == 'C') != (q == 'C'):
            return w
        for a in (0, 1):
            pair = left[p][a], right[q][a]
            if pair not in seen:
                seen.add(pair)
                pending.append((*pair, w + str(a)))
    return None

original = dict(A='BA', B='BC', C='BA')
for other in [dict(original, C='BC'), dict(original, D='DD')]:
    print(repr(difference(original, other)))
```
```output
'011'
None
```
A blank word would be printed as two quotes. Here ```None``` reports exhaustion of the search. Changing the internal names or adding unreachable states can leave the language unchanged.
:::

## Is any finite memory enough? {#unbounded}

Let $B=\{0^k1^k:k\ge0\}$. These words have one block of zeros and an equally long block of ones. Zero copies mean an empty block. The order matters, so $0101$ fails despite having equal counts.

For any $i\ne j$, appending $1^i$ to $0^i$ gives a member, while appending it to $0^j$ does not. All prefixes $\varepsilon,0,00,\ldots$ are pairwise distinguishable. By the pigeonhole principle, an $m$-state machine reaches the same state on two of the first $m+1$ prefixes. After the distinguishing suffix it gives the same answer on both words, so one answer must be wrong. Therefore $B$ is **not regular**.

An ordinary algorithm can still decide membership. Count the leading zeros, subtract one for each following one, reject any late zero or underflow, then accept if the final count is zero. The count may need arbitrarily much storage across different inputs. The next lesson implements the comparison with marks on a tape.

## Exercises {#exercises}

:::: exercise Size of the product {#ex-2-1} ★
What bound do we get for machines with 3 and 4 states? What if only 5 pairs are reachable?
::: solution
If disagreement exists there is a witness of length at most $3\cdot4-1=11$. Five reachable pairs improve this to $4$.
```check
same(3*4-1,11)
same(5-1,4)
```
:::
::::

:::: exercise A changed transition {#ex-2-2} ★★
Why does the first candidate need at least three presses to expose its error?
::: solution nocheck
On reading 1 in state C, the candidate stays in C while the original moves to A. Reaching C needs at least two presses, first 0 and then 1. The next 1 separates the machines on $011$.
:::
::::

:::: exercise Bounded counts {#ex-2-3} ★★★
For $N\ge0$ find the exact number of states needed for $\{0^k1^k:0\le k\le N\}$ over the binary alphabet.
::: solution
Use $N+1$ prefix counts from $0$ through $N$, another $N$ states for $0$ through $N-1$ ones still owed after seeing a one, and a rejecting sink for errors. Accept count zero in either phase. This gives $2N+2$. Prefix counts are distinguished as above. Each second-phase state allows exactly one continuation, a distinct $1^j$. Its continuation set differs from that of every prefix count below $N$ since those can still take a zero and succeed. Count $N$ allows just $1^N$. The sink allows nothing. All these states are reachable, including the sink via $1$.
```check
for n in range(8):
    words = {'0'*k + '1'*k for k in range(n+1)}
    prefixes = {w[:j] for w in words for j in range(len(w)+1)} | {'1'}
    residuals = {frozenset(w[len(p):] for w in words if w.startswith(p)) for p in prefixes}
    same(len(residuals),2*n+2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? When does the empty word witness disagreement?
- [ ] Both machines have one state.
- [ ] Their transition tables differ.
- [x] Exactly one initial state accepts.
> The empty word leaves both machines at their start states.

? What separates 00 and 000 for B?
- [ ] $01$
- [x] $11$
- [ ] $\varepsilon$
> Only 0011 has matching blocks among the words obtained with the given suffixes.

? What follows from nonregularity?
- [x] No finite automaton recognises the language.
- [ ] No algorithm decides the language.
- [ ] The language contains the empty word.
> The impossibility concerns one particular model of memory.
```
