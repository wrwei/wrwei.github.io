---
title: Metric spaces and open balls
part: 1
minutes: 50
needs: Absolute values, sets and Module 1
lead: A walker restricted to a street grid and a bird flying overhead disagree about distance. Can they still agree on which sequences approach the same point?
goals:
  - Verify the metric axioms or produce a counterexample
  - Draw balls for three distances on the plane
  - Use two-sided bounds to compare convergence
---

## Keep the rules a distance needs {#metric}

The trip from $(0,0)$ to $(3,4)$ covers five units in a straight line and seven along horizontal and vertical streets. A third model lets two motors change the two coordinates simultaneously at up to one unit per second. The trip then takes four seconds, the slower of the two coordinate journeys. These are three different ways to measure separation.

::: definition Metric space
A metric on a set $X$ assigns each pair of points a finite number $d(x,y)\ge0$. For any $x,y,z\in X$ it satisfies

1. $d(x,y)=0$ exactly when $x=y$.
2. $d(x,y)=d(y,x)$.
3. $d(x,z)\le d(x,y)+d(y,z)$, the triangle inequality.

The pair $(X,d)$ is a metric space. It requires neither coordinates nor a way to add points.
:::

For points $p,q$ of the plane put $a=|p_1-q_1|$, $b=|p_2-q_2|$. The three metrics above have the following formulas.

| Distance | Formula | Open unit ball centred at the origin |
|---|---|---|
| Euclidean | $d_2=\sqrt{a^2+b^2}$ | Interior of a circle |
| Taxicab | $d_1=a+b$ | Interior of a diamond |
| Maximum | $d_\infty=\max(a,b)$ | Interior of an axis-aligned square |

An **open ball** $B_d(p,r)=\{q\in X:d(p,q)<r\}$ has radius $r>0$. The strict inequality excludes all points at distance $r$. A closed ball uses $\le r$.

::: example Are all these triangle inequalities true?
For $d_1$ add the ordinary absolute value inequalities for the two coordinates. For $d_\infty$, each coordinate difference $|p_i-r_i|$ is bounded by $|p_i-q_i|+|q_i-r_i|$, hence by $d_\infty(p,q)+d_\infty(q,r)$. The maximum obeys this same bound. For $d_2$ write $u=p-q$, $v=q-r$. Cauchy–Schwarz gives $u\cdot v\le\|u\|\|v\|$, so expanding yields $\|u+v\|^2\le(\|u\|+\|v\|)^2$.

Squaring a distance may destroy this property. On the line, travelling from $0$ to $2$ via $1$ would cost $1+1$, less than the direct squared distance $4$.
```check
same(sqrt(3**2+4**2),5)
holds(2**2 > 1**2+1**2)
```
:::

## Convergence without coordinates {#limit}

A sequence $x_n$ converges to $p$ when for every $\varepsilon>0$ some $N$ makes $d(x_n,p)<\varepsilon$ for **all** $n\ge N$. This says every ball about $p$ contains an entire tail. Visiting a ball infinitely often may leave infinitely many terms outside.

::: theorem The three plane metrics give the same limits
For every pair in the plane,

$$
d_\infty\le d_2\le d_1\le 2d_\infty.
$$
:::

::: proof
The larger coordinate difference squared is at most $a^2+b^2$, which is at most $(a+b)^2$. Each summand of $a+b$ is at most their maximum. If any one distance to a proposed limit is eventually below $\varepsilon/2$, every one is then below $\varepsilon$. This proves the assertion with the same limit point.
:::

::: widget name=metric-balls
The diamond is the taxicab ball, the circle the Euclidean ball and the square the maximum ball. Keep the point at $(0.6,0.8)$ and switch between open and closed balls. Why does exactly one answer change? Predict the answers at $(1,0)$ and at $(0.5,0.5)$. The drawing uses dashed boundaries for the open balls.
:::

::: compute Draw integer points in open balls
Each filled position is strictly closer than three units to the origin. Predict the centre row before you run the code.
```python
from math import hypot

metrics = [lambda a, b: a+b, hypot, max]
for y in range(3, -4, -1):
    row = []
    for d in metrics:
        row.append("".join("#" if d(abs(x), abs(y)) < 3 else "."
                           for x in range(-3, 4)))
    print("  ".join(row))
```
```output
.......  .......  .......
...#...  .#####.  .#####.
..###..  .#####.  .#####.
.#####.  .#####.  .#####.
..###..  .#####.  .#####.
...#...  .#####.  .#####.
.......  .......  .......
```
The middle and right pictures agree on this coarse grid. Increase the radius to four and check $(3,3)$. Its maximum distance from zero is $3$, but its Euclidean distance is $\sqrt{18}>4$. Sampling alone cannot prove two balls coincide.
:::

## Exercises {#exercises}

:::: exercise Two boundaries {#ex-3-1} ★
For which metrics above is $(3/5,4/5)$ in the open unit ball at zero?
::: solution
The distances in the order $d_1,d_2,d_\infty$ are $7/5,1,4/5$. Only the last is strictly below one. In the Euclidean picture the point lies precisely on the circle.
```check
a0,b0=Rational(3,5),Rational(4,5)
same(a0+b0,Rational(7,5))
same(a0**2+b0**2,1)
same(max(a0,b0),Rational(4,5))
```
:::
::::

:::: exercise Limits in the discrete metric {#ex-3-2} ★★
Set $d(x,y)=1$ if $x\ne y$ and $0$ otherwise. Check the metric axioms and characterise convergent sequences.
::: solution nocheck
The formula is symmetric and zero exactly on equal pairs. If $x\ne z$, at least one of $x\ne y$ and $y\ne z$ holds, so the two legs sum to at least one. If $x=z$ the inequality is automatic. A ball of radius $1/2$ about $p$ is $\{p\}$, so convergence to $p$ forces eventual equality to $p$. Conversely such a tail lies in every positive-radius ball about $p$.
:::
::::

:::: exercise Two limits? {#ex-3-3} ★★★
Prove a convergent sequence in any metric space has only one limit.
::: solution nocheck
Suppose there are distinct limits $p,q$. Set $\varepsilon=d(p,q)/3>0$. Choose one index beyond the two respective thresholds. Then $d(p,q)\le d(p,x_n)+d(x_n,q)<2\varepsilon$, contradicting $d(p,q)=3\varepsilon$.
:::
::::

## Check yourself {#quiz}

```quiz

? Which property rules out two distinct points at distance zero?
- [ ] Symmetry
- [x] $d(x,y)=0\iff x=y$
- [ ] The triangle inequality alone
> The zero-distance condition distinguishes points.

? Which ball contains the other two for the same centre and radius?
- [ ] $B_{d_1}$
- [ ] $B_{d_2}$
- [x] $B_{d_\infty}$
> The smallest distance gives the largest ball.

? A sequence alternates between $0$ and $1$ in the usual metric. Does it tend to zero?
- [x] No, every tail contains $1$
- [ ] Yes, every tail contains $0$
- [ ] Yes, it is bounded
> No tail stays in the ball of radius $1/2$ about zero.
```
