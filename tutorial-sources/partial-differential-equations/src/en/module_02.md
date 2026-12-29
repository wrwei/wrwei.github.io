---
title: Conservation laws and shocks
part: 1
minutes: 95
needs: Module 1, integration by parts and basic multivariable calculus
lead: Follow faster material catching slower material and learn how to determine the speed and admissibility of a moving jump.
goals:
  - Derive a conservation law from a balance on an interval
  - Identify a breakdown of the smooth characteristic solution
  - Compare a shock with a rarefaction using a convex entropy inequality
---

## Start with a balance {#balance}

Let $u$ be the amount of a conserved quantity per unit length and $F(u)$ the flux towards increasing $x$. If there are no sources, the amount in a fixed interval $[a,b]$ changes by inflow minus outflow.
$$
\frac{\dd}{\dd t}\int_a^b u(x,t)\,\dd x=F(u(a,t))-F(u(b,t)).
$$
For smooth $u$ and $F$ move the derivative inside and write the right side as an integral. Since the integral of $u_t+\partial_xF(u)$ vanishes on every interval and the integrand is continuous,
$$
u_t+\partial_xF(u)=0.
$$
The linear choice $F(u)=cu$ gives Module 1. In this lesson we study the inviscid Burgers equation with $F(u)=u^2/2$. Its smooth form $u_t+u u_x=0$ has a speed equal to the unknown value itself. At a jump the divergence form will still have a precise integral meaning.

## When characteristics meet {#crossing}

If $u(x,0)=f(x)$ is smooth, then along $X'=u(X,t)$ the chain rule gives $\frac{\dd}{\dd t}u(X,t)=0$. A characteristic starting at $\alpha$ therefore carries the fixed value $f(\alpha)$ along
$$
X(\alpha,t)=\alpha+t f(\alpha),\qquad
u_x(X(\alpha,t),t)=\frac{f'(\alpha)}{1+t f'(\alpha)}.
$$
The second formula comes from differentiating $u(X(\alpha,t),t)=f(\alpha)$ in $\alpha$ wherever $X_\alpha\ne0$. A negative initial slope compresses nearby characteristics.

Take $f(\alpha)=-\sin\alpha$. Then $X_\alpha=1-t\cos\alpha>0$ for $0\le t<1$. Since $X-\alpha$ is bounded, the map is then a bijection of the line with a differentiable inverse. At $\alpha=0$ the slope is $-1/(1-t)$, which tends to $-\infty$ as $t\uparrow1$. The profile remains bounded while its slope becomes singular. Continuing the characteristic family beyond this time would give several values at some locations.

## Move derivatives onto a test function {#weak}

Multiply the conservation law by a smooth function $\varphi$ supported in a bounded region of space and time, allowing a nonzero value at $t=0$. Integration by parts transfers both derivatives. The boundary term at initial time retains the prescribed data.

::: definition Weak conservation law
A locally bounded measurable $u$ is a weak solution with locally bounded measurable initial data $f$ if for every such test function
$$
\int_0^\infty\int_\R(u\varphi_t+F(u)\varphi_x)\,\dd x\,\dd t
+\int_\R f(x)\varphi(x,0)\,\dd x=0 .
$$
:::

Consider a jump from a constant $u_L$ on $x<st$ to $u_R$ on $x>st$, with the corresponding step at time zero. Write $[h]=h_R-h_L$. On the left use
$$
\int_{-\infty}^{st}\varphi_t\,\dd x
=\frac{\dd}{\dd t}\int_{-\infty}^{st}\varphi\,\dd x-s\varphi(st,t).
$$
On the right the boundary term has the opposite sign. The initial terms cancel the prescribed step. Integrating $\varphi_x$ gives opposite boundary values on the two sides. The remaining weak expression is $\int_0^\infty(s[u]-[F])\varphi(st,t)\,\dd t$. Its vanishing for arbitrary tests proves the **Rankine–Hugoniot condition**
$$
s[u]=[F],\qquad s=\frac{u_L+u_R}2\quad\left(F(u)=\frac{u^2}{2},\ u_L\ne u_R\right).
$$

## Conservation does not select a direction {#entropy}

Take $u_L=0$ and $u_R=1$. A jump travelling at $1/2$ satisfies the weak equation. So does the continuous fan for $t>0$ given by
$$
u(x,t)=
\begin{cases}
0,&x\le0,\\
x/t,&0<x<t,\\
1,&x\ge t .
\end{cases}
$$
Inside the fan $u_t=-x/t^2$ and $u u_x=x/t^2$. The values and fluxes match at both edges, so integration by parts leaves no jump terms there. At small time the fan differs from the initial step only over length $t$ and by at most one. Integrating first from time $\delta>0$ and letting $\delta\downarrow0$ thus supplies the required initial term. This **rarefaction wave** fills in the gap between characteristics moving apart.

To select admissible solutions, take a smooth convex function $\eta$ and an entropy flux $Q$ with $Q'(u)=\eta'(u)F'(u)$. Smooth solutions satisfy $\eta(u)_t+Q(u)_x=0$ by the chain rule. For weak solutions impose the entropy inequality including the initial data. For every such pair and every smooth nonnegative test of compact support up to $t=0$, require
$$
\int_0^\infty\int_\R\big(\eta(u)\varphi_t+Q(u)\varphi_x\big)\,\dd x\,\dd t
+\int_\R\eta(f(x))\varphi(x,0)\,\dd x\ge0 .
$$
With tests supported away from $t=0$ this is $\eta(u)_t+Q(u)_x\le0$ in the distributional sense. The sign reverses when derivatives move onto the test.

For a jump this requires $[Q]-s[\eta]\le0$. Taking $\eta(u)=u^2/2$ and $Q(u)=u^3/3$ gives
$$
[Q]-s[\eta]=\frac{(u_R-u_L)^3}{12}.
$$
The increasing jump fails the test, whereas the continuous fan satisfies equality for every smooth entropy pair. For $u_L>u_R$, a decreasing jump is a **shock**. Its speed satisfies $u_L>s>u_R$ and characteristics enter the shock from both sides. Exercise 3 verifies all convex entropy inequalities in this case. We have compared these candidates directly. A general uniqueness theorem for entropy solutions needs additional arguments.

::: compute Same mass, different entropy
Compare the increasing step at speed $1/2$ with the fan at $t=1$ over $[0,1]$. Outside this interval they agree.
```python
for n in (10, 100, 1000):
    grid = [(j+0.5)/n for j in range(n)]
    step = [float(x > 0.5) for x in grid]
    for name, values in (("jump", step), ("fan", grid)):
        mass = sum(values)/n
        entropy = sum(v*v/2 for v in values)/n
        print(n, name, f"{mass:.6f}", f"{entropy:.6f}")
```
```output
10 jump 0.500000 0.250000
10 fan 0.500000 0.166250
100 jump 0.500000 0.250000
100 fan 0.500000 0.166663
1000 jump 0.500000 0.250000
1000 fan 0.500000 0.166667
```
Both masses equal $1/2$. The quadratic entropy integrals approach $1/4$ and $1/6$ respectively. The difference $1/12$ agrees with the inadmissible jump's excess over one time unit.
:::

::: widget name=burgers-fan
Start with $u_L=0$, $u_R=2$ and $T=1$. Predict which quantities stay fixed when you exchange the states. The upper panel shows the solution at time $T$ and the lower panel traces the characteristic paths up from time zero. The horizontal coordinate is $x$ in both.

In both orders conservation places a trial jump at $x=(u_L+u_R)T/2=1$. Swapping the states reverses the sign of the trial jump’s quadratic entropy production, from $2/3$ to $-2/3$. For $u_L<u_R$ the admissible solution follows $u=x/t$ between the rays $x=u_Lt$ and $x=u_Rt$, so the width is $(u_R-u_L)T$. For $u_L>u_R$ the two families of characteristics would overlap. The incoming paths instead stop at a single shock. Try $u_L=1$, $u_R=-1$ for a stationary shock with moving characteristics.
:::

## Exercises {#exercises}

:::: exercise A compressive jump {#ex-2-1} ★
Find the shock speed and quadratic entropy production for $u_L=3$, $u_R=-1$.
::: solution
The fluxes are $9/2$ and $1/2$, so $s=(-4)/(-4)=1$. The production $[Q]-s[\eta]=(-4)^3/12=-16/3$ is negative.
```check
left, right = Integer(3), Integer(-1)
speed = (right**2-left**2)/(2*(right-left))
same(speed,1)
same((right**3-left**3)/3-speed*(right**2-left**2)/2,-Rational(16,3))
same((b**3-a**3)/3-(a+b)*(b**2-a**2)/4,(b-a)**3/12)
```
:::
::::

:::: exercise A smooth compression {#ex-2-2} ★★
Take $f(\alpha)=-2\alpha$ on the line. Find the characteristic solution before the first collision. What happens at that time?
::: solution
We get $X=(1-2t)\alpha$, so $u(x,t)=-2x/(1-2t)$ for $0\le t<1/2$. At $t=1/2$ every path meets at zero carrying its own initial value. No continuous solution extending this family can assign all those values there.
```check
ans = -2*x/(1-2*t)
same(diff(ans,t)+ans*diff(ans,x),0)
same(ans.subs(x,(1-2*t)*a),-2*a)
```
:::
::::

:::: exercise Every convex entropy {#ex-2-3} ★★★
For Burgers with $u_L>u_R$, show $[Q]-s[\eta]\le0$ for every smooth convex $\eta$.
::: solution nocheck
Write the expression as $-\int_{u_R}^{u_L}\eta'(v)(v-s)\,\dd v$. Since $s$ is the midpoint, the integral of $v-s$ vanishes. Replace $\eta'(v)$ by $\eta'(v)-\eta'(s)$. Convexity makes this difference have the same weak sign as $v-s$, so their product is nonnegative. The minus sign proves the claim.
:::
::::

## Check yourself {#quiz}

```quiz
? What breaks down first for the smooth profile $-\sin x$?
- [ ] The values become infinite.
- [ ] The flux ceases to exist for finite values.
- [x] A spatial slope becomes unbounded.
> At the origin the slope is $-1/(1-t)$.

? What determines a nontrivial jump's propagation speed?
- [x] Conservation across the moving interface
- [ ] The value assigned exactly on the jump
- [ ] Always the left characteristic speed
> The jump condition requires $s[u]=[F]$.

? Which solution passes the convex entropy test for states $0$ on the left and $1$ on the right?
- [ ] A stationary step
- [x] The expanding fan
- [ ] A step travelling at speed $1/2$
> The increasing jump creates positive quadratic entropy production.
```
