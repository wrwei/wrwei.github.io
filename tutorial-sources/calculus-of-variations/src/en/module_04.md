---
title: Constraints and multipliers
part: 2
minutes: 100
needs: Modules 1–3 and the implicit function theorem in two variables
lead: Prescribe the area under a curve while keeping its ends fixed. Find the most economical shape and interpret the multiplier as the cost of asking for a little more area.
goals:
  - Distinguish tangency from exact feasibility
  - Prove a multiplier rule for a regular scalar equality
  - Solve an area-constrained problem and handle a normalisation
---

## One condition links all points {#area}

Among curves with $u(0)=u(1)=0$, minimise the small-slope energy while prescribing signed area $A$,
$$
J[u]=\tfrac12\int_0^1 u'^2\,\dd x,\qquad
G[u]=\int_0^1u\,\dd x=A.
$$
Without the second condition the zero curve minimises the energy. If $A\ne0$ that curve is unavailable. A positive bump supported inside the interval is no longer an admissible direction because it changes the area. A compensating change elsewhere is needed.

Assume $G$ is Fréchet differentiable in the $C^1$ norm, as in the area and squared-norm examples. For a differentiable family of feasible curves $u_t$ with $u_0=u$ and velocity $\eta$, the constraint gives $\delta G[u;\eta]=0$. This is the linearised **tangency condition**. For the area constraint it suffices because $G$ is linear. For $G[u]=\int u^2\,\dd x$ and $\int u\eta\,\dd x=0$, however,
$$
G[u+t\eta]=G[u]+t^2\int\eta^2\,\dd x .
$$
A nonzero tangent direction can immediately leave a curved constraint if followed along a straight line.

## Correct the direction by one scalar {#multiplier}

Let $u$ be a constrained local minimiser of $J$ subject to $G[u]=A$ in a fixed-endpoint $C^1$ class. Suppose $J,G$ have linear first variations, and their restrictions to each two-direction family below are continuously differentiable near zero. Smooth integral functionals from Module 1 satisfy these assumptions. Assume regularity, meaning that some zero-endpoint direction $\zeta$ satisfies $\delta G[u;\zeta]\ne0$.

::: theorem A scalar multiplier
There is a single real number $\lambda$ such that $\delta J[u;\eta]=\lambda\,\delta G[u;\eta]$ for every zero-endpoint direction $\eta$.
:::

::: proof
Fix $\zeta$ as above. For an arbitrary direction $\eta$ consider $H(t,s)=G[u+t\eta+s\zeta]-A$. We have $H(0,0)=0$ and $H_s(0,0)=\delta G[u;\zeta]\ne0$. The implicit function theorem gives a differentiable $s(t)$ with $s(0)=0$, $H(t,s(t))=0$ and
$$
s'(0)=-\frac{\delta G[u;\eta]}{\delta G[u;\zeta]}.
$$
This corrected family stays feasible for both signs of small $t$. Differentiating $J[u+t\eta+s(t)\zeta]$ at its local minimum gives $0=\delta J[u;\eta]+s'(0)\delta J[u;\zeta]$. Substitute the derivative and put
$$
\lambda=\frac{\delta J[u;\zeta]}{\delta G[u;\zeta]}.
$$
This fixed choice works for every $\eta$. In fact the multiplier is unique. Testing the identity with any other correcting direction $\xi$ gives the same ratio $\delta J[u;\xi]/\delta G[u;\xi]=\lambda$ whenever its denominator is nonzero.
:::

Thus the augmented functional $J-\lambda(G-A)$ is stationary under arbitrary zero-endpoint variations. For integral constraints this gives the weak equation for the augmented integrand. Under the $C^2$ hypotheses of Module 2 it gives the classical Euler–Lagrange equation. The original constraint supplies one additional equation for the unknown constant.

## Solve the area problem {#solution-area}

Regularity holds because $\zeta=x(1-x)$ has integral $1/6$. The augmented density is $p^2/2-\lambda y$, giving $-u''=\lambda$. Integrate and apply the zero endpoints to obtain $u=\lambda x(1-x)/2$. The area is $\lambda/12$, hence
$$
u_A(x)=6Ax(1-x),\qquad \lambda=12A,\qquad J[u_A]=6A^2.
$$
For any feasible competitor $u_A+\eta$ we have $\int_0^1\eta\,\dd x=0$. The cross term $\int u_A'\eta'\,\dd x=\lambda\int\eta\,\dd x$ vanishes. The remaining energy difference is $\int\eta'^2/2\,\dd x$, proving unique global minimality.

The optimal value $V(A)=6A^2$ has derivative $12A=\lambda$. With the chosen sign in $J-\lambda(G-A)$ the multiplier measures the first-order cost per extra unit of signed area. Using the opposite sign for the multiplier term reverses its reported sign.

::: compute Impose the area on a piecewise linear grid
On $n\ge2$ equal intervals use nodal values $u_i=cx_i(1-x_i)$ and interpolate linearly. The trapezoidal rule integrates this interpolant exactly. Choose $c$ from that area, then integrate the squared slopes and compare a centred sensitivity with the discrete multiplier $2c$.
```python
from math import fsum

def optimum(n,area):
    shape = [(i/n)*(1-i/n) for i in range(n+1)]
    c = area*n/fsum(shape)
    u = [c*v for v in shape]
    slopes = [n*(b-a) for a,b in zip(u,u[1:])]
    return fsum(v*v for v in slopes)/(2*n), 2*c

A, d = 0.5, 0.001
for n in (4, 8, 16, 64):
    cost, multiplier = optimum(n,A)
    derivative = (optimum(n,A+d)[0]-optimum(n,A-d)[0])/(2*d)
    print(n, f"{cost:.6f}", f"{multiplier:.6f}", f"{derivative:.6f}")
```
```output
4 1.600000 6.400000 6.400000
8 1.523810 6.095238 6.095238
16 1.505882 6.023529 6.023529
64 1.500366 6.001465 6.001465
```
The nodal equations are $n^2(2u_i-u_{i-1}-u_{i+1})=\lambda_h$, obtained by differentiating the energy and area with respect to each free node. The quadratic nodal shape solves them with $\lambda_h=2c$. To verify minimality, perturb the nodes by $v_i$ with $v_0=v_n=0$ and $\sum_{i=1}^{n-1}v_i=0$. By the nodal equations the energy cross term is $(\lambda_h/n)\sum_i v_i=0$, leaving $(n/2)\sum_{i=0}^{n-1}(v_{i+1}-v_i)^2$, strictly positive for any nonzero perturbation. The costs approach $1.5$ and the multipliers approach $6$.
:::

## A normalisation for vibration {#normalise}

For $G[u]=\int_0^1u^2\,\dd x=1$ with zero endpoints, taking $\zeta=u$ gives $\delta G[u;u]=2$. The constraint is regular. If $\int u\eta=0$, the curve
$$
u_t=\frac{u+t\eta}{\sqrt{1+t^2\int_0^1\eta^2\,\dd x}}
$$
remains normalised and has velocity $\eta$ at zero. Minimise $\int u'^2\,\dd x$ under this normalisation. The multiplier rule gives $-u''=\lambda u$ for a smooth minimiser. Multiplication by $u$ and integration by parts show that $\lambda$ equals its energy. Module 7 will prove that a minimiser exists and identify the lowest admissible value.

## Exercises {#exercises}

:::: exercise Change the interval {#ex-4-1} ★
For the area problem on $[0,L]$, $L>0$, find the minimiser and the multiplier.
::: solution
The zero-endpoint solution of $-u''=\lambda$ is $\lambda x(L-x)/2$. Its area is $\lambda L^3/12$, giving $\lambda=12A/L^3$ and $u=6Ax(L-x)/L^3$. The same energy difference proves minimality.
```check
L,A = symbols('L A')
sol = 6*A*x*(L-x)/L**3
same(integrate(sol,(x,0,L)),A)
same(-diff(sol,x,2),12*A/L**3)
```
:::
::::

:::: exercise A singular constraint {#ex-4-2} ★★
Minimise $J[u]=\int_0^1u\,\dd x$ subject to $\int_0^1u^2\,\dd x=0$ and zero endpoints. Can the scalar multiplier equation hold?
::: solution nocheck
Continuity gives just one feasible curve, $u=0$. All first variations of the constraint vanish there. The objective variation along $x(1-x)$ is $1/6$, so no multiple of the constraint variation can equal it. Regularity was essential.
:::
::::

:::: exercise An exact discrete correction {#ex-4-3} ★★★
For the experiment prove that the interpolated area for $c=1$ is $(1-1/n^2)/6$. Find the resulting discrete minimum energy.
::: solution
Evaluate $n^{-1}\sum_{i=1}^{n-1}(i/n)(1-i/n)$ using the formulas for the sums of the first $n-1$ positive integers and their squares. Thus $c=6A/(1-1/n^2)$ for $n\ge2$. Multiply the nodal equations by $u_i/n$ and sum. The left side is twice the energy by adjacent differencing, and the right side is $\lambda_h A=2cA$. Hence $J_h=6A^2/(1-1/n^2)$.
```check
area = (n*(n-1)/2/n-(n-1)*n*(2*n-1)/6/n**2)/n
same(area,(1-1/n**2)/6)
same(A**2/area,6*A**2/(1-1/n**2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What permits the scalar correction to keep the family feasible?
- [ ] The objective is zero.
- [ ] Every constraint variation vanishes.
- [x] A correcting direction has nonzero constraint derivative.
> This permits the implicit function theorem.

? Which shape minimises the fixed-area string energy above for nonzero $A$?
- [ ] A nonzero constant
- [x] A parabola
- [ ] A discontinuous step
> The multiplier is constant and determines the second derivative.

? For $\int u^2=1$, what does $\int u\eta=0$ ensure?
- [x] The first derivative of the squared norm vanishes.
- [ ] Every $u+t\eta$ has norm one.
- [ ] The energy must be minimal.
> A second-order correction generally remains necessary for feasibility.
```
