---
title: Group actions by matrices
part: 1
minutes: 75
needs: Finite groups, group actions, bases and matrix multiplication
lead: Place a reading at each of the three corners of an equilateral triangle. A turn through 120 degrees moves all three readings, while a reflection reverses the order. Encode these moves in matrices and find which parts of the group law can be checked on a few generators.
goals:
  - Construct a representation from an action on a finite set
  - Verify the relations of the triangle generators
  - Distinguish a representation from a choice of basis
---

## Move the basis vectors {#action}

Throughout the course $G$ is a finite group and $V$ a finite-dimensional complex vector space. A **representation** of $G$ on $V$ is a homomorphism $\rho:G\to\operatorname{GL}(V)$ to the group of invertible linear maps. Thus $\rho(e)=I$ and $\rho(gh)=\rho(g)\rho(h)$. We use column vectors and apply $h$ first. Write $gv$ for $\rho(g)v$ when the action is clear.

Given a left action on a finite set $X$, introduce a basis vector $e_x$ for each $x\in X$. The **permutation representation** on $\mathbb C^X$ is defined by

$$
\rho(g)e_x=e_{gx}.
$$

Both $\rho(gh)$ and $\rho(g)\rho(h)$ send $e_x$ to $e_{g(hx)}$, so they agree. The identity fixes every basis vector and $\rho(g^{-1})$ undoes $\rho(g)$. Interpreting $v=(v_x)$ as a function on $X$ gives

$$
(\rho(g)v)_y=v_{g^{-1}y}.
$$

The inverse appears because the new reading at $y$ came from its old position $g^{-1}y$.

## Six matrices from two generators {#triangle}

Use [the triangle](../abstract-algebra/module_01_EN.html#triangle) with corners $0,1,2$. We write cycles with spaces. Thus $r=(0\ 1\ 2)$ sends $0$ to $1$, $1$ to $2$ and $2$ to $0$. The reflection $s=(1\ 2)$ exchanges 1 and 2. Their matrices have columns given by the moved basis vectors,

$$
R=\begin{pmatrix}0&0&1\\1&0&0\\0&1&0\end{pmatrix},\qquad
S=\begin{pmatrix}1&0&0\\0&0&1\\0&1&0\end{pmatrix}.
$$

For example $R(4,7,9)^\mathsf{T}=(9,4,7)^\mathsf{T}$. The relations $r^3=s^2=e$ and $srs=r^{-1}$ give $R^3=S^2=I$ and $SRS=R^{-1}$.

Conversely **any** two square matrices $R,S$ of the same size satisfying these three identities specify a representation of this group. Each group element has a unique form $r^i s^j$ with $0\le i<3$, $0\le j<2$. Indeed $sr=r^{-1}s$ moves any $s$ to the right, and the resulting six motions are distinct since the three rotations preserve cyclic order and the three reflections reverse it. Assign $r^i s^j$ the matrix $R^iS^j$. Both products reduce by the same formula

$$
(r^i s^j)(r^k s^\ell)=r^{i+(-1)^j k}s^{j+\ell},
$$

with exponents reduced modulo three and two respectively. This proves multiplicativity.

## Several representations of one group {#basis}

The **trivial representation** on $\mathbb C$ sends every $g$ to 1. Taking determinants of permutation matrices gives another one-dimensional representation, the **sign** $\operatorname{sgn}$. It is multiplicative since determinants are. A transposition exchanges two columns of the identity and has sign $-1$. A cycle of length $d$ is a product of $d-1$ transpositions, so has sign $(-1)^{d-1}$.

A representation is **faithful** if its kernel $\{g:\rho(g)=I\}$ is just $\{e\}$. The triangle permutation representation is faithful because a motion fixing each corner is the identity. The sign loses the distinction between the identity and the two nonidentity rotations.

In a new basis whose columns form $P$ in the original coordinates, every matrix changes to $P^{-1}\rho(g)P$. This follows by sending new coordinates into old ones with $P$, applying the map and converting back. One fixed $P$ must work for every $g$. Two representations are **isomorphic** if an invertible linear map $T$ between their spaces satisfies $T\rho(g)=\sigma(g)T$ for every $g$.

::: compute Track three readings
In the code a tuple lists the destinations of the corners. Verify the action law on all ordered pairs of triangle motions and display where each reading arrives.
```python
from itertools import permutations

def compose(g, h):
    return tuple(g[i] for i in h)

def move(g, v):
    return tuple(v[g.index(i)] for i in range(len(g)))

G = list(permutations(range(3)))
v = (4, 7, 9)
for g in G:
    print(g, move(g, v))
    for h in G:
        assert move(compose(g, h), v) == move(g, move(h, v))
```
```output
(0, 1, 2) (4, 7, 9)
(0, 2, 1) (4, 9, 7)
(1, 0, 2) (7, 4, 9)
(1, 2, 0) (9, 4, 7)
(2, 0, 1) (7, 9, 4)
(2, 1, 0) (9, 7, 4)
```
Replace the lookup by the forward permutation in the function move. A pair of noncommuting motions now violates the assertion.
:::

## Exercises {#exercises}

:::: exercise Order of action {#ex-1-1} ★
Compute $RSv$ and $SRv$ for the readings in the lab.
::: solution
First $Sv=(4,9,7)^\mathsf{T}$, so $RSv=(7,4,9)^\mathsf{T}$. Also $Rv=(9,4,7)^\mathsf{T}$, so $SRv=(9,7,4)^\mathsf{T}$. The change of order exchanges which pair of coordinates is swapped.
```check
R=Matrix([[0,0,1],[1,0,0],[0,1,0]])
P=Matrix([[1,0,0],[0,0,1],[0,1,0]])
v=Matrix([4,7,9])
same(R*P*v,Matrix([7,4,9]))
same(P*R*v,Matrix([9,7,4]))
```
:::
::::

:::: exercise Represent a cyclic group {#ex-1-2} ★★
For a cyclic group generated by $a$ of order four, list the possible one-dimensional values $\rho(a)$ and identify the faithful ones.
::: solution
The scalar must satisfy $z^4=1$, and every such scalar gives the representation $a^j\mapsto z^j$. The choices are $1,-1,i,-i$. Faithfulness requires order exactly four, so only $i$ and $-i$ work.
```check
same(expand((z-1)*(z+1)*(z-I)*(z+I)),z**4-1)
same([(q**2) for q in [I,-I]],[-1,-1])
```
:::
::::

:::: exercise The one-dimensional triangle {#ex-1-3} ★★★
Prove that the trivial and sign representations exhaust the one-dimensional complex representations of the triangle group.
::: solution nocheck
Set $a=\rho(r),b=\rho(s)$. Since scalars commute and $b^2=1$, the relation $bab=a^{-1}$ gives $a=a^{-1}$. Thus $a^2=a^3=1$, forcing $a=1$. The two possibilities $b=1,-1$ both work by the generator calculation and give the stated representations.
:::
::::

## Check yourself {#quiz}

```quiz

? In a permutation representation, which column contains the coordinates of $e_{gx}$?
- [ ] Column $gx$ in every case
- [x] Column $x$
- [ ] Always the first column
> Column $x$ records the image of the input basis vector $e_x$.

? What is the sign of a four-cycle?
- [x] $-1$
- [ ] $1$
- [ ] $0$
> It is a product of three transpositions.

? Which equation expresses a single change of coordinates for the entire action?
- [ ] $\sigma(g)=\rho(g)+I$ for all $g$
- [ ] $\rho(e)=\sigma(e)$ alone
- [x] $\sigma(g)=T\rho(g)T^{-1}$ with one invertible $T$ for all $g$
> An isomorphism carries every action matrix across by the same conjugation.
```
