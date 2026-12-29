---
title: Equations, data and characteristics
part: 1
minutes: 80
needs: Partial derivatives, the chain rule and ordinary differential equations
lead: Trace a concentration reading back to its origin and decide whether an initial value or a boundary sensor supplies the information you need.
goals:
  - Distinguish a differential equation from the data that specify a problem
  - Derive and verify a characteristic formula with a source term
  - Locate the inflow boundary and test compatibility at a corner
---

## Where does the information come from? {#problem}

A dye travels in a long pipe. At each point $x$ and time $t$ write $u(x,t)$ for its concentration. Measuring a fixed sensor's rate of change gives $u_t$. Following a fluid particle at velocity $c$ gives a different derivative. If the fluid carries the dye unchanged then the rate along the particle's path must vanish. The chain rule gives
$$
\frac{\dd}{\dd t}u(x_0+ct,t)
=u_t(x_0+ct,t)+c\,u_x(x_0+ct,t)=0.
$$
The equation $u_t+c u_x=0$ contains derivatives in more than one independent variable. It is a **partial differential equation** (PDE) of order one. Its coefficients are fixed and it is linear. Any differentiable profile translated at speed $c$ solves it. To single out a profile we must say where the equation holds and which values have been supplied.

A **classical solution** has the derivatives required by the equation and satisfies it pointwise in the stated domain. We will also specify continuity or differentiability up to boundaries when needed. A well-posed problem should have a solution, have only one in its stated class and have continuous dependence on the data in the chosen norms. Each part is a separate mathematical claim.

## Follow the path backwards {#characteristics}

Suppose a source adds concentration at rate $s(x,t)$. Consider a constant velocity $c\in\R$ and the full line problem
$$
u_t+c u_x=s(x,t),\qquad u(x,0)=f(x).
$$
Fix the desired reading at $(x,t)$ and run the clock with variable $\tau$. The unique path of speed $c$ ending there is $X(\tau)=x-c(t-\tau)$. Such a path is called a **characteristic** because along it the PDE becomes an ordinary differential equation.

::: theorem Constant-speed transport
For $C^1$ data $f,s$, the unique $C^1$ solution on the line for $t\ge0$ is
$$
u(x,t)=f(x-ct)+\int_0^t s(x-c(t-\tau),\tau)\,\dd\tau .
$$
:::

::: proof
Any solution satisfies $\frac{\dd}{\dd\tau}u(X(\tau),\tau)=s(X(\tau),\tau)$. Integrating from $0$ to $t$ forces the displayed expression, proving uniqueness. Conversely the expression is $C^1$ under our assumptions. Applying $\partial_t+c\partial_x$ to the first term gives zero. For the integral, the upper limit contributes $s(x,t)$ and the two derivatives of the moving spatial argument contribute $-c s_x+c s_x=0$. At $t=0$ only $f(x)$ remains.
:::

For two sets of bounded data with the same velocity, subtract the formulas. The supremum norm in space satisfies
$$
\norm{u(\cdot,t)-v(\cdot,t)}_\infty
\le\norm{f-g}_\infty+\int_0^t\norm{s(\cdot,\tau)-r(\cdot,\tau)}_\infty\,\dd\tau .
$$
Here $v$ uses initial data $g$ and source $r$. This supplies continuous dependence on every finite time interval when the data differences are controlled uniformly.

::: example The source is sampled along a moving path
Take $c=2$, $f(x)=x^2$ and $s(x,t)=x$. Then $\int_0^t(x-2t+2\tau)\,\dd\tau=xt-t^2$, so $u=(x-2t)^2+xt-t^2$. At $(3,1)$ the answer is $3$. Using the final sensor location for the entire source integral would instead add $3$ to the initial value $1$.
```check
profile = (x-2*t)**2+x*t-t**2
same(diff(profile,t)+2*diff(profile,x),x)
same(profile.subs(t,0),x**2)
same(profile.subs({x:3,t:1}),3)
```
:::

## Which end of the pipe needs data? {#inflow}

Now let $0\le x\le L$, $c>0$ and $s=0$. Tracing backwards, a characteristic either reaches time zero or the left end of the pipe. Supply $f(x)=u(x,0)$ and $b(t)=u(0,t)$. Then
$$
u(x,t)=
\begin{cases}
f(x-ct),&x\ge ct,\\
b(t-x/c),&x<ct .
\end{cases}
$$
The right boundary is an **outflow**. Its values follow from the formula, so an independent prescription there may contradict the initial data. When $c<0$ it is the right endpoint that supplies the inflow.

At the line $x=ct$ both branches meet the initial corner. Continuity requires $f(0)=b(0)$. For a $C^1$ solution the time derivatives must agree too, giving $b'(0)=-c f'(0)$. This also matches the two spatial derivatives. With $C^1$ branch data these two conditions suffice for the displayed formula to be $C^1$ across the line.

::: compute Track the changing origin of a reading
Use $L=3$, $c=2$, $f(x)=(1+x)^2$ and $b(t)=(1-2t)^2+t^2$. Check which data reach $x=2$.
```python
x, c = 2.0, 2.0
for t in (0.25, 0.75, 1.0, 1.25, 1.5):
    if x >= c*t:
        source = "f"
        z = x-c*t
        value = (1+z)**2
    else:
        source = "b"
        z = t-x/c
        value = (1-2*z)**2 + z*z
    print(f"{t:.2f}", source, f"{z:.2f}", f"{value:.4f}")
```
```output
0.25 f 1.50 6.2500
0.75 f 0.50 2.2500
1.00 f 0.00 1.0000
1.25 b 0.25 0.3125
1.50 b 0.50 0.2500
```
The third column is an initial position in the first branch and an entry time in the second. The two branches meet at $t=1$ for this sensor.
:::

## Exercises {#exercises}

:::: exercise Decay along the flow {#ex-1-1} ★
Solve $u_t+3u_x=-2u$ on the line with $u(x,0)=\cos x$.
::: solution
Along $X'=3$ the concentration solves $U'=-2U$. The starting point is $x-3t$, so $u=e^{-2t}\cos(x-3t)$.
```check
ans = exp(-2*t)*cos(x-3*t)
same(diff(ans,t)+3*diff(ans,x),-2*ans)
same(ans.subs(t,0),cos(x))
```
:::
::::

:::: exercise A corner that almost matches {#ex-1-2} ★★
Take $c=1$, $s=0$, $f(x)=x$ and $b(t)=t$. Is the formula on the pipe continuous? Is it differentiable at interior points of $x=t$?
::: solution nocheck
The branches give $x-t$ and $t-x$, so the profile is $\abs{x-t}$. The values agree on the line but the spatial derivatives jump from $-1$ to $1$. Indeed $b'(0)=1$ while $-c f'(0)=-1$.
:::
::::

:::: exercise Variable speed and conservation {#ex-1-3} ★★★
For a differentiable profile $f$ compare $u_t+xu_x=0$ with $v_t+(xv)_x=0$ on the line, both starting from $f$. Which preserves the integral for every compactly supported $f$?
::: solution nocheck
The paths satisfy $X'=X$ and start at $xe^{-t}$. Along them $u$ stays constant while $v'=-v$ because $(xv)_x=v+xv_x$. Hence $u=f(xe^{-t})$ and $v=e^{-t}f(xe^{-t})$. Substitution shows $\int u=e^t\int f$ and $\int v=\int f$. The divergence form accounts for stretching of the material.
:::
::::

## Check yourself {#quiz}

```quiz
? On the whole line, which formula gives the position at time zero of a particle arriving at $(x,t)$ with constant velocity $c$?
- [ ] $x+ct$
- [x] $x-ct$
- [ ] $ct$
> Subtract the signed displacement $ct$ since time zero.

? With $c<0$ on $[0,L]$, where should we prescribe inflow?
- [ ] $x=0$
- [ ] Both endpoints
- [x] $x=L$
> Tracing the motion backwards leads to larger spatial coordinates.

? Which estimate addresses continuous dependence?
- [x] A bound on the solution difference in terms of the data differences
- [ ] A count of the independent variables
- [ ] The value of one derivative at one point
> Small changes in the prescribed data should cause small changes in the declared solution norm.
```
