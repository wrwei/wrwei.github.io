---
title: Cosets and Lagrange’s theorem
part: 1
minutes: 65
needs: Subgroups and element orders from Module 2
lead: Start the same clock walk at different marks. Explain why two walks visit either the same set of marks or disjoint sets.
goals:
  - Test whether two elements lie in the same left coset
  - Use a partition to prove Lagrange’s theorem
  - Rule out impossible orders and recognise the limits of divisibility
---

## Move the starting point {#cosets}

On a twelve-mark clock, steps of four from $0$ visit $H=\{0,4,8\}$. Starting at $1$ simply adds $1$ to every mark in $H$. Starting at $5$ visits the same three marks as starting at $1$. The order of visits changes, but the set stays the same.

::: definition Coset and index
Given a subgroup $H\le G$, the **left coset** of $H$ represented by $a\in G$ is $aH=\{ah:h\in H\}$. The **right coset** is $Ha=\{ha:h\in H\}$. The number of distinct left cosets is the **index**, written $[G:H]$. In an additive abelian group both kinds are written $a+H$.
:::

::: example Partition a clock
The four cosets are the rows of this table. Each row groups marks with the same remainder modulo four.

| Representative | Members |
|---|---|
| $0$ | $0,4,8$ |
| $1$ | $1,5,9$ |
| $2$ | $2,6,10$ |
| $3$ | $3,7,11$ |

Only the first row contains the additive identity, so only that row is itself a subgroup.
```check
def shift(i): return {(i+j)%12 for j in (0,4,8)}
same([sorted(shift(i)) for i in range(4)],[[0,4,8],[1,5,9],[2,6,10],[3,7,11]])
same_set(shift(5),shift(1))
```
:::

## Why the rows fit together {#partition}

To decide whether $b\in aH$, solve $b=ah$ for $h$. The only possible value is $a^{-1}b$. Therefore

$$
b\in aH\quad\Longleftrightarrow\quad a^{-1}b\in H.
$$

If $b=ah$ with $h\in H$, then $bH=a(hH)=aH$. Indeed, left multiplication by $h$ sends $H$ onto $H$ because multiplication by $h^{-1}$ reverses it. This proves that every member of a coset can represent it.

Suppose $aH$ and $bH$ share $c$. Both equal $cH$, so overlapping cosets coincide. Every element $a$ lies in $aH$ since $a=ae$. The cosets therefore cover $G$ without overlap once duplicates are removed.

## Counting a finite group {#lagrange}

::: theorem Lagrange’s theorem
For a finite group $G$ and any subgroup $H$, we have

$$
\lvert G\rvert=[G:H]\,\lvert H\rvert.
$$
:::

::: proof
The map $h\mapsto ah$ is a bijection from $H$ to $aH$, with inverse $x\mapsto a^{-1}x$. All the parts of the partition have size $\lvert H\rvert$. Summing their sizes proves the formula.
:::

Take $H=\langle g\rangle$. The order of $g$ divides $\lvert G\rvert$, so $g^{\lvert G\rvert}=e$. If $\lvert G\rvert$ is prime, every nonidentity element has order greater than one, leaving the prime itself as the only possibility. Each such element generates the whole group.

::: pitfall
Divisibility alone cannot produce an element of a specified order. The group of pairs of bits with componentwise addition modulo two has four elements. Doubling any pair gives $(0,0)$, so no element has order four.
:::

## When left and right differ {#sides}

Return to the triangle in [Module 1](module_01_EN.html#triangle). Take $H=\{e,s\}$, the motions fixing corner $0$. Every element of $rH$ sends $0$ to $1$. Yet $sr$ sends $0$ to $2$, so $sr\in Hr$ and $sr\notin rH$. The calculation below makes the distinction visible.

::: widget name=triangle-cosets
The numbers move with the corners. A blue $aH$ or green $Ha$ badge records membership. Start with the subgroup fixing $0$ and $a=r$. Both cosets contain $r$, but only one contains $rs$. Why does this overlap agree with our proof about left cosets? Switch to the rotation subgroup and test every representative.
:::

The partition proof compared **two left cosets of the same subgroup**. It makes no such assertion about one left coset and one right coset. We write the six motions as $e,r,r^2,s,rs,r^2s$, with $r^2s=sr$ by tracing the three corners.

::: compute Enumerate a partition
A frozen set ignores the order of its entries and can itself belong to a set. This lets us discard repeated cosets.
```python
from itertools import permutations

def mul(p, q):
    return tuple(p[i] for i in q)

G = list(permutations(range(3)))
H = [(0, 1, 2), (0, 2, 1)]
r = (1, 2, 0)
left = {frozenset(mul(g, h) for h in H) for g in G}
print(len(left), sorted(map(len, left)))
print(sorted(mul(r, h) for h in H))
print(sorted(mul(h, r) for h in H))
```
```output
3 [2, 2, 2]
[(1, 0, 2), (1, 2, 0)]
[(1, 2, 0), (2, 1, 0)]
```
Read the first entry of each tuple in the last two lines. Which set keeps it constant?
:::

## Exercises {#exercises}

:::: exercise Same row? {#ex-3-1} ★
In $\Z/18\Z$ take $H=\langle6\rangle$. Which of $5,11,14,17$ belong to $5+H$?
::: solution
We have $H=\{0,6,12\}$. Subtracting $5$ gives $0,6,9,12$ respectively. The value $9$ fails the membership test, leaving $5,11,17$.
```check
same([i for i in (5,11,14,17) if (i-5)%18 in (0,6,12)],[5,11,17])
```
:::
::::

:::: exercise Rule out an order {#ex-3-2} ★★
A group has $35$ elements and $g^{10}=e$ with $g\ne e$. Find the order of $g$ and the index of its cyclic subgroup.
::: solution
The order divides $10$ by the first-return argument and divides $35$ by Lagrange’s theorem. It divides their gcd $5$ and cannot be $1$, so it is $5$. The index is $35/5=7$.
```check
same(gcd(35,10),5)
same(35//5,7)
```
:::
::::

:::: exercise Two cosets on either side {#ex-3-3} ★★★
If a subgroup $H$ has index two, prove $aH=Ha$ for every $a\in G$, even when $G$ is infinite.
::: solution nocheck
Inversion sends each left coset $gH$ to the right coset $Hg^{-1}$ and reverses itself. There are therefore two right cosets too. For $a\in H$, both cosets equal $H$. Otherwise the two left cosets are $H$ and its complement, so $aH$ is that complement. The same reasoning on the right gives $Ha=G\setminus H$.
:::
::::

## Check yourself {#quiz}

```quiz

? Which test is equivalent to $aH=bH$?
- [ ] $ab\in H$
- [x] $a^{-1}b\in H$
- [ ] $a=b$
> It is enough and necessary for $b$ to belong to $aH$.

? A subgroup of order six has index five. How large is the group?
- [x] $30$
- [ ] $11$
- [ ] $6$
> There are five disjoint cosets with six members each.

? Which group must be cyclic?
- [ ] Every group of order four
- [ ] Every group of order six
- [x] Every group of order seven
> Seven is prime. The bit-pair group and the triangle group give counterexamples for the other two choices.
```
