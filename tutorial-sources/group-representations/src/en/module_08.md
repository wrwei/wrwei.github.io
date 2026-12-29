---
title: Eight vertices of a rotating cube
part: 3
minutes: 110
needs: Symmetric groups, signed permutation matrices, character tables and tensor products
lead: Fit a sensor at every vertex of a cube. Rotating the cube permutes eight readings. Find patterns that transform independently, first by computing the character table of the rotations and then by writing down the patterns as functions of the coordinates.
goals:
  - Identify the rotation group with the symmetric group on the four body diagonals
  - Derive and check all five irreducible character rows
  - Construct invariant components of the vertex readings explicitly
---

## Record the four diagonals {#cube}

Centre a cube at the origin with vertices $X=\{(\pm1,\pm1,\pm1)\}$. Its orientation-preserving rotations permute the six face centres $\pm e_1,\pm e_2,\pm e_3$. Consequently their matrices are signed permutation matrices of determinant one. Conversely every such matrix preserves the cube and is a rotation. Choose one of six permutations of the coordinate axes and then two signs freely. The final sign is forced by the determinant. Thus the rotation group $G$ has order 24.

Choose one representative of each opposite pair of vertices, always with product of coordinates $+1$,

$$
v_1=(1,1,1),\quad v_2=(1,-1,-1),\quad
v_3=(-1,1,-1),\quad v_4=(-1,-1,1).
$$

Each $g$ permutes the four lines $\mathbb R v_i$, inducing a permutation $p_g\in S_4$. It changes the product of coordinates by one sign $\delta_g$, the product of the three matrix signs. This sign is the same for every vertex, so

$$
gv_i=\delta_g v_{p_g(i)}.
$$

If $p_g=e$, the rotation acts by the single scalar $\delta_g$ on these spanning vectors. They span since the pairwise sums $v_1+v_i$ for $i=2,3,4$ are twice the coordinate vectors. The matrix $-I_3$ has determinant $-1$, so only the identity lies in the kernel. The homomorphism $g\mapsto p_g$ is injective and both groups have order 24. Therefore it is an isomorphism.

We need the **sign** $\delta_g$ as a function of $p_g$. The linear map $F:\mathbb C^4\to\mathbb C^3$ taking $e_i$ to $v_i$ has rank three and kills the constants, since $\sum_i v_i=0$. Thus it identifies the sum-zero subspace $U$ with $\mathbb C^3$. On this subspace the relation above gives

$$
gF=\delta_g F\rho_U(p_g).
$$

The determinant of the permutation action on $U$ is $\operatorname{sgn}(p_g)$ since the missing constant line contributes determinant one. Taking determinants in the last identity gives $1=\delta_g^3\operatorname{sgn}(p_g)$, hence $\delta_g=\operatorname{sgn}(p_g)$. The three-dimensional rotation action is the sign twist $U\otimes\varepsilon$ of the standard action.

## Build the table from two small sets {#table}

In $S_4$ the five cycle types have representatives $e,(12),(12)(34),(123),(1234)$ in compact notation. Count six choices of a transposed pair, three partitions into two pairs, four choices of the letter omitted by a three-cycle times two orientations, and six four-cycles starting with letter 1. Including the identity gives the class sizes below.

The standard row counts fixed diagonals minus one. For another representation permute the three partitions of four letters into two unordered pairs,

$$
12\mid34,\qquad 13\mid24,\qquad 14\mid23.
$$

The five representatives fix respectively $3,1,3,0,1$ partitions. For example $(12)(34)$ preserves every partition, possibly exchanging its two pairs. A four-cycle fixes the partition pairing opposite positions in its cycle. Removing the constant line from this permutation representation gives a two-dimensional representation $D$.

| Representative | $e$ | $(12)$ | $(12)(34)$ | $(123)$ | $(1234)$ |
|---|---:|---:|---:|---:|---:|
| Class size | 1 | 6 | 3 | 8 | 6 |
| $\mathbf1$ | 1 | 1 | 1 | 1 | 1 |
| $\varepsilon$ | 1 | $-1$ | 1 | 1 | $-1$ |
| $U$ | 3 | 1 | $-1$ | 0 | $-1$ |
| $U\otimes\varepsilon$ | 3 | $-1$ | $-1$ | 0 | 1 |
| $D$ | 2 | 0 | 2 | $-1$ | 0 |

We already proved irreducibility of the standard representation and its sign twist. The squared norm of the row for $D$ is $(4+3\cdot4+8)/24=1$, proving irreducibility. The five rows differ, and $1+1+9+9+4=24$ accounts for the full regular representation. This is a complete table.

## Readings on all eight vertices {#patterns}

Every vertex is uniquely $a v_i$ with $a=\pm1$. It is fixed precisely when $p_g(i)=i$ and $\operatorname{sgn}(p_g)=1$. Thus the vertex character is $(8,0,0,2,0)$. Taking the five weighted inner products gives multiplicities $(1,1,1,1,0)$. For instance $D$ contributes $(8\cdot2+8\cdot2\cdot(-1))/24=0$. Therefore

$$
\mathbb C^X\simeq\mathbf1\oplus\varepsilon\oplus U\oplus(U\otimes\varepsilon).
$$

To exhibit the pieces, use the coordinate functions $x,y,z$ on $X$. The eight monomials below are orthogonal under the mean of $f(v)\overline{h(v)}$ over vertices. The product of any two distinct monomials reduces using $x^2=y^2=z^2=1$ to a nonconstant product of distinct coordinates. Reversing one of these coordinates pairs terms of opposite signs in its sum. Each monomial has norm one, so the eight form a basis.

| Basis of an invariant part | Why it transforms this way | Type |
|---|---|---|
| $1$ | Constant readings stay fixed. | $\mathbf1$ |
| $xyz$ | The product changes by $\delta_g$. | $\varepsilon$ |
| $x,y,z$ | The coefficient vector transforms by the rotation. | $U\otimes\varepsilon$ |
| $yz,zx,xy$ | Multiply the preceding three by $xyz$ to twist once more. | $U$ |

For the linear functions $f_c(v)=c^\mathsf{T} v$, the action is $f_c(g^{-1}v)=f_{gc}(v)$ since $g$ is orthogonal. The last row then uses $\varepsilon^2=\mathbf1$. These four spans give the predicted independent patterns. The coefficient of a pattern $m$ in any reading $f$ is the simple average of $f(v)m(v)$ over the eight vertices.

::: compute Classify every rotation independently
Generate determinant-one signed coordinate permutations. For each, read its permutation on the diagonal lines and count fixed vertices directly. The keys in the output list the cycle lengths in decreasing order.
```python
from itertools import permutations, product
from collections import Counter
from math import prod

X = list(product((-1,1), repeat=3))
lines = [v for v in X if prod(v)==1]
def cycle_type(p):
    seen, lengths = set(), []
    for i in range(len(p)):
        if i in seen:
            continue
        count = 0
        while i not in seen:
            seen.add(i)
            i = p[i]
            count += 1
        lengths.append(count)
    return tuple(sorted(lengths, reverse=True))

counts = Counter()
for p in permutations(range(3)):
    inv = sum(p[i] > p[j] for i in range(3) for j in range(i+1,3))
    for signs in X:
        if (-1)**inv * prod(signs) != 1:
            continue
        def act(v):
            return tuple(signs[i]*v[p[i]] for i in range(3))
        def axis(v):
            return lines.index(tuple(prod(v)*u for u in v))
        q = [axis(act(v)) for v in lines]
        fixed = sum(act(v)==v for v in X)
        counts[cycle_type(q), fixed] += 1
for (kind, fixed), number in sorted(counts.items()):
    print(kind, fixed, number)
```
```output
(1, 1, 1, 1) 8 1
(2, 1, 1) 0 6
(2, 2) 0 3
(3, 1) 2 8
(4,) 0 6
```
The last two columns record fixed vertices and class size. Weighting the fixed counts by class sizes gives $8+8\cdot2=24$. Dividing by the group order confirms a single orbit.
:::

## Exercises {#exercises}

:::: exercise A single bright vertex {#ex-8-1} ★
Let $f$ equal one at $(1,1,1)$ and zero elsewhere. Compute its eight pattern coefficients and reconstruct $f$ as a factored expression.
::: solution
Every monomial is one at the bright vertex, so each coefficient is $1/8$. The sum factors as $(1+x)(1+y)(1+z)/8$. A negative coordinate kills one factor, while the all-positive vertex gives one.
```check
from itertools import product
same([(1+i)*(1+j)*(1+k)//8 for i,j,k in product([-1,1],repeat=3)],[0]*7+[1])
same(expand((1+x)*(1+y)*(1+z)),1+x+y+z+x*y+x*z+y*z+x*y*z)
```
:::
::::

:::: exercise Opposite readings agree {#ex-8-2} ★★
Decompose the subspace of readings satisfying $f(-v)=f(v)$. How many dimensions remain?
::: solution
Each opposite pair has one free value, giving dimension four. Only even-degree patterns survive, namely $1,yz,zx,xy$. Their spans give $\mathbf1\oplus U$. This also follows by recording a value for each of the four body diagonals.
```check
same([1+v for v in [3,1,-1,0,-1]],[4,2,0,1,0])
same(sum([1,3]),4)
```
:::
::::

:::: exercise The symmetric square of the rotation action {#ex-8-3} ★★★
Let $V=U\otimes\varepsilon$ be the three-dimensional rotation representation. Decompose $\operatorname{Sym}^2 V$ using the table and the square formula.
::: solution
The squares of the representatives have types $e,e,e,(123),(12)(34)$ in table order. Thus $\chi_V(g^2)$ has values $(3,3,3,0,-1)$. Combine these with $(9,1,1,0,1)$, the squared character values. Half their sum is $(6,2,2,0,0)$, equal to the sum of the rows for $\mathbf1,U,D$. Hence the decomposition is $\mathbf1\oplus U\oplus D$.
```check
V=[3,-1,-1,0,1]
vals=[(a*a+b)//2 for a,b in zip(V,[3,3,3,0,-1])]
same(vals,[6,2,2,0,0])
same(vals,[1+u+d for u,d in zip([3,1,-1,0,-1],[2,0,2,-1,0])])
```
:::
::::

## Check yourself {#quiz}

```quiz

? Why is the action on four diagonals faithful for rotations?
- [ ] Every rotation fixes a vertex
- [x] Fixing every diagonal forces a common scalar and determinant one forces that scalar to be 1
- [ ] All four diagonal representatives are independent
> The only other common sign gives the excluded matrix $-I_3$.

? Which nonidentity class fixes two vertices?
- [ ] Transpositions
- [ ] Four-cycles
- [x] Three-cycles
> Exactly one diagonal stays fixed and its two endpoints keep their signs.

? Which irreducible is absent from the eight readings?
- [x] $D$
- [ ] $U$
- [ ] $\varepsilon$
> The identity and three-cycle contributions cancel in the inner product with $D$.
```
