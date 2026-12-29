---
title: Bifurcations
part: 3
minutes: 95
needs: Modules 2, 3 and 5, implicit differentiation
lead: Move one parameter and watch equilibria appear, exchange stability or give way to a two-cycle. Work out the branches before drawing the diagram.
goals:
  - Locate candidate bifurcation parameters and test the nearby dynamics
  - Derive saddle-node, transcritical and pitchfork diagrams
  - Relate a multiplier crossing minus one to period doubling in a concrete map
---

## What should a bifurcation diagram show? {#branches}

Consider a one-parameter family $\dot x=f(x,\mu)$ of scalar autonomous equations, smooth in state $x$ and parameter $\mu$. A **bifurcation** occurs when the dynamics change qualitatively as a parameter passes a critical value. Here we track the number and stability of nearby equilibria or periodic orbits. Plot $\mu$ horizontally and the state vertically. Draw stable branches solid and unstable branches dashed, marking neutral cases separately. A single vertical slice is a phase line for a fixed parameter.

Suppose $f(p,\mu_0)=0$ and $f_x(p,\mu_0)\ne0$. The implicit function theorem gives a unique nearby equilibrium branch $x=p(\mu)$ with
$$
p'(\mu)=-\frac{f_\mu(p(\mu),\mu)}{f_x(p(\mu),\mu)}.
$$
By continuity $f_x$ keeps its sign on that local branch. Thus a change in the number or stability of nearby scalar equilibria at an interior point requires $f_x=0$. This condition is only a candidate test. For example $\dot x=-(x-\mu)^3$ has derivative zero at its equilibrium for every parameter, but shifting coordinates by $\mu$ makes every member identical.

## A pair appears {#fold}

The **saddle-node** example is $\dot x=\mu-x^2$. For $\mu<0$ there is no equilibrium. For $\mu>0$ the branches are $x_\pm=\pm\sqrt\mu$. Since $f_x=-2x$, the positive branch attracts and the negative branch repels. The diagram is the sideways parabola $\mu=x^2$. At $\mu=0$ the field $-x^2$ points left on both sides. Positive starts approach zero, while negative starts move away. Thus the critical equilibrium is one-sided attracting and unstable on the line.

A trajectory can spend a long time near the former equilibrium even after it disappears. Put $\mu=-\delta$ with $\delta>0$ and follow the descending solution from $a$ to $-a$, $a>0$. Separation gives the passage time
$$
T_\delta=\int_{-a}^a\frac{\dd x}{\delta+x^2}
=\frac2{\sqrt\delta}\arctan\frac a{\sqrt\delta}.
$$
Consequently $\sqrt\delta\,T_\delta\to\pi$ for fixed $a$. Long residence in an experiment can occur with no equilibrium anywhere on the line.

## Two branches exchange stability {#transcritical}

For the **transcritical** example $\dot x=x(\mu-x)$ the branches $x=0$ and $x=\mu$ exist for every real parameter. The derivatives there are $\mu$ and $-\mu$. Thus when $\mu<0$ the zero branch attracts and the other repels. For $\mu>0$ their roles swap. At the crossing the equation is again $\dot x=-x^2$.

If $x$ denotes a nonnegative population, uniqueness prevents crossing zero. For $x>\max(0,\mu)$ the rate is negative, so all nonnegative starts are also bounded forwards. This gives forward existence on $[0,\infty)$ in time. The negative part of the second branch lies outside the model. On that restricted state space the zero equilibrium is asymptotically stable also at $\mu=0$. Always draw the admissible state space with the diagram.

## Symmetry creates a pair of choices {#pitchfork}

The family $\dot x=\mu x-x^3$ is odd in $x$. Reflecting one solution through zero gives another. The branch $x=0$ persists with derivative $\mu$. For $\mu>0$ the new equilibria $x=\pm\sqrt\mu$ have derivative $\mu-3x^2=-2\mu<0$. The zero state loses stability and two attracting branches emerge. This is a **supercritical pitchfork**. At $\mu=0$ the scalar field $-x^3$ points inward on both sides and zero still attracts, though exponential decay is lost.

For fixed $\mu>0$, the positive and negative half-lines are the two attracting basins. A simulation starting at exactly zero stays there for every parameter. Such a simulation would miss both stable branches if no perturbation were tried.

::: compute Measure passage and relaxation times
For the saddle-node take $a=1$ and $\mu=-\delta$. On the other side, at $\mu=\delta$, the linearised decay rate about $\sqrt\delta$ is $2\sqrt\delta$. Compare the passage time with the time for the linearised error to fall by a factor of $e$.
```python
from math import atan, sqrt

for delta in (1, 0.1, 0.01, 0.001, 0.0001):
    scale = sqrt(delta)
    passage = 2*atan(1/scale)/scale
    relaxation = 1/(2*scale)
    print(delta, f"{passage:.4f}", f"{passage*scale:.5f}",
          f"{relaxation:.4f}")
```
```output
1 1.5708 1.57080 0.5000
0.1 7.9975 2.52904 1.5811
0.01 29.4226 2.94226 5.0000
0.001 97.3465 3.07837 15.8114
0.0001 312.1593 3.12159 50.0000
```
Both times diverge as the parameter approaches zero. Only the positive side of this family contains a stable equilibrium.
:::

## A map can double its period {#flip}

For a discrete family $x_{n+1}=F_r(x_n)$ a fixed point solves $F_r(x)-x=0$. A multiplier equal to $+1$ can make this implicit equation singular. A multiplier equal to $-1$ leaves the fixed-point equation regular but makes the derivative of the second iterate equal to $+1$. It is a candidate for a **flip bifurcation**, also called period doubling. We must still show a genuine period-two branch appears.

For the logistic map, the positive fixed point has multiplier $2-r$. At $r=3$ this crosses $-1$. The cycle from Module 2 has separation
$$
p_+-p_-=\frac{\sqrt{(r-3)(r+1)}}r
\sim\frac23\sqrt{r-3}\qquad(r\downarrow3).
$$
Just above three, the fixed point is unstable and the new pair attracts nearby starts since $\abs{4+2r-r^2}<1$. At exactly three use a local coordinate $y=x-2/3$. The map is $G(y)=-y-3y^2$, so
$$
G^2(y)=y-18y^3-27y^4=y(1-y^2(18+27y)).
$$
For $0<\abs y<1/10$ the last factor lies strictly between zero and one. The even subsequence keeps its sign and approaches zero, since its only possible limiting fixed point there is zero. Continuity of $G$ gives the same limit for odd iterates and transfers stability. This resolves the neutral case from Module 2.

## Exercises {#exercises}

:::: exercise Reverse the cubic {#ex-6-1} ★
For $\dot x=\mu x+x^3$ find and classify all equilibrium branches away from $\mu=0$.
::: solution
The origin has derivative $\mu$, so it attracts for negative $\mu$ and repels for positive $\mu$. Two other equilibria $\pm\sqrt{-\mu}$ exist for negative $\mu$, with derivative $-2\mu>0$. Both repel. This is the subcritical pitchfork configuration.
```check
same((u*x+x**3).subs(x,sqrt(-u)),0)
same(diff(u*x+x**3,x).subs(x,sqrt(-u)),-2*u)
```
:::
::::

:::: exercise Slope of a branch {#ex-6-2} ★★
For $\dot x=\mu-x-x^3$ show there is exactly one equilibrium for every $\mu$. Can the slope of its graph as a function of $\mu$ exceed one?
::: solution nocheck
The function $x+x^3$ increases strictly from $-\infty$ to $\infty$, hence takes each value $\mu$ once. The implicit derivative is $1/(1+3x^2)$, positive and at most one. The equilibrium always attracts since $f_x=-1-3x^2<0$.
:::
::::

:::: exercise Break the symmetry {#ex-6-3} ★★★
For $\dot x=\mu x-x^3+\eta$ with fixed $\eta\ne0$, find the parameter and state of a repeated equilibrium. Verify that it is a local fold of the equilibrium curve.
::: solution
Solving $f=f_x=0$ gives $\mu=3x^2$ and $2x^3=-\eta$. Write $a$ for the real cube root of $-\eta/2$. Then $a\ne0$, and nearby we can write $\mu=x^2-\eta/x$. Its first derivative vanishes at $a$ and its second derivative is $2-2\eta/a^3=6$. Thus $\mu$ has a strict nondegenerate minimum, with two nearby states on the larger-parameter side.
```check
curve = x**2+2*a**3/x
same(diff(curve,x).subs(x,a),0)
same(diff(curve,x,2).subs(x,a),6)
same((-x-3*x**2).subs(x,-x-3*x**2),x-18*x**3-27*x**4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does $f_x=0$ at a scalar equilibrium establish by itself?
- [ ] Exactly two branches meet.
- [x] The simple-root test needs a further argument.
- [ ] The equilibrium is stable.
> A persistent cubic equilibrium can also have zero derivative.

? Which example exchanges stability on two crossing branches?
- [x] $\dot x=x(\mu-x)$
- [ ] $\dot x=\mu-x^2$
- [ ] $\dot x=-x$
> The two branches have opposite derivatives $\mu$ and $-\mu$.

? Why inspect the second iterate when the fixed-point multiplier is $-1$?
- [ ] It removes all fixed points.
- [ ] It makes every orbit periodic.
- [x] Its multiplier is $+1$ there, permitting a new branch of return points.
> One must still exclude fixed points before claiming period two.
```
