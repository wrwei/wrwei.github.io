---
title: Limits and continuity
part: 2
minutes: 85
needs: Modules 1 and 2
lead: Translate a request for output accuracy into an input tolerance, then use continuity to prove that an equation has a solution.
goals:
  - Construct an epsilon–delta proof on a specified domain
  - Detect failure of a limit using sequences
  - Prove and apply the intermediate value theorem
---

## Where may the input move? {#limits}

Take $f(x)=(x^2-1)/(x-1)$ with domain $D=\R\setminus\{1\}$. Near $1$ we can cancel the common factor and get $f(x)=x+1$. How near must $x$ be to $1$ to ensure $f(x)$ is within $0.01$ of $2$? The errors are identical, so a distance below $0.01$ works. The missing input $1$ never enters the calculation.

::: definition Limit at an accumulation point
A point $a$ is an **accumulation point** of $D$ if every interval $(a-r,a+r)$ with $r>0$ contains a point of $D$ other than $a$. At such a point, $\lim_{x\to a}f(x)=L$ means that for every $\varepsilon>0$ there is $\delta>0$ such that
$$
x\in D,\quad 0<\abs{x-a}<\delta\quad\Longrightarrow\quad\abs{f(x)-L}<\varepsilon.
$$
:::

For **continuity at** $a\in D$, require that for every $\varepsilon>0$ there exists $\delta>0$ such that $\abs{f(x)-f(a)}<\varepsilon$ whenever $x\in D$ and $\abs{x-a}<\delta$. At an accumulation point in the domain, this says exactly that the limit equals $f(a)$. At an isolated point choose a small enough interval that $a$ is the only input. Continuity then holds automatically. Endpoints of intervals use just the available side.

## Pick the tolerance before the input {#delta}

::: example nocheck A local bound for the square
Prove that $f(x)=x^2$ is continuous at any real $a$. Factoring gives $\abs{x^2-a^2}=\abs{x-a}\abs{x+a}$. We control the first factor directly, while the second still depends on $x$. First insist that $\abs{x-a}<1$. Then $\abs{x+a}\le\abs{x-a}+2\abs a<1+2\abs a$. For a given $\varepsilon>0$ take
$$
\delta=\min\left(1,\frac{\varepsilon}{1+2\abs a}\right).
$$
Now every permitted $x$ gives $\abs{x^2-a^2}<\delta(1+2\abs a)\le\varepsilon$. The number $1$ simply fixes a convenient neighbourhood. Any fixed positive radius would do, with the bound adjusted.
:::

## Let sequences do the testing {#sequential}

::: theorem Sequential criterion
At an accumulation point $a$ of $D$, $\lim_{x\to a}f(x)=L$ exactly when every sequence $x_n\in D\setminus\{a\}$ with $x_n\to a$ satisfies $f(x_n)\to L$.
:::

::: proof
Given a limit and $\varepsilon>0$, use its $\delta$. Eventually $\abs{x_n-a}<\delta$, so the output errors are below $\varepsilon$. For the converse, suppose the limit condition fails for $L$. There is a fixed $\varepsilon_0>0$ for which every $\delta>0$ admits a violating input. For $\delta=1/n$ choose such an $x_n$. Then $0<\abs{x_n-a}<1/n$ but $\abs{f(x_n)-L}\ge\varepsilon_0$ for every $n$, contradicting the proposed sequence test.
:::

For continuity use the same proof with $x_n=a$ allowed and $L=f(a)$. This transfers the sequence laws for sums, products and quotients to continuous functions, with the denominator nonzero at the point. It also proves that compositions of continuous functions are continuous wherever the domains fit, by applying the two sequence tests in turn. In particular every polynomial is continuous.

For $f(x)=x/\abs x$ on the punctured line, the inputs $1/n$ and $-1/n$ both approach zero, yet their outputs are $1$ and $-1$. No choice of $f(0)$ can repair the jump. Compare this with the removable hole at the start of the lesson.

## From local control to a crossing {#ivt}

::: theorem Intermediate value theorem
If $f$ is continuous on $[a,b]$ and $y$ lies between $f(a)$ and $f(b)$, there is a $c\in[a,b]$ with $f(c)=y$.
:::

::: proof
Equality at an endpoint needs no work. Otherwise, replacing $f,y$ by $-f,-y$ if necessary, assume $f(a)<y<f(b)$. Let $A=\{x\in[a,b]:f(x)<y\}$ and $c=\sup A$. The set contains $a$ and is bounded above by $b$. Take $x_n\in A$ with $c-1/n<x_n\le c$. Continuity gives $f(c)=\lim f(x_n)\le y$. This rules out $c=b$.

If $f(c)<y$, use continuity with $\varepsilon=y-f(c)>0$. At a point just to the right of $c$, for instance $c+\min(\delta,b-c)/2$, the function is still below $y$. This violates the upper bound. Hence $f(c)=y$.
:::

::: compute Certify a root of a cubic
For $p(x)=x^3-x-1$ we have $p(1)=-1$ and $p(2)=5$. Each retained interval has a sign change or an endpoint root, so continuity guarantees a root inside. Its distance from the midpoint is at most half the width.
```python
from fractions import Fraction

def p(x):
    return x**3 - x - 1

lo, hi = Fraction(1), Fraction(2)
for _ in range(16):
    mid = (lo + hi) / 2
    if p(mid) < 0:
        lo = mid
    else:
        hi = mid
assert p(lo) <= 0 <= p(hi)
print(lo, hi)
print((lo + hi) / 2, (hi - lo) / 2)
```
```output
2713/2048 86817/65536
173633/131072 1/131072
```
:::

The theorem provides existence. For this polynomial, if $1\le u<v\le2$ then $p(v)-p(u)=(v-u)(v^2+uv+u^2-1)>0$. This separate argument guarantees uniqueness on the interval.

## Exercises {#exercises}

:::: exercise Fill the hole {#ex-4-1} ★
Choose $f(1)$ to make the opening function continuous. Give an explicit $\delta$ at that point.
::: solution nocheck
Set $f(1)=2$. The extended function is $x+1$ everywhere, so $\delta=\varepsilon$ works. The sequence $1+1/n$ forces the value $2$ by continuity.
:::
::::

:::: exercise Keep a denominator away from zero {#ex-4-2} ★★
Prove continuity of $1/x$ at a fixed $a\ne0$ directly from the definition.
::: solution nocheck
First restrict $\abs{x-a}<\abs a/2$, so $\abs x>\abs a/2$. Then $\abs{1/x-1/a}=\abs{x-a}/\abs{xa}<2\abs{x-a}/a^2$ for $x\ne a$. Take $\delta=\min(\abs a/2,\varepsilon a^2/2)$. Equality $x=a$ gives zero error.
:::
::::

:::: exercise A fixed point {#ex-4-3} ★★★
Every continuous $f:[0,1]\to[0,1]$ has a point with $f(c)=c$. Prove this and determine whether the conclusion survives on $(0,1)$.
::: solution nocheck
The continuous function $g(x)=f(x)-x$ satisfies $g(0)\ge0$ and $g(1)\le0$. Apply the intermediate value theorem to $g$ at level zero. On $(0,1)$ the map $x\mapsto x/2$ takes values in $(0,1)$, yet its only possible fixed point $0$ lies outside.
:::
::::

## Check yourself {#quiz}

```quiz
? Which inputs count when testing continuity at $0$ on $[0,1]$?
- [ ] All nearby real numbers
- [x] Only nearby points in the domain
- [ ] Only rational points
> The domain determines the permitted approaches.

? What disproves a proposed limit $L$?
- [x] One admissible input sequence approaching the point whose outputs fail to approach $L$
- [ ] An undefined value at the point
- [ ] One wrong output far from the point
> The sequential criterion requires every such sequence to work.

? A continuous function on $[a,b]$ has opposite signs at the endpoints. What follows?
- [ ] It is increasing.
- [ ] It has exactly one zero.
- [x] It has at least one interior zero.
> Existence follows from the intermediate value theorem. Uniqueness needs more information.
```
