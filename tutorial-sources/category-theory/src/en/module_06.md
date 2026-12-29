---
title: Representable functors and the Yoneda lemma
part: 3
minutes: 80
needs: Modules 1–4, naturality and composition
lead: How many ways can a rule turn an ordered pair into one element while respecting every change of labels? Evaluate the rule once on a universal pair and recover its answer everywhere.
goals:
  - Construct the hom-functor represented by an object
  - Prove the covariant Yoneda lemma with both inverse calculations
  - Use representability to classify operations and recover an object up to isomorphism
---

## How many natural ways to choose from a pair? {#pair}

For every set $X$ suppose we have a function $t_X:X\times X\to X$. Ask that it commute with **every** function $f:X\to Y$. Thus

$$
t_Y(f(x),f(y))=f(t_X(x,y)).
$$

The first and second projections work. Could there be a third rule? Take $D=\{0,1\}$ and inspect $t_D(0,1)$. It is either 0 or 1. For any pair $x,y\in X$, there is exactly one map $f:D\to X$ with $f(0)=x$ and $f(1)=y$. The displayed condition gives

$$
t_X(x,y)=f(t_D(0,1)).
$$

If the single test returns 0, the rule always returns the first component. If it returns 1, the rule always returns the second. The argument includes $x=y$. On the empty set there is only the empty function with the required type. We have proved there are exactly two families, without assuming that a rule must return one of the two entries.

::: compute Operations on two labels
List the outputs at $(0,0),(0,1),(1,0),(1,1)$ in that order. Of the sixteen binary operations on $D$, which respect every self-map? Compare with testing bijections alone.
```python
from itertools import product

pairs = list(product(range(2), repeat=2))
for maps in [pairs, [(0,1), (1,0)]]:
    kept = []
    for values in product(range(2), repeat=4):
        t = dict(zip(pairs, values))
        if all(t[f[x],f[y]] == f[t[x,y]]
               for x,y in pairs for f in maps):
            kept.append(values)
    print(kept)
```
```output
[(0, 0, 1, 1), (0, 1, 0, 1)]
[(0, 0, 1, 1), (0, 1, 0, 1), (1, 0, 1, 0), (1, 1, 0, 0)]
```
The swap alone permits two extra tables. For example, composing a projection with the swap still respects both permutations of $D$ but fails on constant maps. The argument with the universal pair established a claim on **all** sets.
:::

::: widget name=pair-rule
Each two-digit input lists $x,y$ in order. The two-digit map codes below the table list $f(0),f(1)$. For the output table 1100, compare the swap 10 with the constant map 00. Find both output tables that survive every test. How does the single value $t(0,1)$ distinguish the survivors?
:::

## An object as a source of tests {#hom}

Fix $A$ in a category $\mathcal C$. The **covariant hom-functor** $H_A=\mathcal C(A,-):\mathcal C\to\mathbf{Set}$ sends an object $X$ to its set of arrows from $A$. On a map $k:X\to Y$ it acts by postcomposition.

$$
H_A(k):\mathcal C(A,X)\to\mathcal C(A,Y),\qquad u\mapsto k\circ u.
$$

The identity law gives $1_X\circ u=u$. Associativity gives $(l\circ k)\circ u=l\circ(k\circ u)$. These check the functor laws. An arrow $u:A\to X$ can itself be understood as the result of moving the identity $1_A$ along $u$, since $H_A(u)(1_A)=u$.

A set-valued functor $F$ is **representable** in this covariant sense if there is a natural isomorphism $H_A\cong F$ for some $A$. The pair functor $X\mapsto X\times X$ on sets is represented by $D$. The bijection sends $u:D\to X$ to $(u(0),u(1))$. Postcomposing $u$ by a function applies that function to both coordinates, which is exactly naturality.

## Evaluate at the identity {#yoneda}

::: theorem Yoneda lemma, covariant form
For a small category $\mathcal C$, an object $A$ and a functor $F:\mathcal C\to\mathbf{Set}$, write $\operatorname{Nat}(H_A,F)$ for the set of natural transformations from $H_A$ to $F$. Evaluation gives a bijection

$$
\begin{aligned}
\operatorname{Nat}(H_A,F)&\longrightarrow F(A),\\
\eta&\longmapsto\eta_A(1_A).
\end{aligned}
$$
:::

::: proof
First reconstruct a transformation from $a\in F(A)$. For each $X$ define $\eta^a_X(u)=F(u)(a)$ for $u:A\to X$. The types fit because $F(u)$ maps $F(A)$ to $F(X)$. For every $k:X\to Y$,

$$
\begin{aligned}
F(k)(\eta^a_X(u))&=F(k)(F(u)(a))\\
 &=F(k\circ u)(a)\\
 &=\eta^a_Y(H_A(k)(u)).
\end{aligned}
$$

Thus the components are natural. Evaluation gives $\eta^a_A(1_A)=F(1_A)(a)=a$.

For the other direction, start with $\eta$. Apply naturality to the arrow $u:A\to X$ and the input $1_A\in H_A(A)$. Then

$$
F(u)(\eta_A(1_A))=\eta_X(H_A(u)(1_A))=\eta_X(u).
$$

This recovers every component on every argument, so reconstruction and evaluation are inverse.
:::

Smallness keeps the collection of components in an ordinary set. The same two calculations give the explicit family classification in our example with arbitrary sets, without needing a set of all sets.

The bijection is itself natural in $F$. For $\theta:F\Rightarrow G$, evaluating $\theta\circ\eta$ gives $\theta_A(\eta_A(1_A))$. It also respects change of $A$. For $s:A\to B$ there is a transformation $H_B\Rightarrow H_A$ given by precomposition with $s$. Composing it with $\eta$ and evaluating at $1_B$ gives $\eta_B(s)=F(s)(\eta_A(1_A))$.

## Recover the representing object {#recover}

Take $F=H_B$. We have $\operatorname{Nat}(H_A,H_B)\cong\mathcal C(B,A)$. Notice the order. An arrow $b:B\to A$ gives the operation $u\mapsto u\circ b$ for every $u:A\to X$. Thus every natural transformation between these hom-functors comes from exactly one arrow in the reversed direction.

If the transformation is invertible, its inverse similarly comes from $a:A\to B$. Their composites act by precomposition with $ba$ and $ab$. Evaluating on $1_A$ and $1_B$ gives $ba=1_A$ and $ab=1_B$. Thus $H_A\cong H_B$ naturally implies $A\cong B$. Having equal numbers of maps for a handful of targets would be much weaker than having these compatible bijections.

Applying the lemma in $\mathcal C^{\mathrm{op}}$ gives the contravariant version. It uses $\mathcal C(-,A)$ and functors $\mathcal C^{\mathrm{op}}\to\mathbf{Set}$. The resulting assignment $A\mapsto\mathcal C(-,A)$ sends an arrow $A\to B$ to postcomposition. Its bijection on hom-sets is called **full faithfulness** of the Yoneda embedding.

## Exercises {#exercises}

:::: exercise Triples {#ex-6-1} ★
How many natural operations $X^3\to X$ are there on sets?
::: solution nocheck
Use $D=\{0,1,2\}$ and evaluate at $(0,1,2)$. Each possible value fixes one of the three projections. All three are natural and distinguishable on $D$.
:::
::::

:::: exercise Pairs to subsets {#ex-6-2} ★★
Classify natural transformations from $X\times X$ to the direct-image power set $\mathcal P(X)$.
::: solution
The value at $(0,1)$ can be any subset of $\{0,1\}$. Its image under the map picking $(x,y)$ gives one of $\varnothing,\{x\},\{y\},\{x,y\}$. All four respect direct image, including when $x=y$.
```check
same(2**2,4)
```
:::
::::

:::: exercise A representable functor preserves a product {#ex-6-3} ★★★
Given a product $P$ of $X,Y$ in $\mathcal C$ with projections $p,q$, prove the comparison $H_A(P)\to H_A(X)\times H_A(Y)$ is bijective.
::: solution nocheck
Send $u$ to $(pu,qu)$. Every pair $(f,g)$ comes from the arrow $\langle f,g\rangle$ by existence in the universal property. Any two arrows giving that pair must agree by uniqueness. This proves both directions without assuming elements in $P$.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $H_A$ do to $k:X\to Y$?
- [ ] Precompose by $k$
- [ ] Invert $k$
- [x] Postcompose by $k$
> $u:A\to X$ becomes $k\circ u:A\to Y$.

? Which value determines $\eta:H_A\Rightarrow F$?
- [ ] $1_{F(A)}$
- [x] $\eta_A(1_A)$
- [ ] Only the size of $F(A)$
> Apply naturality to each arrow out of $A$ and the identity input.

? Which hom-set classifies natural transformations $H_A\Rightarrow H_B$?
- [x] $\mathcal C(B,A)$
- [ ] $\mathcal C(A,B)$ in the original direction
- [ ] $\mathcal C(A,A)$ for every $B$
> A map $B\to A$ can be put before every test $A\to X$.
```
