---
title: Integrals over parametrised cells
part: 1
minutes: 85
needs: Module 1, the chain rule and multivariable substitution
lead: The same trace on a page can count twice, once or zero times. Pulling a form onto the parameter region keeps the orientation and the number of traversals.
goals:
  - Compute pullbacks by evaluating on transformed directions
  - Integrate forms on oriented parameter cells
  - Separate signed flux from surface area and multiplicity
---

## Move the measurement to the parameter space {#pullback}

Let $F:U\subset\R^m\to V\subset\R^n$ be smooth on an open set. A parameter velocity $v$ at $s$ becomes $DF_s v$ at $F(s)$ by the chain rule. For a $k$-form $\omega$ on $V$, define its **pullback** by
$$
(F^*\omega)_s(v_1,\ldots,v_k)
=\omega_{F(s)}(DF_s v_1,\ldots,DF_s v_k).
$$
This makes sense even when $F$ collapses a direction. In particular rank below $k$ forces the pullback to vanish at that point. For a function $f$, $F^*f=f\circ F$. For a coordinate $x^i$ of the target, $F^*dx^i=dF^i=\sum_j(\partial_jF^i)\,ds^j$.

The determinant definition gives $F^*(\eta\wedge\omega)=F^*\eta\wedge F^*\omega$ by applying each one-form to the transformed vectors. Hence a calculation has two steps. Substitute $F$ into the coefficients, then replace each differential by that of its coordinate expression. Also $(G\circ F)^*=F^*G^*$ for composable maps, because the derivative of a composite applies $DF$ before $DG$.

## An integral remembers the map {#cell}

An oriented parametrised **$k$-cell** here is a smooth map $\sigma:[0,1]^k\to V$, smooth on a neighbourhood of the cube, with parameter order $s^1,\ldots,s^k$. Other ordered boxes can be rescaled to the cube. For $\sigma^*\omega=b(s)\,ds^1\wedge\cdots\wedge ds^k$ put
$$
\int_\sigma\omega=\int_{[0,1]^k}b(s)\,\dd s^1\cdots\dd s^k.
$$
For $k=0$, integration means evaluation at the chosen point. For $k=1$ this definition gives $\int_\gamma\alpha=\int_a^b\alpha_{\gamma(t)}(\gamma'(t))\,\dd t$ on a parameter interval $[a,b]$. Piecewise smooth curves are integrated by adding the pieces.

::: proof Reparametrisation
Suppose $H$ maps one ordered box diffeomorphically onto another, with nonsingular derivative and smooth inverse up to their boundaries. The pullback of the top coordinate wedge by $H$ has coefficient $\det DH$. Therefore
$$
\int_{\sigma\circ H}\omega=\int (b\circ H)\det DH
=\operatorname{sgn}(\det DH)\int_\sigma\omega .
$$
The sign is constant by connectedness. The final step uses ordinary substitution with the absolute determinant after taking the sign out. Thus reversing one parameter changes the sign and reversing two restores it.
:::

Consider $\gamma_m(t)=(2\cos(mt),\sin(mt))$ on $[0,2\pi]$ with a nonzero integer $m$. For $\alpha=(x\,dy-y\,dx)/2$ the pullback is $m\,dt$. Every such map traces the same ellipse, but the integral is $2\pi m$. For $\abs m>1$ this is a multiple traversal. The diffeomorphism hypothesis above rules it out.

## A tilted collector {#flux}

A surface patch $\sigma(s,t)=(s,t,st)$ on the unit square collects a field $F=(x,y,1)$. The ordered tangents are $(1,0,t)$ and $(0,1,s)$ with cross product $(-t,-s,1)$. This order points upward. By Module 1 the flux form is $\beta=x\,dy\wedge dz+y\,dz\wedge dx+dx\wedge dy$. Pull back using $dz=t\,ds+s\,dt$ on the patch.
$$
\sigma^*\beta=(-st-st+1)\,ds\wedge dt,\qquad
\int_\sigma\beta=1-2\cdot\tfrac12\cdot\tfrac12=\tfrac12.
$$
The same coefficient is $F(\sigma)\cdot(\sigma_s\times\sigma_t)$. Near the far corner $2st>1$ and flux is negative. A scalar surface area calculation would instead integrate $\sqrt{1+s^2+t^2}$, which is positive throughout and unchanged if the parameters are exchanged. Multiplying the pulled-back flux by this factor would count the surface stretching twice.

::: compute Record an ellipse with straight segments
For a straight edge from $(x,y)$ to $(X,Y)$, integrating $\alpha$ above gives $(xY-yX)/2$ by linear interpolation. Compare the sum over equally spaced times to $2\pi m$. The first record has too few samples to resolve a double turn.
```python
from math import pi, sin, cos, fsum

def polygon(n, m):
    angles = [2*pi*m*j/n for j in range(n)]
    points = [(2*cos(t),sin(t)) for t in angles]
    edges = zip(points, points[1:]+points[:1])
    return fsum((x*Y-y*X)/2 for (x,y),(X,Y) in edges)

for n in (3, 8, 32, 128):
    for m in (1, 2, -2):
        print(n, m, f"{polygon(n,m):.5f}", f"{2*pi*m:.5f}")
```
```output
3 1 2.59808 6.28319
3 2 -2.59808 12.56637
3 -2 2.59808 -12.56637
8 1 5.65685 6.28319
8 2 8.00000 12.56637
8 -2 -8.00000 -12.56637
32 1 6.24289 6.28319
32 2 12.24587 12.56637
32 -2 -12.24587 -12.56637
128 1 6.28066 6.28319
128 2 12.54619 12.56637
128 -2 -12.54619 -12.56637
```
Each edge contributes $\sin(2\pi m/n)$, so the sum is $n\sin(2\pi m/n)$. For $m=2,n=3$ its sign is wrong. This is a sampling error, even though every edge integral is exact.
:::

::: widget name=ellipse-alias
Take $m=2$ and increase $n$ from three to four to five. Predict the sign of the polygon integral before each change. Then set $m=-1$, $n=3$. Can the three sampled positions alone distinguish this motion from the first one? The orange ring marks the starting point and the arrow follows the first nonzero chord. The dashed line in the second plot gives the smooth integral.

At $n=3$ the true angle step $4\pi/3$ gives the same successive samples as $-2\pi/3$. The polygon travels clockwise. At four samples the path goes back and forth on a diameter, so its integral vanishes. At five the step is smaller than $\pi$, giving the correct positive sign. In general replacing $m$ by $m+qn$ for an integer $q$ adds $2\pi qj$ to the angle at sample $j$. All sampled vertices stay unchanged, although the smooth integral changes by $2\pi qn$. To guarantee the correct sign using a known turn bound, choose $n>2\abs m$.
:::

## Exercises {#exercises}

:::: exercise A signed area factor {#ex-2-1} ★
For $F(s,t)=(s+t,s-t)$ find $F^*(x\,dx\wedge dy)$ and its integral on the unit square.
::: solution
The determinant is $-2$, giving $-2(s+t)\,ds\wedge dt$. The integral is $-2$.
```check
D=Matrix([x+y,x-y]).jacobian([x,y]).det()
same(D,-2)
same(integrate(D*(x+y),(x,0,1),(y,0,1)),-2)
```
:::
::::

:::: exercise A folded strip {#ex-2-2} ★★
Use $F(s,t)=(s^2,t)$ for $-1\le s\le1$ and $0\le t\le1$. Compare the signed integral of $dx\wedge dy$, the integral of the absolute determinant and the area of the image.
::: solution
The determinant $2s$ integrates to zero. Its absolute value integrates to two. The image is the unit square of area one. Every point with $x>0$ is covered twice with opposite orientations. Points on $x=0$ have a single preimage where the determinant vanishes.
```check
same(integrate(2*x,(x,-1,1)),0)
same(2*integrate(2*x,(x,0,1)),2)
```
:::
::::

:::: exercise A graph in a vertical field {#ex-2-3} ★★★
Let $\sigma(s,t)=(s,t,g(s,t))$ on an ordered box. Show that the upward flux of $(0,0,f(x,y))$ is independent of $g$. Which part fails if $f$ also depends on $z$?
::: solution nocheck
The flux form is $f(x,y)\,dx\wedge dy$ and pulls back to $f(s,t)\,ds\wedge dt$. The normal's vertical component times surface stretch is exactly one. If the coefficient depends on height the pullback uses $f(s,t,g(s,t))$, so the reading can change.
:::
::::

## Check yourself {#quiz}

```quiz
? What becomes of a two-form pulled back to a curve?
- [x] Zero
- [ ] A length element
- [ ] The curve speed
> Two directions in a one-dimensional space are dependent.

? What sign does exchanging the two parameters of a patch introduce?
- [ ] Always positive
- [x] A minus sign
- [ ] A sign depending on the surface height
> The two tangent vectors change order.

? Why can a signed integral vanish on a nonempty image?
- [ ] The absolute determinant must vanish everywhere.
- [ ] Every parametrisation must be injective.
- [x] Two sheets can cancel with opposite orientations.
> The map records multiplicity and orientation.
```
