---
title: Second variations and convexity
part: 3
minutes: 105
needs: Modules 1–4, Taylor expansion and positive semidefinite matrices
lead: A stationary curve can be a minimum, a maximum or a saddle. Learn what the second variation can rule out and when a comparison with every competitor is possible.
goals:
  - Derive the second variation and the Legendre necessary condition
  - Use joint convexity as a global sufficient condition
  - Prove a sharp inequality and classify a family of stationary curves
---

## Ask what happens after the first derivative vanishes {#second}

Fix both endpoint values and let $J[u]=\int_a^b F(x,u,u')\,\dd x$, with $F$ twice continuously differentiable near the graph of a $C^1$ candidate. For an endpoint-preserving direction $\eta$, differentiate $t\mapsto J[u+t\eta]$ twice at zero. The result is the **second variation**
$$
Q_u[\eta]=\int_a^b\left(F_{yy}\eta^2+2F_{yp}\eta\eta'+F_{pp}(\eta')^2\right)\,\dd x .
$$
For each fixed direction, Taylor's formula reads
$$
J[u+t\eta]=J[u]+t\,\delta J[u;\eta]+\tfrac12 t^2Q_u[\eta]+o(t^2).
$$
At a local minimum $\delta J=0$ and $Q_u[\eta]\ge0$ for every such direction. A single negative value excludes a minimum. A zero value can hide terms of higher order. For example $J_\pm[u]=\pm\int_0^1u^4\,\dd x$ both have zero first and second variations at the zero curve, yet one has a strict minimum there and the other a strict maximum.

For nonlinear equality constraints the straight line may leave the feasible set. Assume both the objective and constraint functionals are twice continuously differentiable in the chosen function norm. Along a twice differentiable feasible path the second derivative at a regular constrained extremal is the second variation of $J-\lambda G$ on its tangent direction. Indeed the multiplier term is constant along the path, and the contribution of the path's second derivative vanishes by stationarity of the augmented functional.

## A local necessary condition {#legendre}

::: theorem Legendre condition
For the fixed-endpoint problem without additional constraints, a $C^1$ local minimiser must satisfy $F_{pp}(x,u,u')\ge0$ along its graph.
:::

::: proof
Choose an interior $x_0$ and a nonzero $C^1$ bump $\phi$ supported in $[-1,1]$. Use $\eta_h(x)=h\phi((x-x_0)/h)$ for sufficiently small $h>0$. Its slope is $\phi'((x-x_0)/h)$. Substitute $s=(x-x_0)/h$ in $Q_u[\eta_h]/h$. The $\eta^2$ term carries a factor $h^2$, and the mixed term carries $h$. Their coefficients are bounded. By continuity,
$$
0\le\lim_{h\downarrow0}\frac{Q_u[\eta_h]}{h}
=F_{pp}(x_0,u(x_0),u'(x_0))\int_{-1}^1\phi'(s)^2\,\dd s.
$$
The integral is positive, so the coefficient is nonnegative. Continuity handles the endpoints.
:::

## A global sufficient condition {#convex}

Suppose for each $x$ the function $(y,p)\mapsto F(x,y,p)$ is differentiable and jointly convex on the entire plane. For any fixed-endpoint competitor $v=u+\eta$, the supporting-plane inequality gives pointwise
$$
F(x,v,v')-F(x,u,u')\ge F_y(x,u,u')\eta+F_p(x,u,u')\eta' .
$$
To see this, restrict $F$ to the segment joining $(u,u')$ to $(v,v')$. The secant slope from zero to one dominates the right derivative at zero by convexity. Integrating proves $J[v]-J[u]\ge\delta J[u;\eta]$. Hence every stationary curve is a global minimiser. Strict joint convexity yields uniqueness because two different continuous curves differ on an interval of positive length.

The Legendre condition controls only the slope variable along one candidate. Joint convexity controls finite changes of both variables and is much stronger. To see the difference consider zero endpoints on $[0,1]$ and
$$
J_\lambda[u]=\tfrac12\int_0^1(u'^2-\lambda u^2)\,\dd x .
$$
The zero curve is stationary and $F_{pp}=1$ for every $\lambda$. For $\lambda>0$ the integrand fails joint convexity. We need a sharper comparison.

## The threshold is the square of an angular frequency {#poincare}

::: proof A sharp Poincaré inequality
On $(0,1)$ set $w(x)=\pi\cot(\pi x)$. Then $w'+w^2=-\pi^2$. On $[\epsilon,1-\epsilon]$, expanding a square and integrating the mixed term by parts gives
$$
\int_\epsilon^{1-\epsilon}(u'-wu)^2\,\dd x
=\int_\epsilon^{1-\epsilon}(u'^2-\pi^2u^2)\,\dd x
-[wu^2]_\epsilon^{1-\epsilon}.
$$
For $C^1$ functions vanishing at the endpoints, $u(x)=O(x)$ near zero and $w(x)=O(1/x)$. Thus $wu^2\to0$ there and likewise at one. Passing to the limit proves $\int u'^2\ge\pi^2\int u^2$. Equality requires $u'=wu$ throughout the interior, so $(u/\sin(\pi x))'=0$. Exactly the multiples of $\sin(\pi x)$ give equality.
:::

For $\lambda<\pi^2$ zero is the unique global minimiser. At equality the whole first sine family minimises. For $\lambda>\pi^2$, taking $u=t\sin(\pi x)$ gives $J_\lambda=t^2(\pi^2-\lambda)/4$ and the energy is unbounded below. High enough sine modes still have positive energy, so zero is a saddle.

::: compute Probe two independent directions
Use the midpoint rule to integrate the energy at two sine modes for $\lambda=c\pi^2$. Print the energies divided by $\pi^2$ and round tiny values to zero.
```python
from math import pi, sin, cos, fsum

def energy(k,c,n=2048):
    def term(x):
        return (k*cos(k*pi*x))**2-c*sin(k*pi*x)**2
    val = fsum(term((i+0.5)/n) for i in range(n))/(2*n)
    return 0 if abs(val)<1e-12 else val

for c in (0.5, 1, 2, 5):
    print(c, f"{energy(1,c):.5f}", f"{energy(2,c):.5f}")
```
```output
0.5 0.12500 0.87500
1 0.00000 0.75000
2 -0.25000 0.50000
5 -1.00000 -0.25000
```
When $c=5$ both tested directions reduce the energy, yet the third mode increases it. Finding a decreasing direction rules out minimality, while a finite collection of increasing directions cannot prove it.
:::

::: widget name=mode-variation
Add $\sigma\int_0^1u^4\,\dd x$ to $J_\lambda$ and inspect the line $u=t\sin(k\pi x)$. At $\lambda=\pi^2$ and $k=1$, switch the quartic sign without changing the quadratic approximation. What does the approximation miss? Now try $\lambda=4\pi^2$ and $\sigma=1$. Compare $k=2$ with $k=1$ before classifying the zero curve.

Since $\sin^4 z=(3-4\cos(2z)+\cos(4z))/8$, the full change along this line is
$$
\Delta J=\frac{k^2\pi^2-\lambda}{4}t^2+\frac{3\sigma}{8}t^4 .
$$
The second variation is twice the coefficient of $t^2$. At the first threshold the fourth-order term decides whether that line rises, falls or stays flat. At the second threshold the positive quartic term raises the energy on the second mode, yet the first mode has a negative quadratic coefficient. Hence zero is a saddle even though its restriction to the second mode has a strict minimum.
:::

## Exercises {#exercises}

:::: exercise Scale the threshold {#ex-5-1} ★
Find the sharp constant in $\int_0^L u'^2\ge C\int_0^L u^2$ for $L>0$ and zero endpoints.
::: solution nocheck
Set $v(t)=u(Lt)$. Then $\int_0^1v'^2=L\int_0^L u'^2$ and $\int_0^1v^2=L^{-1}\int_0^L u^2$. Hence $C=\pi^2/L^2$, attained by $u=\sin(\pi x/L)$.
:::
::::

:::: exercise A coupled density {#ex-5-2} ★★
For which real $c$ is $F(y,p)=y^2+2cyp+p^2$ jointly convex? What does the mixed term contribute to its integral for fixed endpoints?
::: solution
The Hessian has eigenvalues $2(1+c)$ and $2(1-c)$, so convexity holds for $\abs c\le1$. But $\int_a^b2cuu'\,\dd x=c[u^2]_a^b$ is constant on the admissible class. Thus the integral has the same minimisers for every $c$.
```check
H = Matrix([[2,2*c],[2*c,2]])
same(H*Matrix([1,1]),2*(1+c)*Matrix([1,1]))
same(H*Matrix([1,-1]),2*(1-c)*Matrix([1,-1]))
```
:::
::::

:::: exercise Beyond the second variation {#ex-5-3} ★★★
At $\lambda=\pi^2$ add either $+\int_0^1u^4\,\dd x$ or $-\int_0^1u^4\,\dd x$ to $J_\lambda$. Classify the zero curve for each modified functional.
::: solution
With the positive sign the sharp inequality and the quartic term give strict global minimality. With the negative sign $t\sin(\pi x)$ gives $-3t^4/8$, while $t\sin(2\pi x)$ gives $3\pi^2t^2/4-3t^4/8$, positive for small nonzero $t$. Thus zero is a saddle. The second variations at zero coincide.
```check
same(integrate(sin(pi*x)**4,(x,0,1)),Rational(3,8))
same(integrate(sin(2*pi*x)**4,(x,0,1)),Rational(3,8))
same((4*pi**2-pi**2)/4,3*pi**2/4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a negative second variation at a stationary curve imply along an admissible line?
- [ ] It is a global maximum.
- [x] It cannot be a local minimum.
- [ ] It must be a local minimum.
> Small nonzero steps in that direction lower the cost.

? What does joint convexity of the integrand ensure for a stationary curve with fixed endpoints?
- [x] Global minimality
- [ ] A unique minimiser in every case
- [ ] A zero minimum value
> The tangent-plane inequality integrates to a global comparison.

? When does a nonzero first sine mode have zero $J_\lambda$?
- [ ] $\lambda=0$
- [ ] $\lambda=\pi$
- [x] $\lambda=\pi^2$
> Equality in the sharp inequality occurs on this mode.
```
