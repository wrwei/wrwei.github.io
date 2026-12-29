---
title: Many possible runs, one definite answer
lead: A scanner should accept exactly the binary words whose penultimate symbol is 1. Can a machine guess where the input will end?
part: 1
minutes: 55
needs: Sets, induction on word length and deterministic finite automata
goals:
  - Define nondeterministic acceptance
  - Compute the closure of silent transitions
  - Prove the subset construction correct
---

## What makes a guess count? {#paths}

A **word** is a finite sequence over a finite nonempty alphabet $\Sigma$. Its length counts symbols, so the empty word $\varepsilon$ has length zero. A **language** is a subset of $\Sigma^*$, the set of all words. A deterministic finite automaton (DFA) starts in a designated state. Each state and input symbol determine exactly one next state. The machine accepts if it finishes the word in an accepting state.

A **nondeterministic finite automaton** (NFA) allows zero, one or many possible destinations. We also permit $\varepsilon$-edges consuming nothing. Acceptance requires at least one finite path from the start to an accepting state whose nonempty edge labels spell the entire input. A dead end or infinite silent loop on a different path cannot cancel that witness.

## Leave exactly one symbol {#guess}

Use a silent edge from S to A. At A loop on 0 and 1. On 1 we may instead move to B. From B either symbol leads to C, the sole accepting state. C has no outgoing edge. Every successful run must leave A on the penultimate symbol, and any 1 there permits such a run. On 110 we can guess the first 1 and fail or the second and succeed. In the code, each state has a one-letter name, so `'AB'` encodes the two alternatives A and B.

::: compute Carry all guesses together
```python
from itertools import product
eps = {'S': {'A'}}
edges = {('A','0'):'A', ('A','1'):'AB', ('B','0'):'C', ('B','1'):'C'}
def close(states):
    out = set(states)
    todo = list(out)
    while todo:
        for q in eps.get(todo.pop(), ()):
            if q not in out:
                out.add(q)
                todo.append(q)
    return out
def run(word):
    states = close('S')
    trace = [''.join(sorted(states))]
    for a in word:
        states = close(q for p in states for q in edges.get((p,a),''))
        trace.append(''.join(sorted(states)))
    return trace
print(run('110'))
for n in range(8):
    for w in product('01', repeat=n):
        assert ('C' in run(w)[-1]) == (n >= 2 and w[-2] == '1')
```
```output
['AS', 'AB', 'ABC', 'AC']
```
:::

## One set becomes one state {#subsets}

The **closure** of a set includes every state reachable by zero or more silent steps. Start with the closure of the start state. For each symbol, collect all direct destinations and close again. Inductively the stored set is exactly the set of possible states after reading the prefix. For the inductive step, cut a path at the last consuming edge. Its source lies in the previous set and its remaining silent tail is exactly what closure accounts for. Conversely, each collected destination and silent tail extend a real path.

Accept a set if it contains an accepting state. For $n$ original states there are at most $2^n$ subsets, including the empty set that loops to itself. Construct only reachable subsets to save work. Every DFA is already a special NFA, so both recognise the same languages, called **regular**.

## Exercises {#exercises}

:::: exercise A short input {#ex-1-1} ★
Which states remain after 1 alone?
::: solution nocheck
A and B. Reaching C requires one further symbol, so this input is rejected.
:::
::::

:::: exercise Count the subsets {#ex-1-2} ★★
List all reachable subsets, including the initial one.
::: solution
They are AS, A, AB, AC and ABC, written without braces. Witnesses are respectively $\varepsilon,0,1,10,11$. S never returns, A always remains, and B and C give only four combinations after a nonempty prefix.
```check
same(1+2**2,5)
```
:::
::::

:::: exercise A costly guess {#ex-1-3} ★★★
Show that testing whether the $k$th symbol from the end is 1 requires at least $2^k$ DFA states for $k\ge1$.
::: solution nocheck
Take distinct length-$k$ prefixes and choose a differing position $i$ from the left, starting at 1. Append $i-1$ zeros to both. Position $i$ is now exactly $k$th from the end. A common state would give the same verdict on both continuations, a contradiction.
:::
::::

## Check yourself {#quiz}

```quiz
? What does an empty state set mean?
- [x] No run reads that prefix.
- [ ] The input is empty.
- [ ] The prefix already has an accepting run.
> There is no state from which to continue.

? When is a set accepting?
- [ ] Only if every member accepts
- [x] If at least one member accepts
- [ ] Only if it has one member
> One complete successful path suffices.

? Why mark visited states in closure?
- [ ] To consume a symbol
- [ ] To force acceptance
- [x] To finish even on silent cycles
> Each state enters the work list at most once.
```
