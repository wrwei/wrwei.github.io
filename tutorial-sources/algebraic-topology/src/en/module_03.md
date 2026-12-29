---
title: Winding around a circle
part: 2
minutes: 85
needs: Based loops, compactness and complex numbers
lead: A loop can return to its starting point after any number of turns. Unwrap the circle onto a line to recover that missing integer and prove it completely classifies based loops on the circle.
goals:
  - Lift a continuous circle path to a continuous real angle
  - Prove that the winding number is a complete invariant on the circle
  - Use the circle group calculation to rule out a disk retraction
---

## Unwrap a path {#lift}

Use $S^1=\{z\in\mathbb C:|z|=1\}$ with base point $1$. Measure angles in turns and define $p:\mathbb R\to S^1$ by $p(s)=e^{2\pi i s}$. The values $p(s)$ and $p(t)$ agree exactly when $s-t$ is an integer. A **lift** of a path $\alpha:I\to S^1$ is a continuous real path $a$ with $p\circ a=\alpha$.

On the punctured circle $S^1\setminus\{-1\}$ there is a single continuous angle function $A$ taking values in $(-1/2,1/2)$ with $p(A(z))=z$. For $z=x+iy$ the half-angle identity gives

$$
A(z)=\frac1\pi\arctan\frac{y}{1+x}.
$$

::: theorem Choose one starting height
Every continuous path on the circle has exactly one lift for a specified starting value $a(0)$ satisfying $p(a(0))=\alpha(0)$.
:::
::: proof
By [uniform continuity](../geometry-topology/module_06_EN.html#uniform) on $I$, choose a partition so fine that two points of the path within each subinterval have distance less than two. If $t_j$ is the left endpoint, then $\alpha(t)/\alpha(t_j)$ cannot be $-1$ there. Define successively

$$
a(t)=a(t_j)+A\!\left(\frac{\alpha(t)}{\alpha(t_j)}\right).
$$

The values match at the joins since $A(1)=0$. Exponentiating verifies the lift equation. Two possible lifts differ by a continuous integer-valued function on a connected interval. This difference is constant and vanishes initially, giving uniqueness.
:::

For a loop at $1$, start at height zero. The endpoint $a(1)$ is an integer, the **winding number** $w(\alpha)$. Positive means counterclockwise net travel. A path can reverse many times while keeping the same net count.

## A complete classification {#classification}

First compare two based loops $\alpha,\beta$ whose values are never opposite at matching times. Their ratio avoids $-1$. If $a$ lifts $\alpha$ from zero, then

$$
b(t)=a(t)+A(\beta(t)/\alpha(t))
$$

lifts $\beta$ from zero with the same final height. A homotopy of based loops is uniformly continuous on the compact square. Partition its deformation time finely enough that successive loops have pointwise distances less than two. Each consecutive pair has the same winding number, so the first and last do too.

Conversely, if the winding numbers agree, the two lifts from zero have identical endpoints. Interpolate the real lifts linearly and apply $p$. This produces a based homotopy between the original loops.

::: theorem The fundamental group of the circle
The map $[\alpha]\mapsto w(\alpha)$ gives an isomorphism $\pi_1(S^1,1)\cong\mathbb Z$ under addition.
:::
::: proof
The two directions above show that the map is well defined and injective. For each integer $n$, the loop $t\mapsto p(nt)$ lifts to $nt$, so every integer occurs. For a concatenation, follow the first lift and then the second lift translated by the first lift's endpoint. The shift is an integer so the projection stays unchanged. The final height is the sum.
:::

## A missing retraction {#disk}

The circle $S^1$ is a deformation retract of the punctured plane, so its fundamental group is also infinite cyclic. The closed disk $D^2$ is convex, hence has trivial fundamental group. A retraction $D^2\to S^1$ onto its boundary would make the inclusion injective on fundamental groups by [Module 2](module_02_EN.html#induced). An infinite cyclic group cannot inject into the trivial group. Therefore no such retraction exists.

## Reconstructing a loop from samples {#sampling}

Take $\alpha(t)=p(kt)$ with integer $k$. Suppose only the positions at $t=j/n$, $j=0,\ldots,n$, are given. For any integer $m$ the loop $p((k+mn)t)$ gives exactly these positions, since at a sample its angle differs by the integer $mj$. If the true motion is known to have constant angular velocity and $|k|/n<1/2$, joining each pair by the shorter arc recovers the motion. Without that bound it can lose whole turns.

::: widget name=sampled-winding
Compare the true lift with a lift made by joining consecutive samples along shortest arcs. Start at three turns and four intervals. Predict what will happen at six intervals and then at seven. What changes if you reverse the motion?
:::

For $k=3,n=4$ the change per interval is $3/4$, which has the same endpoint on the circle as $-1/4$. Four short arcs therefore give winding $-1$. For $n=6$ consecutive samples are antipodal. Either semicircle is shortest at each step, so the possible reconstructed windings are every integer from $-3$ to $3$. For $n=7$ the true step $3/7$ is already the shortest choice. Reversing the motion negates the unique reconstructed winding wherever it exists.

::: compute When samples conceal a lap
Take the loop $p(3t)$. At successive samples add the principal angle change of the ratio, measured in turns.
```python
from cmath import exp, phase
from math import pi

def measured(n):
    points = [exp(2j*pi*3*j/n) for j in range(n+1)]
    return sum(phase(b/a) for a, b in zip(points, points[1:])) / (2*pi)

for n in (4, 5, 7, 12):
    print(n, f"{measured(n):.3f}")
```
```output
4 -1.000
5 -2.000
7 3.000
12 3.000
```
With four equal time intervals the true step is $3/4$ of a turn. Its principal representative is $-1/4$. Seven equal steps make each true step smaller than a half-turn. The proof above controls the entire path between samples. Endpoint samples alone cannot exclude hidden turns.
:::

## Exercises {#exercises}

:::: exercise Net travel {#ex-3-1} ★
Find the winding of $\alpha(t)=p(2t+5\sin(2\pi t))$.
::: solution
The argument $2t+5\sin(2\pi t)$ is already a continuous lift from zero. Its final height is two, irrespective of intermediate reversals.
```check
f=2*t+5*sin(2*pi*t)
same(f.subs(t,1)-f.subs(t,0),2)
```
:::
::::

:::: exercise Apply a power map {#ex-3-2} ★★
For $m\in\mathbb Z$, what map on winding numbers is induced by $z\mapsto z^m$? Apply it for $m=-3$ and winding two.
::: solution
If $a$ lifts a loop from zero then $ma$ lifts the powered loop from zero because $p(ma)=p(a)^m$. Its endpoint is $m$ times the original. The example gives $-6$.
```check
same(-3*2,-6)
```
:::
::::

:::: exercise A continuous global angle? {#ex-3-3} ★★★
Could there be a continuous $s:S^1\to\mathbb R$ with $p(s(z))=z$ for every $z$?
::: solution nocheck
Then $t\mapsto s(p(t))-s(1)$ would lift the once-around loop from zero, since $s(1)$ is an integer. The lift ends at zero, contradicting uniqueness of the lift $t\mapsto t$ ending at one.
:::
::::

## Check yourself {#quiz}

```quiz

? Two lifts of one circle path differ by what?
- [ ] An arbitrary real function
- [ ] A nonconstant integer step function
- [x] A constant integer
> Their difference is continuous and integer-valued on an interval.

? What is the winding number of a reversed based loop of winding three?
- [x] $-3$
- [ ] $3$
- [ ] $0$
> Reversal represents inversion, which becomes negation in the integers.

? Which space has trivial fundamental group?
- [ ] The punctured plane
- [x] The closed disk
- [ ] The circle
> Straight interpolation contracts any based loop in the disk while fixing its endpoints.
```
