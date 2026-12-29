---
title: Symbolic dynamics and chaos
part: 4
minutes: 110
needs: Modules 1 and 2, geometric series and elementary continuity
lead: Encode an orbit as a sequence of two symbols, prove three precise properties of chaotic motion and see why a rounded orbit can mislead.
goals:
  - Construct a continuous correspondence between a Cantor set and binary sequences
  - Prove mixing, density of periodic points and sensitivity on an invariant set
  - Distinguish a mathematical orbit from finite-precision evidence
---

## A map with two surviving branches {#cantor}

Return to discrete time and consider the continuous piecewise linear map on $[0,1]$ given by
$$
F(x)=
\begin{cases}
3x,&0\le x\le1/3,\\
2-3x,&1/3\le x\le2/3,\\
3x-2,&2/3\le x\le1 .
\end{cases}
$$
The formulas agree at the endpoints of the pieces. We study initial points whose orbits never enter the open middle third. Define
$$
K=\{x\in[0,1]:F^j(x)\in[0,1/3]\cup[2/3,1]\quad\forall j\ge0\}.
$$
It is closed as an intersection of closed preimages, hence compact. By construction $F(K)\subseteq K$. Every $x\in K$ has two preimages in $K$, namely $x/3$ and $(x+2)/3$. Thus $F(K)=K$.

At the first step keep the two outer thirds. At each subsequent step impose the same rule in each surviving interval since $F$ maps each outer third linearly onto the full unit interval. After $n$ tests we have $2^n$ disjoint closed intervals of length $3^{-n}$. Their nested intersection is the middle-thirds **Cantor set**.

## The itinerary determines the point {#coding}

Assign symbol $0$ to the left third and $1$ to the right third. For $x\in K$ let $s_j$ denote the symbol visited at time $j$. Write $\Sigma=\{0,1\}^{\{0,1,2,\ldots\}}$ for the set of infinite one-sided sequences and $\sigma(s_0,s_1,\ldots)=(s_1,s_2,\ldots)$ for the left shift. The map on the symbols simply forgets the first visit.

::: theorem Coding the surviving set
The function $\pi:\Sigma\to K$ defined by
$$
\pi(s)=\sum_{j=0}^\infty\frac{2s_j}{3^{j+1}}
$$
is a bijection satisfying $F(\pi(s))=\pi(\sigma s)$. In the metric where two distinct sequences at first differing index $j$ have distance $2^{-j}$, both $\pi$ and its inverse are continuous.
:::

::: proof
The tail after the first $n$ digits lies between zero and $3^{-n}$ by geometric summation. Thus the first symbol puts the point in the correct outer third. Multiplication by three and subtraction of $2s_0$ leaves exactly the shifted sum. All later iterates stay in the outer thirds as well. Conversely a point $x\in K$ satisfies $x=(2s_0+F(x))/3$. Repeating this relation $n$ times gives the first $n$ terms of the series plus $F^n(x)/3^n$, whose magnitude tends to zero.

When two codes first differ at $j$, their leading difference $2/3^{j+1}$ can be offset by at most $1/3^{j+1}$ from all later terms. Hence the points differ by at least $3^{-(j+1)}$. This proves injectivity. Sharing $n$ initial symbols bounds the spatial distance by $3^{-n}$, and spatial distance below $3^{-n}$ forces agreement of those $n$ symbols. These estimates give continuity both ways.
:::

Such a continuous bijection with continuous inverse intertwining two dynamics is a **topological conjugacy**. Here only ternary digits zero and two enter the series. The lower bound resolves the usual ambiguity of expansions at endpoints within this restricted alphabet.

## Three observable consequences {#chaos}

Use the topology of $K$. A **cylinder** specifies a finite initial word and allows arbitrary later symbols. The distance estimates show every nonempty relatively open set contains a cylinder. In the claims below, neighbourhoods and open sets are always relative to $K$.

**Dense periodic points.** Inside a cylinder starting with a nonempty word $w$, repeat $w$ forever. The shift returns after the length of $w$, so the coded point is periodic. Its least period divides that length and may be smaller. This places a periodic point in every nonempty open set.

**Topological mixing.** Given nonempty open sets $U,V$, choose cylinders inside them with initial words $u,v$. For every $n$ at least the length of $u$, start a sequence with $u$, fill any intervening symbols arbitrarily and place $v$ starting at index $n$. Its point lies in $U$ and after $n$ steps lies in $V$. Thus $F^n(U)\cap V\ne\varnothing$ for all sufficiently large $n$. The starting point can depend on $n$.

**Sensitive dependence.** Given $x\in K$ and any radius $\varepsilon>0$, choose $n$ with $3^{-n}<\varepsilon$. Preserve its first $n$ symbols but change symbol $n$. The resulting $y$ is within $\varepsilon$ of $x$, yet after $n$ steps the two images occupy opposite outer thirds, separated by at least $1/3$. We can use any fixed sensitivity constant strictly below $1/3$.

These results imply chaos in the sense of Devaney, which asks for topological transitivity, dense periodic points and sensitivity. Mixing implies transitivity since an intersection at some time suffices for the latter. Compare Module 1's irrational rotation. Its orbits are dense and it preserves distance, so it cannot have sensitive dependence. A complicated trace alone would not distinguish these systems.

## An exact orbit and a rounded one {#experiment}

Take the repeating symbol word $001$. In ternary this corresponds to the repeating digits $002$, so the exact initial value is $2/(3^3-1)=1/13$. The orbit is
$$
\frac1{13}\longmapsto\frac3{13}\longmapsto\frac9{13}\longmapsto\frac1{13}.
$$
As long as two states lie on the same linear branch, one step triples their distance. This explains why an extremely accurate starting value may be inadequate for predicting many future symbols. Once the branches differ, this local argument no longer gives the next error.

::: compute Locate the first itinerary disagreement
Compare exact rational arithmetic with the same recurrence using binary floating-point numbers. The branch labels are $0$ for the left third, $1$ for the right third and $-1$ for the open middle third. Stop as soon as the two branch labels differ.
```python
from fractions import Fraction

def branch(x):
    if 3*x <= 1:
        return 0
    if 3*x >= 2:
        return 1
    return -1

def update(x):
    side = branch(x)
    return 3*x if side == 0 else (3*x-2 if side == 1 else 2-3*x)

exact = Fraction(1,13)
rounded = float(exact)
for n in range(80):
    if n % 10 == 0 or branch(exact) != branch(rounded):
        print(n, exact, f"{rounded:.8f}", branch(exact), branch(rounded))
    if branch(exact) != branch(rounded):
        break
    exact, rounded = update(exact), update(rounded)
```
```output
0 1/13 0.07692308 0 0
10 3/13 0.23076923 0 0
20 9/13 0.69230766 1 1
30 1/13 0.07483911 0 0
35 9/13 0.18590383 1 0
```
Here the first disagreement occurs at step $35$. The exact point is on the right and the rounded one is already on the left. This time depends on the arithmetic and ordering of operations. The exact period-three proof used rational identities. The existence of nearby separating points does not say that every perturbation must grow forever.
:::

## Exercises {#exercises}

:::: exercise A two-symbol word {#ex-8-1} ★
Find the point with repeating code $01$ and verify its least period.
::: solution
Its ternary digits repeat $02$, giving $2/(3^2-1)=1/4$. The next value is $3/4$, and $3(3/4)-2=1/4$. Since the two states differ, the least period is two.
```check
same(Rational(2,3**2-1),Rational(1,4))
same(3*(3*Rational(1,4))-2,Rational(1,4))
same(3*(3*(3*Rational(1,13)))-2,Rational(1,13))
```
:::
::::

:::: exercise Count period-three orbits {#ex-8-2} ★★
How many points of $K$ satisfy $F^3(x)=x$? How many distinct orbits have least period three?
::: solution
The first three symbols determine a repeating sequence, giving $2^3=8$ points. Of these, two constant codes are fixed points. The remaining six points have least period three because only one and three divide three. Grouping them by cyclic shift gives two orbits.
```check
from itertools import product
words = list(product((0,1), repeat=3))
period3 = [w for w in words if w != w[1:]+w[:1]]
same(len(words),8)
same(len(period3),6)
same(len({min(w,w[1:]+w[:1],w[2:]+w[:2]) for w in period3}),2)
```
:::
::::

:::: exercise Construct one dense orbit {#ex-8-3} ★★★
Build one sequence whose orbit under the shift is dense. Why can it never become periodic?
::: solution nocheck
Concatenate all words of length one, then all words of length two, and so on, using any fixed order within each length. Every finite word begins at some position, so some shift enters its cylinder. This makes the orbit dense. An eventually periodic sequence has only finitely many different shifts, which cannot meet all of the $2^n$ disjoint cylinders of length $n$ for every $n$.
:::
::::

## Check yourself {#quiz}

```quiz
? What does one application of $F$ do to the code on $K$?
- [x] Remove the first symbol and shift left
- [ ] Reverse the word
- [ ] Replace every symbol by zero
> One step discards the current visit and advances to the next.

? In the mixing proof, which quantity may depend on the chosen time $n$?
- [ ] The definition of the map
- [x] The starting point in $U$
- [ ] The fixed open target $V$
> For each sufficiently large time we construct an appropriate initial sequence.

? What does sensitivity require?
- [ ] Every pair of orbits eventually separates forever.
- [ ] A single numerical experiment shows irregular motion.
- [x] Near every start there are arbitrarily close alternatives whose orbits later separate from its orbit by at least a fixed positive distance.
> The changed symbol can be placed far into the itinerary.
```
