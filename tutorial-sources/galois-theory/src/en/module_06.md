---
title: The Galois correspondence
part: 3
minutes: 95
needs: The tower law, automorphisms and homogeneous linear systems
lead: A subgroup tells us which symmetries to keep. Its fixed field tells us which numbers those symmetries cannot move. Prove that either piece of information recovers the other.
goals:
  - Construct the two inclusion-reversing maps
  - Prove the degree formula for a fixed field
  - Relate normal intermediate extensions to normal subgroups
---

## What remains fixed? {#fixed}

Throughout this lesson $L/F$ is a **finite Galois extension** of subfields of $\mathbb C$, and $G=\operatorname{Gal}(L/F)$. For an intermediate field $K$ and a subgroup $H\le G$ define

$$
\begin{aligned}
G_K&=\{\sigma\in G:\forall x\in K,\ \sigma(x)=x\},\\
L^H&=\{x\in L:\forall\sigma\in H,\ \sigma(x)=x\}.
\end{aligned}
$$

The group $G_K$ fixes $K$ **pointwise**. It contains the identity and is closed under composition and inverses, since the inverse of a map fixing $x$ fixes $x$ too. The **fixed field** $L^H$ contains $F$. Sums, differences, products and inverses of nonzero fixed elements remain fixed by the homomorphism laws. Thus it is an intermediate field.

A larger $K$ puts more restrictions on automorphisms, so $K_1\subseteq K_2$ implies $G_{K_2}\subseteq G_{K_1}$. Similarly $H_1\le H_2$ implies $L^{H_2}\subseteq L^{H_1}$. Directly from the definitions,

$$
K\subseteq L^{G_K},\qquad H\subseteq G_{L^H}.
$$

The hard question is whether these inclusions can be strict. We will settle it by counting dimensions.

## The fixed-field degree theorem {#degree}

::: theorem Fixed-field degree
For $H\le G$ and $E=L^H$, we have $[L:E]=|H|$.
:::

::: proof
Set $r=|H|$. Each member of $H$ is an $E$-embedding of $L$. By Module 4 there are exactly $[L:E]$ such embeddings into $\mathbb C$. This proves $r\le[L:E]$.

For the other direction suppose there are $r+1$ elements $x_1,\ldots,x_{r+1}$ of $L$ independent over $E$. Form one equation for each $\sigma\in H$, using unknown coefficients $c_j$ in the larger field $L$.

$$
\sum_{j=1}^{r+1}\sigma(x_j)c_j=0.
$$

With $r$ homogeneous equations and $r+1$ unknowns over a field, row reduction leaves at least one free variable. Among all nonzero solutions choose one with the fewest nonzero entries. Divide the whole solution by one such entry so that $c_k=1$ at some index $k$.

Take any $\tau\in H$ and apply it to every equation. The rows are now labelled by $\tau\sigma$, which runs through the same group as $\sigma$ varies. Thus $(\tau(c_j))_j$ is another solution of the original system. It has the same zero entries, and entry $k$ is still one. Their difference is a solution with fewer nonzero entries and must therefore be zero.

Consequently $\tau(c_j)=c_j$ for every $\tau\in H$ and every $j$. All coefficients lie in $E$. The row for the identity says $\sum_j x_j c_j=0$ with $c_k=1$, contradicting independence over $E$. Hence $[L:E]\le r$, completing the proof.
:::

Why minimise the number of nonzero entries? An arbitrary solution may have coefficients moved by $H$. Normalising fixes one coordinate, and subtraction eliminates that coordinate without introducing a new nonzero entry. Minimality forces the entire vector to be fixed.

## Recover the field and the subgroup {#correspondence}

::: theorem Finite Galois correspondence
For the finite Galois extension $L/F$, the maps $K\mapsto G_K$ and $H\mapsto L^H$ are mutually inverse, inclusion-reversing bijections. For corresponding $K,H$,

$$
\begin{aligned}
[L:K]&=|H|,\\
[K:F]&=[G:H]=\frac{|G|}{|H|}.
\end{aligned}
$$
:::

::: proof
For an intermediate field $K$, the extension $L/K$ remains normal by Module 4, and separability holds. Hence $|G_K|=[L:K]$. The fixed-field theorem gives $[L:L^{G_K}]=|G_K|$. Since $K\subseteq L^{G_K}$, the tower law now forces $[L^{G_K}:K]=1$, so $K=L^{G_K}$.

Conversely, for $E=L^H$ we have $H\subseteq G_E$ and $|G_E|=[L:E]=|H|$. These finite groups therefore coincide. Inclusion reversal was proved earlier. The second degree formula follows by dividing $[L:F]=|G|$ by $[L:K]=|H|$.
:::

::: example The field fixed by changing both signs together
In Module 5 take $H=\{1,st\}$. A rational combination $a+bu+cv+duv$ is fixed when $b=c=0$, since $st$ changes the signs of $u,v$ but preserves $uv$. Thus the fixed field is $\mathbb Q(\sqrt6)$. It has degree two over $\mathbb Q$, matching the subgroup index $4/2$.
```check
same([i for i,v in enumerate([1,-1,-1,1]) if v==1],[0,3])
same(4//2,2)
```
:::

## When does a quotient group appear? {#normal}

For $H=G_K$ and $\sigma\in G$, conjugation gives

$$
\sigma H\sigma^{-1}=G_{\sigma(K)}.
$$

Indeed $\tau$ fixes each $x\in K$ exactly when $\sigma\tau\sigma^{-1}$ fixes each $\sigma(x)$. By the bijection, $H$ is a normal subgroup precisely when $\sigma(K)=K$ for all $\sigma\in G$. Every $F$-embedding of $K$ extends to one of $L$, necessarily in $G$. Thus the last condition is exactly normality of $K/F$ by Module 4.

In that case restriction gives a homomorphism $G\to\operatorname{Gal}(K/F)$, onto by the same extension argument. Its kernel is $H$. The homomorphism theorem gives $\operatorname{Gal}(K/F)\cong G/H$. If $H$ is not normal, some automorphism moves $K$ to another field. Restriction of all of $G$ to automorphisms of $K$ would then be undefined.

::: compute Recover all fixed bases in degree four
```python
from itertools import combinations

group = [(1, 1), (-1, 1), (1, -1), (-1, -1)]
names = ["1", "u", "v", "uv"]
for size in range(1, 5):
    for H in combinations(group, size):
        if (1, 1) not in H:
            continue
        if any((a*c, b*d) not in H
               for a, b in H for c, d in H):
            continue
        fixed = [name for j, name in enumerate(names)
                 if all((1, a, b, a*b)[j] == 1 for a, b in H)]
        print(size, 4//size, fixed)
```
```output
1 4 ['1', 'u', 'v', 'uv']
2 2 ['1', 'v']
2 2 ['1', 'u']
2 2 ['1', 'uv']
4 1 ['1']
```
Every element here is its own inverse, so the identity and closure tests suffice. Compare the second column, the predicted degree over the base, with the number of fixed basis elements. For a general action a fixed vector can be a combination of moved basis vectors. Here every map is diagonal in the same basis.
:::

## Exercises {#exercises}

:::: exercise Degree versus index {#ex-6-1} ★
A finite Galois extension has degree 12. A subgroup has order three. Find both degrees for its fixed field $K$.
::: solution
The subgroup order is $[L:K]=3$. The degree over the original base is $[K:F]=12/3=4$.
```check
same(12//3,4)
```
:::
::::

:::: exercise Find the remaining quadratic fields {#ex-6-2} ★★
Use the correspondence to prove that the three quadratic fields in Module 2 exhaust the proper intermediate fields of $\mathbb Q(\sqrt2,\sqrt3)/\mathbb Q$.
::: solution nocheck
The only nontrivial proper subgroups have order two by Lagrange’s theorem. Each is generated by one of $s,t,st$. Their fixed fields are respectively $\mathbb Q(v),\mathbb Q(u),\mathbb Q(uv)$ by the sign table. The correspondence rules out any additional intermediate field.
:::
::::

:::: exercise Intersect fixed fields {#ex-6-3} ★★★
For subgroups $H,J\le G$, prove $L^H\cap L^J=L^{\langle H,J\rangle}$, where the subgroup on the right is generated by both.
::: solution nocheck
A point fixed by the generated subgroup is fixed by both smaller subgroups. Conversely if $x$ is fixed by both, every product of their elements and inverses fixes $x$. Such products form the generated subgroup, proving the other inclusion.
:::
::::

## Check yourself {#quiz}

```quiz

? What is the fixed field of the identity subgroup?
- [ ] Always $F$
- [x] $L$
- [ ] The empty set
> The identity fixes every element of the top field.

? Why normalise a coefficient to one in the fixed-field proof?
- [ ] To make the matrix square
- [ ] To force the remaining entries to be rational
- [x] To ensure that subtraction eliminates at least that entry
> Every automorphism fixes one and preserves all zero entries.

? Which condition corresponds to $K/F$ being normal?
- [x] $G_K$ is normal in $G$
- [ ] $G_K$ has prime order
- [ ] $L/K$ is normal, with no other condition
> Conjugating $G_K$ corresponds to moving $K$ by the same automorphism.
```
