---
title: Covectors and differential forms
part: 2
minutes: 80
needs: Tangent spaces, linear functionals and determinants
lead: A velocity tells you which way to move. A thermometer reading changes at a rate that depends linearly on that velocity. Learn to pull such measurements back along a map and to measure oriented area.
goals:
  - Calculate covector components in two coordinate systems
  - Build alternating forms using wedge products
  - Pull back forms and explain the Jacobian sign
---

## Measurements dual to velocity {#covector}

A **covector** at $p$ is a linear functional $T_pM\to\mathbb R$. All such functionals form the **cotangent space** $T_p^*M$. The differential $df_p$ of a smooth function is a covector because $df_p(v)=v(f)$ depends linearly on $v$. No notion of angle or length is required.

In a chart the differentials of the coordinate functions satisfy $dx^i(\partial_j)=\delta^i_j$, equal to one for $i=j$ and zero otherwise. They form the dual basis. A **one-form** is a smoothly varying covector. Locally write $\alpha=\sum_i a_i\,dx^i$ with smooth functions $a_i$. If $v=\sum_i v^i\partial_i$, then $\alpha(v)=\sum_i a_i v^i$.

For a chart change $z=T(x)$ put $J=DT$. Velocity columns obey $v_z=Jv_x$. To keep the scalar $\alpha(v)$ fixed, component columns of the same covector must satisfy $a_x=J^\top a_z$, or $a_z=J^{-\top}a_x$. The inverse transpose follows from duality.

::: example A stretched scale
Set $z=2x$ on a line. Then $\partial_x=2\partial_z$ while $dx=dz/2$. If velocity has component three in $x$, its component is six in $z$. The one-form $5\,dx$ has $z$-coefficient $5/2$. The measurement remains fifteen.
```check
same(Rational(5,2)*6,5*3)
```
:::

For a change that mixes coordinates, take $z^1=x^1+2x^2$ and $z^2=x^2$. A velocity $(0,1)$ becomes $(2,1)$. The measuring form $dx^1$ gives zero on that velocity. Since $dx^1=dz^1-2\,dz^2$, its new component column is $(1,-2)$ and the reading is still $2-2=0$. Applying the velocity transformation to the covector would give $(1,0)$ and the incorrect reading two.

## Oriented measurements {#wedge}

A **differential $k$-form** assigns at each point an alternating $k$-linear functional on the tangent space, with smooth coefficients in local charts. Alternating means it vanishes when two arguments coincide. Multilinearity then shows that interchanging two arguments reverses sign, by expanding a repeated argument $v+w$. A zero-form is a smooth function.

For covectors $\alpha_1,\ldots,\alpha_k$ define their **wedge product** on vectors $v_1,\ldots,v_k$ by the determinant of the matrix with entries $\alpha_i(v_j)$. For two one-forms the result is

$$
\begin{aligned}
(\alpha\wedge\beta)(v,w)
&=\alpha(v)\beta(w)\\
&\quad-\alpha(w)\beta(v).
\end{aligned}
$$

In the plane $dx\wedge dy$ gives oriented parallelogram area. On an $m$-manifold a basis of alternating $k$-forms at a point consists of

$$
dx^{i_1}\wedge\cdots\wedge dx^{i_k},
\quad 1\le i_1<\cdots<i_k\le m.
$$

Indeed each such wedge evaluates to one on its matching ordered tuple of basis vectors and zero on all other increasing tuples. An alternating functional is determined by these values by multilinearity and reordering. Thus the dimension is $\binom{m}{k}$. For $k>m$ all forms vanish.

Multiply basis wedges by concatenating their lists, then extend bilinearly. This rule is independent of the chosen basis. Expanding arbitrary covectors in the basis and discarding terms containing repeated factors gives exactly the determinant coefficients of their concatenated wedge. Thus the rule agrees in every basis. Wedge multiplication is associative, and moving a block of degree $k$ past a block of degree $\ell$ gives sign $(-1)^{k\ell}$.

## Pull a form back {#pullback}

For smooth $F:M\to N$ and a $k$-form $\omega$ on $N$, its **pullback** $F^*\omega$ on $M$ acts by sending all its arguments forward first.

$$
\begin{aligned}
&(F^*\omega)_p(v_1,\ldots,v_k)\\
&=\omega_{F(p)}(dF_pv_1,\ldots,dF_pv_k).
\end{aligned}
$$

This works even for different dimensions and noninvertible maps. For functions $F^*f=f\circ F$. The chain rule gives $F^*(df)=d(f\circ F)$ and $(G\circ F)^*=F^*\circ G^*$. The determinant definition gives $F^*(\alpha\wedge\beta)=F^*\alpha\wedge F^*\beta$ by applying it to wedges of one-forms and extending linearly.

For $F(r,\theta)=(r\cos\theta,r\sin\theta)$ substitute

$$
\begin{aligned}
F^*dx&=\cos\theta\,dr-r\sin\theta\,d\theta,\\
F^*dy&=\sin\theta\,dr+r\cos\theta\,d\theta.
\end{aligned}
$$

Wedging gives $F^*(dx\wedge dy)=r\,dr\wedge d\theta$. In equal dimensions the coefficient of the pulled-back coordinate volume form is the signed Jacobian determinant. Swapping two source coordinates negates the determinant.

::: compute Check the pullback on two arrows
At fixed $(r,\theta)$ push two parameter velocities into the plane. Compare their signed area with $r$ times the original signed area.
```python
from math import sin, cos

def area(v, w):
    return v[0]*w[1] - v[1]*w[0]

def push(v, r, t):
    a, b = v
    return (a*cos(t)-b*r*sin(t), a*sin(t)+b*r*cos(t))

v, w = (2, -1), (1, 3)
for r, t in ((1, 0), (2, 0.4), (3, 1.7)):
    image = area(push(v, r, t), push(w, r, t))
    print(r, f"{image:.6f}", r*area(v, w))
```
```output
1 7.000000 7
2 14.000000 14
3 21.000000 21
```
Interchange the two arrows. Why does the sign change even though their lengths stay the same?
:::

## Exercises {#exercises}

:::: exercise Expand a wedge {#ex-5-1} ★
Compute $(2\,dx+3\,dy)\wedge(dx-4\,dy)$.
::: solution
Repeated factors give zero. The cross terms contribute $-8\,dx\wedge dy$ and $3\,dy\wedge dx=-3\,dx\wedge dy$. Hence the result is $-11\,dx\wedge dy$.
```check
same(Matrix([[2,3],[1,-4]]).det(),-11)
```
:::
::::

:::: exercise Pull back to a curve {#ex-5-2} ★★
For $\gamma(t)=(2\cos t,2\sin t)$ find $\gamma^*(x\,dy-y\,dx)$ and $\gamma^*(dx\wedge dy)$.
::: solution
The first coefficient is $4\cos^2 t+4\sin^2 t=4$, giving $4\,dt$. The second is a two-form on a one-dimensional domain and must vanish. Both differentials have become multiples of $dt$.
```check
a=2*cos(t)
b=2*sin(t)
same(trigsimp(a*diff(b,t)-b*diff(a,t)),4)
```
:::
::::

:::: exercise A square that survives {#ex-5-3} ★★★
On $\mathbb R^4$ let $\omega=dx^1\wedge dx^2+dx^3\wedge dx^4$. Is $\omega\wedge\omega$ zero?
::: solution nocheck
The two diagonal terms vanish by repeated factors. Swapping the two blocks of degree two requires four swaps of one-forms. The cross terms therefore add, giving twice $dx^1\wedge dx^2\wedge dx^3\wedge dx^4$. For a form of odd degree, exchanging the two identical factors negates the product. Over the reals this forces its wedge square to vanish. Even degrees allow this example.
:::
::::

## Check yourself {#quiz}

```quiz

? What is the pullback of a one-form by $F:M\to N$ if the original form lives on $N$?
- [x] A one-form on $M$
- [ ] A vector on $N$
- [ ] A two-form on $M$
> Pullback reverses the direction of the map and preserves degree.

? How many independent two-forms are there at one point of a three-manifold?
- [ ] One
- [ ] Six
- [x] Three
> Choose two distinct coordinate indices in increasing order.

? Which sign occurs when a one-form passes a three-form?
- [ ] $+1$
- [x] $-1$
- [ ] It depends on the dimension alone
> Three elementary swaps give a minus sign.
```
