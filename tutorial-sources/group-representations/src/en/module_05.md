---
title: The regular representation and completeness
part: 2
minutes: 95
needs: Irreducible representations, conjugacy classes and character inner products
lead: A list of irreducible representations may look convincing but still miss a type. Use the group acting on itself to obtain two independent stopping tests, one by dimension and the other by conjugacy classes.
goals:
  - Prove that every irreducible occurs in the regular representation
  - Derive the sum of squared dimensions
  - Prove that irreducible characters span the class functions
---

## Let the group move itself {#regular}

Take a complex vector space with basis $e_x$ indexed by $x\in G$. The **left regular representation** $\lambda$ acts by left multiplication, $\lambda(g)e_x=e_{gx}$. This is a permutation representation on $|G|$ points. For $g\ne e$, no point is fixed because $gx=x$ implies $g=e$ by cancellation. Thus

$$
\chi_{\rm reg}(e)=|G|,\qquad \chi_{\rm reg}(g)=0\quad(g\ne e).
$$

For **any** irreducible representation $U$ of dimension $d$, [character orthogonality](module_04_EN.html#orthogonality) gives

$$
\langle\chi_{\rm reg},\chi_U\rangle
=\frac{|G|\overline{\chi_U(e)}}{|G|}=d.
$$

This multiplicity is positive. Since the regular representation has a finite decomposition, it contains all irreducible types and there can be only finitely many of them. Choose one representative $U_i$ of each type and put $d_i=\dim U_i$. Counting dimensions yields

$$
\lambda\simeq\bigoplus_i U_i^{\oplus d_i},\qquad
\sum_i d_i^2=|G|.
$$

For the triangle, the trivial and sign representations and the two-dimensional standard representation are irreducible and pairwise nonisomorphic. Their dimensions contribute $1+1+4=6$, accounting for the whole group order.

## No class function left over {#basis}

The space of class functions has one basis vector for each conjugacy class, its indicator function. The irreducible characters are orthonormal, hence linearly independent. This already gives an upper bound on the number of irreducible types. To prove equality, consider a function orthogonal to all of them.

::: theorem Completeness of the irreducible characters
The irreducible complex characters of a finite group form an orthonormal basis of its class functions. In particular the number of irreducible types equals the number of conjugacy classes.
:::
::: proof
Suppose $f$ is a class function with $\langle f,\chi_{U_i}\rangle=0$ for every $i$. For each representation $(V,\rho)$ define the operator

$$
A_V=\sum_{g\in G} f(g)\rho(g^{-1}).
$$

Conjugating by $\rho(h)$ replaces $g$ by $hgh^{-1}$ in the action matrices. The coefficient $f(g)$ is unchanged under that replacement, so $A_V$ commutes with every action matrix. On an irreducible $U_i$, Schur's lemma makes $A_{U_i}$ scalar. Its trace is

$$
\sum_g f(g)\chi_{U_i}(g^{-1})
=|G|\langle f,\chi_{U_i}\rangle=0.
$$

A scalar matrix with trace zero in positive dimension over $\mathbb C$ is zero. In the regular representation choose a decomposition into irreducible summands. The operator preserves each summand and vanishes there by the preceding argument, so it vanishes everywhere.

Apply it to $e_e$. We get $\sum_g f(g)e_{g^{-1}}=0$. These are distinct basis vectors, so each $f(g)=0$. The orthogonal complement is zero, as required.
:::

## Which functions come from a representation? {#positive}

Every class function expands uniquely as $f=\sum_i\langle f,\chi_{U_i}\rangle\chi_{U_i}$. It is the character of a representation exactly when these coefficients are nonnegative integers. Necessity follows from multiplicity. For sufficiency form the corresponding direct sum, allowing the zero representation if all coefficients vanish.

For the group $\{e,s\}$ of order two, write a class function as the row $(f(e),f(s))$. The trivial and sign rows are $(1,1),(1,-1)$. The row $(1,0)$ expands with coefficients $1/2,1/2$. Its value at the identity is a positive integer but it cannot be a character.

::: compute Recover every coefficient from one column
For the group of order two build the operator in the proof on the regular representation. The first column should contain the input function. Inspect its eigenvalues on the constant and alternating lines.
```python
from fractions import Fraction

for a,b in [(1,1), (1,-1), (1,0), (3,1), (1,3)]:
    A = [[a,b], [b,a]]
    column = [row[0] for row in A]
    eig = (a+b, a-b)
    coeffs = [Fraction(v,2) for v in eig]
    valid = all(c >= 0 and c.denominator == 1 for c in coeffs)
    print(column, eig, [str(c) for c in coeffs], valid)
```
```output
[1, 1] (2, 0) ['1', '0'] True
[1, -1] (0, 2) ['0', '1'] True
[1, 0] (1, 1) ['1/2', '1/2'] False
[3, 1] (4, 2) ['2', '1'] True
[1, 3] (4, -2) ['2', '-1'] False
```
The final row gives integral coefficients, one negative. Check why it cannot describe a direct sum even though the identity value is positive.
:::

## Exercises {#exercises}

:::: exercise A cyclic example {#ex-5-1} ★
Determine all irreducible dimensions for a cyclic group of order five and their multiplicities in the regular representation.
::: solution
The group is abelian, so each of its five elements forms a singleton conjugacy class. The five irreducibles are one-dimensional by Schur's lemma, and the regular representation contains each once. The dimension check gives $5\cdot1^2=5$.
```check
same(sum(1**2 for j in range(5)),5)
```
:::
::::

:::: exercise Infer the missing dimensions {#ex-5-2} ★★
Suppose a group has order 24, exactly five conjugacy classes and exactly two one-dimensional irreducible types. Determine the other dimensions.
::: solution
The three remaining dimensions are each at least two, and their squares must sum to 22. None can be at least four since $16+4+4>22$. If $k$ of the three have dimension three, the sum is $12+5k$. Thus $k=2$ and the dimensions are $2,3,3$.
```check
same([(i,j,k) for i in range(2,5) for j in range(i,5) for k in range(j,5) if i*i+j*j+k*k==22],[(2,3,3)])
same(1+1+4+9+9,24)
```
:::
::::

:::: exercise A character supported at the identity {#ex-5-3} ★★★
Prove that if a character vanishes away from the identity, its representation is a direct sum of copies of the regular representation.
::: solution nocheck
Let $d$ be its value at the identity. The multiplicity of the trivial representation is $d/|G|$, so this number is a nonnegative integer $m$. The character equals $m\chi_{\rm reg}$ at the identity and everywhere else. Equality of characters gives the desired isomorphism.
:::
::::

## Check yourself {#quiz}

```quiz

? How often does a three-dimensional irreducible occur in the regular representation?
- [ ] Once
- [x] Three times
- [ ] Nine times
> Only the identity contributes to the character inner product, so the multiplicity equals the dimension, three.

? What turns $A_{U_i}$ in the proof into a scalar?
- [x] Conjugation invariance of the coefficients and Schur’s lemma
- [ ] The group is assumed abelian
- [ ] Every sum of invertible matrices is scalar
> The first fact gives equivariance and the second uses irreducibility.

? Which coefficients in the irreducible character basis describe actual characters?
- [ ] Any real coefficients
- [ ] Any integers, including negative integers
- [x] Nonnegative integers
> The coefficients count summands in a decomposition.
```
