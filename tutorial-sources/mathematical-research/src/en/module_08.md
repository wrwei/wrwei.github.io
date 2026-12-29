---
title: Project — a short paper and a seminar talk
part: 3
minutes: 120
needs: The classification in Module 6, integer division and the review in Module 7
lead: Reverse the optimisation question. Given a vertex budget and a fixed number of leaves, find the smallest diameter. Write one argument for a reader and another for a live audience.
goals:
  - State an equivalent form of a published result and prove the translation
  - Write a short argument establishing optimality and a construction
  - Prepare a talk that makes the parity change visible
---

## Work on a fresh page first {#project}

Fix $n\ge3$ and $2\le f\le n-1$. Find the minimum diameter $D(n,f)$. Write a conjecture in terms of quotient and remainder when $n-1$ is divided by $f$. Try the four orders $13,14,15,16$ with $f=4$. Before reading the solution, draw trees of minimum diameter and explain why a smaller diameter is impossible.

This is a reconstruction of [Qiao and Zhan’s Theorem 3, page 368](https://dml.cz/bitstream/handle/10338.dmlcz/150406/CzechMathJ_72-2022-2_4.pdf#page=5). Our route uses the centre bound and integer division. When writing your paper, identify the result you are deriving and cite the source next to its first use.

## A model argument {#solution}

::: theorem The two longest arms
Let $n-1=qf+r$ with $0\le r<f$. Under the stated hypotheses $q\ge1$, and

$$
D(n,f)=2q+\min(r,2).
$$
:::

::: proof
Construct a hub with $r$ arms of length $q+1$ and $f-r$ of length $q$. All arms are nonempty and their total length is $n-1$. Their tips are precisely the $f$ leaves. The longest two arms have total length $2q$ when $r=0$, $2q+1$ when $r=1$, and $2q+2$ when $r\ge2$. This proves the proposed value can be attained.

By the [covering bound](module_05_EN.html#bound), a tree of diameter $d=2h+s$ has at most $C(d)=fh+s$ edges. This function increases strictly for integer $d\ge2$. From even to odd it gains one. From odd to even it gains $f-1\ge1$. Therefore we need only exclude the diameter one less than the proposed value, provided it is at least two.

- For $r=0$ and $q>1$, $C(2q-1)=f(q-1)+1<fq=n-1$. If $q=1$ and $r=0$, the construction has diameter two, already the minimum for $n\ge3$.
- For $r=1$, $C(2q)=fq<n-1$.
- For $r\ge2$, $C(2q+1)=fq+1<n-1$.

A tree on $n$ vertices needs exactly $n-1$ edges. Each smaller diameter falls short of that requirement, proving minimality.
:::

To compare this formula with the three cases in [Theorem 3](https://dml.cz/bitstream/handle/10338.dmlcz/150406/CzechMathJ_72-2022-2_4.pdf#page=5), first set $n=f+1$. Then $q=1$ and $r=0$, giving diameter two. When $n=kf+2$, we have $q=k$ and $r=1$, giving $2k+1$. In the remaining range $kf+3\le n\le(k+1)f+1$, the result is $2k+2$. Below the upper endpoint we have $q=k$ and $r\ge2$. At the endpoint the quotient increases to $k+1$ and the remainder returns to zero, giving the same diameter.

::: compute Check the inverse calculation
Search the full interval criterion from Module 6 for the first feasible diameter. Compare it with the formula and the balanced construction. This is a consistency check between consequences of the same argument. Module 3 gives a separate small-case check directly on graphs.
```python
def feasible(n, f, d):
    h, s = divmod(d,2)
    return d+f-1 <= n <= 1+s+f*h

def optimal(n,f):
    q, r = divmod(n-1,f)
    lengths = [q+1]*r + [q]*(f-r)
    value = 2*q + min(r,2)
    assert sum(lengths[:2]) == value and sum(lengths) == n-1
    return value, lengths

for n in range(13,17):
    print(n, optimal(n,4))
tested = 0
for n in range(3,101):
    for f in range(2,n):
        first = next(d for d in range(2,n) if feasible(n,f,d))
        assert optimal(n,f)[0] == first
        tested += 1
print('checked', tested)
```
```output
13 (6, [3, 3, 3, 3])
14 (7, [4, 3, 3, 3])
15 (8, [4, 4, 3, 3])
16 (8, [4, 4, 4, 3])
checked 4851
```
:::

::: widget name=balanced-arms
Start with a star and distribute each new vertex to a shortest arm. At four leaves, compare adding 8, 9, 10 and 11 vertices. The horizontal axis counts added vertices. A white dot marks the tip of an arm of length $q+1$.
:::

## A paper a classmate could reproduce {#paper}

Write a two-page note and a separate computational appendix. State the question in the title. In a short abstract name the two fixed quantities, give the formula and mention the two ideas needed to prove it. Cite the known theorem in the introduction. Give your own explanation of the proof, including the smallest allowed order and the case of two leaves. The appendix should give the search range, input conventions, code, expected output and a sentence about what the check leaves unproved.

Ask a classmate to mark the first place where an implication is unclear. Keep the original paragraph and the revision together, with one sentence explaining what changed. A reader who can now reconstruct both inequalities provides evidence that the revision helped.

## An eight-minute seminar {#talk}

Design a talk for someone who knows trees and distances. Keep a drawing of the four-arm construction visible. Change only the arm receiving the next vertex. Here is one rehearsal plan.

| Minutes | Show | Ask the audience |
| --- | --- | --- |
| 0–2 | Four arms of length three | What happens to the diameter when one new vertex arrives? |
| 2–4 | The next three orders and the formula | Why does the third extension leave the diameter unchanged? |
| 4–7 | One central vertex or one central edge | Can a diameter one smaller hold all the edges? |
| 7–8 | The original question and the source | Does every optimal tree have these same arm lengths? |

Rehearse the last question even if nobody asks it. For $n=11,f=4$ the balanced lengths $3,3,2,2$ and the lengths $3,3,3,1$ both attain diameter six. The unique hub has different distances to its four leaves in the two examples. An optimum value need not specify a unique optimiser. For additional presentation exercises see the [MAA Mathematical Communication collection](https://mathcomm.org/teaching-presentations/).

## Exercises {#exercises}

:::: exercise An abstract in two sentences {#ex-8-1} ★
Write two sentences summarising the theorem and its proof without claiming priority.
::: solution nocheck
“Following Qiao and Zhan (2022), we determine the minimum diameter of a tree on $n\ge3$ vertices with $2\le f<n$ leaves as $2q+\min(r,2)$, where $n-1=qf+r$ and $0\le r<f$. Balanced arms attain this value, while counting paths from the centre excludes every smaller diameter.” Include the full reference in the note.
:::
::::

:::: exercise Count and interpret the tests {#ex-8-2} ★★
How many pairs are checked by the script? For which pairs is the minimum diameter odd?
::: solution
There are $\sum_{n=3}^{100}(n-2)=4851$ pairs. The minimum is odd exactly at $r=1$, that is, when $n-2$ is a multiple of $f$.
```check
same(sum(n-2 for n in range(3,101)),4851)
same((14-1)%4,1)
```
:::
::::

:::: exercise A question after the talk {#ex-8-3} ★★★
Can the same proof give the largest possible diameter for fixed $n,f$?
::: solution
By the count of internal vertices $d\le n-f+1$. Form a path of that length and attach $f-2$ leaves at one internal vertex. Its order is $d+1+f-2=n$ and its diameter remains $d$. This proves the maximum is $n-f+1$ throughout the stated range.
```check
same((15-4+1)+1+4-2,15)
```
:::
::::

## Check yourself {#quiz}

```quiz
? For n equal to 14 and f equal to four, what is the minimum diameter?
- [ ] $6$
- [x] $7$
- [ ] $8$
> The arm lengths are 4, 3, 3 and 3.

? What must a proof of a minimum supply?
- [x] A construction attaining that value and a proof that smaller values are impossible.
- [ ] Only a picture with that value.
- [ ] Only a lower bound.
> Each half resolves a different inequality.

? Why might two talks showing different trees both be correct?
- [ ] Each tree can choose its own definition of distance.
- [ ] The theorem has no fixed input conditions.
- [x] More than one tree can attain the same minimum.
> The result determines an optimal value without asserting uniqueness.
```
