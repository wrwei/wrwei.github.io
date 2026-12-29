---
title: Functors and natural transformations
part: 1
minutes: 70
needs: Modules 1–2, power sets and inverse images
lead: A new numbering scheme should give the same results whether you translate a record before or after a lookup. Use this requirement to recognise natural transformations and rule out a tempting one.
goals:
  - Check both functor laws on a concrete construction
  - Write the naturality equation with the right source and target
  - Use a permutation to disprove a proposed natural choice
---

## A diagram is a functor {#functor}

The catalogue in [Module 1](module_01_EN.html#paths) had two levels. The **schema** listed types $S,C,R$, arrows $c,r,d$ and the equation $d=r\circ c$. The **data** supplied an actual set for each type and a function for each arrow. We want the data to respect the schema’s equations.

::: definition Functor
A **functor** $F:\mathcal C\to\mathcal D$ assigns an object $F(A)$ to each object $A$, and an arrow $F(f):F(A)\to F(B)$ to each $f:A\to B$. It preserves identities and composition.

$$
F(1_A)=1_{F(A)},\qquad F(g\circ f)=F(g)\circ F(f).
$$
:::

A catalogue instance is a functor from the schema category to $\mathbf{Set}$. Since $d$ and $r\circ c$ are the same arrow in the schema, we must have $F(d)=F(r)\circ F(c)$. Conversely assignments to the objects and generating arrows that satisfy the equation determine the functor. Evaluate each longer path by composition. Equivalent paths give the same answer because the generating equation does and composing on either side preserves equality.

For another example, a functor between two poset categories is exactly a monotone map. An arrow $x\to y$ exists for $x\le y$, so its image requires $F(x)\le F(y)$. Conversely monotonicity supplies each required arrow, and uniqueness makes both laws automatic.

## Which way does a subset move? {#variance}

For $f:X\to Y$, let $\mathcal P(X)$ denote the power set of $X$. The **direct image** maps a subset $S\subseteq X$ to $f[S]\subseteq Y$. This defines a functor $\mathcal P:\mathbf{Set}\to\mathbf{Set}$ since $1_X[S]=S$ and

$$
(g\circ f)[S]=\{g(f(s)):s\in S\}=g[f[S]].
$$

The **inverse image** $f^{-1}[T]=\{x:f(x)\in T\}$ moves the other way. It does not require an inverse function. For $g:Y\to Z$ and $U\subseteq Z$,

$$
(g\circ f)^{-1}[U]=f^{-1}[g^{-1}[U]].
$$

Identities again act identically. We have a functor $\mathbf{Set}^{\mathrm{op}}\to\mathbf{Set}$, called a **contravariant functor** on sets. The word tells us what happens to arrows. The two constructions agree on objects while differing on maps.

## Translate first or look up first? {#natural}

Suppose $F,G$ are two instances of the museum schema. To translate the first into the second, supply functions on specimens, cases and rooms. It should not matter whether you look up the case before or after translating. The two routes from $F(S)$ to $G(C)$ must agree. This is one square of the following definition.

::: definition Natural transformation
For functors $F,G:\mathcal C\to\mathcal D$, a **natural transformation** $\eta:F\Rightarrow G$ assigns to every $A$ a component $\eta_A:F(A)\to G(A)$. For each $f:A\to B$ require

$$
G(f)\circ\eta_A=\eta_B\circ F(f).
$$
:::

In the museum the component equation for $c$ reads $G(c)\circ\eta_S=\eta_C\circ F(c)$. If the equation holds on two composable arrows, it holds on their composite. Indeed, for $f:A\to B$ and $g:B\to C$,

$$
\begin{aligned}
G(g\circ f)\circ\eta_A
&=G(g)\circ\eta_B\circ F(f)\\
&=\eta_C\circ F(g\circ f).
\end{aligned}
$$

The identity equation holds automatically. Checking generators therefore suffices. If every component is an isomorphism, composing the naturality equation with the inverses on each side gives $F(f)\circ\eta_A^{-1}=\eta_B^{-1}\circ G(f)$. These inverse components make a natural transformation back. Call $\eta$ a **natural isomorphism**.

## Why choosing a representative can fail {#choice}

The functions $\eta_X:X\to\mathcal P(X)$ given by $x\mapsto\{x\}$ are natural from the identity functor to the direct-image functor. The two routes give $f[\{x\}]=\{f(x)\}$. Can we choose an element of each nonempty subset in the other direction?

Write $\mathcal P_+(X)$ for the set of nonempty subsets, acted on by direct image. Suppose a natural transformation $\sigma:\mathcal P_+\Rightarrow\mathrm{Id}$ exists. On $X=\{0,1\}$ let $\tau$ swap the two elements. Since $\tau[X]=X$, naturality gives

$$
\tau(\sigma_X(X))=\sigma_X(\tau[X])=\sigma_X(X).
$$

But the swap has no fixed point. This contradiction uses only a single finite set and one relabelling. Even a rule allowed to return any element of $X$ would fail on that input.

::: compute Which choices survive relabelling?
On the two-element set there are exactly two rules choosing an element from each nonempty subset. Test the naturality square on every subset for the identity and the swap.
```python
subsets = [(0,), (1,), (0, 1)]
for pick in (0, 1):
    choice = {(0,):0, (1,):1, (0, 1):pick}
    for f in [(0, 1), (1, 0)]:
        bad = []
        for S in subsets:
            image = tuple(sorted(f[i] for i in S))
            if f[choice[S]] != choice[image]:
                bad.append(S)
        print(pick, f, bad)
```
```output
0 (0, 1) []
0 (1, 0) [(0, 1)]
1 (0, 1) []
1 (1, 0) [(0, 1)]
```
Relabelling either singleton works. The whole set forces the conflict. Consider instead finite **totally ordered** sets and order-preserving maps. Explain why taking the smallest element of a nonempty subset respects those maps.
:::

## Exercises {#exercises}

:::: exercise A constant diagram {#ex-3-1} ★
Fix an object $D$ of a category $\mathcal D$. Define a constant functor from any $\mathcal C$ to $\mathcal D$ and verify both laws.
::: solution nocheck
Send all objects to $D$ and all arrows to $1_D$. Identities have the required image and $1_D\circ1_D=1_D$ checks every composition.
:::
::::

:::: exercise A projection {#ex-3-2} ★★
Let $F(X)=X\times X$ and $F(f)(x,y)=(f(x),f(y))$. Prove the first projections $p_X(x,y)=x$ give $F\Rightarrow\mathrm{Id}$.
::: solution nocheck
Identities and composites act separately on the two coordinates, giving the functor laws. For $f:X\to Y$, $p_Y(F(f)(x,y))=f(x)=f(p_X(x,y))$, which is naturality.
:::
::::

:::: exercise Composing translations {#ex-3-3} ★★★
If $\eta:F\Rightarrow G$ and $\theta:G\Rightarrow H$, prove the components $\theta_A\circ\eta_A$ are natural. What are the identity components?
::: solution nocheck
For $f:A\to B$ we get $H(f)\theta_A\eta_A=\theta_BG(f)\eta_A=\theta_B\eta_BF(f)$, writing juxtaposition for composition. The identity transformation of $F$ has components $1_{F(A)}$. For a small category $\mathcal C$, these operations define a category whose objects are functors $\mathcal C\to\mathcal D$ and whose arrows are natural transformations. The laws hold component by component in $\mathcal D$.
:::
::::

## Check yourself {#quiz}

```quiz
? For $f:X\to Y$, which way does inverse image go?
- [ ] $\mathcal P(X)\to\mathcal P(Y)$
- [x] $\mathcal P(Y)\to\mathcal P(X)$
- [ ] $Y\to X$ for every $f$
> A subset of the target specifies a subset of the source.

? What is a component of $\eta:F\Rightarrow G$ at $A$?
- [x] An arrow $F(A)\to G(A)$
- [ ] An object of the source category
- [ ] A function on all functors
> The naturality equations relate these component arrows.

? Why can the swap refute the proposed choice?
- [ ] It is not invertible
- [ ] It maps a singleton to an empty set
- [x] It fixes the full set as a subset but fixes no element
> The chosen value for the full set would have to be fixed by the swap.
```
