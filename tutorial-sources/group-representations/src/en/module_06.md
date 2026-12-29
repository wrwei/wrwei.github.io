---
title: The character table of the symmetric group on three letters
part: 2
minutes: 90
needs: Conjugation, class functions and the regular representation
lead: Let the symmetries of an equilateral triangle act on the set of all six symmetries by conjugation. How does this six-dimensional action differ from the regular action? Read a character table and turn its rows into projection operators.
goals:
  - Assemble the character table of the symmetric group on three letters
  - Use conjugacy class sizes as weights in multiplicity calculations
  - Project onto all summands of a chosen irreducible type
---

## Three kinds of symmetry {#table}

In $S_n$, conjugation of a cycle by $h$ changes every letter $i$ to $h(i)$ without changing the cycle length. Indeed $hgh^{-1}$ sends $h(i)$ to $h(g(i))$. Each permutation splits into disjoint cycles by following its orbits, counting fixed letters as length-one cycles. Two permutations of the same cycle lengths are conjugate because a relabelling can match their cycles in order, position by position. Thus cycle type determines the conjugacy class.

The symmetry group $S_3$ of the equilateral triangle has three conjugacy classes. Write $s=(1\ 2)$ for a reflection and $r=(0\ 1\ 2)$ for a rotation. There are three transpositions, one for each pair, and two three-cycles. Write $\mathbf 1$ for the trivial representation, $\varepsilon$ for the sign and $U$ for the two-dimensional standard representation. Their rows give the **character table**.

| Class representative | $e$ | $s$ | $r$ |
|---|---:|---:|---:|
| Class size | 1 | 3 | 2 |
| $\chi_{\mathbf 1}$ | 1 | 1 | 1 |
| $\chi_\varepsilon$ | 1 | $-1$ | 1 |
| $\chi_U$ | 2 | 0 | $-1$ |

The last row comes from fixed corners minus one. We know the list is complete from [Module 5](module_05_EN.html#regular). For a class function with values $(a,b,c)$ in this order, inner products give the coefficients

$$
m_{\mathbf1}=\frac{a+3b+2c}{6},\qquad
m_\varepsilon=\frac{a-3b+2c}{6},\qquad
m_U=\frac{2a-2c}{6}.
$$

The weights count the elements in each class. For instance the trivial and sign characters are orthogonal because $1-3+2=0$.

## Move the symmetries themselves {#conjugation}

On the six basis vectors indexed by $x\in S_3$ let $g$ act by $e_x\mapsto e_{gxg^{-1}}$. A fixed basis vector corresponds to $x$ commuting with $g$. The set of all such $x$ is the **centraliser** $C_G(g)$. It is the stabiliser of $g$ under conjugation, so its size equals the group order divided by the conjugacy class size by orbit–stabiliser.

This permutation character is $(6,2,3)$. Substitute these values above to obtain $m_{\mathbf1}=3$, $m_\varepsilon=1$, $m_U=1$. The representation is therefore

$$
\mathbf1^{\oplus3}\oplus\varepsilon\oplus U.
$$

The dimension is $3+1+2=6$, and the three trivial copies agree with the three conjugacy orbits. Left multiplication on this same basis has character $(6,0,0)$, giving $\mathbf1\oplus\varepsilon\oplus U^{\oplus2}$. The action matters even after fixing the vector space.

## Extract all copies at once {#projector}

For any finite group and irreducible character $\chi_i$ of degree $d_i=\chi_i(e)$, define on any representation $(V,\rho)$

$$
P_i=\frac{d_i}{|G|}\sum_{g\in G}\overline{\chi_i(g)}\,\rho(g).
$$

The coefficient is a class function, so the operator commutes with the action by reindexing after conjugation. It also preserves each invariant summand because it is a linear combination of the action matrices. On any irreducible summand of type $j$ it is scalar by Schur, and its trace there is

$$
d_i\langle\chi_j,\chi_i\rangle=
\begin{cases}d_i&i=j,\\0&i\ne j.\end{cases}
$$

Divide by the summand dimension $d_j$. The scalar is 1 for copies of type $i$ and zero on all other types. Thus $P_i$ projects onto the **isotypic component** of type $i$, the sum of all copies of that type. This space is independent of the chosen decomposition. Indeed the same argument applies to any irreducible subspace, and the formula for $P_i$ involves no choice of summands.

For the triangle table this gives $P_U=(2I-\rho(r)-\rho(r^2))/3$. On the three readings, the sum $I+\rho(r)+\rho(r^2)$ is the all-ones matrix $J$. Thus $P_U=I-J/3$, exactly subtraction of the average.

::: compute Compute centraliser sizes directly
Compute the six centraliser sizes by testing commutation. Then use one row per irreducible to extract the multiplicities.
```python
from itertools import permutations

G = list(permutations(range(3)))
def mul(g, h):
    return tuple(g[i] for i in h)

representatives = [(0,1,2), (0,2,1), (1,2,0)]
chi = {g:sum(mul(g,h)==mul(h,g) for h in G) for g in G}
print(sorted(chi.values()))
values = [chi[g] for g in representatives]
sizes = [len(G)//v for v in values]
for row in [(1,1,1), (1,-1,1), (2,0,-1)]:
    n = sum(s*a*b for s,a,b in zip(sizes, values, row))
    assert n % len(G) == 0
    print(row, n//len(G))
```
```output
[2, 2, 2, 3, 3, 6]
(1, 1, 1) 3
(1, -1, 1) 1
(2, 0, -1) 1
```
For this action the product of each character value and the corresponding class size is always six. This explains why summing each irreducible row gives its multiplicity here.
:::

## Exercises {#exercises}

:::: exercise A candidate character {#ex-6-1} ★
Is $(4,2,1)$ in table order a character? If so, find a representation.
::: solution
The coefficients are $(4+6+2)/6=2$, $(4-6+2)/6=0$ and $(8-2)/6=1$. These give $\mathbf1^{\oplus2}\oplus U$. Its dimension is four and adding the rows recovers all three values.
```check
rows=Matrix([[1,1,1],[1,-1,1],[2,0,-1]])
same(rows*diag(1,3,2)*Matrix([4,2,1])/6,Matrix([2,0,1]))
same(rows.T*Matrix([2,0,1]),Matrix([4,2,1]))
```
:::
::::

:::: exercise Find all three projections {#ex-6-2} ★★
For the three-corner representation compute $P_{\mathbf1},P_\varepsilon,P_U$ on $v=(1,2,6)^\mathsf T$.
::: solution
The average is three, giving $(3,3,3)^\mathsf T$ for the constant component. There is no sign component, so its projection is zero. The standard component is the remainder $(-2,-1,3)^\mathsf T$.
```check
v=Matrix([1,2,6])
same(ones(3)*v/3,Matrix([3,3,3]))
same((eye(3)-ones(3)/3)*v,Matrix([-2,-1,3]))
```
:::
::::

:::: exercise The sign line inside conjugation {#ex-6-3} ★★★
Exhibit a nonzero vector in the sign component of the conjugation representation of $S_3$ without using a projector.
::: solution nocheck
Take $e_r-e_{r^2}$. Conjugation by $r$ fixes both terms. Conjugation by $s$ interchanges them since $srs^{-1}=r^{-1}=r^2$. Thus the generators act by $+1$ and $-1$ on this line, giving the sign representation. The multiplicity calculation shows this is the entire component.
:::
::::

## Check yourself {#quiz}

```quiz

? Which weights belong to the three columns in the inner product?
- [ ] $1,1,1$
- [ ] $1,2,3$
- [x] $1,3,2$
> The columns represent the identity, the three transpositions and the two three-cycles.

? What does the conjugation character count at $g$?
- [x] The size of the centraliser of $g$
- [ ] The order of $g$ in every group
- [ ] The number of letters moved by $g$
> A group element fixed by conjugation by $g$ commutes with it.

? If $U_i$ occurs three times, what does $P_i$ select?
- [ ] One preferred copy
- [x] The direct sum of all three copies
- [ ] Only the zero vector
> The operator is the identity on each copy of that type.
```
