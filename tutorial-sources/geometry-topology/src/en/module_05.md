---
title: Continuity and homeomorphisms
part: 2
minutes: 60
needs: Functions, inverse images and Modules 3–4
lead: Remove a single point from a circle. The angle now provides a useful coordinate. What goes wrong if you try to keep the entire circle and use the same coordinate?
goals:
  - Translate between distance and open-set formulations of continuity
  - Prove continuity by pulling back open sets
  - Test the inverse of a continuous bijection
---

## Work backwards from the output {#preimage}

Suppose a sensor converts positions $x$ to readings $f(x)$. You specify an acceptable open range $V$ of readings. Where can you place the sensor? The answer is the **preimage**

$$
f^{-1}(V)=\{x\in X:f(x)\in V\}.
$$

This notation works even when the function has no inverse. For the squaring function on $\R$, the preimage of $(1,4)$ is $(-2,-1)\cup(1,2)$. At any acceptable position you can move slightly and remain acceptable.

::: definition Continuous map
A map $f:X\to Y$ of topological spaces is continuous when $f^{-1}(V)$ is open in $X$ for every set $V$ open in $Y$.
:::

::: theorem Agreement with the metric definition
Between metric spaces this is equivalent to the following test. For every $p\in X$ and $\varepsilon>0$ there exists $\delta>0$ such that

$$
d_X(x,p)<\delta\ \Longrightarrow\
d_Y(f(x),f(p))<\varepsilon.
$$
:::

::: proof
If preimages of open sets are open, apply this property to $B_Y(f(p),\varepsilon)$. Its preimage contains $p$ and thus a ball $B_X(p,\delta)$. Conversely, for $p\in f^{-1}(V)$ choose an output ball centred at $f(p)$ contained in $V$. The distance test gives a whole input ball about $p$ in $f^{-1}(V)$. This works at each point of the preimage.
:::

The metric test also shows that $x_n\to p$ implies $f(x_n)\to f(p)$. Once an input tail lies inside the $\delta$-ball, its images lie inside the desired $\varepsilon$-ball. A single sequence violating this implication disproves continuity.

For continuous maps $f:X\to Y$ and $g:Y\to Z$ the composition is continuous. Pulling an open $W\subseteq Z$ back gives $(g\circ f)^{-1}(W)=f^{-1}(g^{-1}(W))$, open by applying the definition twice.

## Going both ways {#homeomorphism}

A **homeomorphism** is a continuous bijection whose inverse is also continuous. Such maps identify spaces with exactly the same open-set structure. Every isometry is a homeomorphism by taking $\delta=\varepsilon$ both ways. Stretching a line by $x\mapsto 3x$ is a homeomorphism too, with continuous inverse $y\mapsto y/3$, though distances triple.

::: example The seam of a circular coordinate
Let $S^1$ be the unit circle with its plane subspace topology. The map

$$
f:[0,2\pi)\to S^1,\quad
f(t)=(\cos t,\sin t)
$$

is continuous because its two components are continuous. It is bijective because each point of the circle has exactly one angle in the half-open interval. Take $t_n=2\pi-1/n$. Its images approach $(1,0)=f(0)$, yet the inverse sends these images to numbers greater than $5$, far from zero. Thus the inverse is discontinuous at the seam. Deleting the seam point allows a continuous angle in $(0,2\pi)$, for example using $\pi-2\arctan(y/(1-x))$.
For the last formula, substitute $x=\cos t$, $y=\sin t$. The quotient $y/(1-x)$ becomes $\cot(t/2)=\tan((\pi-t)/2)$. Since $0<t<2\pi$, the angle $(\pi-t)/2$ lies in the range of the inverse tangent.
```check
same(limit(cos(2*pi-x),x,0),1)
same(limit(sin(2*pi-x),x,0),0)
same(pi-2*atan(1),pi/2)
same(pi-2*atan(-1),3*pi/2)
```
:::

::: compute Measure two sides of the seam
Compare the distance to $(1,0)$ on the circle with the distance to $0$ in the parameter interval.
```python
from math import cos, sin, pi, hypot

for n in (10, 100, 1000, 10000):
    t = 2*pi - 1/n
    chord = hypot(cos(t)-1, sin(t))
    print(n, f"{chord:.7f}", f"{t:.7f}")
```
```output
10 0.0999583 6.1831853
100 0.0100000 6.2731853
1000 0.0010000 6.2821853
10000 0.0001000 6.2830853
```
The circle uses the chord distance inherited from the plane. The chord distance tends to zero, while the distance in the parameter interval tends to $2\pi$.
:::

## Exercises {#exercises}

:::: exercise Image or preimage? {#ex-5-1} ★
For $f(x)=x^2$ on $\R$, compute $f((-1,1))$ and $f^{-1}((-1,1))$. Which is open?
::: solution
The image is $[0,1)$ since every nonnegative value below one has a square root in the interval. It is not open at zero. The preimage consists of points satisfying $x^2<1$, namely the open interval $(-1,1)$. Continuity controls preimages.
```check
holds(solve_univariate_inequality(x**2<1,x,relational=False)==Interval.open(-1,1))
```
:::
::::

:::: exercise Distance to a landmark {#ex-5-2} ★★
Fix $a$ in a metric space. Show that $x\mapsto d(a,x)$ is continuous.
::: solution nocheck
The triangle inequality gives $d(a,x)-d(a,y)\le d(x,y)$. Exchange $x,y$ and combine to get $|d(a,x)-d(a,y)|\le d(x,y)$. Choosing $\delta=\varepsilon$ works at every point.
:::
::::

:::: exercise Fit a line into an interval {#ex-5-3} ★★★
Show $h(x)=x/(1+|x|)$ is a homeomorphism $\R\to(-1,1)$ by constructing its inverse.
::: solution nocheck
We have $|h(x)|<1$. Solving separately for positive and negative inputs suggests $k(y)=y/(1-|y|)$. Indeed $1-|h(x)|=1/(1+|x|)$ and $1+|k(y)|=1/(1-|y|)$, giving $k(h(x))=x$ and $h(k(y))=y$. Both formulas are continuous since the denominators stay positive on their respective domains.
:::
::::

## Check yourself {#quiz}

```quiz

? To test continuity, what must be open for every open $V$ in the target?
- [x] $f^{-1}(V)$
- [ ] Every subset of $V$
- [ ] The image of the whole domain
> The test pulls sets back to the domain.

? What is missing from a continuous bijection to guarantee a homeomorphism in general?
- [ ] A bounded domain
- [ ] A derivative at every point
- [x] A continuous inverse
> The angle example shows the extra condition has content.

? Which map of the real line is a homeomorphism?
- [ ] $x\mapsto |x|$
- [x] $x\mapsto 2x-3$
- [ ] $x\mapsto \sin x$
> The affine map has the continuous inverse $y\mapsto(y+3)/2$.
```
