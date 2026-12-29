---
title: Outer measure and Lebesgue measure
part: 1
minutes: 95
needs: Modules 1 and 2 and the least upper bound property
lead: Construct length from interval covers and prove why a dense set can still have length zero.
goals:
  - Derive an outer measure from countable covers
  - Prove that measurable cuts give a countably additive measure
  - Compute lengths of intervals and countable sets
---

## Cover first and ask about additivity later {#outer}

How long is $\Q\cap[0,1]$? Any single interval covering it must have length at least one. But if we can use countably many intervals, we can spend half a budget on the first rational, a quarter on the second and so on. The definition of length needs to say which covers count.

::: definition Lebesgue outer measure
For any $E\subseteq\R$ set
$$
m^*(E)=\inf\left\{\sum_j(b_j-a_j):E\subseteq\bigcup_j[a_j,b_j),\ a_j<b_j\right\},
$$
using finite or countable covers by bounded half-open intervals. The empty cover is allowed for the empty set. Infinite cost is permitted.
:::

This function vanishes on $\varnothing$ and is monotone, since any cover of a larger set covers a smaller one. It is also countably subadditive. To see this, suppose $\sum_n m^*(E_n)<\infty$, as the other case gives a trivial upper bound. For each $n\ge1$ choose a cover costing less than $m^*(E_n)+\varepsilon 2^{-n}$. Combining the covers gives a countable cover of the union costing at most $\sum_n m^*(E_n)+\varepsilon$. Let $\varepsilon$ decrease to zero.

## Does the definition return the expected length? {#interval}

::: theorem Length of a half-open interval
For $a<b$, $m^*([a,b))=b-a$.
:::

::: proof
Using the interval itself gives the upper bound. For the other direction take any cover of finite cost $C$. Enlarge each $[a_j,b_j)$ to $(a_j-\varepsilon 2^{-j},b_j)$ for $j\ge1$. The resulting open intervals have total length at most $C+\varepsilon$.

Fix $a<c<b$. Finitely many of these open intervals cover $[a,c]$. Indeed, if no finite subcover existed, bisect $[a,c]$ and retain a closed half having no finite subcover. Repeat. The nested halves shrink to a common point by completeness. An open interval covering that point eventually contains a whole retained half, a contradiction.

The finite cover costs at least $c-a$. Start at $a$, choose an interval covering the current position and move to its right endpoint. If still short of $c$, repeat. The position increases strictly, so no interval is reused, and each advance costs at least its distance. Consequently $c-a\le C+\varepsilon$. Let $c\uparrow b$ and then $\varepsilon\downarrow0$. Every cover costs at least $b-a$.
:::

## Which sets split every test set fairly? {#cuts}

::: definition Carathéodory criterion
A set $A\subseteq\R$ is **Lebesgue measurable** if for every $T\subseteq\R$,
$$
m^*(T)=m^*(T\cap A)+m^*(T\setminus A),
$$
where $T$ may be any test set. Subadditivity gives the inequality $\le$ automatically. The work is in proving $\ge$.
:::

For $A=(-\infty,t)$, split every interval of a cover at $t$. The resulting half-open pieces cover the two parts and their total cost is unchanged. Hence the sum of the two outer measures is at most the cost of any cover of $T$. Taking the infimum proves measurability of the ray.

::: theorem Lebesgue measure
The measurable sets form a sigma-algebra containing all Borel sets. Restricting $m^*$ to them gives a measure $m$, called Lebesgue measure.
:::

::: proof
The empty set passes the test and complements exchange the two pieces. If $A,B$ are measurable, split $T$ first by $A$ and then split $T\setminus A$ by $B$. The first two pieces $T\cap A$ and $(T\setminus A)\cap B$ cover $T\cap(A\cup B)$. By subadditivity their total outer measure is at least that of the union piece. This proves the required inequality for $A\cup B$ and gives closure under finite set operations.

For disjoint measurable $A_n$ put $A=\bigcup_n A_n$. Split off the first $N$ pieces successively. The remaining piece contains $T\setminus A$, so
$$
m^*(T)\ge\sum_{n=1}^N m^*(T\cap A_n)+m^*(T\setminus A).
$$
Let $N\to\infty$. Subadditivity bounds $m^*(T\cap A)$ by the resulting series, proving measurability of $A$. Taking $T=A$ gives countable additivity together with the reverse bound from subadditivity. General countable unions reduce to disjoint ones by removing prior sets as in Module 2. Since the open left rays generate the Borel sets by complements, countable unions and intersections, all Borel sets are measurable.
:::

## How dense can a null set be? {#null}

A singleton fits in an interval of arbitrarily small length. Every countable set therefore has outer measure zero by subadditivity. In fact any $Z$ of outer measure zero passes the cut test, since $m^*(T\cap Z)=0$ and $m^*(T\setminus Z)\le m^*(T)$. This applies to every subset of $Z$. Such a measure is called **complete**.

::: compute Budget a countable cover
List the rationals of $[0,1]$ by increasing denominator in reduced form. Give the $j$th point an interval starting there of length $\varepsilon 2^{-j}$. Print the cost so far and the budget left for all remaining points.
```python
from fractions import Fraction
from math import gcd

eps = Fraction(1, 100)
spent = Fraction(0)
j = 0
for q in range(1, 6):
    for p in range(q + 1):
        if gcd(p, q) == 1:
            j += 1
            spent += eps / 2**j
    print(q, j, spent, eps - spent)
```
```output
1 2 3/400 1/400
2 3 7/800 1/800
3 5 31/3200 1/3200
4 7 127/12800 1/12800
5 11 2047/204800 1/204800
```
The finite output illustrates a rule for every denominator. The infinite geometric bound proves the claim for all rationals.
:::

## Exercises {#exercises}

:::: exercise Change the endpoints {#ex-3-1} ★
What are $m([2,5])$ and $m((2,5))$?
::: solution nocheck
Both equal $3$. They differ from $[2,5)$ only by singletons, which have measure zero.
:::
::::

:::: exercise Remove the rational points {#ex-3-2} ★★
Compute $m([0,1]\setminus\Q)$. Why is its complement in $[0,1]$ dense despite having zero measure?
::: solution nocheck
Subtract the zero measure of the countable rationals from $1$. Every open subinterval contains a rational by the Archimedean property. Density asks only for a point in every interval and places no lower bound on the required total length.
:::
::::

:::: exercise Translate an arbitrary test set {#ex-3-3} ★★★
For $h\in\R$ prove $m^*(E+h)=m^*(E)$ and deduce that translations preserve measurability.
::: solution nocheck
Translating all intervals preserves cost, giving $m^*(E+h)\le m^*(E)$. Translate back by $-h$ for the reverse inequality. For measurable $A$ apply its cut test to $T-h$ and translate both pieces back by $h$. The resulting equality is the test for $A+h$ on $T$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which sets have an outer measure?
- [x] Every subset of $\R$
- [ ] Only intervals
- [ ] Only countable sets
> The infimum over covers is defined before applying the cut test.

? Why distribute the excess cover cost as $\varepsilon 2^{-n}$?
- [ ] It makes the covered sets disjoint.
- [ ] It forces every infimum to be attained.
- [x] It keeps the total excess at most $\varepsilon$.
> The geometric weights sum to one.

? Which fact makes Lebesgue measure complete?
- [ ] Every open interval has finite length.
- [x] Every subset of a null set is measurable.
- [ ] Every dense set has positive measure.
> All those subsets have outer measure zero and pass the cut test.
```
