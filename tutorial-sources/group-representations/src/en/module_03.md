---
title: Intertwiners and Schur’s lemma
part: 1
minutes: 85
needs: Kernels, eigenvalues over the complex numbers and invariant complements
lead: A matrix treats all corners equally if it commutes with every permutation of them. Work out its possible entries and discover how the number of free parameters depends on the multiplicities of the irreducible summands.
goals:
  - Recognise an intertwiner by a linear system
  - Prove both parts of Schur’s lemma
  - Compute multiplicities using spaces of equivariant maps
---

## Move first or apply the map first? {#maps}

For representations $(V,\rho)$ and $(W,\sigma)$ of the same group, an **intertwiner** or **equivariant linear map** is a linear $T:V\to W$ such that

$$
T\rho(g)=\sigma(g)T\quad\text{for all }g\in G.
$$

These maps form a vector space $\operatorname{Hom}_G(V,W)$ because the equations are linear in $T$. It suffices to test a generating set. The relation for a product follows by applying the two relations in succession, and multiplying the equation by inverse matrices gives the relation for an inverse. For $V=W$ with the same action write $\operatorname{End}_G(V)$.

For the permutation action on $n\ge2$ letters by $S_n$, write $T=(t_{ij})$. Commuting with all permutation matrices amounts to $t_{gi,gj}=t_{ij}$ by simultaneous relabelling of rows and columns. Every diagonal position can be carried to every other. The same holds for the ordered pairs of distinct indices because a bijection of two marked letters extends to a permutation. Thus all diagonal entries agree and all off-diagonal entries agree. Conversely both conditions together suffice.

With $J$ the all-ones matrix, this says

$$
T=aI+bJ.
$$

On the constants $J$ acts by $n$, and on the sum-zero space it acts by zero. Thus $T$ scales the two irreducible pieces of [Module 2](module_02_EN.html#standard) by $a+nb$ and $a$, respectively.

## What irreducibility forces {#schur}

::: theorem Schur’s lemma
Let $V,W$ be irreducible complex representations. Any nonzero intertwiner $V\to W$ is an isomorphism. Every intertwiner $V\to V$ is a scalar multiple of the identity.
:::
::: proof
For $v\in\ker T$ we have $T(gv)=gT(v)=0$, so the kernel is invariant. For $w=T(v)$ we have $gw=T(gv)$, so the image is invariant. If $T\ne0$ the kernel cannot be all of $V$ and the image cannot be zero. Irreducibility forces injectivity and surjectivity. The inverse intertwines by rearranging the defining equation.

For an equivariant endomorphism $T$ of the nonzero finite-dimensional complex space $V$, the characteristic polynomial has a complex root $\lambda$. The intertwiner $T-\lambda I$ has a nonzero kernel. By the first part it must vanish, so $T=\lambda I$.
:::

When $V$ and $W$ are isomorphic irreducibles, fix one isomorphism $F:V\to W$. Any intertwiner $T$ has $F^{-1}T$ scalar, so $\operatorname{Hom}_G(V,W)$ has dimension one. For nonisomorphic irreducibles that dimension is zero.

Every irreducible complex representation of a finite abelian group is one-dimensional. Each action matrix commutes with every other one, hence is an intertwiner and therefore scalar. Every line is then invariant, forcing dimension one.

## Count independent maps between blocks {#multiplicity}

Suppose $V$ is a direct sum of $m_i$ copies of pairwise nonisomorphic irreducibles $U_i$, and $W$ has $n_i$ copies of these same types, allowing multiplicity zero. In adapted bases an intertwiner consists of blocks, one from each source copy to each target copy. Because the actions are block diagonal, the equation for each block is independent. Schur's lemma gives

$$
\dim\operatorname{Hom}_G(V,W)=\sum_i m_i n_i,\qquad
\dim\operatorname{End}_G(V)=\sum_i m_i^2.
$$

In particular $\dim\operatorname{Hom}_G(U_i,V)=m_i$. This intrinsic number proves uniqueness of multiplicities. The particular copies can vary. For example two identical one-dimensional trivial summands give a plane on which every line is invariant, and any two distinct lines form another decomposition.

::: compute Count simultaneous relabellings
An equivariant endomorphism of a permutation representation has one free entry per orbit on ordered pairs. Compare the rotations of the triangle with its full symmetry group.
```python
from itertools import permutations, product

rotations = [tuple((i+d)%3 for i in range(3)) for d in range(3)]
for G in (rotations, list(permutations(range(3)))):
    pairs = set(product(range(3), repeat=2))
    orbits = []
    while pairs:
        i, j = min(pairs)
        orbit = {(g[i], g[j]) for g in G}
        orbits.append(sorted(orbit))
        pairs -= orbit
    print(len(G), len(orbits), orbits)
```
```output
3 3 [[(0, 0), (1, 1), (2, 2)], [(0, 1), (1, 2), (2, 0)], [(0, 2), (1, 0), (2, 1)]]
6 2 [[(0, 0), (1, 1), (2, 2)], [(0, 1), (0, 2), (1, 0), (1, 2), (2, 0), (2, 1)]]
```
Only rotations preserve the two orientations of an ordered pair of different corners separately. The reflection joins these two orbits, reducing the number of free parameters.
:::

## Exercises {#exercises}

:::: exercise Two scalar actions {#ex-3-1} ★
For $n=3$ choose $a,b$ so that $aI+bJ$ acts as $5$ on the constants and $-1$ on the sum-zero space.
::: solution
We need $a=-1$ and $a+3b=5$, giving $b=2$. The matrix has diagonal entries 1 and off-diagonal entries 2. Its row sums are 5.
```check
T=-eye(3)+2*ones(3)
same(T*ones(3,1),5*ones(3,1))
same(T*Matrix([1,0,-1]),Matrix([-1,0,1]))
```
:::
::::

:::: exercise Count maps {#ex-3-2} ★★
Let $U,Z$ be nonisomorphic irreducibles. For $V=U^{\oplus 2}\oplus Z$ and $W=U\oplus Z^{\oplus 3}$ compute the dimensions of $\operatorname{Hom}_G(V,W)$ and $\operatorname{End}_G(V)$.
::: solution
There are two source copies mapping into one target copy of type $U$ and one mapping into three of type $Z$. This gives $2\cdot1+1\cdot3=5$. The endomorphism count is $2^2+1^2=5$, equal here for a different reason.
```check
same(Matrix([2,1]).dot(Matrix([1,3])),5)
same(Matrix([2,1]).dot(Matrix([2,1])),5)
```
:::
::::

:::: exercise Why the field matters {#ex-3-3} ★★★
Over the real numbers let the generator of a cyclic group of order four act by a quarter-turn of the plane. Show the representation is irreducible but has a nonscalar commuting endomorphism.
::: solution nocheck
A nonzero proper real subspace would be a line. The quarter-turn takes every line through zero to its perpendicular, so no such line is invariant. The quarter-turn itself commutes with all its powers and is nonscalar. Its eigenvalues $i,-i$ appear only after extending scalars to $\mathbb C$, which locates the field dependency in Schur's argument.
:::
::::

## Check yourself {#quiz}

```quiz

? Which property of an intertwiner is decisive in the first part of Schur's lemma?
- [ ] Its matrix is square in all cases
- [x] Its kernel and image are invariant
- [ ] It has determinant one
> The kernel and image must each be zero or the corresponding whole irreducible space.

? What is the dimension of $\operatorname{End}_G(U\oplus U)$ for irreducible complex $U$?
- [ ] $1$
- [ ] $2$
- [x] $4$
> Each of the four blocks has an independent scalar.

? When is a nonzero complex representation of a finite group irreducible?
- [x] Exactly when its equivariant endomorphism space has dimension one
- [ ] Whenever it is faithful
- [ ] Only if the group is abelian
> In a direct sum of irreducibles, a sum of squared multiplicities equal to one forces a single copy.
```
