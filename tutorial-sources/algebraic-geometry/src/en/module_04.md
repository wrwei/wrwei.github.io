---
title: Polynomial maps and rational inverses
part: 2
minutes: 100
needs: Coordinate rings, irreducibility, fraction fields and the weak Nullstellensatz
lead: A line can trace a cusp exactly once while the reverse map fails to be polynomial. Find the missing function, then see why removing just one point changes the answer.
goals:
  - Translate affine morphisms into homomorphisms of coordinate rings
  - Prove a globally regular function on an affine variety is polynomial
  - Distinguish a bijection, an isomorphism and a birational map
---

## A map reverses the direction for functions {#pullback}

For affine varieties $X\subseteq\mathbb A^n$ and $Y\subseteq\mathbb A^m$, a **polynomial map** $F:X\to Y$ is given by $m$ polynomial functions $F_1,\ldots,F_m$ on $X$. Each equation of $Y$ must vanish upon substitution. The preimage of a closed set defined by $g_j$ is cut out on $X$ by $g_j(F_1,\ldots,F_m)$. Hence polynomial maps are continuous in the Zariski topology.

Composing functions with $F$ defines the **pullback**

$$
F^*:\mathbb C[Y]\longrightarrow\mathbb C[X],\qquad
g\longmapsto g\circ F.
$$

Equal functions on $Y$ give equal compositions on $X$. The operation preserves addition, multiplication, one and scalar constants. It is a $\mathbb C$-algebra homomorphism. For another map $G:Y\to Z$, direct composition gives $(G\circ F)^*=F^*\circ G^*$.

Conversely, given such a homomorphism $\phi$, take $F_i=\phi(y_i)$ where $y_i$ is the $i$th coordinate function of $Y$. For $g\in I(Y)$ the class of $g$ is zero, so applying $\phi$ gives $g(F_1,\ldots,F_m)=0$ on $X$. Thus the tuple lands in $V(I(Y))=Y$. Its pullback equals $\phi$ since the coordinates generate the ring, and the tuple is uniquely determined.

A polynomial map with a polynomial inverse is an **isomorphism**. The correspondence just proved shows $F$ is an isomorphism exactly when $F^*$ is. For example $t\mapsto(t,t^2)$ gives an isomorphism to the parabola since projection onto $x$ recovers the parameter polynomially.

## Functions defined near each point {#regular}

Some natural open subsets admit extra functions. On $D(x)\subseteq\mathbb A^1$ the function $1/x$ is defined everywhere, although no polynomial agrees with it there. Otherwise $xP(x)-1$ would be a polynomial vanishing on infinitely many points yet taking value $-1$ at zero.

A function $h:U\to\mathbb C$ on an open subset $U\subseteq X$ is **regular** if near every point it equals $a/b$ for $a,b\in\mathbb C[X]$, with $b$ nonzero throughout that neighbourhood. Neighbourhoods here are Zariski open. Sums and products remain regular by ordinary fraction arithmetic. A map into an affine variety is a **morphism** if its coordinate functions are regular.

On any such neighbourhood the zero set of $h$ is just the zero set of $a$ there, so its nonzero locus is open. Consequently morphisms pull basic opens back to opens and are continuous. Substitution in local quotients then shows that morphisms compose, since target neighbourhoods can be pulled back to source neighbourhoods.

::: theorem Affine regular functions
Every regular function $h$ on the whole affine variety $X$ belongs to $A=\mathbb C[X]$. In particular morphisms between affine varieties are exactly polynomial maps.
:::
::: proof
Form the ideal $J=\{b\in A:bh\in A\}$. At any point $p$ choose a local presentation $h=a/b$ on an open neighbourhood $W$ with $b(p)\ne0$. The regular function $bh-a$ on $X$ vanishes on $W$. Its zero set is closed and $W$ is [dense by irreducibility](module_03_EN.html#criterion), so $bh=a$ everywhere. This puts $b$ in $J$. Consequently $J$ has no common zero on $X$.

If $J$ were proper, its inverse image under the polynomial quotient map onto $A$ would be a proper ideal containing $I(X)$. By the [weak Nullstellensatz](module_02_EN.html#weak) it would have a common zero. This point must lie in $X$ and annihilate $J$, impossible. Hence $1\in J$ and $h\in A$.
:::

## A bijection with a rational inverse {#birational}

The **function field** of an affine variety is $\mathbb C(X)=\operatorname{Frac}(\mathbb C[X])$, available because the coordinate ring is a domain. A fraction $a/b$ with $b$ nonzero as a ring element defines a regular function on the nonempty open set $D_X(b)$. Two expressions agreeing on a nonempty open subset represent the same fraction, because after clearing denominators the difference vanishes on a dense set.

A **rational map** is specified by a morphism on a nonempty open subset, with two descriptions identified when they agree on a common nonempty open subset. We call a map **birational** when it restricts to an isomorphism between dense open subsets, with regular inverse on those subsets.

The map $\nu:\mathbb A^1\to C$ to the [cusp](module_03_EN.html#cusp) given by $\nu(t)=(t^2,t^3)$ is bijective. Its inverse is $y/x$ away from the origin and zero at the origin. The pullback is the inclusion $\mathbb C[t^2,t^3]\hookrightarrow\mathbb C[t]$. It misses $t$, so the inverse cannot be globally regular. Yet $\nu$ maps $D(t)$ isomorphically onto $D_C(x)$ with regular inverse $y/x$. This proves birationality.

The obstruction occurs at the origin itself. If $y/x$ extended regularly there as $a/b$ with $b(0,0)\ne0$, pullback and density would give a polynomial identity $a(t^2,t^3)=t b(t^2,t^3)$. The left side has no linear term. The right side has nonzero linear coefficient $b(0,0)$.

::: compute Compare recovery of the parameter
Use exact rational arithmetic for the inverse on the open set. Track where the formula stops applying.
```python
from fractions import Fraction

for k in range(-2, 3):
    t = Fraction(k, 2)
    x, y = t**2, t**3
    assert y**2 == x**3
    inverse = y/x if x else None
    print(str(t), str(x), str(y), str(inverse))
```
```output
-1 1 -1 -1
-1/2 1/4 -1/8 -1/2
0 0 0 None
1/2 1/4 1/8 1/2
1 1 1 1
```
Assigning zero at the missing input completes the set-theoretic inverse. The coefficient argument explains why that assignment cannot repair regularity.
:::

## Exercises {#exercises}

:::: exercise Pull back an equation {#ex-4-1} ★
For $F(t)=(t,t^2)$ and $g=x^2+2y$, compute $F^*g$ and the preimage of $V(g-3)$.
::: solution
The substitution gives $t^2+2t^2=3t^2$. Solving $3t^2=3$ gives $\{1,-1\}$. Both parameter values map to the given level set.
```check
same((x**2+2*y).subs({x:t,y:t**2}),3*t**2)
same(expand(3*(t-1)*(t+1)),3*t**2-3)
```
:::
::::

:::: exercise An affine model of a punctured line {#ex-4-2} ★★
Show that $D(t)$ on the line is isomorphic to $H=V(xy-1)$ by writing mutually inverse regular maps. Prove $H$ is irreducible.
::: solution nocheck
Send $t$ to $(t,1/t)$ and $(x,y)$ to $x$. Both maps are regular on their domains since $x$ and $t$ never vanish there, and $xy=1$ verifies the inverse identity. Every nonempty open subset of $D(t)$ is open in the irreducible line, so any two such sets meet. This property passes through the homeomorphism to $H$.
:::
::::

:::: exercise Detect a dense image {#ex-4-3} ★★★
Prove that a polynomial map $F:X\to Y$ has dense image exactly when $F^*$ is injective. Apply this to the projection $H\to\mathbb A^1$ from the previous exercise.
::: solution nocheck
The kernel consists of functions on $Y$ vanishing on $F(X)$. They vanish on its closure because their zero sets are closed. For dense image all such functions are zero. If the closure is proper, one of its defining equations is nonzero somewhere on $Y$ and belongs to the kernel. For the projection the image omits just zero, so it is dense and the pullback injective. The image need not be closed.
:::
::::

## Check yourself {#quiz}

```quiz

? For $F:X\to Y$, where does $F^*$ take a function on $Y$?
- [x] To a function on $X$
- [ ] To a point of $Y$
- [ ] To an ideal of $Y$ automatically
> Precomposing with $F$ changes the domain of the function.

? What is the pullback image for the cusp parametrisation?
- [ ] $\mathbb C[t]$
- [ ] $\mathbb C[t^2]$
- [x] $\mathbb C[t^2,t^3]$
> Each of the two coordinates supplies one generator.

? Which property allows a fraction $a/b$ to describe a regular function near $p$ directly?
- [ ] $a(p)=0$ alone
- [x] $b(p)\ne0$
- [ ] $b$ vanishes on the whole variety
> The basic open where $b$ is nonzero is a neighbourhood of $p$.
```
