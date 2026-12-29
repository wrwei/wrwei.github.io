---
title: Measurable functions and almost-everywhere statements
part: 2
minutes: 75
needs: Modules 1–3
lead: Decide whether a recorded quantity is measurable by testing thresholds, then approximate it from below by finitely many values.
goals:
  - Test measurability using inverse images
  - Build increasing simple approximations
  - Identify the exceptional set in a statement that holds almost everywhere
---

## A quantity we can observe {#thresholds}

Return to the parity sensor on a die. A payment of $5$ for an even roll and $0$ otherwise can be recovered exactly. A payment equal to the roll cannot. To see the problem, ask whether the payment exceeds $5$. For the second rule that means the roll was $6$, which the sensor cannot detect.

::: definition Measurability by thresholds
A real function $f$ on $(X,\mathcal F)$ is **measurable** if $\{x:f(x)>t\}\in\mathcal F$ for every real $t$. We abbreviate this set to $\{f>t\}$. The same test defines measurability for extended values $-\infty,+\infty$.
:::

For a real-valued $f$, this is equivalent to $f^{-1}(B)\in\mathcal F$ for every Borel set $B$. Indeed the sets $B$ whose inverse images are measurable form a sigma-algebra, since inverse images preserve complements and countable unions. The threshold test puts all generating rays in it. Even rational thresholds suffice, since $\{f>t\}=\bigcup_{q\in\Q,\ q>t}\{f>q\}$.

In particular a continuous function on $\R$ is Borel measurable because the inverse image of each open ray is open. The **indicator** $\mathbf1_A$ equals $1$ on $A$ and $0$ elsewhere. Its possible threshold sets are $X,A,\varnothing$, so it is measurable exactly when $A$ is.

## Combining observable quantities {#operations}

For real measurable $f,g$ the sum is measurable, since

$$
\{f+g>t\}=\bigcup_{q\in\Q}\bigl(\{f>q\}\cap\{g>t-q\}\bigr).
$$

A rational number can be inserted strictly between $t-g(x)$ and $f(x)$ precisely when $f(x)+g(x)>t$. Composing with a continuous real function preserves measurability by the inverse image test. This covers absolute values, negatives and squares. Products follow by writing $4fg=(f+g)^2-(f-g)^2$.

Countable suprema are measurable because $\{\sup_n f_n>t\}=\bigcup_n\{f_n>t\}$. Negation converts infima to suprema, using $\{f<s\}=\bigcup_{k\ge1}\{f\le s-1/k\}$. These arguments work with extended values. Thus both $\liminf_n f_n=\sup_N\inf_{n\ge N}f_n$ and $\limsup_n f_n=\inf_N\sup_{n\ge N}f_n$ are measurable. In particular a pointwise limit of measurable functions is measurable.

## Replace a function by a staircase {#simple}

A **simple function** is a measurable real function with finite range. Listing its distinct values $a_j$ gives $s=\sum_j a_j\mathbf1_{A_j}$ on the disjoint level sets $A_j=\{s=a_j\}$. Integration will begin by multiplying each height by the measure of its level set.

::: theorem Increasing simple approximation
Every measurable $f:X\to[0,\infty]$ admits nonnegative simple functions $s_n\uparrow f$ pointwise.
:::

::: proof
Cap the height at $n$, then round down to the nearest multiple of $2^{-n}$. Thus
$$
s_n(x)=2^{-n}\left\lfloor 2^n\min(f(x),n)\right\rfloor.
$$
There are at most $n2^n+1$ values, each on a measurable level set obtained from threshold tests. The next grid contains all the old heights and raises the cap, so $s_{n+1}\ge s_n$. For finite $f(x)$, eventually $0\le f(x)-s_n(x)<2^{-n}$. For $f(x)=+\infty$, $s_n(x)=n$.
:::

::: compute Which error comes from the cap?
Follow the approximation at three input points. The cap keeps the largest value below $9/2$ for the first four steps. At step five the grid represents it exactly.
```python
from fractions import Fraction

heights = [Fraction(1, 3), Fraction(5, 4), Fraction(9, 2)]
for n in range(1, 6):
    scale = 2**n
    row = [Fraction(int(scale * min(h, n)), scale) for h in heights]
    print(n, *(str(value) for value in row))
```
```output
1 0 1 1
2 1/4 5/4 2
3 1/4 5/4 3
4 5/16 5/4 4
5 5/16 5/4 9/2
```
:::

## Almost everywhere still needs a set {#ae}

A property holds **almost everywhere** with respect to $\mu$ if it holds outside a measurable set of measure zero. We write $f=g$ a.e. if the two functions agree there. For Lebesgue measure on $[0,1]$, $\mathbf1_{\Q}$ equals zero almost everywhere. For counting measure on the same space the only null set is empty, so equality almost everywhere means equality everywhere.

If each of countably many statements holds almost everywhere, they all hold simultaneously outside the union of their exceptional sets. The countability matters. Returning to Lebesgue measure on $[0,1]$, each condition $x\ne t$ holds almost everywhere for a fixed $t$, yet no point meets these conditions for **every** $t\in[0,1]$.

## Exercises {#exercises}

:::: exercise A sensor-compatible function {#ex-4-1} ★
Prove that a real function on the die is measurable for the parity sigma-algebra exactly when it is constant on each parity block.
::: solution nocheck
If it is constant on each block, every threshold selects whole blocks. If two values in the same block differ, a threshold strictly between them separates those points and hence cannot give a union of whole blocks.
:::
::::

:::: exercise A strict inequality trap {#ex-4-2} ★★
Why can $\{\inf_n f_n>t\}$ differ from $\bigcap_n\{f_n>t\}$? Give a correct formula.
::: solution nocheck
The constants $f_n=1/n$ are all positive, while their infimum is zero. A uniform positive margin is needed. Use $\bigcup_{k\ge1}\bigcap_n\{f_n\ge t+1/k\}$.
:::
::::

:::: exercise Changing values on a null set {#ex-4-3} ★★★
On $X=\{a,b,c\}$ take $\mathcal F=\{\varnothing,\{a,b\},\{c\},X\}$ and put unit mass at $c$. Find a function equal to zero almost everywhere that is not measurable.
::: solution nocheck
Use $\mathbf1_{\{a\}}$. It is zero off the measurable null set $\{a,b\}$, but its threshold at $1/2$ selects $\{a\}\notin\mathcal F$. This measure space lacks completeness.
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation defines the test for a measurable real function?
- [ ] Taking images of all measurable sets
- [x] Taking inverse images of open rays
- [ ] Differentiating at every point
> Inverse images preserve the operations used to generate Borel sets.

? What makes the dyadic approximation simple even for an unbounded nonnegative measurable function?
- [x] Both a finite height cap and a discrete grid
- [ ] Rounding alone
- [ ] Continuity of the original function
> The cap and grid together leave finitely many possible heights.

? Which conclusion holds for countably many measurable null sets?
- [ ] They are all empty.
- [ ] Their union must be finite.
- [x] Their union is null.
> Countable subadditivity bounds the union's measure by zero.
```
