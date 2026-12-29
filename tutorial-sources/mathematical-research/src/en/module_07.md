---
title: Writing a proof and responding to review
part: 3
minutes: 80
needs: The classification and construction in Modules 5–6
lead: A correct formula can survive a faulty proof. Review a short draft, write a repair that can be checked line by line and distinguish a mathematical objection from a request for clearer exposition.
goals:
  - Organise a short paper around its logical dependencies
  - Identify the earliest unsupported step in a draft
  - Use explicit counterexamples and revisions to answer a report
---

## Change the order of the notebook {#structure}

A notebook records the route you took. A reader needs enough of the route to see why the question matters and enough of the argument to check the answer. Start with one example, then state the definitions and the precise result. Put any computation that motivated the conjecture where it helps the argument without interrupting the proof.

Try this sequence for a two-page note. Give each paragraph a single task.

1. **Question.** Exhibit two seven-vertex trees with three leaves and different diameters. Ask which measurements can occur together.
2. **Statement.** Declare finite simple unweighted trees, define $n,f,d,h,s$ and state the if-and-only-if result with its integer ranges.
3. **Context.** Cite [the extremal question studied by Qiao and Zhan](module_04_EN.html#search). Explain the relation between that question and the feasibility interval.
4. **Necessity.** Count the leaves and internal vertices for one bound. Give the centre argument and the covering inequality for the other.
5. **Sufficiency.** Describe the construction for arbitrary admissible integers. Prove that it reaches the required order while preserving the leaf count and diameter. End with the numerical example as a check.

## Read as a referee {#draft}

Here is a draft paragraph written for this exercise. Mark the first assertion you cannot justify before reading the review.

> Every tree has a central vertex from which each leaf lies at distance at most half the diameter. The paths to the leaves partition the edges. Hence the maximum number of vertices is one plus half the product of the leaf count and diameter, rounded down. Add vertices wherever needed to get all smaller sizes.

::: example A review with four distinct objections nocheck
**First sentence.** The path on four vertices has diameter three. Each middle vertex is two edges from one endpoint. The proposed maximum distance $3/2$ is impossible. Treat the middle edge separately.

**Second sentence.** Two leaf paths can share a stem. The [six-vertex example](module_05_EN.html#failure) disproves the claim of a partition even for an even diameter. Replace the equality of counts by an inequality and justify coverage.

**Third sentence.** A bound becomes a maximum only after a witness is given. Four leaves and diameter three yield a maximum of six, while the draft predicts seven.

**Last sentence.** Extending an endpoint of a longest path increases the diameter. Attaching an extra leaf at an internal vertex increases the leaf count. Specify exactly which operation preserves both quantities, when it may be used and how many vertices it permits.
:::

## Make the repair testable {#repair}

For the last sentence a replacement paragraph can be short.

> Leave two arms of lengths $h+s$ and $h$ fixed. The other $f-2$ arms start with length one. Extend these arms in turn, using at most $h-1$ additional edges per arm until the required $r=n-(d+f-1)$ edges have been added. The hypothesis $0\le r\le(f-2)(h-1)$ guarantees room. Each extension replaces one leaf by another. The two fixed arms remain a longest path because no other arm exceeds $h$.

::: compute Check a proposed edit with small cases
A second reader suggests making the upper inequality strict. Compare the original and proposed statements with explicit witnesses from Module 6. The calculation tests whether the edit removes a possible case.
```python
def arms(n, f, d):
    if d < 2 or f < 2:
        return None
    h, s = divmod(d,2)
    if not d+f-1 <= n <= 1+s+f*h:
        return None
    lengths = [h+s,h]
    extra = n-(d+f-1)
    for _ in range(f-2):
        increment = min(h-1,extra)
        lengths.append(1+increment)
        extra -= increment
    assert extra == 0
    return lengths

for f, d in [(2, 3), (4, 4), (4, 5), (5, 7)]:
    h, s = divmod(d,2)
    upper = 1+s+f*h
    witness = arms(upper,f,d)
    size = 1+sum(witness)
    assert len(witness) == f and sum(sorted(witness)[-2:]) == d
    print(witness, size, size <= upper, size < upper)
```
```output
[2, 1] 4 True False
[2, 2, 2, 2] 9 True False
[3, 2, 2, 2] 10 True False
[4, 3, 3, 3, 3] 17 True False
```
:::

## A response that settles the issue {#response}

A reply should let the reviewer locate a change and determine whether it addresses the objection. For a mathematical error, supply the corrected statement and the reason it holds. For a suggested change you decline, provide a counterexample or an explanation. For a request for clarification, point to the definition or new intermediate step.

::: example Sample response to the inequality suggestion nocheck
“We have retained the non-strict upper bound in the theorem. Four arms of length two at one hub give nine vertices, four leaves and diameter four, exactly attaining the bound. We have added this example after the proof and made the equality case explicit in the preceding lemma.”
:::

## Exercises {#exercises}

:::: exercise A title with a precise promise {#ex-7-1} ★
Replace “A remarkable theorem about networks” with a title specific to this investigation.
::: solution nocheck
“Which orders, leaf counts and diameters occur together in a tree?” names the objects, the three measurements and the existence question. It makes no claim of novelty.
:::
::::

:::: exercise Locate a missing argument {#ex-7-2} ★★
A draft says “All arms have length at most $h+s$, so the diameter is at most $2h+s$.” Is this justified?
::: solution
For $s=1$ the stated information allows two arms of length $h+1$, giving diameter $2h+2$. Add that at most one arm has length greater than $h$.
```check
same(2*(3+1)-(2*3+1),1)
```
:::
::::

:::: exercise Respond to a proposed simplification {#ex-7-3} ★★★
A reviewer wants to remove the case $f=2$ from the proof because a tree with two leaves has no branching vertex. How can the proof keep it?
::: solution nocheck
Clarify that the chosen hub is a designated vertex where the two paths meet. It need not have degree greater than two. Here it lies on the path, there are zero extra arms and the surplus is forced to zero. No separate existence argument is required.
:::
::::

## Check yourself {#quiz}

```quiz
? Which tree first disproves the opening sentence of the draft among trees of order at least three?
- [x] The four-vertex path.
- [ ] The three-vertex path.
- [ ] The five-vertex star.
> Its radius is two and half its diameter is only one and a half.

? What needs to be supplied before calling an upper bound a maximum?
- [ ] One example below the bound.
- [ ] A second name for the bound.
- [x] An example attaining the bound within the stated class.
> The maximum must itself be attained.

? Which reply addresses a mathematical objection most directly?
- [ ] Report how long the paper took to write.
- [x] Identify the disputed step and give a corrected argument or counterexample.
- [ ] Repeat the conclusion in larger type.
> The reviewer needs to be able to verify the step.
```
