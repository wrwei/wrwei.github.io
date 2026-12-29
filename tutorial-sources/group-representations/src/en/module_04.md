---
title: Characters and orthogonality
part: 2
minutes: 95
needs: Trace, conjugation, equivariant maps and Schur’s lemma
lead: Keep just the trace of every action matrix. It seems far too little data to reconstruct a representation. An average on a space of linear maps reveals exactly which irreducible pieces occur and how often.
goals:
  - Read fixed-point counts as permutation characters
  - Derive the character inner product from an averaging projection
  - Detect irreducibility and equivalence from character values
---

## Traces that ignore the basis {#trace}

The **character** of $V$ is $\chi_V(g)=\operatorname{tr}\rho_V(g)$. The trace is the sum of the diagonal entries. Since $\operatorname{tr}(AB)=\operatorname{tr}(BA)$ by summing the entries $a_{ij}b_{ji}$, conjugation does not change the trace. In particular isomorphic representations have equal characters and

$$
\chi_V(hgh^{-1})=\chi_V(g),\qquad
\chi_V(e)=\dim V,\qquad
\chi_V(g^{-1})=\overline{\chi_V(g)}.
$$

The first identity makes the character a **class function**, a function constant on each conjugacy class. The last follows from a [unitary choice of basis](module_02_EN.html#unitary), where inverses are conjugate transposes. Traces of block diagonal matrices add, so $\chi_{V\oplus W}=\chi_V+\chi_W$.

For a permutation matrix the diagonal entry at $x$ is 1 precisely if $gx=x$. The character counts **fixed points**. On three corners the identity fixes three, each reflection one, and each nontrivial rotation zero. Subtracting the constant line leaves values $2,0,-1$ for the standard representation.

## An average that counts fixed vectors {#average}

For any representation $U$ set $P_U=|G|^{-1}\sum_{g\in G}\rho_U(g)$. Multiplication on the left by $\rho_U(h)$ only reorders the sum, so every vector in the image is fixed. Every fixed vector is unchanged by the average. Thus $P_U$ is a projection onto $U^G$. In a basis for the image followed by one for the kernel its matrix is $\operatorname{diag}(I,0)$, giving

$$
\dim U^G=\operatorname{tr}P_U=\frac1{|G|}\sum_g\chi_U(g).
$$

For a permutation representation this recovers [the orbit counting formula](../abstract-algebra/module_05_EN.html#burnside) by Module 2's exercise on fixed vectors.

## Apply the average to maps {#orthogonality}

Use the Hermitian inner product on functions $f,h:G\to\mathbb C$, linear in its first argument,

$$
\langle f,h\rangle=\frac1{|G|}\sum_{g\in G}f(g)\overline{h(g)}.
$$

::: theorem Character inner product formula
For finite-dimensional complex representations of a finite group,

$$
\langle\chi_W,\chi_V\rangle=\dim\operatorname{Hom}_G(V,W).
$$
:::
::: proof
Take $U=\operatorname{Hom}_{\mathbb C}(V,W)$, all linear maps. Give it the action

$$
g\cdot T=\rho_W(g)T\rho_V(g)^{-1}.
$$

Applying $h$ first and $g$ second gives the rule for $gh$ since the inverse factors occur in reverse order. Fixedness is exactly the intertwining equation. We need the trace of $T\mapsto ATB$ on rectangular matrices with $A=\rho_W(g)$ and $B=\rho_V(g)^{-1}$.

Use the matrix units $E_{ij}$ with a single 1. The coefficient of $E_{ij}$ in $AE_{ij}B$ is its $(i,j)$ entry $A_{ii}B_{jj}$. Sum over $i,j$ to obtain $\operatorname{tr}A\operatorname{tr}B$. Thus $\chi_U(g)=\chi_W(g)\overline{\chi_V(g)}$. The average above now gives exactly the claimed dimension.
:::

By [Schur's lemma](module_03_EN.html#schur), characters of pairwise nonisomorphic irreducibles are orthonormal. The multiplicity of an irreducible $U_i$ in $W$ is $\langle\chi_W,\chi_{U_i}\rangle$. Equal characters therefore imply isomorphic representations by Maschke's theorem. For any representation, the squared norm of its character is the sum of the squared multiplicities. In particular it is one precisely for an irreducible representation.

::: compute Why conjugate the second factor?
The cyclic group of order four has characters $\chi_j(a^k)=i^{jk}$ for $0\le j<4$. Compute the full Gram matrix, then repeat the first nontrivial row without conjugation.
```python
roots = [1, 1j, -1, -1j]
rows = [[roots[j*k % 4] for k in range(4)] for j in range(4)]

def pair(a, b, conjugate=True):
    total = sum(x*(y.conjugate() if conjugate else y)
                for x,y in zip(a,b))
    assert total.imag == 0 and total.real % 4 == 0
    return int(total.real / 4)

for row in rows:
    print([pair(row, other) for other in rows])
print([pair(rows[1], other, False) for other in rows])
```
```output
[1, 0, 0, 0]
[0, 1, 0, 0]
[0, 0, 1, 0]
[0, 0, 0, 1]
[0, 0, 0, 1]
```
The uncorrected pairing matches $\chi_1$ to its conjugate $\chi_3$ and gives zero on $\chi_1$ paired with itself. Such a pairing cannot be a positive definite inner product.
:::

## Exercises {#exercises}

:::: exercise Norm of a triangle character {#ex-4-1} ★
Compute the squared norm of the three-corner permutation character and the multiplicity of the trivial representation.
::: solution
The group consists of the identity, three reflections and two nontrivial rotations. The squared norm is $(9+3+0)/6=2$. The inner product with the constant character is $(3+3+0)/6=1$. Hence one further irreducible occurs once.
```check
same(Rational(3**2+3*1**2,6),2)
same(Rational(3+3*1,6),1)
```
:::
::::

:::: exercise A trace on matrices {#ex-4-2} ★★
Let $A=\operatorname{diag}(1,-2)$ and $B=\operatorname{diag}(3,4,5)$. Find the trace of $T\mapsto ATB$ on two-by-three matrices in two ways.
::: solution
The matrix units have eigenvalues $3,4,5,-6,-8,-10$, summing to $-12$. Alternatively multiply the two traces $(1-2)(3+4+5)=-12$.
```check
same(sum(i*j for i in [1,-2] for j in [3,4,5]),-12)
same(trace(diag(1,-2))*trace(diag(3,4,5)),-12)
```
:::
::::

:::: exercise Detect the kernel from traces {#ex-4-3} ★★★
Prove that $g$ acts trivially on $V$ if and only if $\chi_V(g)=\dim V$.
::: solution nocheck
The identity action has the stated trace. Conversely use a unitary basis. Each column is a unit vector, so each diagonal entry has real part at most one. Equality of the trace with the dimension forces all real parts to be one. An entry of absolute value at most one with this real part is 1. The remaining entries in each unit column must vanish.
:::
::::

## Check yourself {#quiz}

```quiz

? What does a permutation character count at $g$?
- [ ] The order of $g$
- [ ] The number of cycles of every length combined
- [x] The number of points fixed by $g$
> Only fixed points contribute to the diagonal.

? What is the average of a representation's character?
- [x] The dimension of its fixed subspace
- [ ] Always its full dimension
- [ ] Always zero
> Averaging the action projects onto the fixed vectors.

? A character has squared norm four. Which option could describe its full decomposition?
- [ ] Just one irreducible appearing once
- [x] Just one irreducible appearing twice
- [ ] One copy each of exactly two nonisomorphic irreducibles
> The squared multiplicities must sum to four.
```
