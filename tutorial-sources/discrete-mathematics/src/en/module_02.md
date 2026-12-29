---
title: Inclusion–exclusion and forbidden positions
part: 1
minutes: 50
needs: Module 1
lead: Correct a double count, then find the chance that nobody draws their own name.
goals:
  - Derive the alternating signs in inclusion–exclusion
  - Distinguish intersections from exact membership counts
  - Count permutations without fixed points
---

## Count what went wrong {#union}

Among 30 students, 18 take calculus and 15 take algebra. Seven take both. The sum 33 includes those seven twice. Subtracting one copy gives $18+15-7=26$ students taking at least one course, leaving four taking neither.

With three courses, first add all three sizes and subtract the three pairwise intersections. A student in all three now contributes $3-3=0$. Add back the triple intersection once. In particular, a pairwise intersection includes students who also take the third course.

## Why the signs alternate {#principle}

Let $A_1,\ldots,A_m$ be sets of unwanted outcomes inside a finite set $U$. For a subset $J$ of the indices put $A_J=\bigcap_{j\in J} A_j$, with $A_\varnothing=U$. The number avoiding all unwanted outcomes is

$$
\sum_{J\subseteq\{1,\ldots,m\}}(-1)^{|J|}|A_J|.
$$

::: proof
Follow a single outcome. If it belongs to no unwanted set, it contributes 1 from the empty index set alone. Otherwise pick one unwanted set containing it, say $A_i$. For every term containing the outcome but with $i$ absent from its index set, the term obtained by adding $i$ contains the same outcome with the opposite sign. Every contribution cancels with its partner.
:::

## A name exchange {#derangements}

Four people draw one name each without replacement. Assume all $4!$ permutations are equally likely. Let $A_i$ say person $i$ gets their own name. If we require a chosen set of $j$ people to get their names, the other $4-j$ names may be assigned in $(4-j)!$ ways. Some of those people could also get their own names.

::: example No fixed point
A permutation with no fixed point is a **derangement**. Grouping the sum by $j$ gives the number $D_4$ of derangements.

$$
D_4=24-4(6)+6(2)-4(1)+1=9.
$$

The probability is $9/24=3/8$. Multiplying $(3/4)^4$ would assume independence. For example, the chance that person 2 draws their own name is $1/4$. Given that person 1 drew their own name, it rises to $1/3$. The two fixed-point events are dependent, as are their complements.
```check
same(sum((-1)**j*binomial(4,j)*factorial(4-j) for j in range(5)),9)
same(Rational(9,24),Rational(3,8))
```
:::

::: compute Compare the sum with enumeration
The code uses zero-based positions. The test inside all requires every position to change. Try extending the range by one and predict which method will grow more expensive.
```python
from itertools import permutations
from math import comb, factorial

for n in range(7):
    total = sum((-1)**j * comb(n, j) * factorial(n-j)
                for j in range(n+1))
    count = sum(all(i != x for i, x in enumerate(p))
                for p in permutations(range(n)))
    assert total == count
    print(n, total)
```
```output
0 1
1 0
2 1
3 2
4 9
5 44
6 265
```
The sum uses $n+1$ terms after we group by size. Enumeration visits $n!$ permutations. Both methods count the empty permutation once when $n=0$.
:::

## Exercises {#exercises}

:::: exercise One course only {#ex-2-1} ★
In the opening example, how many students take exactly one course?
::: solution
There are $18-7=11$ in calculus alone and $15-7=8$ in algebra alone. The disjoint total is 19.
```check
same(18+15-2*7,19)
```
:::
::::

:::: exercise Exactly one fixed point {#ex-2-2} ★★
How many permutations of four names fix exactly one name?
::: solution
Choose the fixed name in four ways, then derange the other three. The two nontrivial cyclic shifts are their only derangements, so the answer is $4D_3=8$.
```check
same(4*(6-3*2+3-1),8)
```
:::
::::

:::: exercise Onto three labels {#ex-2-3} ★★★
How many functions from a four-element set onto a three-element set exist?
::: solution
There are $3^4$ functions. For each of the three labels there are $2^4$ functions missing it. Each pair of missing labels leaves one constant function, and no function misses all three. The result is $81-48+3=36$.
```check
same(3**4-3*2**4+3,36)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How often should someone in all three sets count in their union?
- [ ] Twice
- [ ] Three times
- [x] Once
> Inclusion–exclusion gives $3-3+1=1$.

? What does $A_1\cap A_2$ require?
- [ ] Only people 1 and 2 get their own names
- [x] At least people 1 and 2 get their own names
- [ ] Exactly one of them gets their own name
> An intersection imposes no extra condition on the others.

? Among five people, three specified people must draw their own names. How many permutations meet this requirement?
- [x] $2!$
- [ ] $3!$
- [ ] $\binom53$
> Only two names remain free to permute.
```
