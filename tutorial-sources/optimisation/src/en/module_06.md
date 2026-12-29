---
title: Convex conjugates and entropy
part: 3
minutes: 70
needs: Supporting inequalities, logarithms, finite sums and Module 2
lead: How can a curved cost be encoded by a family of straight lines? Use the intercept of each line to derive a dual bound and recover the softmax distribution.
goals:
  - Compute the highest affine lower bound of a given slope
  - Prove the Fenchel–Young inequality and characterise equality
  - Relate an entropy penalty to a smooth maximum
---

## Start with a slope {#definition}

Given a cost $f$ on a nonempty domain $D\subseteq\mathbb R^n$, fix a vector $s$. We want a lower bound $s^\top x-c\le f(x)$ for every $x\in D$. A larger $c$ makes the bound worse. The smallest possible choice, allowing $+\infty$ when no finite one works, is the **convex conjugate**

$$
f^*(s)=\sup_{x\in D}\{s^\top x-f(x)\}.
$$

For a fixed $x$ the expression in braces is affine in $s$. At a mixture of two slopes, its value is the corresponding mixture of values, bounded above by the mixture of their suprema. Taking the supremum in $x$ proves convexity of $f^*$ on its finite domain, even if the original function was nonconvex.

::: theorem Fenchel–Young inequality
For $x\in D$ and finite $f^*(s)$, $f(x)+f^*(s)\ge s^\top x$. Equality holds precisely when $s$ supports $f$ at $x$.
:::

::: proof
The supremum dominates the term at $x$. Equality means that for every $y\in D$, $s^\top y-f(y)\le s^\top x-f(x)$. Rearrange to get the [subgradient condition](module_02_EN.html#support), $f(y)\ge f(x)+s^\top(y-x)$. Each step is reversible.
:::

## Curvature and a hard limit {#examples}

For $f(x)=x^2/2$ on the real line, complete the square. Since $sx-x^2/2=s^2/2-(x-s)^2/2$, the conjugate is $s^2/2$. The difference between the two sides of Fenchel–Young is exactly $(x-s)^2/2$. This gives a quantitative measure of the distance from equality.

For $g(x)=\lambda|x|$ with $\lambda>0$, the answer changes character.

$$
g^*(s)=
\begin{cases}0& |s|\le\lambda,\\+\infty&|s|>\lambda.\end{cases}
$$

Indeed $sx\le|s||x|$ gives a maximum of zero at $x=0$ in the first case. In the second, take $x$ with the sign of $s$ and increase its magnitude without bound. A penalty on $x$ becomes a hard restriction on the slopes for which finite lower bounds exist. This will supply the dual constraint in [sparse fitting](module_07_EN.html#dual).

## A smooth alternative to the largest score {#entropy}

For $m$ scores $s_i$, choosing a probability vector $p$ gives an average score $\sum_i p_i s_i$. Without a penalty, concentrating on a largest score is optimal. Suppose we also value diversity. Define the entropy $H(p)=-\sum_i p_i\log p_i$ using natural logarithms and $0\log0=0$. For temperature $\tau>0$, maximise the average score plus $\tau H(p)$. This is the conjugate of negative scaled entropy on the probability simplex.

::: theorem Log-sum-exp and softmax
Set $Z=\sum_j e^{s_j/\tau}$ and $q_i=e^{s_i/\tau}/Z$. The unique maximiser is $q$, and the maximum is $\tau\log Z$.
:::

::: proof
Since $q_i>0$ and $s_i=\tau(\log q_i+\log Z)$, substitution gives

$$
\sum_i p_i s_i+\tau H(p)
=\tau\log Z-\tau\sum_{i:p_i>0}p_i\log\frac{p_i}{q_i}.
$$

The final sum is the relative entropy. For $p_i>0$, apply $-\log u\ge1-u$ to $u=q_i/p_i$. Summing bounds the relative entropy below by $1-\sum_{i:p_i>0}q_i\ge0$. If any $p_i$ vanishes the bound is strictly positive. Otherwise equality requires $q_i/p_i=1$ for all $i$, because the logarithm inequality is strict away from one.
:::

Let $M=\max_i s_i$. Factoring out $e^{M/\tau}$ leaves a sum between 1 and $m$. Hence $M\le\tau\log Z\le M+\tau\log m$. The approximation error has an explicit bound. Direct differentiation also shows that the gradient of this smooth maximum with respect to the scores is $q$.

::: compute Shift before taking exponentials
Compare temperatures on two tied leaders and a third score one unit below them. The largest unshifted exponential at temperature 1 would overflow ordinary binary64 arithmetic.
```python
from math import exp, log, isclose

scores = [1000, 1000, 999]
m = max(scores)
for tau in (2, 1, 0.1):
    weights = [exp((x-m)/tau) for x in scores]
    total = sum(weights)
    p = [w/total for w in weights]
    smooth = m + tau*log(total)
    entropy = -sum(q*log(q) for q in p if q > 0)
    attained = sum(q*x for q, x in zip(p, scores)) + tau*entropy
    assert isclose(smooth, attained, rel_tol=0, abs_tol=1e-10)
    print(tau, [round(q, 6) for q in p], round(smooth-m, 6))
```
```output
2 [0.383652, 0.383652, 0.232697] 1.91604
1 [0.422319, 0.422319, 0.155362] 0.861995
0.1 [0.499989, 0.499989, 2.3e-05] 0.069317
```
As the temperature falls, total probability concentrates on the tied leaders and divides equally between them. The smooth value approaches the common top score. The inequality controls values even at this tie, where the ordinary maximum has no unique gradient.
:::

## Exercises {#exercises}

:::: exercise A shifted cost {#ex-6-1} ★
Find $f^*(s)$ when $f(x)=(x-a)^2/2$ for $x\in\mathbb R$. Where is the supremum attained?
::: solution
Write $u=x-a$. The expression is $sa+su-u^2/2=sa+s^2/2-(u-s)^2/2$. The maximum $sa+s^2/2$ occurs at $x=a+s$.
```check
u,s,a = symbols("u s a")
same(s*(u+a)-u**2/2,s*a+s**2/2-(u-s)**2/2)
```
:::
::::

:::: exercise A bounded domain {#ex-6-2} ★★
Take $f(x)=0$ with domain $[-2,3]$. Find its conjugate and the maximisers for each sign of $s$.
::: solution nocheck
For positive $s$, choose 3 and get $3s$. For negative $s$, choose $-2$ and get $-2s$. For zero every point attains zero. The result is $\max(3s,-2s)$, a convex function with a corner at zero.
:::
::::

:::: exercise A uniform approximation guarantee {#ex-6-3} ★★★
With four alternatives, find a sufficient upper limit on $\tau$ to keep the smooth maximum within $0.01$ of the true maximum for all scores. Can this limit be raised?
::: solution nocheck
Take $0<\tau\le0.01/\log4$. When all four scores equal $M$, the smooth value is exactly $M+\tau\log4$. Thus increasing the limit fails for this tie, proving sharpness.
:::
::::

## Check yourself {#quiz}

```quiz
? What is $f^*(s)$ for $f(x)=x^2/2$ on $\mathbb R$?
- [ ] $-s^2/2$
- [ ] $|s|$
- [x] $s^2/2$
> Completing the square locates the maximum at $x=s$.

? For $g(x)=2|x|$ on $\mathbb R$, what happens at $s=3$?
- [ ] $g^*(3)=0$
- [x] $g^*(3)=+\infty$
- [ ] $g^*(3)=6$
> For $x>0$ the expression $3x-2|x|$ grows without bound.

? Adding the same constant to all scores does what to softmax probabilities?
- [x] Leaves them unchanged
- [ ] Makes them uniform
- [ ] Doubles the temperature
> The common exponential factor cancels between numerator and denominator.
```
