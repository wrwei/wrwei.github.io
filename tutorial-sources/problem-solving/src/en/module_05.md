---
title: A weighted bound on a grid
part: 2
minutes: 65
needs: Geometric series, absolute values and the triangle inequality
lead: No matter how many counters you start with below a line, a sequence of jumps cannot reach the fifth row above it. Design a weight that explains the obstruction.
goals:
  - Derive useful weights from one local move
  - Control a finite configuration with an infinite sum
  - Explain exactly where a strict inequality enters
---

## How high can a counter climb? {#jumps}

Place finitely many counters at distinct integer points $(x,y)$ with $y\le0$. A jump takes a counter over an adjacent counter into the empty point just beyond, removing the jumped counter. The three points must be consecutive on one horizontal or vertical line. Jumps in all four directions are allowed.

A counter at $(0,-1)$ can jump over $(0,0)$ to reach $(0,1)$. Refill $(0,0)$ with a horizontal jump from $(-2,0)$ over $(-1,0)$. Now another vertical jump reaches $(0,2)$. Draw the three moves. Can some large starting array reach $(0,5)$?

Counting the counters proves that play ends. But there is no fixed upper bound on the initial count. We need distant counters to count for less.

## Design a weight from a jump {#weight}

Fix a target $T=(0,h)$ with $h>0$ an integer. Use the grid distance $d(x,y)=|x|+|y-h|$. Give a counter at distance $d$ weight $q^d$, with $0<q<1$. A counter on the target weighs 1.

The move most likely to increase the weight jumps directly towards the target. If the landing distance is $d$, the other distances then are $d+1$ and $d+2$. To make even this move affordable we want

$$
q^{d+1}+q^{d+2}\ge q^d,\qquad q+q^2\ge1.
$$

Smaller $q$ gives a smaller starting total. Choose the smallest allowed value, $q=(\sqrt5-1)/2$. It satisfies $q+q^2=1$.

::: proof Why no jump increases the total
For any legal jump landing at distance $d$, the middle point has distance at most $d+1$ and the starting point has distance at most $d+2$, by the triangle inequality. Since $q^s$ decreases with $s$, the two removed weights total at least $q^{d+1}+q^{d+2}=q^d$. Only the landing weight $q^d$ is added. This reasoning also covers a jump that passes over a closest point or moves away from the target.
:::

## Count a much larger starting set {#sum}

Imagine putting one counter at **every** allowed starting point, solely to get an upper bound. On row $y=-j$ the weights are $q^{h+j}$ times the horizontal pattern $\ldots,q^2,q,1,q,q^2,\ldots$. Both tails of the row contribute. The sum over the entire half-plane is

$$
\begin{aligned}
W_h&=q^h\sum_{j=0}^{\infty}q^j
 \left(1+2\sum_{k=1}^{\infty}q^k\right)\\
&= q^h\frac{1+q}{(1-q)^2}
= q^{h-5}.
\end{aligned}
$$

The final step uses $1-q=q^2$ and $1+q=1/q$. Both geometric series converge, and all the terms are positive.

::: theorem The fifth row is unreachable
Every finite starting array has weight **strictly less** than $W_5=1$ because it omits positive terms. Jumps cannot increase this total. A counter on the target alone would weigh 1, a contradiction. Translating the target horizontally changes none of the sums, so the same proof works anywhere on the fifth row.
:::

::: compute Watch the strict gap shrink
Fill the rectangle $-n\le x\le n$, $-n\le y\le0$. Compare the same array with two targets. Each sum below is computed directly from the grid.

```python
from math import fsum, sqrt

q = (sqrt(5)-1)/2
def weight(h, n):
    return fsum(q**(abs(x)+h-y) for x in range(-n, n+1)
                for y in range(-n, 1))

for n in [1, 2, 4, 8, 16]:
    print(n, round(weight(4, n), 7), round(weight(5, n), 7))
```
```output
1 0.527864 0.3262379
2 0.8753882 0.5410197
4 1.3080573 0.8084239
8 1.5707827 0.9707971
16 1.617021 0.9993739
```

The fourth-row bound exceeds 1 for sufficiently large rectangles. This argument then gives no verdict. Even for the fifth row, a rounded display could eventually read 1. The proof uses the missing positive terms, so it survives a loss of numerical precision.
:::

::: widget name=counter-weight
At height 4, what is the smallest rectangle in this family that passes the necessary weight test? At height 5, what prevents the missing weight from becoming zero? The dot areas are relative to the nearest counter. The bar compares the total with 1.
:::

## Exercises {#exercises}

:::: exercise The wrong base {#ex-5-1} ★
What goes wrong if we use $q=1/2$?
::: solution
Jump straight onto a target from distance 2. The two weights total $1/4+1/2=3/4$, but the landing weight is 1. The proposed quantity increases.
```check
same(1/4+1/2, 0.75)
```
:::
::::

:::: exercise Reaching height two {#ex-5-2} ★★
Prove that the opening construction uses as few starting counters as possible to reach height 2.
::: solution
A first arrival at height 2 needs a counter at height 1 and a second counter immediately below it. If the very first jump puts a counter at height 1, it empties the square immediately below it. If it does not, height 1 is still empty. In either case the second jump cannot reach height 2. Thus at least three jumps are needed, each decreasing the count by one, with at least one survivor. Four starting counters suffice by the given construction.
```check
same(4-3,1)
```
:::
::::

:::: exercise A narrower start {#ex-5-3} ★★★
Suppose every initial counter lies on $y=0$. Prove that height 3 is impossible.
::: solution nocheck
The full initial row has total weight $q^3(1+q)/(1-q)=1$ for the target $(0,3)$. Finiteness again gives a strict inequality. Horizontal translation covers every target on that row. There is a stronger direct argument here. A vertical jump needs counters on two rows, so starting on just one row keeps every counter there forever.
:::
::::

## Check yourself {#quiz}

```quiz
? Where is the weight largest?
- [x] At the target
- [ ] Far from the target
- [ ] Everywhere equally
> The base lies strictly between zero and one.

? Why is the starting weight strictly below 1 for the fifth row?
- [ ] Every jump loses positive weight.
- [ ] The whole half-plane weighs zero.
- [x] Every finite array omits positive terms.
> A jump towards the target can preserve weight exactly.

? What follows if the computed starting weight exceeds 1?
- [ ] A path definitely exists.
- [x] This bound alone cannot decide reachability.
- [ ] A path definitely fails.
> Having enough total weight is necessary for success. It supplies no jump sequence.
```
