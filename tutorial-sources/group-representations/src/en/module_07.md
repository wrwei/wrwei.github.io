---
title: Tensor products and squares
part: 3
minutes: 95
needs: Direct sums, traces, products of matrices and character tables
lead: Pair two measurements and let a symmetry move both. The resulting space records products of coordinates. Separate its symmetric and alternating parts and recover their characters without constructing a large matrix.
goals:
  - Construct the tensor product action and multiply characters
  - Derive the formulas for symmetric and exterior squares
  - Decompose the tensor square of the triangle's standard representation
---

## Two inputs that vary linearly {#tensor}

Choose bases $e_i$ of $V$ and $f_j$ of $W$. Construct a vector space $V\otimes W$ with basis symbols $e_i\otimes f_j$, one per ordered pair. For $v=\sum v_i e_i$ and $w=\sum w_j f_j$, define

$$
v\otimes w=\sum_{i,j}v_iw_j(e_i\otimes f_j).
$$

This is linear in each input separately. Any bilinear map $B:V\times W\to Z$ gives a unique linear map from $V\otimes W$ to $Z$ sending $v\otimes w$ to $B(v,w)$. Define it on basis symbols by $B(e_i,f_j)$ and expand. This property also explains why a different choice of bases gives an isomorphic construction. Apply the property to the two bilinear maps into the two constructions to obtain linear maps in both directions. Their composites fix each $v\otimes w$, hence a spanning set.

The dimension of this **tensor product** is $\dim V\dim W$. For representations of the same group, let $g$ act by

$$
g(v\otimes w)=(gv)\otimes(gw).
$$

The right side is bilinear in $v,w$, so the rule defines a linear map on the tensor product. The identity and product laws hold on the spanning tensors, thus everywhere. If $A,B$ are the two action matrices, the coefficient at $e_i\otimes f_j$ in its own image is $A_{ii}B_{jj}$. Summing yields

$$
\chi_{V\otimes W}(g)=\chi_V(g)\chi_W(g).
$$

For example, tensoring an $S_n$ representation with the sign representation multiplies the action matrix of each odd permutation by $-1$ and leaves that of each even permutation unchanged. This operation preserves irreducibility because multiplication by nonzero scalars does not change which subspaces are invariant.

## Exchange the positions {#squares}

On $V\otimes V$ the swap $\tau(v\otimes w)=w\otimes v$ satisfies $\tau^2=I$ and commutes with the group. The operators $P_\pm=(I\pm\tau)/2$ are complementary projections. Their images are the eigenspaces for $+1$ and $-1$, called here the **symmetric square** $\operatorname{Sym}^2V$ and the **exterior square** $\bigwedge^2 V$.

For $i<j$ the vectors $e_i\otimes e_j\pm e_j\otimes e_i$ belong to the corresponding spaces. Include all $e_i\otimes e_i$ in the positive space. These lists form bases since each pair of off-diagonal coordinates splits into its sum and difference, while the diagonal is fixed. For $d=\dim V$ the dimensions are $d(d+1)/2$ and $d(d-1)/2$ respectively.

::: theorem Square characters
With $\chi=\chi_V$, the symmetric and exterior characters are given respectively by

$$
\frac{\chi(g)^2+\chi(g^2)}{2},\qquad
\frac{\chi(g)^2-\chi(g^2)}{2}.
$$
:::
::: proof
Write $A=\rho_V(g)$. The trace of $(A\otimes A)P_\pm$ on the full tensor product equals the trace of $A\otimes A$ on the chosen part, since the other part is killed. For the identity term use $\operatorname{tr}(A\otimes A)=(\operatorname{tr}A)^2$. For the swap term start with $e_i\otimes e_j$. After swapping and applying $A$ twice in parallel, the coefficient back at $e_i\otimes e_j$ is $A_{ij}A_{ji}$. Hence

$$
\operatorname{tr}((A\otimes A)\tau)=\sum_{i,j} A_{ij}A_{ji}
=\operatorname{tr}(A^2)=\chi(g^2).
$$

Combining the two terms proves both formulas.
:::

## A four-dimensional product for the triangle {#example}

For the [triangle table](module_06_EN.html#table), $\chi_U=(2,0,-1)$. Squaring a reflection gives the identity, and squaring a three-cycle gives another three-cycle. Thus

$$
(\chi_U(g)^2)_g=(4,0,1),\qquad
(\chi_U(g^2))_g=(2,2,-1)
$$

in class order. Half their sum is $(3,1,0)$, the permutation character. Half their difference is $(1,-1,1)$, the sign character. Therefore

$$
\operatorname{Sym}^2U\simeq\mathbf1\oplus U,\qquad
\bigwedge^2 U\simeq\varepsilon,\qquad
U\otimes U\simeq\mathbf1\oplus\varepsilon\oplus U.
$$

::: compute Build both subspaces as matrices
In the basis $e_0-e_2,e_1-e_2$ of the triangle standard representation, the code lists the matrices for the identity, reflection and rotation, in that order. For columns $(a,c)$ and $(b,d)$, track the new coefficients of the two diagonal tensors and the symmetric off-diagonal tensor.
```python
actions = [[[1,0],[0,1]], [[1,0],[-1,-1]], [[-1,-1],[1,0]]]
for A in actions:
    (a,b),(c,d) = A
    sym = [[a*a, 2*a*b, b*b],
           [a*c, a*d+b*c, b*d],
           [c*c, 2*c*d, d*d]]
    ext = a*d-b*c
    chi = a+d
    chi_square = a*a+2*b*c+d*d
    tr = sum(sym[i][i] for i in range(3))
    assert 2*tr == chi**2 + chi_square
    assert 2*ext == chi**2 - chi_square
    print(chi, tr, ext)
```
```output
2 3 1
0 1 -1
-1 0 1
```
The symmetric basis is ordered as the first diagonal, the sum of off-diagonal terms, then the second diagonal. Why do factors of two appear in the middle column?
:::

## Exercises {#exercises}

:::: exercise A sign twist {#ex-7-1} ★
Is $\varepsilon\otimes U$ isomorphic to $U$ for the triangle group?
::: solution
The character product is $(1,-1,1)(2,0,-1)=(2,0,-1)$ componentwise. These are equal characters of complex representations of a finite group, so the representations are isomorphic.
```check
same([a*b for a,b in zip([1,-1,1],[2,0,-1])],[2,0,-1])
```
:::
::::

:::: exercise An involution in dimension three {#ex-7-2} ★★
A three-dimensional representation has $\chi(g)=-1$ for an element $g$ of order two. Find both square characters at $g$ and the dimensions of both spaces.
::: solution
Since $g^2=e$, the two inputs are $1$ and $3$. The symmetric character is 2 and the exterior character is $-1$. At the identity the inputs are $9,3$, giving dimensions 6 and 3.
```check
same([(a+3)//2 for a in [1,9]],[2,6])
same([(a-3)//2 for a in [1,9]],[-1,3])
```
:::
::::

:::: exercise The determinant on a line {#ex-7-3} ★★★
Prove that the action on $\bigwedge^2V$ for a two-dimensional $V$ is multiplication by $\det\rho_V(g)$.
::: solution
Put $Ae_1=ae_1+ce_2$ and $Ae_2=be_1+de_2$. Expand $(Ae_1)\otimes(Ae_2)-(Ae_2)\otimes(Ae_1)$. The two diagonal coefficients cancel, and the remaining vector equals $(ad-bc)(e_1\otimes e_2-e_2\otimes e_1)$. This last alternating tensor spans the line.
```check
d=Symbol('d')
A=Matrix([[a,b],[c,d]])
u=Matrix([0,1,-1,0])
same(kronecker_product(A,A)*u,(a*d-b*c)*u)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which operation on characters corresponds to tensor product?
- [ ] Addition
- [x] Pointwise multiplication
- [ ] Composition
> The diagonal coefficients in a tensor basis multiply.

? What is the dimension of the exterior square of a four-dimensional space?
- [x] $6$
- [ ] $10$
- [ ] $16$
> There is one basis vector per pair of distinct indices with the smaller index first.

? Which trace is $\chi(g^2)$?
- [ ] $\operatorname{tr}(A\otimes A)$ for $A=\rho(g)$
- [ ] $\operatorname{tr}(2A)$ for $A=\rho(g)$
- [x] $\operatorname{tr}(A^2)$ for $A=\rho(g)$
> The representation sends $g^2$ to the matrix square.
```
