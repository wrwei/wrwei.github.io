---
title: Which claims follow from the records?
part: 1
minutes: 50
needs: Facts and queries from Module 1
lead: The guide editor knows a print has a northern connection. Does it qualify for the illustrated guide? Write down the smallest worlds that settle what the editor can say.
goals:
  - Evaluate a conjunction, negation and implication
  - Classify a query using all models of a knowledge base
  - Distinguish unknown information from inconsistent evidence
---

## A world is a complete assignment {#worlds}

Focus on one print. Give three **propositions** short names. $N$ means at least one credited studio is based in the northern district. $P$ means the museum has a photograph. $E$ means the print is eligible for the illustrated guide. In this exercise a world assigns each proposition a value, 1 for true and 0 for false. There are $2^3=8$ worlds before we add any evidence. We write the values in $N,P,E$ order.

The editor supplies one rule, $(N\land P)\to E$. A conjunction $N\land P$ requires both parts. An implication fails exactly when its premise is true and its conclusion false. This rule therefore rules out 110. It allows 001 because the editor has given a sufficient condition and may recognise other ways to qualify. Negation $\neg E$ is true exactly where $E$ is false.

A **model** of a knowledge base $K$ is a world satisfying every fact and rule in it. If we assert $N$ and the rule, only the following models remain. No assumption about the relative likelihood of worlds is needed.

| World | Photograph | Eligible | Why allowed |
| --- | --- | --- | --- |
| 100 | No | No | The premise fails |
| 101 | No | Yes | The premise fails |
| 111 | Yes | Yes | The conclusion holds |

## Every model or just one? {#entailment}

Write $K\models q$ when the query $q$ is true in every model of $K$. This is **entailment**. For consistent evidence, report **entailed** if every model makes the query true and **refuted** if every model makes it false. Otherwise report **unknown**. Here $N$ is entailed, but $E$ is unknown. World 100 is a countermodel to the proposed entailment of $E$. World 101 does the same job for $\neg E$. Each world gives a definite answer. The uncertainty comes from their disagreement.

::: widget name=guide-models
Keep $N$ true and set $P$ true. Then set $E$ false. Finally clear $P$ and ask about $P$ instead. Read each three-digit row in $N,P,E$ order. The first failed test is shown, starting with the rule.
:::

The final setting leaves only 100. Given a northern link and explicit ineligibility, the rule excludes having a photo. This reasoning uses a stated negative. Erasing the ineligibility record would restore 101 and 111 and make the photo query unknown again.

## The empty case comes first {#conflict}

Asserting $N,P,\neg E$ together with the rule leaves no model. In classical logic the test “true in every model” then passes vacuously for every query, including its negation. Our catalogue reports **conflict** first so the editor can inspect the evidence. A missing observation can leave a choice of values. This conflict leaves no choice that works.

::: compute Filter the worlds before asking a question
```python
from itertools import product

def answer(evidence, query):
    rows = []
    for n,p,e in product((0,1), repeat=3):
        if n and p and not e:
            continue
        row = dict(N=n, P=p, E=e)
        if all(row[k] == v for k,v in evidence.items()):
            rows.append(row)
    values = {row[query] for row in rows}
    verdict = ('conflict' if not rows else 'entailed' if values == {1}
               else 'refuted' if values == {0} else 'unknown')
    return len(rows), verdict

for facts in (dict(N=1), dict(N=1,P=1), dict(N=1,P=1,E=0)):
    print(answer(facts, 'E'))
print(answer(dict(N=1,E=0), 'P'))
assert answer(dict(E=1), 'N') == (4,'unknown')
```
```output
(3, 'unknown')
(1, 'entailed')
(0, 'conflict')
(1, 'refuted')
```
The dictionary represents at most one observation per proposition. An absent key leaves the variable unrestricted by that observation, though other evidence and rules may fix its value. A value of zero constrains the row just as firmly as a one. To retain conflicting observations about the same proposition, use a list of pairs and test every pair without collapsing repeated keys.
:::

## Exercises {#exercises}

:::: exercise Count from scratch {#ex-2-1} ★
With the rule alone, how many models remain? How many make $E$ true?
::: solution
The single excluded row is 110. Seven remain, including all four assignments ending in 1.
```check
same([len([i for i in range(8) if i!=6]),len([i for i in range(8) if i!=6 and i%2])],[7,4])
```
:::
::::

:::: exercise Test the converse {#ex-2-2} ★★
The editor asserts $E$. Does $N\land P$ follow? Give two models that settle its status.
::: solution
001 and 111 both satisfy the rule and the assertion. The conjunction is false in the first and true in the second. Its status is unknown.
```check
same([int(n and p) for n,p,e in [(0,0,1),(1,1,1)] if e and (not(n and p) or e)],[0,1])
```
:::
::::

:::: exercise Locate a minimal conflict {#ex-2-3} ★★★
Treat the rule as fixed. Show that each of the three observations $N,P,\neg E$ is necessary for their joint conflict.
::: solution
Together they force the forbidden row 110. Drop the observations in the given order, one at a time, and use 010, 100 and 111 respectively. Each row agrees with the two observations kept and satisfies the rule.
```check
holds(all(tuple(int(j==i)^v for j,v in enumerate([1,1,0]))==r and r!=(1,1,0) for i,r in enumerate([(0,1,0),(1,0,0),(1,1,1)])))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a countermodel to $K\models q$ satisfy?
- [ ] Only the query $q$
- [ ] At least one violated fact of $K$
- [x] Every statement in $K$ and also $\neg q$
> The witness must respect the entire knowledge base while falsifying the proposed conclusion.

? What does leaving $P$ unspecified mean?
- [ ] Only a zero is allowed.
- [x] The observation itself imposes no restriction on $P$.
- [ ] Every model has equal probability.
> Other evidence and rules may still determine the value.

? Why check for an empty set of models first?
- [x] Universal tests alone would accept both answers.
- [ ] Every empty set contains one false world.
- [ ] No rules can ever be evaluated.
> An empty set contains no counterexample to either universal statement.
```
