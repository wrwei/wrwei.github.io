---
title: Invariant subspaces and Maschke’s theorem
part: 1
minutes: 85
needs: Subspaces, projections, inner products and permutation representations
lead: The average of three readings stays fixed when the corners move. What happens to deviations from the average? Separate the two kinds of information, then prove that every finite group action by complex matrices admits such decompositions down to irreducibles.
goals:
  - Prove irreducibility of the sum-zero representation
  - Construct an invariant complement by averaging a projection
  - Make a finite group representation unitary
---

## Two blocks in the readings {#standard}

A subspace $W\subseteq V$ is **invariant** if $gW\subseteq W$ for every $g\in G$. Applying the condition also to $g^{-1}$ gives equality. The restricted action makes $W$ a **subrepresentation**. A nonzero representation is **irreducible** if it has no invariant subspaces other than zero and the whole space.

For the symmetric group $S_n$ on $n\ge2$ letters let $\mathbf1=(1,\ldots,1)^\mathsf{T}$. In the permutation representation put

$$
L=\mathbb C\mathbf1,\qquad W=\{v\in\mathbb C^n:\sum_i v_i=0\}.
$$

Every matrix fixes $L$ pointwise and preserves the sum of entries. For $\bar v=(\sum v_i)/n$, decompose $v=\bar v\mathbf1+(v-\bar v\mathbf1)$. The first part is in $L$, the second in $W$, and $L\cap W=0$. Thus $\mathbb C^n=L\oplus W$. A basis adapted to this **direct sum** makes all action matrices block diagonal simultaneously. The action on $W$ is called the **standard representation** of $S_n$.

::: theorem Irreducibility of the standard representation
The standard representation of $S_n$ over $\mathbb C$ is irreducible for $n\ge2$.
:::
::: proof
Let $U$ be a nonzero invariant subspace of $W$ and take $0\ne v\in U$. Two coordinates $v_i,v_j$ differ, since a constant vector in $W$ is zero. Subtract the vector after transposing those coordinates. The difference

$$
v-(i\ j)v=(v_i-v_j)(e_i-e_j)
$$

lies in $U$. Divide by its nonzero scalar coefficient and use all permutations to get every $e_a-e_b$ with $a\ne b$. Fix $b$ and let $a$ range over all other indices. These differences form a basis of $W$ because $v=\sum_{a\ne b}v_a(e_a-e_b)$ for $v\in W$, and the coordinates outside position $b$ determine the coefficients uniquely. Thus $U=W$.
:::

## Average a projection {#maschke}

In an arbitrary representation an invariant subspace need not have an obvious invariant complement. Choose a basis of $W$ and extend it to $V$. Project onto $W$ along the extra basis vectors to obtain $P$. This projection may fail to commute with the action.

::: theorem Maschke’s theorem over the complex numbers
Every invariant subspace of a finite-dimensional complex representation of a finite group has an invariant complement.
:::
::: proof
Write $g$ also for its action matrix and define

$$
Q=\frac1{|G|}\sum_{g\in G}gPg^{-1}.
$$

Every summand maps into $W$ because $gW=W$. Each restricts to the identity on $W$ because $g^{-1}W=W$ and $P$ fixes $W$. The same holds for $Q$, so $Q^2=Q$ and its image equals $W$.

For every $h\in G$, the expression for $hQh^{-1}$ replaces $g$ by $hg$ throughout, merely permuting the summands. Thus $hQ=Qh$ and $\ker Q$ is invariant. Decompose $v=Qv+(v-Qv)$ in $W+\ker Q$. The intersection is zero because $Q$ fixes $W$ and kills its kernel.
:::

Whenever a nonzero representation is reducible, split off a nonzero proper invariant subspace this way and repeat on both smaller spaces. Induction on dimension gives a direct sum of irreducibles. Modules 3 and 4 will show how to count the copies of each type independently of the splittings.

## An inner product shared by the group {#unitary}

Start with any positive definite Hermitian inner product, taken linear in the first variable. Define

$$
\langle v,w\rangle_G=\frac1{|G|}\sum_{g\in G}\langle gv,gw\rangle.
$$

For $v\ne0$ the term at the identity is positive when $w=v$, and all others are nonnegative. Sesquilinearity and conjugate symmetry follow termwise. Acting by $h$ on both arguments reindexes by $g\mapsto gh$, preserving the sum. In an orthonormal basis for this inner product the matrices are unitary, so $\rho(g)^{-1}=\rho(g)^*$, where the star means conjugate transpose. This supplies another complement to $W$, its orthogonal complement for the averaged inner product.

::: compute Average an asymmetric projection
The map $P(v)=(v_0,v_0,v_0)$ projects onto the constants. Conjugate it by each triangle motion and take the mean.
```python
from itertools import permutations
from fractions import Fraction

G = list(permutations(range(3)))
v = (4, 7, 9)
def move(g, u):
    return tuple(u[g.index(i)] for i in range(3))

images = []
for g in G:
    inv = tuple(g.index(i) for i in range(3))
    u = move(inv, v)
    images.append(move(g, (u[0],)*3))
mean = [Fraction(sum(col), len(G)) for col in zip(*images)]
print(images)
print([str(q) for q in mean])
print(sum(x-q for x,q in zip(v,mean)))
```
```output
[(4, 4, 4), (4, 4, 4), (7, 7, 7), (7, 7, 7), (9, 9, 9), (9, 9, 9)]
['20/3', '20/3', '20/3']
0
```
Each coordinate contributes twice. The final zero checks that the remainder belongs to the sum-zero space.
:::

## Exercises {#exercises}

:::: exercise Split the readings {#ex-2-1} ★
For $v=(2,4,9)^\mathsf{T}$ find its constant and sum-zero parts. Express the second using $e_0-e_2,e_1-e_2$.
::: solution
The mean is 5, leaving $(-3,-1,4)^\mathsf{T}$ after subtracting the constant vector. This equals $-3(e_0-e_2)-(e_1-e_2)$, as its first two coordinates already determine the third.
```check
same(Matrix([2,4,9])-5*ones(3,1),Matrix([-3,-1,4]))
same(-3*Matrix([1,0,-1])-Matrix([0,1,-1]),Matrix([-3,-1,4]))
```
:::
::::

:::: exercise A nonorthogonal reflection {#ex-2-2} ★★
Let a generator of the group of order two act by $A=\begin{pmatrix}1&2\\0&-1\end{pmatrix}$. Average $P=\operatorname{diag}(1,0)$ and identify the complementary line.
::: solution
We have $A^2=I$. Then $APA^{-1}=\begin{pmatrix}1&2\\0&0\end{pmatrix}$ and $Q=(P+APA^{-1})/2=\begin{pmatrix}1&1\\0&0\end{pmatrix}$. Its kernel is spanned by $(-1,1)^\mathsf{T}$, which $A$ sends to its negative.
```check
A=Matrix([[1,2],[0,-1]])
P=diag(1,0)
same(A*A,eye(2))
same((P+A*P*A)/2,Matrix([[1,1],[0,0]]))
same(A*Matrix([-1,1]),Matrix([1,-1]))
```
:::
::::

:::: exercise Fixed vectors and orbits {#ex-2-3} ★★★
For a permutation representation on a finite set $X$, prove the dimension of the fixed subspace $V^G=\{v:gv=v\ \forall g\}$ is the number of orbits.
::: solution nocheck
Fixedness means $v_{g^{-1}x}=v_x$ for each $g,x$. Thus the values agree on each orbit, and every function constant on each orbit is fixed. The indicator functions of the orbits span by choosing one value per orbit and are independent since the nonempty orbits are disjoint.
:::
::::

## Check yourself {#quiz}

```quiz

? What is the dimension of the standard representation of $S_4$?
- [ ] $4$
- [ ] $1$
- [x] $3$
> One independent linear equation cuts the four-dimensional space.

? Why does $hQh^{-1}=Q$ hold?
- [x] Left multiplication by $h$ permutes the group elements
- [ ] $P$ already commutes with every group element
- [ ] All groups are abelian
> The entire sum is unchanged after reindexing.

? Which complement does the averaged projection supply?
- [ ] $\operatorname{im}Q$
- [x] $\ker Q$
- [ ] $V$ in every case
> A projection decomposes its domain into image and kernel.
```
