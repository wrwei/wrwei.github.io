---
title: Derive every supported tag
part: 2
minutes: 55
needs: Implication and models from Module 2
lead: The museum mirrors two index tags. Either tag implies the other. Can the catalogue justify both by pointing from one to the other?
goals:
  - Run forward chaining with a separate set of new facts each round
  - Prove termination and explain the least model
  - Identify the boundary of the completeness argument
---

## A smaller language {#rules}

Checking all $2^m$ assignments to $m$ propositions can quickly become expensive. For this lesson take a fixed finite set of atoms. Start with a set $F$ of positive facts. Each rule has a finite set $B$ of positive atoms as its **body** and one atom $h$ as its **head**. Read $B\to h$ as “if every member of $B$ holds, infer $h$”. These are propositional definite clauses. We allow no explicit negatives or disjunctions in this program.

Keep the northern link $N$, photograph $P$ and eligibility $E$ for one print. A curator can also select a special feature $F_s$, which suffices for eligibility by itself. Let $I$ and $J$ denote membership in two equivalent internal indexes. These indexes record eligibility or another reason to be indexed. They say nothing yet about publication.

| Rule | Reading |
| --- | --- |
| $N\land P\to E$ | Both ordinary conditions suffice together. |
| $F_s\to E$ | The special feature is an alternative. |
| $E\to I$ | Every eligible print appears in index I. |
| $I\to J$ and $J\to I$ | The two index tags agree. |

## A round reads the previous round {#rounds}

Start with $C_0=F$. At each step use every rule whose body is contained in the current set. Preserve the facts already established. Write $R$ for the rule set.

$$
C_{i+1}=C_i\cup\{h\mid (B\to h)\in R,\ B\subseteq C_i\}.
$$

With $F=\{N,P\}$ the new facts in successive rounds are $E$, then $I$, then $J$. No additions in the next round means the set is closed under the rules. This is **forward chaining**. If you add each conclusion immediately during a pass, the intermediate rounds can look different. Either schedule must keep going until a full pass adds nothing.

::: compute Trace the closure with and without a seed
```python
rules = [('I','J'), ('J','I'), ('E','I'), ('NP','E'), ('F','E')]

def closure(facts, program):
    known = set(facts)
    rounds = [''.join(sorted(known))]
    while True:
        added = {h for body,h in program if set(body) <= known} - known
        if not added:
            return known, rounds
        rounds.append(''.join(sorted(added)))
        known.update(added)

for start in ['NP','N','F','J']:
    final, trace = closure(start, rules)
    print(' + '.join(trace))
    assert closure(start, rules[::-1])[0] == final
    assert closure(final, rules)[0] == final
assert closure('N', rules)[0] == {'N'}
```
```output
NP + E + I + J
N
F + E + I + J
J + I
```
The letters in each body string are separate atoms. `F` in this program abbreviates $F_s$. Starting with $N$ alone does nothing. Starting with $J$ gives $I$, yet neither yields eligibility by itself. Starting from the completed set adds nothing, a useful test when an engine runs twice.
:::

## Why this gives exactly the positive answers {#least}

**Termination.** Each round that changes the set adds at least one atom and never removes one. With $m$ possible atoms there can be at most $m-\lvert F\rvert$ such rounds. One further pass detects the fixed point $C_*$.

**Soundness.** Every model contains the initial facts among its true atoms. Suppose it contains all of $C_i$. Each rule used to form $C_{i+1}$ has a true body in that model, so its head must be true there too. Induction shows that every derived atom holds in every model.

**Completeness for atomic queries.** Make precisely the members of $C_*$ true. This assignment satisfies the facts. A violated rule would have its entire body present and its head absent, contrary to the stopping test. Thus this assignment is a model. By soundness its true atoms form a subset of those of every other model, so it is the **least model**. Any atom outside the set is false in this model and therefore cannot be entailed. This argument also explains why the two index tags can stay false together.

The all-true assignment is also a model of these positive rules and facts. An absent atom can therefore still be true in another model. The [previous lesson's negative observation](module_02_EN.html#conflict) would invalidate that all-true model and falls outside this proof. See [Poole and Mackworth on definite clauses](https://artint.info/3e/html/ArtInt3e.Ch5.S3.html) for a second derivation.

## Exercises {#exercises}

:::: exercise Two routes at once {#ex-3-1} ★
Start from $N,P,F_s$. How many distinct facts appear in the first new round and how many hold at the fixed point?
::: solution
The first two rules in the table add $E$. It counts once, so the first round adds one. The two index tags then bring the total to six.
```check
program = [('NP','E'), ('F','E'), ('E','I'), ('I','J'), ('J','I')]
known = set('NPF')
counts = []
while True:
    delta = {h for b,h in program if set(b) <= known} - known
    if not delta:
        break
    counts.append(len(delta))
    known.update(delta)
same([counts, len(known)], [[1,1,1],6])
```
:::
::::

:::: exercise A model larger than the least one {#ex-3-2} ★★
With just $N$ initially, find a model where $J$ is true but $E$ is false. Which other index tag must you add?
::: solution
Set exactly $N,I,J$ true. Both index implications hold. Neither route to eligibility fires because the photo and special feature are both absent in that assignment.
```check
holds(all(not set(b)<=set('NIJ') or h in 'NIJ' for b,h in [('NP','E'),('F','E'),('E','I'),('I','J'),('J','I')]) and 'E' not in 'NIJ')
```
:::
::::

:::: exercise Try a disjunctive head {#ex-3-3} ★★★
Replace the entire program with the single statement $I\lor J$, meaning at least one tag holds. Why can the proof above fail?
::: solution
One model has only $I$ and another only $J$. Any least model would have to be contained in both and hence have no true atoms. That assignment violates the statement. The construction of a model from the common atoms fails.
```check
holds(all(bool(s) for s in [{'I'},{'J'}]) and not ({'I'} & {'J'}))
```
:::
::::

## Check yourself {#quiz}

```quiz
? When may a positive rule fire?
- [x] All body atoms have been established.
- [ ] The head was mentioned in a query.
- [ ] At least one body atom is unknown.
> The body is a conjunction, so every premise is needed.

? What limits the number of changing rounds?
- [ ] The absence of cycles
- [ ] The alphabetical order of tags
- [x] The finite supply of new atoms
> Cycles cannot add an already known atom twice to a set.

? What does a missing atom in the completed set show here?
- [ ] Every model makes it false.
- [x] The knowledge base does not entail it.
- [ ] The facts are inconsistent.
> The least model falsifies it, while the all-true model permits it.
```
