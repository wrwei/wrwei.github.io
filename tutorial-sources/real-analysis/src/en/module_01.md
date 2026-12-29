---
title: Bounds and completeness
part: 1
minutes: 70
needs: Algebra, sets and proof by contradiction
lead: Before we name the square root of two, how can we be sure it exists?
goals:
  - Prove that a proposed number is the least upper bound
  - Derive the Archimedean property and density of the rationals
  - Use completeness to construct a square root
---

## What happens between the decimals? {#bounds}

Squaring $1.41$ gives $1.9881$, while squaring $1.42$ gives $2.0164$. We can keep narrowing that gap using rational numbers. Even a million successful steps would leave a question open. Does the number system contain a point where the square is exactly $2$?

Start with the easier task of describing the right edge of a set. An **upper bound** for $A\subseteq\R$ is a number $u$ with $x\le u$ for every $x\in A$. When $u$ also belongs to $A$, it is the **maximum**. The open interval $(0,1)$ has no maximum. For each $x$ inside it, $(x+1)/2$ is larger and still inside. Yet $1$ describes its right edge perfectly.

::: definition Supremum and infimum
The **supremum** $s=\sup A$ is an upper bound of $A$ satisfying $s\le u$ for every upper bound $u$. Reversing the inequalities gives the **infimum** $\inf A$, the greatest lower bound. Each is unique when it exists, since two least upper bounds would be at most each other, and likewise for greatest lower bounds.
:::

For a nonempty set, there is a practical way to prove that an upper bound $s$ is the least. Show that

$$
\forall\varepsilon>0\quad\exists x\in A\quad s-\varepsilon<x\le s.
$$

Indeed, if no such $x$ existed, $s-\varepsilon$ would be a smaller upper bound. Conversely any candidate $u<s$ fails to bound $A$ by choosing $\varepsilon=s-u$. For $(0,1)$ we can use $x=1-\min(\varepsilon/2,1/2)$. The minimum keeps $x$ inside even when someone chooses $\varepsilon=100$.

## The assumption that closes the gap {#complete}

::: definition Completeness of the real numbers
Every nonempty subset of $\R$ bounded above has a supremum in $\R$. We take this as an axiom. Applying it to $-A=\{-x:x\in A\}$ gives $\inf A=-\sup(-A)$ for nonempty sets bounded below.
:::

Our first use of this axiom justifies a familiar step in estimates. Given any $\varepsilon>0$, can we choose a positive integer $n$ so large that $1/n<\varepsilon$?

::: theorem Archimedean property
The positive integers $\N=\{1,2,\ldots\}$ are unbounded above in $\R$.
:::

::: proof
Suppose they are bounded above and let $s=\sup\N$. Take a positive integer $n>s-1$ by the approximation property. Then $n+1>s$ is also a positive integer, contradicting the upper bound. In particular, we can choose $n>1/\varepsilon$.
:::

It follows that **every open interval** $(a,b)$ with $a<b$ **contains a rational number**. Choose $n$ with $1/n<b-a$. Take the smallest integer $m$ strictly greater than $na$. This integer exists because the integers extend beyond $na$ in both directions, so one can search a finite interval of integers. Now $m-1\le na<m$, giving $a<m/n\le a+1/n<b$. Picture a grid with spacing $1/n$ and take the first grid point to the right of $a$.

## Constructing the root {#root}

::: theorem A positive square root of two exists
There is exactly one $s>0$ with $s^2=2$.
:::

::: proof
Collect all the nonnegative real numbers whose squares are too small in $A=\{x\ge0:x^2<2\}$. We have $1\in A$, and $2$ bounds $A$ above. Completeness gives $s=\sup A$ with $1\le s\le2$.

If $s^2<2$, pick $0<h<\min(1,(2-s^2)/(2s+1))$. Then

$$
(s+h)^2=s^2+(2s+h)h<s^2+(2s+1)h<2.
$$

That puts $s+h$ in $A$, above the upper bound. If $s^2>2$, pick $0<h<\min(s,(s^2-2)/(2s))$. Now $(s-h)^2\ge s^2-2sh>2$. Since squaring is strictly increasing on nonnegative numbers, $s-h>0$ is already an upper bound for $A$, contradicting leastness.

Only $s^2=2$ remains. Strict increase also proves uniqueness, since $v^2-u^2=(v-u)(v+u)>0$ for $v>u\ge0$. We may now write $s=\sqrt2$.
:::

The choices of $h$ come from looking at how much room remains before reaching $2$. For the upward move, restricting $h<1$ first lets us replace the quadratic change by the simpler upper bound $(2s+1)h$. We will reuse this move in the proof of continuity.

::: compute A bracket made of exact fractions
At each step keep the half whose endpoints still straddle the root. Fractions make the comparisons exact. The invariant $\ell^2<2\le u^2$ and the width together bound the error at every step.
```python
from fractions import Fraction

lo, hi = Fraction(1), Fraction(2)
for k in range(1, 13):
    mid = (lo + hi) / 2
    if mid**2 < 2:
        lo = mid
    else:
        hi = mid
    assert lo**2 < 2 <= hi**2
    if k % 4 == 0:
        print(k, lo, hi, hi - lo)
```
```output
4 11/8 23/16 1/16
8 181/128 363/256 1/256
12 181/128 5793/4096 1/4096
```
:::

## Exercises {#exercises}

:::: exercise An edge that belongs to the set {#ex-1-1} ★
Find the supremum, infimum, maximum and minimum of $A=\{2-1/n:n\in\N\}$ whenever they exist.
::: solution nocheck
Every term is at least $1$ and the first equals $1$, so the minimum and infimum are $1$. All terms are below $2$, but for any $\varepsilon>0$ an $n>1/\varepsilon$ gives $2-1/n>2-\varepsilon$. The supremum is $2$ and there is no maximum.
:::
::::

:::: exercise Share an error budget {#ex-1-2} ★★
For nonempty sets $A,B$ bounded above, prove $\sup\{a+b:a\in A,b\in B\}=\sup A+\sup B$.
::: solution nocheck
Write $s=\sup A$ and $t=\sup B$. Every sum is at most $s+t$. Given $\varepsilon>0$, take $a>s-\varepsilon/2$ from $A$ and $b>t-\varepsilon/2$ from $B$. Then $a+b>s+t-\varepsilon$, as required.
:::
::::

:::: exercise A gap in the rational line {#ex-1-3} ★★★
Show that $\sqrt2$ is irrational. Deduce that $\{q\in\Q:q\ge0,\ q^2<2\}$ has no least upper bound among the rational numbers.
::: solution nocheck
A reduced fraction $p/q$ with square $2$ would give $p^2=2q^2$, so $p$ is even since odd squares are odd. Writing $p=2k$ gives $q^2=2k^2$, forcing $q$ even too. This contradicts the assumption that $p/q$ is in lowest terms. For any rational $u<\sqrt2$, density gives a rational between $\max(0,u)$ and $\sqrt2$. This member of the set exceeds $u$. For any rational $u>\sqrt2$, density gives a smaller rational upper bound between $\sqrt2$ and $u$. Equality is impossible.
:::
::::

## Check yourself {#quiz}

```quiz
? Which extra property turns an upper bound into a maximum?
- [ ] Being positive
- [x] Belonging to the set
- [ ] Being rational
> A member that bounds every member above is the greatest element.

? If $s=\sup A$ and $\varepsilon>0$, what must $A$ contain?
- [ ] $s$
- [ ] $s+\varepsilon$
- [x] Some $x>s-\varepsilon$
> Otherwise $s-\varepsilon$ would be a smaller upper bound.

? Which fact requires completeness in the construction of the root?
- [x] The set of undershoots has a real supremum.
- [ ] $1^2<2$
- [ ] $(s+h)^2=s^2+2sh+h^2$
> The two arithmetic facts also hold in the rationals, where the root is missing.
```
