---
title: Probability spaces and distributions
part: 1
minutes: 85
needs: Sigma-algebras, measurable functions and the Lebesgue integral
lead: A sensor clips small inputs to zero. Its output has both a point mass and a continuous component. Build its law and recover it from a uniform draw.
goals:
  - Move expectations between a probability space and a distribution
  - Prove that a distribution function determines a Borel probability law
  - Use a generalised inverse even when the distribution has jumps or gaps
---

## Which experiment produces a number? {#space}

Take a uniform input $U$ between zero and one. A sensor records zero for every input at most $1/3$ and otherwise reports the original input. How would you write a density for the output? Integrating an ordinary density over the singleton $\{0\}$ gives zero, while the sensor shows zero one third of the time. Start by assigning probabilities to **sets** of readings.

A **probability space** $(\Omega,\mathcal F,P)$ consists of outcomes, a sigma-algebra of events and a countably additive measure with $P(\Omega)=1$. The real-valued observation $X$ is a measurable map to $(\mathbb R,\mathcal B(\mathbb R))$. For each Borel set $B$, its preimage $\{\omega:X(\omega)\in B\}$ must belong to $\mathcal F$. This is exactly what makes $P(X\in B)$ meaningful.

For the sensor choose $\Omega=(0,1)$ with the Borel sets and length measure. Set $U(\omega)=\omega$ and $X=U\mathbf1\{U>1/3\}$. The **law** or **distribution** of $X$ is the pushforward measure

$$
P_X(B)=P(X^{-1}(B))=P(X\in B).
$$

Preimages preserve disjoint unions and the preimage of the full line is $\Omega$. Thus $P_X$ is a probability measure on the line, even when the original outcomes are much more complicated objects such as whole sample paths.

::: example Write the sensor law as a measure
Let $\delta_0$ be unit mass at zero and let $\ell$ denote Lebesgue measure. Splitting the preimage at $1/3$ gives

$$
P_X(B)=\tfrac13\delta_0(B)+\ell(B\cap(1/3,1)).
$$

Its cumulative distribution function $F(x)=P(X\le x)$ is zero for $x<0$, equals $1/3$ for $0\le x\le1/3$, equals $x$ for $1/3<x<1$, and is one thereafter. The jump counts the collapsed input range. The flat part means there are no positive readings below or at the threshold.
```check
c_=Rational(1,3)
same(c_+integrate(1,(x,c_,1)),1)
same(integrate(x,(x,c_,1)),Rational(4,9))
same(integrate(x**2,(x,c_,1)),Rational(26,81))
```
:::

## Integrate on the smaller space {#integrate}

For nonnegative Borel $g$ the following identity allows infinite values. For signed $g$ assume absolute integrability. This is often called the **law of the unconscious statistician**.

$$
E[g(X)]=\int_\Omega g(X(\omega))\,dP(\omega)=\int_{\mathbb R}g(x)\,dP_X(x).
$$

**Proof.** For $g=\mathbf1_B$ the identity is the definition of $P_X$. Add finite nonnegative multiples to obtain the result for simple functions. Approximate a nonnegative function from below by an increasing sequence of nonnegative simple functions and use [monotone convergence](../measure-theory/module_05_EN.html#mct) on both spaces. Applying the result to $\lvert g\rvert$ shows absolute integrability is the same on both sides. In that case, subtract the integral of the negative part from that of the positive part.

For the sensor, $E[g(X)]=g(0)/3+\int_{1/3}^1 g(x)\,dx$ when $g$ is bounded and Borel. The term at zero disappears when computing $E[X]=4/9$. It matters for $g(x)=e^{-x}$, giving $E[e^{-X}]=1/3+e^{-1/3}-e^{-1}$. A missing atom can pass a check of the first moment. Testing $g=1$ catches the missing total mass.

## Why thresholds determine all Borel events {#cdf}

A distribution function $F$ is nondecreasing and right-continuous with limits zero and one at the two infinities. For right continuity use $\{X\le x_n\}\downarrow\{X\le x\}$ when $x_n\downarrow x$, then use continuity of the probability measure from above. Approaching strictly from the left yields $F(x-)=P(X<x)$, so a jump has size $P(X=x)=F(x)-F(x-)$.

Suppose two probability measures on the Borel line have the same distribution function. They agree on all rays $(-\infty,x]$. The class of sets on which they agree contains the full line, is closed under complements and under countable disjoint unions. This is a **Dynkin system**. The rays are a **π-system**, meaning closed under finite nonempty intersections, and they generate the Borel sigma-algebra. The [π–λ theorem](../measure-theory/module_07_EN.html#dynkin) therefore proves agreement on every Borel set.

There is a useful economy here. Agreement on rational thresholds already suffices. For any real $x$, choose rational numbers decreasing to $x$ and use right continuity. This reduces the identification of a real law to countably many tests. Agreement at only finitely many thresholds generally leaves freedom inside the intervals between them.

## Construct a variable with a prescribed law {#quantile}

Let $F$ be any nondecreasing right-continuous function with the endpoint limits above. For $0<u<1$ define its **quantile function** or generalised inverse by

$$
Q(u)=\inf\{x:F(x)\ge u\}.
$$

The two limits ensure the set is nonempty and bounded below. Its infimum belongs to the set. For every $\varepsilon>0$ there is a qualifying point below $Q(u)+\varepsilon$, so $F(Q(u)+\varepsilon)\ge u$ by monotonicity. Let $\varepsilon$ decrease to zero and use right continuity. This proves the key equivalence

$$
Q(u)\le x\quad\Longleftrightarrow\quad u\le F(x).
$$

It proves measurability of $Q$ and, with a uniform $U$ on $(0,1)$, yields $P(Q(U)\le x)=P(U\le F(x))=F(x)$. We have constructed the required probability measure as a pushforward. For the sensor the quantile collapses $0<u\le1/3$ to zero and otherwise equals $u$. The stronger identity $F(Q(u))=u$ fails inside the jump.

::: compute Invert a discrete law exactly
Take values $0,2,5$ with masses $1/3,1/6,1/2$. Search the cumulative probabilities for the **first** one at least as large as the input. Compare the exact breakpoints with a uniform grid of midpoints.
```python
from bisect import bisect_left
from fractions import Fraction as F
from itertools import accumulate

values = [0, 2, 5]
cdf = list(accumulate([F(1, 3), F(1, 6), F(1, 2)]))

def quantile(u):
    return values[bisect_left(cdf, u)]

print([quantile(u) for u in (F(1, 3), F(1, 2), F(2, 3))])
for n in (5, 6, 12, 25):
    xs = [quantile(F(2*i+1, 2*n)) for i in range(n)]
    print(n, [xs.count(x) for x in values], F(sum(xs), n))
```
```output
[0, 2, 5]
5 [2, 1, 2] 12/5
6 [2, 1, 3] 17/6
12 [4, 2, 6] 17/6
25 [8, 5, 12] 14/5
```
A grid size divisible by six represents these weights exactly. At a breakpoint, changing the left search to a right search changes which value a deterministic input receives. A draw from the continuous uniform distribution hits this finite set of breakpoints with probability zero, so these conventions can induce the same law.
:::

## What a law leaves undecided {#joint}

On the same uniform input, set $Y=U$ and $Z=1-U$. Both are uniform on $(0,1)$, so they are **equal in distribution**. Yet $P(Y=Z)=P(U=1/2)=0$. In contrast, changing $Y$ only at the single point $1/2$ gives an **almost surely equal** variable. A joint question such as $E[(Y-Z)^2]$ needs a joint construction. In this example it equals $\int_0^1(2u-1)^2\,du=1/3$. If we had chosen $Z=Y$, the answer would be zero.

## Exercises {#exercises}

:::: exercise Check the missing mass {#ex-1-1} ★
For the sensor, compute $E[X^2]$ and $\operatorname{Var}(X)$. What would fail if you used only the density $\mathbf1_{(1/3,1)}$?
::: solution
Integration gives $E[X^2]=(1-1/27)/3=26/81$. Subtract $(4/9)^2$ to obtain $10/81$. Both moments happen to agree with integrals over the density alone, but the latter assigns total mass $2/3$ and misses the atom at zero.
```check
same(integrate(x**2,(x,c_,1))-integrate(x,(x,c_,1))**2,Rational(10,81))
same(integrate(1,(x,c_,1)),Rational(2,3))
```
:::
::::

:::: exercise Where is the median? {#ex-1-2} ★★
For the discrete law in the lab, find $Q(1/2)$. Find all medians under the definition $P(X\le m)\ge1/2$ and $P(X\ge m)\ge1/2$.
::: solution
The first threshold with cumulative probability at least one half is two. Every $m\in[2,5]$ satisfies both inequalities because at least half the mass lies at or below two and half lies at five. Below two the lower tail is too small and above five the upper tail is zero.
```check
same(Rational(1,3)+Rational(1,6),Rational(1,2))
holds(Rational(1,3)<Rational(1,2))
```
:::
::::

:::: exercise Build a shared comparison {#ex-1-3} ★★★
Two distribution functions satisfy $F(x)\ge G(x)$ for all $x$. Construct variables with these laws on one space so that the first is almost surely at most the second.
::: solution nocheck
For every $u\in(0,1)$ the set $\{x:G(x)\ge u\}$ lies inside $\{x:F(x)\ge u\}$. Infima therefore satisfy $Q_F(u)\le Q_G(u)$. Use the same uniform input for both quantiles. The inverse argument proves the stated laws and the inequality holds pointwise.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $P_X$ measure?
- [ ] Subsets of the original outcomes only
- [x] Borel sets of observed values
- [ ] Only singleton probabilities
> It assigns $P(X\in B)$ to each Borel set $B$.

? Why is $F(Q(u))\ge u$ guaranteed?
- [x] Right continuity and monotonicity
- [ ] Every distribution is continuous.
- [ ] Every law has a density.
> The qualifying set contains its infimum.

? Which implication always holds for variables on one probability space?
- [ ] Equal means give equal laws.
- [ ] Equal laws give almost sure equality.
- [x] Almost sure equality gives equal laws.
> The events defined by any Borel test can differ only on a null set.
```
