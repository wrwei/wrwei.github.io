---
title: Iteration and orbits
part: 1
minutes: 75
needs: Functions, induction, sequences and basic trigonometry
lead: Follow a state one step at a time, prove which states remain possible and distinguish an exact return from an arbitrarily close visit.
goals:
  - Specify a state space, an update rule and a forward invariant set
  - Determine periodic and eventually periodic orbits
  - Prove the rational and irrational alternatives for circle rotations
---

## Choose a state that remembers enough {#state}

A rule gives tomorrow's value from today's. If two histories lead to the same state today, our model requires the same future from then on. Consider a sequence satisfying $z_{n+1}=z_n+z_{n-1}$. Knowing $z_n$ alone does not determine the next value, but the pair $x_n=(z_{n-1},z_n)$ does. The update is $F(a,b)=(b,a+b)$.

::: definition A discrete-time system
Choose a state space $X$ and a map $F:X\to X$. Starting from $x_0$, the **forward orbit** is the sequence $x_n=F^n(x_0)$, where $F^0$ is the identity and $F^{n+1}=F\circ F^n$. Here the exponent counts compositions. A subset $A\subseteq X$ is **forward invariant** if $F(A)\subseteq A$.
:::

Induction shows an orbit starting in a forward invariant set never leaves it. The reverse containment need not hold. For $F(x)=x/2$ the set $[0,1]$ maps onto $[0,1/2]$. An initial point outside that set may also enter it later.

::: example A population update with a built-in upper limit
The logistic map $F_r(x)=rx(1-x)$ takes a normalised population $x\in[0,1]$ to its next value. Completing the square gives $F_r(x)=r/4-r(x-1/2)^2$. For $0\le r\le4$ all factors in $rx(1-x)$ are nonnegative and the maximum is $r/4\le1$. Thus $[0,1]$ is forward invariant. For $r>4$, the initial state $1/2$ leaves that interval immediately.
```check
same(r*x*(1-x),r/4-r*(x-S.Half)**2)
same((r*x*(1-x)).subs(x,S.Half),r/4)
```
:::

## A return constrains the whole future {#return}

A point $p$ is fixed if $F(p)=p$. It is periodic of **least period** $q\ge1$ if $F^q(p)=p$ and no smaller positive iterate returns it. A fixed point has least period one. Every solution of $F^6(p)=p$ has least period dividing six. Indeed divide six by the least period, $6=mq+r$ with $0\le r<q$. Then $p=F^6(p)=F^r(p)$, forcing $r=0$. The same argument works for any return time.

More generally, if $x_i=x_j$ for $i<j$, applying the same rule repeatedly gives $x_{i+k}=x_{j+k}$ for every $k\ge0$. This is **eventual periodicity**. A system with $M$ possible states must repeat among its first $M+1$ observations by the pigeonhole principle. The initial state can lie outside the repeating cycle. For the logistic map at $r=4$, the orbit $1/2,1,0,0,\ldots$ illustrates this distinction.

## Rotation on a circle {#rotation}

Identify the endpoints of $[0,1]$ to make a circle of circumference one. Choose representatives in $[0,1)$ and use distance $d(x,y)=\min(\abs{x-y},1-\abs{x-y})$. For rotation through $\alpha$ turns set $R_\alpha(x)=\{x+\alpha\}$, where $\{z\}=z-\lfloor z\rfloor$ denotes fractional part. The iterate is $R_\alpha^n(x)=\{x+n\alpha\}$. All distances are preserved.

::: theorem Rotation dichotomy
If $\alpha=p/q$ in lowest terms with $q>0$, every point has least period $q$. For irrational $\alpha$ every forward orbit is dense on the circle and never repeats. A dense orbit meets every nonempty open arc.
:::

::: proof
A return after $n>0$ steps requires $n\alpha$ to be an integer. In the rational case the smallest such $n$ is $q$. In the irrational case a repeat at any two times would give the same condition on their positive difference, impossible.

Fix an integer $M>2$ and divide the unit interval into $M$ equal half-open pieces. Among the $M+1$ points $\{j\alpha\}$ for $0\le j\le M$, two lie in the same piece. Subtracting the earlier time from the later gives an integer $1\le k\le M$ such that $k\alpha$ differs from an integer by $\pm\delta$ with $0<\delta<1/M$.

Inspect times $0,k,2k,\ldots,\lfloor1/\delta\rfloor k$. They march round the circle in steps of length $\delta$ in one fixed direction. The last gap back to the start is at most $\delta$. Every arc of length greater than $1/M$ therefore meets the forward orbit. Choose $M$ large enough for any specified open arc.
:::

Every tail of an irrational rotation is itself such an orbit, so each open arc is visited infinitely often. Density alone says nothing about how often visits occur as a proportion of the elapsed time. This distinction will matter when we discuss chaos in Module 8.

::: compute Close returns with exact arithmetic
Use rational rotations with increasing denominators to separate an early near-return from the exact period. Start at position zero and count the first update as step one.
```python
from fractions import Fraction

for p, q in ((5, 8), (13, 21), (34, 55), (89, 144)):
    alpha = Fraction(p, q)
    orbit = [(k*alpha) % 1 for k in range(1, q+1)]
    distances = [min(z, 1-z) for z in orbit]
    near = next(k for k, d in enumerate(distances, 1) if d < Fraction(1,10))
    exact = distances.index(0) + 1
    print(alpha, near, distances[near-1], exact)
```
```output
5/8 8 0 8
13/21 5 2/21 21
34/55 5 1/11 55
89/144 5 13/144 144
```
A small distance at one time does not certify a period. All calculations here are rational, so exact equality really does mean a return.
:::

## Exercises {#exercises}

:::: exercise Build a state {#ex-1-1} ★
For $z_{n+1}=2z_n-z_{n-1}$ and $(z_0,z_1)=(1,4)$, give the two-coordinate update and find $z_n$.
::: solution
Take $F(a,b)=(b,2b-a)$. Successive differences remain equal to $3$, so $z_n=1+3n$.
```check
term = 1+3*n
same(term.subs(n,n+1),2*term-term.subs(n,n-1))
same(term.subs(n,1),4)
```
:::
::::

:::: exercise A finite permutation {#ex-1-2} ★★
Show that if $F$ is injective on a finite state space then every initial state is periodic from the start.
::: solution nocheck
Finiteness gives $F^i(x)=F^j(x)$ for some $0\le i<j$. The map $F^i$ is injective, so cancel it to get $x=F^{j-i}(x)$.
:::
::::

:::: exercise A dense orbit cannot converge {#ex-1-3} ★★★
Show that every point of the circle is a subsequential limit of an irrational rotation orbit. Deduce that the sequence has no limit.
::: solution nocheck
Fix a target $p$. Recursively choose an index larger than the previous one with distance from $p$ below $1/j$ at stage $j$. This is possible because every tail is dense. The resulting subsequence converges to $p$. Two different choices of $p$ give distinct subsequential limits, incompatible with convergence of the full sequence.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $F^2(x)$ mean in this course?
- [ ] $F(x)^2$
- [x] $F(F(x))$
- [ ] $F(2x)$
> One step is applied to the result of the previous step.

? If $F^6(p)=p$, which least period is impossible?
- [ ] $2$
- [ ] $3$
- [x] $4$
> The least period divides every positive return time.

? Why does density of an irrational rotation not imply separation of nearby starts?
- [x] Rotation preserves the distance between any two starts.
- [ ] Each orbit eventually stops.
- [ ] Every point is periodic.
> Density describes visits of one orbit. Separation compares two orbits.
```
