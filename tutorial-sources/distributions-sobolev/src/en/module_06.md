---
title: Dual loads and weak solutions
part: 3
minutes: 95
needs: Module 5, Hilbert space representation and the contraction theorem
lead: A concentrated force does work on a displacement through a single point value. Decide when this measurement is bounded, then use it as the right hand side of an equation.
goals:
  - Interpret loads as functionals on the energy space
  - Prove the real Lax–Milgram theorem and estimate the solution
  - Find the exact dual norm of a point source on an interval
---

## When does the displacement norm bound the work done? {#dual}

Write $V=H_0^1(0,1)$ with inner product $(u,v)_V=\int_0^1u'v'$ and norm $\norm v_V=\norm{v'}_2$. Completeness follows from Module 5. The continuous dual of $H_0^1(\Omega)$ is denoted $H^{-1}(\Omega)$. Its set of elements is unchanged under an equivalent norm on the original space, but exact dual norm values depend on the choice. Here
$$
\norm L_{V^*}=\sup_{\norm v_V\le1}\abs{L(v)} .
$$
Restricting a bounded linear functional to tests gives a distribution. Indeed the $H^1$ norm of a test supported in a fixed compact set is bounded by a constant times the largest absolute value of the test and its first derivatives. The restriction determines the functional by density.

For $f,g\in L^2(0,1)$, $P\in\R$ and $0<c<1$ consider the load $f+Dg+P\delta_c$. Its work on $v$ is
$$
L(v)=\int_0^1fv-\int_0^1gv'+P v(c).
$$
Cauchy–Schwarz, Poincaré and $\abs{v(c)}\le\sqrt c\norm{v'}_2$ give $\norm L_{V^*}\le\norm f_2/\sqrt2+\norm g_2+\abs P\sqrt c$. A derivative of rough data makes sense because the derivative falls on the test. A point term is permitted here by the one-dimensional estimate. The disk example of Module 5 rules out a point source in $H^{-1}$ there.

## Existence without guessing a formula {#lax}

Suppose the conductivity $k$ is measurable and $0<\lambda\le k(x)\le\Lambda<\infty$ almost everywhere. To solve $-D(ku')=L$ with zero endpoints, test the distributional equation and integrate by parts in the distribution sense. The result extends by continuity from smooth tests to all $v\in V$, giving the **weak problem**
$$
u\in V,\qquad a(u,v)=L(v)\quad(v\in V),\qquad
a(u,v)=\int_0^1 k u'v'.
$$
The upper bound on $k$ controls the bilinear form, while the lower bound controls the solution. The following result works even when the form has no symmetry.

::: theorem Lax–Milgram
On a real Hilbert space $V$ let $a$ be bilinear with $\abs{a(u,v)}\le M\norm u_V\norm v_V$ and $a(v,v)\ge\lambda\norm v_V^2$ for all $u,v$, with $M\ge\lambda>0$. The second condition is **coercivity**. For each $L\in V^*$ there is a unique $u\in V$ solving $a(u,v)=L(v)$ for every $v\in V$, and $\norm u_V\le\norm L_{V^*}/\lambda$.
:::

::: proof
By [Riesz representation](../functional-analysis/module_06_EN.html#riesz), write $a(u,v)=(Au,v)_V$ and $L(v)=(b,v)_V$. Uniqueness of the representing vector makes $A$ linear and the norm identity gives $\norm{Au}_V\le M\norm u_V$. Solving the problem is equivalent to $Au=b$.

Consider $G(u)=u+\tau(b-Au)$ with $\tau=\lambda/M^2$. For $w=u-v$, expanding the square yields
$$
\begin{aligned}
\norm{G(u)-G(v)}_V^2
&=\norm w_V^2-2\tau a(w,w)+\tau^2\norm{Aw}_V^2\\
&\le(1-\lambda^2/M^2)\norm w_V^2.
\end{aligned}
$$
Thus $G$ is a contraction on the complete space $V$ and has a unique fixed point. Testing with $v=u$ gives $\lambda\norm u_V^2\le L(u)\le\norm L_{V^*}\norm u_V$. Divide if $u\ne0$. The bound is automatic for zero.
:::

For **symmetric** $a$ the solution uniquely minimises $J(v)=a(v,v)/2-L(v)$. Expand $J(u+w)-J(u)$ to obtain $a(w,w)/2$, since the cross term cancels $L(w)$. For a nonsymmetric form the energy only sees its symmetric part. This distinction matters when a transport term is present.

## The exact size of a point load {#green}

Take $k=1$, $L(v)=v(c)$. A continuous tent with a downward slope jump of one solves the equation. Its two endpoint values force
$$
G_c(x)=
\begin{cases}
(1-c)x,&x\le c,\\
c(1-x),&x\ge c.
\end{cases}
$$
Indeed $\int G_c'v'=(1-c)(v(c)-v(0))-c(v(1)-v(c))=v(c)$. This **Green function** represents evaluation. Taking $v=G_c$ gives $\norm{G_c}_V^2=G_c(c)=c(1-c)$. Thus $\norm{\delta_c}_{V^*}=\sqrt{c(1-c)}$, attained on the unit vector in the direction of $G_c$. A load near a fixed support has smaller dual norm.

::: compute A nonsymmetric form
On $\R^2$ use $A(x,y)=(x-2y,2x+y)$ and $a(u,v)=(Au)\cdot v$. Then $a(u,u)=\norm u^2$, $\norm{Au}^2=5\norm u^2$. Solve $Au=(1,0)$ by the proof's iteration. Print the step, distance to the exact solution and prediction from the contraction factor.
```python
from math import hypot, sqrt

x, y = 0, 0
for n in range(41):
    if n in (0, 1, 5, 10, 20, 40):
        error = hypot(x-0.2, y+0.4)
        print(n, f"{error:.7f}", f"{sqrt(0.8)**n/sqrt(5):.7f}")
    x, y = x+(1-x+2*y)/5, y-(2*x+y)/5
```
```output
0 0.4472136 0.4472136
1 0.4000000 0.4000000
5 0.2560000 0.2560000
10 0.1465430 0.1465430
20 0.0480192 0.0480192
40 0.0051560 0.0051560
```
The energy $\norm u^2/2-x$ would select $(1,0)$ instead.
:::

## Exercises {#exercises}

:::: exercise Two point loads {#ex-6-1} ★
Find $\norm{\delta_{1/4}+\delta_{3/4}}_{V^*}^2$.
::: solution
The representative is $G_{1/4}+G_{3/4}$. Apply the load to it. The diagonal terms are each $3/16$ and both cross terms are $1/16$, giving $1/2$.
```check
c=Rational(1,4)
same(2*c*(1-c)+2*c*c,Rational(1,2))
```
:::
::::

:::: exercise Perturb the load {#ex-6-2} ★★
For the same form compare solutions $u_1,u_2$ for loads $L_1,L_2$.
::: solution nocheck
Subtracting gives a new problem for $u_1-u_2$ with load $L_1-L_2$. The theorem yields $\norm{u_1-u_2}_V\le\norm{L_1-L_2}_{V^*}/\lambda$. This is stability with respect to the dual norm.
:::
::::

:::: exercise A load too singular {#ex-6-3} ★★★
Show that $D\delta_c$ does not extend to $V^*$. Use a fixed test $\psi$ on the line with $\psi'(0)=1$.
::: solution nocheck
For small $h>0$, $v_h(x)=h\psi((x-c)/h)$ is a test on the interval. Its derivative at $c$ is one, hence the load returns $-1$. But $\norm{v_h}_V=\sqrt h\norm{\psi'}_2\to0$ by substitution. This contradicts boundedness.
:::
::::

## Check yourself {#quiz}

```quiz
? Which space consists of all bounded linear functionals on $H_0^1$?
- [ ] $C_c^\infty$ alone
- [x] $H^{-1}$
- [ ] Only the constants
> This is the chosen definition of the negative space.

? What is essential to the contraction estimate?
- [x] A positive coercivity constant and boundedness
- [ ] Symmetry alone
- [ ] A finite basis
> A positive lower bound overcomes the quadratic step term for small steps.

? With the slope norm, which formula gives the squared norm of evaluation at $c$ for every $0<c<1$?
- [ ] $c^2$
- [ ] $1$
- [x] $c(1-c)$
> Test the Green function against itself.
```
