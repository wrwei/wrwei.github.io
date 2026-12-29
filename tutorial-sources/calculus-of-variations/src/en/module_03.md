---
title: Free endpoints and natural conditions
part: 2
minutes: 90
needs: Modules 1–2 and differentiation of integrals with moving limits
lead: Replace a clamp by a spring, then let the endpoint slide along a guide. The boundary term discarded in a fixed-endpoint calculation now determines the missing condition.
goals:
  - Separate interior equations from endpoint terms
  - Derive a natural condition with a terminal energy
  - Derive and interpret transversality for a moving endpoint
---

## Keep the boundary term {#boundary}

Consider $J[u]=\int_a^b F(x,u,u')\,\dd x$ with fixed horizontal interval $[a,b]$. Let $F$ and a candidate $u$ be $C^2$ as in Module 2. Fix $u(a)=A$ but allow $u(b)$ to be any real number. A variation $\eta$ must vanish at $a$, while $\eta(b)$ can be chosen freely. Integration by parts gives
$$
\delta J[u;\eta]=\int_a^b\left(F_y-\frac{\dd}{\dd x}F_p\right)\eta\,\dd x
+F_p(b,u(b),u'(b))\eta(b).
$$
First restrict to directions supported in the interior. The fundamental lemma gives the same Euler–Lagrange equation as before. Having established that the integral vanishes, return to the full family. The linear function $\eta(x)=c(x-a)/(b-a)$ can realise any terminal variation $c$. Stationarity requires
$$
F_p(b,u(b),u'(b))=0 .
$$
This is a **natural boundary condition**. A prescribed value is imposed in the admissible class. A natural condition is deduced from stationarity where a value has been left free. If both values are free, the endpoint variations can be chosen independently using linear interpolation, so $F_p$ must vanish at both ends.

## A spring at the end of a string {#spring}

Add a differentiable terminal energy $\Psi(u(b))$. Its contribution is $\Psi'(u(b))\eta(b)$, so the condition becomes $F_p(b,u(b),u'(b))+\Psi'(u(b))=0$. At the left end an analogous energy would be combined with $-F_p(a,u(a),u'(a))$ because the integration-by-parts bracket subtracts the initial value.

For a unit load, unit tension and a spring with stiffness $k\ge0$ at $x=1$, take
$$
J_k[u]=\int_0^1\left(\tfrac12u'^2-u\right)\,\dd x+\tfrac k2u(1)^2,\qquad u(0)=0 .
$$
The interior equation and the free-end condition are
$$
-u''=1,\qquad u'(1)+ku(1)=0 .
$$
The second is a Robin condition, combining value and derivative. Integrating twice gives $u=cx-x^2/2$. Inserting the end condition determines
$$
c=\frac{1+k/2}{1+k},\qquad
u(1)=\frac1{2(1+k)},\qquad u'(1)=-\frac{k}{2(1+k)}.
$$
For $k=0$ the terminal slope is zero. As $k\to\infty$ the terminal displacement tends to zero and the solution approaches the fixed-end parabola. For $0<k<\infty$ both the displacement and the terminal slope are nonzero.

::: proof Global minimality with a free value
Write any competitor as $u+\eta$, $\eta(0)=0$. Expanding both squares gives a linear term $\int_0^1(u'\eta'-\eta)\,\dd x+ku(1)\eta(1)$. Integration by parts and the equation leave $[u'(1)+ku(1)]\eta(1)=0$. Thus
$$
J_k[u+\eta]-J_k[u]=\tfrac12\int_0^1\eta'^2\,\dd x+\tfrac k2\eta(1)^2.
$$
The right side is nonnegative and can vanish only for $\eta=0$ since the left endpoint is fixed.
:::

::: compute Vary the stiffness
Compare the terminal displacement, slope, restoring force magnitude and the energy increase when $\eta(x)=0.1x$.
```python
from math import isclose

def energy(c,k):
    strain = (c*c-c+1/3)/2
    load = -c/2+1/6
    return strain+load+k*(c-0.5)**2/2

for k in (0, 1, 4, 99):
    c = (1+k/2)/(1+k)
    value = c-0.5
    slope = c-1
    diff = energy(c+0.1,k)-energy(c,k)
    assert isclose(diff, (1+k)*0.1**2/2)
    print(k, f"{value:.5f}", f"{slope:.5f}", f"{k*value:.5f}", f"{diff:.5f}")
```
```output
0 0.50000 0.00000 0.00000 0.00500
1 0.25000 -0.25000 0.25000 0.01000
4 0.10000 -0.40000 0.40000 0.02500
99 0.00500 -0.49500 0.49500 0.50000
```
The spring force magnitude approaches $1/2$ even though displacement tends to zero. A vanishing displacement in the stiff limit can support a finite reaction.
:::

::: widget name=spring-end
All trial curves here solve the interior equation and satisfy $u(0)=0$. Can you choose the right endpoint by watching the slope alone? Start with $k=3$ and $z=0.25$. Predict which way to move $z$ to lower the energy. Compare the two values $0.12$ and $0.13$.

Write $u_z(x)=x(1-x)/2+zx$. Changing $z$ uses the direction $\eta(x)=x$, so the derivative of the energy with respect to $z$ is precisely the boundary residual $u_z'(1)+kz=(1+k)z-1/2$. At the initial setting it is $0.5$, so decrease $z$. Integrating this derivative from the optimum $z_*=1/[2(1+k)]$ gives the energy gap $(1+k)(z-z_*)^2/2$. Here $z_*=0.125$ lies between two slider positions. Both neighbouring trials are equally good in energy and have residuals of opposite signs.
:::

## A sliding endpoint {#transverse}

Now omit the terminal energy and allow the right endpoint $(b,u(b))$ to slide on a smooth guide $y=g(x)$. Take $b$ in the interior of its allowed range. Consider a smooth family $u_t$ defined on a common neighbourhood of the intervals, with $u_0=u$, $b(0)=b$ and $u_t(b(t))=g(b(t))$. Write $\eta(x)=\partial_t u_t(x)|_{t=0}$ and $\beta=b'(0)$.

The total vertical change of the endpoint is $\eta(b)+u'(b)\beta=g'(b)\beta$. Differentiating the integral with its moving upper limit adds $F(b,u,u')\beta$ to the fixed-interval variation. Once the interior equation holds and the left endpoint stays fixed, the remaining expression is
$$
F_p\eta(b)+F\beta=\left[F+(g'-u')F_p\right]_{x=b}\beta .
$$
Both signs of $\beta$ are possible. For instance extend $u$ smoothly and add $[g(b(t))-u(b(t))](x-a)/(b(t)-a)$ to meet the guide. The **transversality condition** is therefore $F+(g'-u')F_p=0$ at the terminal point.

For length $F=\sqrt{1+p^2}$ this reduces to $1+u'g'=0$. The graph's tangent $(1,u')$ is orthogonal to the guide's tangent $(1,g')$. This perpendicularity is specific to Euclidean length. Other costs produce different endpoint laws.

## Exercises {#exercises}

:::: exercise An applied terminal load {#ex-3-1} ★
Minimise $\int_0^1u'^2/2\,\dd x-Pu(1)$ with $u(0)=0$ and constant $P$.
::: solution
The conditions are $u''=0$ and $u'(1)=P$, giving $u=Px$. Since $u(1)=\int_0^1u'\,\dd x$, completing the square gives $\int_0^1(u'-P)^2/2\,\dd x-P^2/2$, proving uniqueness.
```check
same((v-a)**2/2-a**2/2,v**2/2-a*v)
```
:::
::::

:::: exercise Both ends free {#ex-3-2} ★★
For continuous $f$ consider $\int_0^1(u'^2/2-fu)\,\dd x$ with both values free. Derive a necessary condition on $f$ and describe the minimisers when it holds.
::: solution nocheck
Integrate $-u''=f$ and apply $u'(0)=u'(1)=0$. This requires $\int_0^1 f\,\dd x=0$. Otherwise adding a constant of suitable sign drives the energy to $-\infty$. At zero mean, integrate $u'(x)=-\int_0^x f(s)\,\dd s$ once more. All choices of additive constant minimise the energy because the difference for any perturbation is $\int_0^1\eta'^2/2\,\dd x$.
:::
::::

:::: exercise The closest point on a guide {#ex-3-3} ★★★
Minimise the length of a graph starting at $(0,0)$ and ending on $y=1-x$ with $0<b<1$. Use transversality and confirm the result by geometry.
::: solution
The interior equation gives a straight line. Since $g'=-1$, transversality gives slope one, so $b=1/2$. The squared distance to the endpoint is $b^2+(1-b)^2=2(b-1/2)^2+1/2$. Every graph has at least the straight-line distance, giving minimum length $1/\sqrt2$.
```check
same(x**2+(1-x)**2,2*(x-S.Half)**2+S.Half)
same(sqrt(S.Half**2+(1-S.Half)**2),1/sqrt(2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? With the interval fixed and $u(b)$ free, what happens to $\eta(b)$?
- [x] It can be any real value.
- [ ] It must vanish.
- [ ] It must equal $u'(b)$.
> The free terminal value permits independent terminal variations.

? Which term does the terminal spring add to the first variation?
- [ ] $ku'(1)\eta(1)$
- [x] $ku(1)\eta(1)$
- [ ] $ku(1)^2$
> Differentiate the terminal energy with respect to its endpoint value.

? What is the first-order vertical displacement at a moving endpoint?
- [ ] $\eta(b)$ alone
- [ ] $u'(b)\beta$ alone
- [x] $\eta(b)+u'(b)\beta$
> The changing graph and the changing horizontal location both contribute.
```
