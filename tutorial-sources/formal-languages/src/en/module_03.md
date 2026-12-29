---
title: Closure, minimisation and the pumping test
lead: Two states of a controller agree on whether to accept now. Will they still agree after every possible continuation?
part: 1
minutes: 60
needs: Complete deterministic automata and proofs by contradiction
goals:
  - Construct automata for Boolean operations
  - Separate states with suffixes and refine a partition
  - Use pumping with the correct order of choices
---

## Keep both memories {#combine}

For two complete DFAs over the same alphabet, store the pair of current states and update each component on every symbol. Induction on the input gives exactly the states the machines would reach separately. Accept a pair when both accept for intersection, when either accepts for union or when exactly one accepts for symmetric difference. Thus regular languages are **closed** under these operations.

Complement a complete DFA by swapping the accepting and rejecting sets. A partial transition table must first send missing edges to a rejecting sink with a self-loop on every symbol. An NFA must first be determinised for this recipe, since a word may originally have both accepting and rejecting runs.

## Separate by the shortest possible test {#minimise}

Remove unreachable states. Two remaining states are **equivalent** if every common continuation gives identical acceptance decisions. First group by current acceptance. Then split each group by the vector of successor groups. After $r$ splitting rounds, two states share a group exactly when no suffix of length at most $r$ separates them. The base uses the empty suffix. For a longer suffix, take its first symbol and apply the preceding round to the two successors.

Each strict refinement increases the number of groups, which cannot exceed the number of states. Once no group splits, all further rounds give the same result. Each group becomes one state with well-defined transitions. Reachable states from distinct groups have distinguishing suffixes, so any equivalent DFA needs at least that many states.

::: compute Merge equivalent states from Module 1
```python
edges = {'AS':('A','AB'), 'A':('A','AB'), 'AB':('AC','ABC'),
         'AC':('A','AB'), 'ABC':('AC','ABC')}
group = {q:int('C' in q) for q in edges}
while True:
    print(group)
    ids, new = {}, {}
    for q, (a,b) in edges.items():
        key = group[q], group[a], group[b]
        new[q] = ids.setdefault(key, len(ids))
    if len(ids) == len(set(group.values())):
        break
    group = new
assert group['AS'] == group['A'] and len(ids) == 4
```
```output
{'AS': 0, 'A': 0, 'AB': 0, 'AC': 1, 'ABC': 1}
{'AS': 0, 'A': 0, 'AB': 1, 'AC': 2, 'ABC': 3}
```
:::

States AC and ABC both accept now. A following 0 leaves the first in A and the second in AC. The one-symbol test therefore prevents their merger.

## A loop forced by finite memory {#pump}

Suppose a DFA with $p$ states accepts a word of length at least $p$. Counting the initial state and repeated visits, we record $p+1$ states while reading the first $p$ symbols. Two visits coincide. Write the word $xyz$, taking $y$ between those visits. Then $|xy|\le p$, $|y|>0$ and $xy^iz$ is accepted for all integers $i\ge0$. The loop may be skipped or repeated. This **pumping lemma** gives a necessary condition for regularity.

Suppose $\{0^n1^n:n\ge0\}$ were regular. Given $p$, choose $0^p1^p$. For **every** allowed split, $y$ consists only of zeros. Taking $i=0$ removes some zeros without removing ones, a contradiction. Choosing only a convenient split would leave open the possibility of a different loop.

## Exercises {#exercises}

:::: exercise Product size {#ex-3-1} ★
How many states before pruning for DFAs with 3 and 5 states?
::: solution
Each first coordinate pairs with every second coordinate. There are 15 pairs, though some may be unreachable.
```check
same(3*5,15)
```
:::
::::

:::: exercise Partial complement {#ex-3-2} ★★
A single accepting start loops on 0 with no transition on 1. Why does simply unmarking it fail over the binary alphabet?
::: solution nocheck
The complement must accept 1, but the missing transition still blocks it. Add the sink before swapping so the sink becomes accepting.
:::
::::

:::: exercise Use closure backwards {#ex-3-3} ★★★
Show that words with equal numbers of zeros and ones in any order form a nonregular language.
::: solution nocheck
Intersect with the regular language $0^*1^*$. The result is exactly the nonregular two-block language above. If the original language were regular, closure under intersection would give a contradiction.
:::
::::

## Check yourself {#quiz}

```quiz
? What can distinguish states in round zero?
- [ ] Only 0
- [x] The empty suffix
- [ ] Every suffix
> The first partition checks current acceptance only.

? Which splits matter when disproving regularity by pumping?
- [ ] Only a one-letter loop
- [ ] Only the longest loop
- [x] Every legal split
> The hypothetical machine promises existence of a working split.

? What does an unreachable accepting pair in a product prove by itself?
- [x] Nothing about whether the language is empty
- [ ] It is nonempty.
- [ ] It contains the empty word.
> A witness must reach an accepting pair from the start.
```
