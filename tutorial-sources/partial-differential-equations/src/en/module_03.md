---
title: Waves on the line
part: 2
minutes: 90
needs: Module 1, second derivatives and the fundamental theorem of calculus
lead: Separate an initial displacement from an initial kick, then prove exactly which portion of a string can influence a later measurement.
goals:
  - Derive d’Alembert’s formula from characteristic coordinates
  - Use a local energy balance to prove finite propagation
  - Account for a force applied over an interval of time
---

## Why do we need two initial profiles? {#model}

For a taut string with constant tension $T>0$ and mass per unit length $\rho>0$, let $u(x,t)$ be a small transverse displacement. For small slopes the vertical components of tension at the ends of a short segment have net contribution approximately $T[u_x(x+h,t)-u_x(x,t)]$. The mass is $\rho h$. Divide the force balance by $h$ and pass to the small-segment limit to obtain the linear model
$$
u_{tt}=c^2u_{xx},\qquad c=\sqrt{T/\rho}.
$$
The equation specifies acceleration once the shape is known. Predicting future position requires both the initial displacement $u(x,0)=f(x)$ and initial velocity $u_t(x,0)=g(x)$. Two strings can have identical shapes at release and move in opposite directions. We take $x\in\R$ and $t\ge0$.

## Split the wave into two travellers {#dalembert}

Set $\xi=x-ct$, $\eta=x+ct$, and $u(x,t)=U(\xi,\eta)$. This change of variables is invertible for $c>0$. Since $\partial_t=-c\partial_\xi+c\partial_\eta$ and $\partial_x=\partial_\xi+\partial_\eta$,
$$
u_{tt}-c^2u_{xx}=-4c^2 U_{\xi\eta}.
$$
Thus $U_\xi$ is constant in $\eta$ at each fixed $\xi$, so integration gives $U=F(\xi)+G(\eta)$. A fixed feature of $F(x-ct)$ moves right and one of $G(x+ct)$ moves left. At time zero,
$$
F+G=f,\qquad -cF'+cG'=g .
$$
Differentiate the first equation and solve to obtain $F'=(f'-g/c)/2$ and $G'=(f'+g/c)/2$. The integration constants in $F,G$ must sum to the specified initial value at the reference point, so they cancel from the final expression.

::: theorem d’Alembert’s formula
For $f\in C^2(\R)$ and $g\in C^1(\R)$ the unique twice continuously differentiable solution is
$$
u(x,t)=\frac{f(x-ct)+f(x+ct)}2
+\frac1{2c}\int_{x-ct}^{x+ct}g(y)\,\dd y .
$$
:::

The derivation forces this formula for any classical solution. Conversely, an antiderivative of $g$ is $C^2$, so the formula has the stated regularity and is a sum of travellers. Differentiating the integral endpoints at $t=0$ yields $[g(x)+g(x)]/2=g(x)$ while the two displacement derivatives cancel. This verifies existence and both data.

::: example Keep only the right-moving wave
Choose $g=-c f'$. The integral term equals $[f(x-ct)-f(x+ct)]/2$ and the solution reduces to $u=f(x-ct)$. In contrast, releasing the same shape from rest sends half of its amplitude in each direction.
```check
profile = Function('profile')
wave = profile(x-c*t)
same(diff(wave,t,2),c**2*diff(wave,x,2))
same(diff(wave,t).subs(t,0),-c*diff(profile(x),x))
```
:::

## A shrinking interval and its energy {#energy}

Only data in $[x-ct,x+ct]$ occur in the formula. This interval is the **domain of dependence** on the initial line. A second argument uses energy and remains useful even when there is no simple explicit formula. For real solutions define the energy and flux per unit mass density by
$$
e=\frac12(u_t^2+c^2u_x^2),\qquad J=-c^2u_tu_x .
$$
Direct differentiation gives $e_t+J_x=u_t(u_{tt}-c^2u_{xx})=0$. On a fixed interval the rate of change of the energy is $J(a,t)-J(b,t)$. For compactly supported smooth initial data the solution has bounded support on each finite time strip by the formula, so total energy is conserved.

Fix a target $(x_*,t_*)$ and set $a(t)=x_*-c(t_*-t)$, $b(t)=x_*+c(t_*-t)$. Apply the moving-boundary rule to $E(t)=\int_{a(t)}^{b(t)}e\,\dd x$. Then
$$
\begin{aligned}
E'&=J(a,t)-J(b,t)-c(e(a,t)+e(b,t))\\
&=-\frac c2(u_t+c u_x)^2(a,t)
-\frac c2(u_t-c u_x)^2(b,t)\le0 .
\end{aligned}
$$
Apply this to the difference of two solutions whose data coincide on the base interval. The initial energy there vanishes. It stays zero, forcing both derivatives to vanish throughout the shrinking cone. The difference itself is zero because it was zero on the base. Continuity carries this conclusion to the tip.

## A force acts at many starting times {#forcing}

Consider $u_{tt}-c^2u_{xx}=s(x,t)$ with smooth forcing and zero initial data. At each time $\tau$ launch a homogeneous wave $v(x,r;\tau)$ with initial displacement zero and velocity $s(x,\tau)$, using elapsed time $r$. Superpose those responses.
$$
u(x,t)=\int_0^t v(x,t-\tau;\tau)\,\dd\tau
=\frac1{2c}\int_0^t\int_{x-c(t-\tau)}^{x+c(t-\tau)}
s(y,\tau)\,\dd y\,\dd\tau .
$$
The first time derivative has no upper-limit contribution since $v(x,0;t)=0$. In the second derivative the upper limit contributes $v_r(x,0;t)=s(x,t)$. Inside, $v_{rr}=c^2v_{xx}$, giving exactly the forced equation. Both initial data vanish by the zero integration length. This superposition is called Duhamel's principle.

::: compute A local kick and a lasting displacement
Take $c=1$, $f=0$ and $g(y)=(1-y^2)^2$ on $[-1,1]$, zero outside. Its value and derivative vanish at the ends. Use the exact antiderivative on the overlap with the initial interval.
```python
def primitive(y):
    return y - 2*y**3/3 + y**5/5

def read(x, t):
    a, b = max(-1, x-t), min(1, x+t)
    return (primitive(b)-primitive(a))/2 if a < b else 0.0

for t in (0, 0.5, 1, 2, 3):
    print(t, f"{read(0,t):.6f}", f"{read(2,t):.6f}")
```
```output
0 0.000000 0.000000
0.5 0.422917 0.000000
1 0.533333 0.000000
2 0.533333 0.266667
3 0.533333 0.533333
```
At $x=2$ no displacement arrives before $t=1$. Once the entire kick enters the dependence interval, both sensors eventually read $8/15$. The wave energy involves derivatives, so a constant displacement behind the fronts costs no local energy.
:::

## Exercises {#exercises}

:::: exercise Two initial profiles {#ex-3-1} ★
For $f(x)=x^2$, $g(x)=x$ and $c=2$ compute $u$.
::: solution
The displacement average gives $x^2+4t^2$. The integral of $y$ from $x-2t$ to $x+2t$ divided by four is $xt$. Thus $u=x^2+4t^2+xt$.
```check
ans = x**2+4*t**2+x*t
same(diff(ans,t,2),4*diff(ans,x,2))
same(diff(ans,t).subs(t,0),x)
same(integrate(y,(y,x-2*t,x+2*t))/4,x*t)
```
:::
::::

:::: exercise A unit source {#ex-3-2} ★★
With zero initial data and $s=1$, evaluate the forced solution by finding the area of its integration triangle. Does it depend on $c$?
::: solution
The triangle has base $2ct$ and height $t$, so its area is $ct^2$. Division by $2c$ gives $t^2/2$, independent of wave speed. A spatially uniform force produces uniform acceleration.
```check
same(integrate(2*c*(t-r),(r,0,t))/(2*c),t**2/2)
```
:::
::::

:::: exercise Energy cannot see a constant {#ex-3-3} ★★★
Two solutions have identical $u_t$ and $u_x$ initially, but their displacements differ by a constant $A$. What does the shrinking-interval argument prove? Find their difference at every later time.
::: solution nocheck
Zero initial difference energy forces both derivatives of the difference to remain zero on every cone. Hence the difference is constant in space and time. Its initial value is $A$, so it stays $A$. The energy proof must use the initial displacement itself to determine this constant.
:::
::::

## Check yourself {#quiz}

```quiz
? Which term in the solution uses the full initial interval?
- [ ] The displacement average
- [x] The velocity integral
- [ ] Neither term
> The displacement is sampled at the endpoints.

? What does $g=-cf'$ produce?
- [x] A right-moving profile
- [ ] A left-moving profile
- [ ] A spatially constant solution for every $f$
> The left-moving part cancels exactly.

? What sign does the shrinking cone's energy derivative have for an unforced wave?
- [ ] Always positive
- [ ] Always zero
- [x] Nonpositive
> Each term is a nonpositive multiple of a square and measures energy leaving one side of the cone.
```
