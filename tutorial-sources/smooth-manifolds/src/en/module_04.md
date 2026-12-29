---
title: Vector fields, flows and brackets
part: 2
minutes: 85
needs: Tangent vectors, partial derivatives and ordinary differential equations
lead: Move east, then north, then west, then south, spending the same time on each leg. What if the northward speed depends on your eastward position? The small displacement left over measures a Lie bracket.
goals:
  - Describe a smooth vector field in local coordinates
  - Solve integral curves and check whether a flow exists for all time
  - Derive the coordinate formula and sign of a Lie bracket
---

## One vector at every point {#field}

The **tangent bundle** $TM$ collects all pairs $(p,v)$ with $p\in M$ and $v\in T_pM$. A chart $x$ on $U$ gives bundle coordinates $(x(p),v_x)$ in $x(U)\times\mathbb R^m$ over $U$. If $z$ is another chart and $T=z\circ x^{-1}$, the change of bundle coordinates is

$$
(a,b)\longmapsto (T(a),DT_a b).
$$

The transition and its inverse are smooth. Declare a subset of $TM$ open if its portion in each bundle chart has open coordinate image. This is a topology because images under a bijection preserve unions and intersections. A set open in a single bundle chart also passes this test in all other charts. Indeed the overlap above $U\cap V$ is open in each coordinate model, and its transition is a homeomorphism. Thus the charts themselves are homeomorphisms and give $TM$ a smooth atlas. Points over different base points can be separated using the base, and points over one base point can be separated inside one bundle chart. A countable chart cover of $M$ gives a countable chart cover of $TM$. Such a cover exists by choosing, for each basic open set contained in some chart domain, one chart containing it. Each resulting bundle chart has a countable base in its Euclidean coordinates. The union of these bases gives a countable base for $TM$.

A **smooth vector field** $X$ chooses $X_p\in T_pM$ smoothly in $p$. Equivalently, in any chart we can write $X=\sum_i X^i\partial_i$ with smooth component functions $X^i$. The bundle transformation above gives the equivalence between charts. On a smooth function $f$ the field produces another function $Xf$ given by $p\mapsto X_p(f)$.

## Integrate the arrows {#flow}

An **integral curve** solves $\gamma'(t)=X_{\gamma(t)}$. In coordinates this is a system of ordinary differential equations with smooth right side. We use the local existence, uniqueness and smooth dependence theorem for smooth ordinary differential equations. It yields a **local flow** $\Phi_t(p)$, the solution at time $t$ starting at $p$ at time zero.

Uniqueness gives $\Phi_0=\mathrm{id}$ and $\Phi_t(\Phi_s(p))=\Phi_{s+t}(p)$ whenever the required flow segments exist. Both continuations solve the same equation from the same intermediate point. In particular small-time maps have local inverses $\Phi_{-t}$. A field is **complete** if all its solutions extend to all real times.

::: example Escape in finite time
On the real line take $X=x^2\partial_x$. Starting at $a>0$, the solution is $x(t)=a/(1-at)$ on $t<1/a$. Differentiating verifies $x'=x^2$. The solution tends to infinity as $t$ approaches $1/a$ from below, so it has no continuous continuation there. A globally smooth formula for the field can give an incomplete flow.
```check
f=a/(1-a*t)
same(f.subs(t,0),a)
same(diff(f,t),f**2)
```
:::

## The commutator of derivatives {#bracket}

For smooth fields $X,Y$ define their **Lie bracket** by its action on functions,

$$
[X,Y]f=X(Yf)-Y(Xf).
$$

Expanding the first composition yields terms $X^i(\partial_iY^j)\partial_j f$ and $X^iY^j\partial_i\partial_j f$, summed over $i,j$. Subtract the reverse composition. The second-derivative terms cancel by equality of mixed partials. What remains is a vector field with components

$$
[X,Y]^j=\sum_i(X^i\partial_iY^j-Y^i\partial_iX^j).
$$

The original action on functions is independent of coordinates and determines a vector uniquely by [Module 2](module_02_EN.html#derive). Thus the local formulas agree. Antisymmetry comes from the definition. Expanding the cyclic sum

$$
[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]
$$

gives each ordered triple of operators once with each sign. The sum therefore vanishes. This is the **Jacobi identity**.

## Sign check with two flows {#sign}

Take $X=\partial_x$ and $Y=x\partial_y$ on the plane. Their bracket is $[X,Y]=\partial_y$. The flows are horizontal translation by time $t$ and vertical translation by $tx$. Starting at $(x,y)$, apply in travel order the flows $X,Y,-X,-Y$ each for time $h$.

$$
\begin{aligned}
(x,y)&\to(x+h,y)\\
&\to(x+h,y+h(x+h))\\
&\to(x,y+h(x+h))\\
&\to(x,y+h^2).
\end{aligned}
$$

The discrepancy is exactly $h^2[X,Y]$ in these coordinates. In general the same travel order gives $h^2[X,Y]_p+O(h^3)$ as a coordinate displacement. To see the sign, let the flows act on a test function $f$ by $f\mapsto f\circ\Phi_h$. The expansion is $I+hX+h^2X^2/2+O(h^3)$ by differentiating along integral curves. Evaluating $f$ at the final point gives the product of these operators in written travel order, acting on $f$ from the rightmost factor first. The linear terms cancel and the degree-two part is $XY-YX$. Taking coordinate functions gives the displacement formula.

## Can a zero bracket at one point still leave a gap? {#secant}

Hold $X=\partial_x$ fixed and set $Y=f(x)\partial_y$. The bracket at $x$ is $f'(x)\partial_y$. Try to predict the result of the four moves at $x=0$ for $f(x)=x^2$.

::: widget name=flow-secant
Halve the time twice, then swap the travel order. Compare the secant and tangent slopes. The plot zooms in on the two sampled positions as $h$ decreases.
:::

The vertical moves in the first order contribute $h f(x+h)$ and $-h f(x)$. Thus

$$
\frac{\Delta y}{h^2}=\frac{f(x+h)-f(x)}{h}.
$$

For the other order the very same contributions occur with opposite signs. For $f(x)=x^2$ the first quotient is $2x+h$. At $x=0$ this gives $\Delta y=h^3$. Halving the time divides the gap by eight even though the bracket vanishes at this point. At $x=-h/2$ the gap is zero because the samples agree, yet the bracket coefficient is $-h$. A single finite displacement can be misleading in either direction.

::: compute A bracket with a visible remainder
Change the second field to $Y=x^2\partial_y$. The four moves leave vertical displacement $h((x+h)^2-x^2)$. Divide by $h^2$ and compare with the predicted bracket at $x=2$.
```python
for h in (0.5, 0.25, 0.125, 0.0625):
    x, y = 2, 0
    x += h
    y += h*x*x
    x -= h
    y -= h*x*x
    print(h, y, y/h**2)
```
```output
0.5 1.125 4.5
0.25 0.265625 4.25
0.125 0.064453125 4.125
0.0625 0.015869140625 4.0625
```
The last column equals $4+h$. Now follow $Y$ and then $X$ for time $h$ each, followed by $Y$ and then $X$ for time $-h$ each. Which limiting sign do you expect?
:::

## Exercises {#exercises}

:::: exercise A complete field {#ex-4-1} ★
Find the flow of $X=x\partial_x$ on $\mathbb R$. Is it complete?
::: solution
The solution through $a$ is $ae^t$. It starts at $a$, equals its own derivative and exists for every real $t$. This field is complete.
```check
same(diff(a*exp(t),t),a*exp(t))
same(a*exp(t)*exp(s),a*exp(t+s))
```
:::
::::

:::: exercise A nonconstant coefficient {#ex-4-2} ★★
Compute $[x\partial_y,y\partial_x]$ on the plane.
::: solution
The first field applied to the second field's horizontal coefficient gives $x$. The second applied to the first field's vertical coefficient gives $y$. Subtracting yields $x\partial_x-y\partial_y$.
```check
X=Matrix([0,x])
Y=Matrix([y,0])
br=Y.jacobian([x,y])*X-X.jacobian([x,y])*Y
same(br[0],x)
same(br[1],-y)
```
:::
::::

:::: exercise Scaling one direction {#ex-4-3} ★★★
Prove $[X,fY]=f[X,Y]+(Xf)Y$ for smooth $f$. What does this say about linearity?
::: solution nocheck
Apply the left side to $g$. Expanding $X(fYg)-fY(Xg)$ gives $(Xf)(Yg)+f(X(Yg)-Y(Xg))$. Since this holds for every local test function $g$, the fields agree. The bracket is linear over real constants in each argument. The extra term generally prevents linearity over smooth functions.
:::
::::

## Check yourself {#quiz}

```quiz

? What is the dimension of the tangent bundle of a surface?
- [ ] Two
- [x] Four
- [ ] Six
> There are two base coordinates and two vector components.

? Why can a smooth field fail to be complete?
- [x] Its solution may escape to infinity in finite time
- [ ] Local uniqueness always fails
- [ ] Its first derivative must vanish
> The field $x^2\partial_x$ gives an explicit escape.

? Under our convention, what is $[\partial_x,x\partial_y]$?
- [ ] $-\partial_y$
- [ ] $0$
- [x] $\partial_y$
> The $x$ derivative of the vertical coefficient is one.
```
