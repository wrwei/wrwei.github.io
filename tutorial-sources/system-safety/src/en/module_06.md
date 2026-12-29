---
title: What would make the argument fail?
part: 3
minutes: 55
needs: The hazard register, fault tree and interleaving experiment
lead: A folder contains fifty passing tests. None mentions which board revision was checked. Decide whether the club can defend its claim.
goals:
  - Build a claim, argument and evidence structure
  - Challenge assumptions with specific counterexamples
  - Find stale evidence without mistaking coverage for proof
---

## Bound the claim first {#claim}

An **assurance case** explains why evidence supports a claim under stated assumptions. A reviewer must be able to follow the inference and challenge it. See the [Software Engineering Institute’s account of assurance cases](https://www.sei.cmu.edu/blog/assurance-cases-and-confidence/). Start with a narrow claim G for puzzle version 2. During one session every completed clear preserves a complete copy of the board as it was immediately before removal.

The club assumes a complete saved record remains unchanged for that session. G concerns loss L1 only. It says nothing about whether the panel misleads the facilitator or how soon the next player can begin. Those need separate claims.

## Show how the pieces fit {#reason}

| Subclaim | Candidate evidence | Challenge |
| --- | --- | --- |
| G1 Every removal goes through one guarded action | E1 inventory of all clear paths | Does restart also erase? |
| G2 That action requires an exact saved copy | E2 mismatched-cell and incomplete-copy tests | Does comparison read a shared preview? |
| G3 No edit can intervene between comparison and removal | E3 transition review and interleaving tests | Are the steps indivisible in version 2? |

Take any completed removal. G1 brings it under the guard. G2 supplies the copy. G3 keeps that comparison valid until removal. Persistence preserves the record afterwards. This reasoning explains why the three claims together would suffice, conditional on persistence. It leaves open whether the evidence actually establishes them.

## Inspect evidence records {#audit}

::: compute Check explicit links, version and unresolved challenges
```python
needed = {'G1': 'E1', 'G2': 'E2', 'G3': 'E3'}
records = {'E1': {2: 'pass'}, 'E2': {1: 'pass'}}
open_questions = {'G2'}

def gaps(version):
    issues = []
    for claim, ref in needed.items():
        if ref not in records:
            issues.append((claim, 'missing'))
        elif records[ref].get(version) != 'pass':
            issues.append((claim, 'review'))
        if claim in open_questions:
            issues.append((claim, 'challenge'))
    return issues

print(gaps(2))
records['E2'][2] = 'pass'
records['E3'] = {2: 'pass'}
assert records['E2'][1] == 'pass'
print(gaps(2))
assert gaps(2) == [('G2', 'challenge')]
```
```output
[('G2', 'review'), ('G2', 'challenge'), ('G3', 'missing')]
[('G2', 'challenge')]
```
The version 2 records close a version gap and a missing link while preserving the version 1 result. They leave the shared-preview challenge open. A comparison against the preview could pass all tests that built their expectations from the same source. Independently construct a board and a conflicting stored record, and inspect the source actually read by the comparison.
:::

## Keep objections visible {#review}

A **defeater** is a reason to doubt a claim or inference. Record who will investigate it, what would answer it and which claims reopen after a change. A clean register can show administrative completeness while a mistaken premise remains unchallenged.

## Exercises {#exercises}

:::: exercise A vacuous pass {#ex-6-1} ★
Suppose no clearing action can ever complete, even for the facilitator. Does G hold?
::: solution nocheck
Yes, there are no completed clears to contradict G. This illustrates why the club needs a separate claim about successful handovers and L2.
:::
::::

:::: exercise A new path {#ex-6-2} ★★
An automatic reset removes a pattern outside the guard. Which subclaim is directly challenged and what evidence should change?
::: solution nocheck
G1 is challenged. Update E1 to include resets, inspect whether they preserve a copy and route them through the guard or narrow the claim explicitly.
:::
::::

:::: exercise Persistence lost {#ex-6-3} ★★★
All three subclaims hold, but a cleanup step deletes the only saved record immediately after removal. Locate the gap and propose a repair to the argument.
::: solution nocheck
The persistence assumption fails. Promote retention to a subclaim, define its duration and test every cleanup path against that duration. Until then G lacks support beyond removal.
:::
::::

## Check yourself {#quiz}

```quiz
? What connects evidence to a claim?
- [ ] The file count
- [x] An argument explaining relevance
- [ ] The newest date alone
> A reviewer needs a reason to accept the inference.

? What remains after the register update?
- [ ] An absent E3
- [ ] A missing version 2 result for E2
- [x] A challenge to G2
> A passing flag does not answer a question about independence.

? Which subclaim addresses an edit during removal?
- [x] G3
- [ ] G2 only
- [ ] G1 only
> G3 keeps the comparison valid through the action.
```
