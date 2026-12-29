---
title: The fundamental group
part: 1
minutes: 80
needs: Path homotopy and elementary group theory
lead: Walking an extra lap takes time. Walking out and immediately retracing your steps produces a loop that can shrink to a point. Turn these observations into a group operation.
goals:
  - Define a product on fixed-endpoint homotopy classes
  - Prove the group laws with explicit homotopies
  - Transport loops by a map or a change of base point
---

## Join two trips {#product}

For paths $\alpha,\beta:I\to X$ with $\alpha(1)=\beta(0)$ write $\alpha*\beta$ for the path travelling first along $\alpha$, then along $\beta$. The order here follows travel time.

$$
(\alpha*\beta)(t)=
\begin{cases}
\alpha(2t)&0\le t\le1/2,\\
\beta(2t-1)&1/2\le t\le1.
\end{cases}
$$

The pieces agree at $1/2$. We use the pasting lemma throughout. Continuous definitions on finitely many closed pieces covering a space give a continuous map when they agree on overlaps. Indeed the preimage of a closed set is a finite union of sets closed in those pieces, each of which is closed in the whole space.

Fixed-endpoint homotopy is an equivalence relation among paths with given endpoints. Use a stationary homotopy for reflexivity, reverse the deformation time for symmetry and paste two homotopies along the time direction for transitivity. Denote the class of $\alpha$ by $[\alpha]$.

If $H$ deforms $\alpha$ to $\alpha'$ and $K$ deforms $\beta$ to $\beta'$ with all endpoints fixed, concatenate $H(-,u)$ and $K(-,u)$ at each $u$. The definitions agree along the whole join $t=1/2$. Pasting on the two closed half-squares shows this is a homotopy. Therefore the rule

$$
[\alpha][\beta]=[\alpha*\beta]
$$

is well defined. On loops at a fixed point $x_0$ we can always perform this operation.

## Why grouping does not matter {#laws}

For a continuous time change $\phi:I\to I$ fixing zero and one, $\alpha\circ\phi$ is homotopic to $\alpha$ with endpoints fixed. Interpolate in the time interval, which is convex, and then evaluate the path.

$$
H(t,u)=\alpha((1-u)t+u\phi(t)).
$$

The paths $(\alpha*\beta)*\gamma$ and $\alpha*(\beta*\gamma)$ divide the time budget differently. The first switches at $1/4,1/2$, the second at $1/2,3/4$. A piecewise linear time change mapping the latter switch times to the former and fixing both ends converts one to the other. Thus the classes multiply associatively. A constant path $c_x$ at an endpoint acts as an identity there because inserting a pause is another such time change.

For the reverse path $\bar\alpha(t)=\alpha(1-t)$ the product $\alpha*\bar\alpha$ contracts by travelling progressively less of the original path. Put $m(t)=1-|2t-1|$ and use

$$
H(t,u)=\alpha((1-u)m(t)).
$$

At $u=0$ we travel out and back. At $u=1$ we stay at $\alpha(0)$. The endpoints never move. Applying the same construction to $\bar\alpha$ gives cancellation in the other order.

::: theorem The fundamental group
The fixed-endpoint homotopy classes of loops based at $x_0$ with the product above form a group $\pi_1(X,x_0)$. The identity is $[c_{x_0}]$ and $[\alpha]^{-1}=[\bar\alpha]$.
:::

The argument proved the [group axioms](../abstract-algebra/module_01_EN.html#axioms) on classes. Individual parametrised paths may differ. A path-connected space with trivial fundamental group is called **simply connected**.

## What a continuous map does {#induced}

A continuous map $f:X\to Y$ sends a loop to $f\circ\alpha$ and a homotopy to its composition with $f$. This defines the **induced map**

$$
\begin{aligned}
f_*&:\pi_1(X,x_0)\to\pi_1(Y,f(x_0)),\\
f_*[\alpha]&=[f\circ\alpha].
\end{aligned}
$$

It is a homomorphism since composition respects concatenation. Applying maps successively gives $(g\circ f)_*=g_*\circ f_*$. An identity map induces an identity homomorphism. A homotopy of maps fixing the image of $x_0$ gives identical induced maps, by evaluating it on every loop.

For a retraction, $r_*\circ i_*=\mathrm{id}$, so $i_*$ is injective. A deformation retract also gives $i_*\circ r_*=\mathrm{id}$ at a base point in the retract. We have upgraded the [loop bijection](module_01_EN.html#loops) to a group isomorphism.

If $\delta$ runs from $x$ to $y$, transport a loop based at $x$ to one based at $y$ via $[\alpha]\mapsto[\bar\delta*\alpha*\delta]$. Adjacent copies of $\delta*\bar\delta$ cancel in a product, so this is a homomorphism. The reverse path gives its inverse. The resulting isomorphism can depend on the chosen path.

::: compute Compare two ways to parenthesise
Walk around the three sides of a triangle in order. At a given time the two parametrisations can land at different points. The time change above should align them.
```python
def line(p, q):
    return lambda t: (1-t)*p + t*q

def join(f, g):
    return lambda t: f(2*t) if t <= 0.5 else g(2*t-1)

a, b, c = line(0, 1), line(1, 1j), line(1j, 0)
left = join(join(a, b), c)
right = join(a, join(b, c))

def phi(t):
    if t <= 0.5:
        return t/2
    return t - 0.25 if t <= 0.75 else 2*t - 1

for j in range(5):
    t = j/4
    print(t, left(t), right(t), left(phi(t)) == right(t))
```
```output
0.0 0.0 0.0 True
0.25 1.0 0.5 True
0.5 1j 1.0 True
0.75 0.5j 1j True
1.0 0j 0j True
```
Python writes the complex number $i$ as 1j. These sample times are binary fractions. After the time change the two paths agree at both endpoints of each of the three pieces. They are affine on each piece, so they agree throughout it.
:::

## Exercises {#exercises}

:::: exercise Insert a pause {#ex-2-1} ★
Give an explicit time change for $\alpha*c_{\alpha(1)}$.
::: solution nocheck
Use $\phi(t)=\min(2t,1)$. On the first half it runs the full path and on the second half it stays at time one. It is continuous and fixes zero and one, so the interpolation above applies.
:::
::::

:::: exercise Check the cancellation {#ex-2-2} ★★
At deformation time $u=3/4$, how far along the parameter of $\alpha$ does the cancellation homotopy go? At which path time does it turn?
::: solution
The tent function $m$ increases from zero to one at $t=1/2$ and then decreases to zero. Multiplication by $1-u$ reduces its peak to $1/4$. Thus the largest parameter reached on the original path is $1/4$ at path time $1/2$, regardless of the speed of $\alpha$.
```check
same(((1-u)*(1-Abs(2*t-1))).subs({u:Rational(3,4),t:Rational(1,2)}),Rational(1,4))
```
:::
::::

:::: exercise What follows if a map factors through a disk? {#ex-2-3} ★★★
If $f:X\to Y$ factors through a closed disk by continuous maps, show that $f_*$ sends every loop class to the identity.
::: solution nocheck
Write $f=h\circ g$ where $g$ maps into the disk. The disk is convex, so every loop there contracts to its base point by straight interpolation. Therefore $g_*$ has trivial image, and applying $h_*$ keeps that image trivial.
:::
::::

## Check yourself {#quiz}

```quiz

? In $\alpha*\beta$, which path runs first?
- [ ] $\beta$
- [x] $\alpha$
- [ ] Both simultaneously
> Our product follows travel order.

? Which property allows changes of representatives in a product?
- [ ] All paths have equal speed
- [ ] The space is convex
- [x] Fixed-endpoint homotopies paste along the join
> The endpoint values agree throughout the deformation.

? If $r\circ i$ is the identity, which induced map must be injective?
- [x] $i_*$
- [ ] $r_*$ alone
- [ ] Neither
> The homomorphism $r_*$ is a left inverse of $i_*$.
```
