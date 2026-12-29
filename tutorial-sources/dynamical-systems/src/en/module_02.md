---
title: Fixed points and cycles
part: 1
minutes: 90
needs: Module 1, the mean value theorem and limits
lead: Decide whether a small disturbance dies away, then apply the same test to a population alternating between two different levels.
goals:
  - Distinguish stability, attraction and a basin of attraction
  - Prove the derivative test and find cases where it gives no answer
  - Derive a two-cycle and its multiplier for the logistic map
---

## Three questions near a fixed point {#stability}

Suppose $F(p)=p$. A slightly different initial state may remain close, converge back, or wander far away. To speak precisely choose a distance $d$ on the state space. On an interval we use $d(x,p)=\abs{x-p}$.

::: definition Stability and attraction
A fixed point is **Lyapunov stable** if for every $\varepsilon>0$ there exists $\delta>0$ such that $d(x,p)<\delta$ implies $d(F^n(x),p)<\varepsilon$ for every $n\ge0$. Its **basin of attraction** is the set of $x$ for which $F^n(x)\to p$. It is **attracting** if this basin contains a neighbourhood of $p$, and **asymptotically stable** if it is both stable and attracting.
:::

The map $F(x)=-x$ on $\R$ keeps the distance to zero constant. The origin is stable and the basin is just $\{0\}$. This example separates a bound valid at all times from a limit as time tends to infinity.

## What a derivative can decide {#derivative}

::: theorem Local multiplier test
Let $F$ map a real interval into itself and be differentiable at an interior fixed point $p$. Its multiplier is $m=F'(p)$. If $\abs m<1$, $p$ is asymptotically stable with geometric local error decay. If $\abs m>1$, nearby distinct points move away until they leave a fixed neighbourhood, so $p$ is unstable.
:::

::: proof
The ratio $\abs{F(x)-p}/\abs{x-p}$ tends to $\abs m$ as $x\to p$. For $\abs m<1$ choose $\abs m<q<1$. Within a small interval about $p$ the ratio is below $q$. That interval maps into itself and induction gives $\abs{F^n(x)-p}\le q^n\abs{x-p}$. This proves stability and convergence.

For $\abs m>1$ choose $1<q<\abs m$. In a small punctured interval the same ratio exceeds $q$. As long as the orbit remains inside, its nonzero distance grows by at least this factor each step. It must leave in finite time, even if the initial distance was extremely small.
:::

When $m<0$ the error changes sign at each sufficiently near step that starts away from $p$. This alternation can occur during convergence. If $\abs m=1$, inspect higher-order terms. For $F(x)=x-x^3$ and $0<\abs x<1$, the magnitude decreases by a factor $1-x^2$. The decreasing magnitudes converge to a limit $L$ satisfying $L=L(1-L^2)$, hence $L=0$. For $F(x)=x+x^3$ they increase and cannot remain bounded, since a positive finite limit would satisfy $L=L(1+L^2)$. Both maps have derivative one at zero.

## A multiplier for a whole cycle {#cycles}

For a point $p_0$ of least period $q$, let $p_j=F^j(p_0)$ for $0\le j<q$. Each $p_j$ is a fixed point of the return map $F^q$. When $F$ is differentiable near all these points, the chain rule gives
$$
(F^q)'(p_0)=F'(p_{q-1})\cdots F'(p_1)F'(p_0).
$$
Starting at another point simply permutes the scalar factors. If the absolute product is below one, every $q$th iterate near $p_0$ converges to $p_0$. The intermediate iterates converge to the corresponding cycle points by continuity of the finitely many maps $F^j$. This also transfers stability between returns. A single expanding step can occur inside an attracting cycle.

## Find a genuine two-cycle {#logistic}

For $F_r(x)=rx(1-x)$ on $[0,1]$ with $1<r\le4$, the fixed points are $0$ and $p=1-1/r$. The latter has multiplier $2-r$, so it attracts locally for $1<r<3$ and is unstable for $3<r\le4$. At $r=3$ the derivative test alone is silent. To find a two-cycle, remove the fixed points from $F_r^2(x)-x=0$ by factoring.
$$
F_r^2(x)-x=(F_r(x)-x)
\big(r^2x^2-r(r+1)x+r+1\big).
$$
For $3<r\le4$ the last factor gives distinct points
$$
p_\pm=\frac{r+1\pm\sqrt{(r-3)(r+1)}}{2r}.
$$
Both lie inside $(0,1)$ since $\sqrt{(r-3)(r+1)}<r-1$. The quadratic gives $F_r(p_\pm)=(r+1)/r-p_\pm=p_\mp$, so the two points are exchanged. Substitution into the product of derivatives gives
$$
m_2=r^2(1-2p_+)(1-2p_-)=4+2r-r^2 .
$$
Solving $\abs{m_2}<1$ in this range gives $3<r<1+\sqrt6$. At the upper endpoint the multiplier is $-1$, so the strict test again leaves a question open.

::: compute Compare even and odd iterates
For $r=3.2$ inspect the signed errors relative to the two points separately and compare the signed error ratio after two updates with $m_2$.
```python
from math import sqrt

r = 3.2
gap = sqrt((r-3)*(r+1))
low, high = (r+1-gap)/(2*r), (r+1+gap)/(2*r)

def step(x):
    return r*x*(1-x)

x = low + 0.005
for j in range(5):
    y = step(x)
    z = step(y)
    print(2*j, f"{x-low:.7f}", f"{y-high:.7f}", f"{(z-low)/(x-low):.5f}")
    x = z
print(f"{4+2*r-r*r:.5f}")
```
```output
0 0.0050000 -0.0004974 0.19051
2 0.0009525 -0.0000824 0.16582
4 0.0001579 -0.0000133 0.16097
6 0.0000254 -0.0000021 0.16016
8 0.0000041 -0.0000003 0.16002
0.16000
```
The two-step ratio approaches the predicted value before rounding becomes important. The full orbit approaches a pair, so testing whether consecutive values are nearly identical would miss convergence to this cycle.
:::

::: widget name=logistic-return
Begin at $x_0=0.3$. Predict whether the gaps $\abs{x_n-x_{n-1}}$ and $\abs{x_n-x_{n-2}}$ will both approach zero at $r=2.8$ and $r=3.2$. Increase the iteration count. In the cobweb each vertical segment reads $F_r(x)$ off the blue graph, and the horizontal segment takes that value back to the diagonal as the next input.

At $2.8$ the fixed-point multiplier is $-0.8$. Both gaps tend to zero for starts in its basin. At $3.2$ the two-cycle has multiplier $0.16$. Once the orbit is attracted to that pair, the two-step gap tends to zero and the one-step gap tends to $p_+-p_-=\sqrt{0.84}/3.2$. Try $3.5$ next. The marked two-cycle persists but its multiplier is $-1.25$. Small displayed gaps may round to zero and a finite plot alone cannot prove a period.
:::

## Exercises {#exercises}

:::: exercise Geometric convergence {#ex-2-1} ★
For $F(x)=3-x/2$ on $\R$ find its fixed point, its basin and the exact error at step $n$.
::: solution
The fixed point is $2$. Since $F(x)-2=-(x-2)/2$, the error is $(-1/2)^n(x_0-2)$. Every real starting value converges to the fixed point.
```check
same((3-x/2)-2,-(x-2)/2)
same((3-x/2).subs(x,2),2)
```
:::
::::

:::: exercise A cycle containing a critical point {#ex-2-2} ★★
For which $r>3$ does the logistic two-cycle have multiplier zero? Which of its two states has zero derivative?
::: solution
Solve $4+2r-r^2=0$ to obtain $r=1+\sqrt5$ in the specified range. A factor must vanish, and $F'_r(x)=0$ requires $x=1/2$. This is the smaller point since $F_r(1/2)=r/4>1/2$.
```check
f = r*x*(1-x)
same(f.subs(x,f)-x,(f-x)*(r**2*x**2-r*(r+1)*x+r+1))
rc = 1+sqrt(5)
same((4+2*r-r**2).subs(r,rc),0)
same(f.subs(x,f).subs({x:S.Half,r:rc}),S.Half)
same(diff(f,x).subs(x,S.Half),0)
```
:::
::::

:::: exercise Slow attraction at a neutral point {#ex-2-3} ★★★
For $x_{n+1}=x_n-x_n^3$ with $0<x_0<1$, show $\sqrt n\,x_n\to1/\sqrt2$.
::: solution nocheck
We know $x_n\downarrow0$. Set $y_n=1/x_n^2$. Then $y_{n+1}-y_n=(2-x_n^2)/(1-x_n^2)^2\to2$. Averaging the increments gives $(y_n-y_0)/n\to2$, since a finite initial segment has vanishing weight. Hence $n x_n^2\to1/2$. Positivity selects the positive root.
:::
::::

## Check yourself {#quiz}

```quiz
? What does multiplier $-0.8$ imply near an interior fixed point?
- [x] Sufficiently small nonzero errors alternate in sign and shrink.
- [ ] Every orbit diverges.
- [ ] The point has least period two.
> The sign reverses orientation while the magnitude gives local contraction.

? A two-cycle has derivatives $3$ and $0.2$. Which multiplier controls return?
- [ ] $3.2$
- [x] $0.6$
- [ ] $1.6$
> Derivatives multiply under composition.

? What follows from $F'(p)=1$ alone at a fixed point?
- [ ] Local attraction
- [ ] Instability
- [x] Higher-order information is needed to decide attraction.
> The two cubic examples have the same derivative and different dynamics.
```
