---
title: Formulas and proof tools
lead: Check the range of each variable before substituting values into a bound.
---

## Bounds and limits {#limits}

For nonempty $A\subseteq\R$ and upper bound $s$, [the supremum test](module_01_EN.html#bounds) is
$$
s=\sup A\quad\Longleftrightarrow\quad\forall\varepsilon>0\ \exists a\in A:\ a>s-\varepsilon.
$$

For real sequences the [Cauchy criterion](module_02_EN.html#cauchy) avoids naming the limit. For every $\varepsilon>0$ there must be an index $N(\varepsilon)$ such that $\abs{a_m-a_n}<\varepsilon$ whenever $m,n\ge N(\varepsilon)$. For a nondecreasing sequence bounded above the limit is $\sup_n a_n$.

## Series remainders {#series}

After summing through index $n$, [comparison](module_03_EN.html#comparison) and [alternation](module_03_EN.html#alternating) give the following bounds.

| Terms and conditions | Remainder |
| --- | --- |
| $r^k,\ k\ge0,\ \abs r<1$ | $R_n=r^{n+1}/(1-r)$ |
| $1/k^2,\ n\ge1$ | $1/(n+1)\le R_n\le1/n$ |
| $(-1)^{k-1}b_k,\ b_k\downarrow0$ | $\abs{R_n}\le b_{n+1}$ |

## Continuity and differentiation {#calculus}

For [continuity at $a$](module_04_EN.html#limits) choose $\delta$ after $a$ and $\varepsilon$. For [uniform continuity](module_05_EN.html#uniform) a single $\delta$ must work everywhere on the domain for the given $\varepsilon$. Continuity on a compact set suffices for uniform continuity.

For $f$ continuous on $[a,b]$ and differentiable on $(a,b)$, if $0<m\le\abs{f'}\le M$ inside, the [mean value theorem](module_06_EN.html#mvt) yields for $x,y\in[a,b]$
$$
m\abs{x-y}\le\abs{f(x)-f(y)}\le M\abs{x-y}.
$$

## Integrals and approximation {#integrals}

For bounded $f$ on $[a,b]$ with $a<b$, [Riemann integrability](module_07_EN.html#criterion) is equivalent to $\inf_P(U(f,P)-L(f,P))=0$. For continuous $f$ on $[a,b]$, if $G$ is continuous there and $G'=f$ inside, then $\int_a^b f(x)\,\dd x=G(b)-G(a)$.

If $f_n$ are continuous on $[a,b]$ and converge [uniformly](module_08_EN.html#preservation) to $f$, then $f$ is continuous and
$$
\abs{\int_a^b f_n-\int_a^b f}\le(b-a)\sup_{x\in[a,b]}\abs{f_n(x)-f(x)}.
$$
