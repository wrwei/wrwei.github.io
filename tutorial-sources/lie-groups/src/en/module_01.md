---
title: Matrix groups as manifolds
part: 1
minutes: 75
needs: Matrix multiplication, groups and regular values
lead: A rotation matrix contains nine real entries in three dimensions, yet three independent parameters suffice locally. Learn which matrix constraints define smooth groups and how to count the free directions.
goals:
  - Verify the smooth group operations for an embedded matrix subgroup
  - Differentiate the determinant and count dimensions of classical examples
  - Move tangent vectors using left and right multiplication
---

## Multiplication and smoothness {#group}

A **Lie group** is a smooth manifold with a group structure such that multiplication $(g,h)\mapsto gh$ and inversion $g\mapsto g^{-1}$ are smooth. Throughout the course matrices act on columns. In a product $AB$ the transformation $B$ acts first. The letter $I$ denotes the identity matrix of the relevant size.

Write $M_n(\mathbb R)$ for the vector space of real $n$ by $n$ matrices, identified with $\mathbb R^{n^2}$ by listing the entries. For $n\ge1$ the general linear group is

$$
GL(n,\mathbb R)=\{A:\det A\ne0\}.
$$

It is open by continuity of the determinant, so has dimension $n^2$. Multiplication has polynomial entries. The cofactor formula expresses the inverse entries as polynomials divided by the nonzero determinant, proving smoothness. Complex matrices will also be treated as real manifolds by taking real and imaginary parts, so $GL(n,\mathbb C)$ has real dimension $2n^2$.

We work with **matrix Lie groups** realised as embedded submanifolds that are subgroups of a general linear group. Multiplication and inversion then restrict to smooth maps because the ambient operations are smooth and their values stay in the [embedded submanifold](../smooth-manifolds/module_03_EN.html#regular). We verify embeddedness in the examples we need. No general closed subgroup theorem is needed.

## Determinant one {#special}

The special linear group $SL(n,\mathbb R)$ is the level set $\det A=1$. It is a group by multiplicativity of determinants. For a direction $H$, compute the first-order term of the determinant. In $\det(I+tH)$ the linear coefficient comes from choosing one column of $tH$ and all other columns of $I$. The contribution from column $j$ is $tH_{jj}$, hence

$$
\det(I+tH)=1+t\operatorname{tr}H+O(t^2).
$$

For invertible $A$, factor $A+tH=A(I+tA^{-1}H)$. Taking determinants gives the differential

$$
D\det_A(H)=\det(A)\operatorname{tr}(A^{-1}H).
$$

At every point with determinant one, taking $H=A/n$ gives one. Thus the differential is surjective there. The regular level set theorem yields $\dim SL(n,\mathbb R)=n^2-1$. At $I$ its tangent vectors are precisely the trace-zero matrices.

## Orthogonal groups {#orthogonal}

The orthogonal group $O(n)$ satisfies $A^\top A=I$. Products preserve this equality, and inversion agrees with transposition. To treat the constraint as a regular level set take the target of $F(A)=A^\top A$ to be the symmetric matrices. For $A\in O(n)$ we have

$$
DF_A(H)=A^\top H+H^\top A.
$$

Given symmetric $C$, choosing $H=AC/2$ gives $C$. Thus the number of independent constraints is $n(n+1)/2$ and the dimension is $n(n-1)/2$. At the identity the tangent condition is $H^\top=-H$. Orthogonal determinants are $\pm1$. Hence $SO(n)$, the determinant-one part, is an open subgroup of $O(n)$ since we can select it by $\det A>0$. It has the same dimension. For $n=3$ this is three.

The identity $A^\top A=I$ says that $A$ preserves dot products. The reverse implication follows by testing the dot products of the standard basis vectors. The subgroup $SO(n)$ additionally preserves orientation.

## Tangent vectors can travel {#translations}

For $g\in G$ define **left translation** $L_g(h)=gh$ and **right translation** $R_g(h)=hg$. Both are diffeomorphisms of $G$, with inverses given by $g^{-1}$ on the corresponding side. Differentiating curves through $I$ gives

$$
T_gG=g\,T_IG=(T_IG)g.
$$

This is equality of spaces. For one chosen $X\in T_IG$, the matrices $gX$ and $Xg$ may differ. A velocity $V$ at $g$ has identity coordinates $g^{-1}V$ by left translation and $Vg^{-1}$ by right translation.

::: compute Detect the tangent condition
Compare the determinant error for a trace-zero matrix and the identity. In two dimensions the expansion above has just one possible quadratic term.
```python
def determinant_along(H, t):
    (a, b), (c, d) = H
    return (1+t*a)*(1+t*d) - t*t*b*c

X = ((1, 2), (-1, -1))
I = ((1, 0), (0, 1))
for t in (0.2, 0.1, 0.05, 0.025):
    slopes = [(determinant_along(H, t)-1)/t for H in (X, I)]
    print(t, *(f"{s:.6f}" for s in slopes))
```
```output
0.2 0.200000 2.200000
0.1 0.100000 2.100000
0.05 0.050000 2.050000
0.025 0.025000 2.025000
```
The two slopes approach zero and two, respectively. Why does $I+tX$ leave the determinant-one group for $t\ne0$ with this particular choice of $X$?
:::

## Exercises {#exercises}

:::: exercise Count dimensions {#ex-1-1} ★
Compare the dimensions of $GL(4,\mathbb R),SL(4,\mathbb R)$ and $SO(4)$.
::: solution
There are sixteen real entries. Invertibility is open, determinant one imposes one independent equation, and orthogonality imposes ten. The positive sign within the orthogonal group is open. The answers are $16,15,6$.
```check
same(4**2-1,15)
same(4**2-binomial(5,2),6)
```
:::
::::

:::: exercise Two translations {#ex-1-2} ★★
In $SL(2,\mathbb R)$ take $g=\operatorname{diag}(2,1/2)$ and let $X$ have a single one in position $(1,2)$ and all other entries zero. Compare $gX$ and $Xg$.
::: solution
The trace of $X$ is zero, so it is tangent at $I$. Left multiplication scales the first row by two, and right multiplication scales the second column by $1/2$. Thus $gX=2X$ and $Xg=X/2$. Both are tangent at $g$.
```check
g=diag(2,Rational(1,2))
X=Matrix([[0,1],[0,0]])
same((g*X)[0,1],2)
same((X*g)[0,1],Rational(1,2))
```
:::
::::

:::: exercise A sign obstruction {#ex-1-3} ★★★
Can a continuous path in $GL(n,\mathbb R)$ join $I$ to a reflection in a hyperplane through zero?
::: solution nocheck
A reflection is the identity on the hyperplane and negates a perpendicular unit vector, so its determinant is $-1$. A continuous path from determinant one to determinant minus one must pass through determinant zero by the intermediate value theorem. This would leave the group.
:::
::::

## Check yourself {#quiz}

```quiz

? What is the tangent condition at $I$ in $SL(n,\mathbb R)$?
- [ ] $\det X=1$
- [x] $\operatorname{tr}X=0$
- [ ] $X^\top X=I$
> The differential of the determinant at the identity is trace.

? Which map returns a tangent vector $V$ at $g$ to the identity by left multiplication?
- [x] $g^{-1}V$
- [ ] $Vg$
- [ ] $gVg^{-1}$
> Left translation by $g^{-1}$ sends $g$ to $I$.

? Why does the positive determinant restriction preserve the dimension of $O(n)$?
- [ ] Every orthogonal matrix already has determinant one
- [ ] All determinant equations have rank zero
- [x] The positive part is open in $O(n)$
> An open subset inherits charts of the same dimension.
```
