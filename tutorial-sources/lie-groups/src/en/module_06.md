---
title: Unit quaternions and the double cover
part: 3
minutes: 100
needs: Complex matrices, rotations and local diffeomorphisms
lead: A full turn of a physical frame returns its rotation matrix to the identity. An accompanying unit quaternion can end at minus one. Build the map and prove why two signs describe the same rotation.
goals:
  - Represent quaternions by complex matrices and identify the unit sphere with the special unitary group
  - Compute the rotation induced by quaternion conjugation
  - Prove the kernel, local invertibility and covering property
---

## Four real coordinates in two complex rows {#quaternion}

Let $i$ denote the ordinary complex imaginary unit. Represent a **quaternion** $q=(a,u)$, with $a\in\mathbb R$ and $u=(b,c,d)\in\mathbb R^3$, by the complex matrix

$$
Q(q)=\begin{pmatrix}
a+bi&c+di\\
-c+di&a-bi
\end{pmatrix}.
$$

Use $1=(1,0)$ and identify a vector $u$ with the pure quaternion $(0,u)$. The matrices for $e_1,e_2,e_3$ square to $-I$ and multiply cyclically, with $Q(e_1)Q(e_2)=Q(e_3)$ and sign reversed in the opposite order. Distributing matrix multiplication gives the product

$$
\begin{aligned}
(a,u)(b,v)=\big(&ab-u\cdot v,\\
&av+bu+u\times v\big).
\end{aligned}
$$

This proves closure and gives associativity from the faithful matrix representation. The conjugate $\bar q=(a,-u)$ corresponds to the conjugate transpose $Q(q)^*$. Both $q\bar q$ and $\bar q q$ equal the real scalar $a^2+\|u\|^2$, which is also $\det Q(q)$. The nonnegative square root is the norm of $q$. Determinant multiplicativity implies norm multiplicativity. A unit quaternion has $q^{-1}=\bar q$.

The unit quaternions form the sphere $S^3$ in these real coordinates. Their matrices lie in $SU(2)$, the complex two-by-two matrices with $A^*A=I$ and determinant one. Conversely, for such $A$, compare $A^{-1}=A^*$ with the cofactor formula. If the top row is $(z,w)$ then the bottom row must be $(-\bar w,\bar z)$. Hence $Q$ identifies the unit quaternions with all of $SU(2)$. It is a real linear embedding on the four real coordinates with linear inverse on its image, giving a diffeomorphism on the sphere.

## Rotate a pure quaternion {#conjugate}

For unit $q$ act on pure vectors by $\rho(q)v=q(0,v)\bar q$, identifying the result with its vector part. Conjugating the result negates it, since conjugation reverses products and negates a pure vector. Thus the result really is pure. The map is linear in $v$ and preserves its length. Associativity gives $\rho(qr)=\rho(q)\rho(r)$.

Write $q=(a,u)$. The first multiplication yields $(-u\cdot v,av+u\times v)$. Multiplying by $(a,-u)$ and using the vector triple product gives

$$
\begin{aligned}
\rho(q)v={}&(a^2-\|u\|^2)v\\
&+2(u\cdot v)u+2a(u\times v).
\end{aligned}
$$

Write $a=\cos s$ and $u=b\sin s$ for a unit vector $b$, choosing any axis if $u=0$. Double-angle identities and [Rodrigues’ formula](module_05_EN.html#rodrigues) now give

$$
\rho(\cos s,b\sin s)=e^{2s\widehat b}.
$$

In particular every image lies in $SO(3)$. Conversely, for any rotation through angle $\theta$ about $b$, take $s=\theta/2$. This proves surjectivity and explains the half-angle in quaternion formulas.

## Why there are two sheets {#cover}

If $\rho(q)$ is the identity then $q$ commutes with every pure vector. Subtract the two possible products. Their difference has vector part $2u\times v$, which vanishes for all $v$ only when $u=0$. The unit condition then gives $q=\pm1$, and both indeed act trivially. Consequently the entire fibre over $\rho(q)$ is $\{q,-q\}$ by the homomorphism law.

Two points in each fibre alone do not prove a [covering](../algebraic-topology/module_04_EN.html#cover). At $1\in S^3$ the tangent vectors are $(0,w)$. Differentiating the action formula there gives

$$
d\rho_1(0,w)=2\widehat w.
$$

This is an isomorphism. By the inverse function theorem $\rho$ maps a small open neighbourhood $U$ of $1$ diffeomorphically to an open neighbourhood $V$ of the identity. Shrink $U$ so $U\cap(-U)$ is empty, taking $V=\rho(U)$. Every point in $V$ has exactly one lift in $U$ and its negative in $-U$, exhausting the fibre. Both restrictions are diffeomorphisms. Left translation by a chosen lift transports these two sheets to a neighbourhood of any target rotation. Thus $\rho:SU(2)\to SO(3)$ is a two-sheeted covering.

## One turn or two? {#shrink}

Can we continuously deform a rotation through $k$ full turns about $e_3$ into a stationary rotation, keeping both ends at $I$ throughout? Try the following family. Let $s,t\in[0,1]$, where $s$ controls the deformation and $t$ runs along each path. Put $C=\cos(\pi s/2)$ and $B=\sin(\pi s/2)$. In the four real coordinates $(a,b,c,d)$ use

$$
\begin{aligned}
q_s(t)&=(C\cos(k\pi t),B,0,C\sin(k\pi t)),\\
r_s(t)&=\overline{q_s(0)}\,q_s(t).
\end{aligned}
$$

The first path lies on the unit sphere by $C^2+B^2=1$. The second moves its start back to $1$. Watch the rotation $\rho(r_s(t))$. If the scalar part of $r_s(t)$ is $w$, its principal angle is $2\arccos|w|$, since we may choose the quaternion sign so the half-angle lies in $[0,\pi/2]$.

::: widget name=lift-contraction
The left panel shows the $(a,d)$ projection of $q_s(t)$ and the right shows the principal rotation angle after fixing the start. Try $s=1/2$ with one turn and with two. Which path still ends at the identity?
:::

At $s=0$ the path $r_0(t)$ gives the original $k$ turns and at $s=1$ it is constant. For $k=2$ we have $q_s(1)=q_s(0)$ at every stage, so both endpoints of $r_s$ equal $1$. The formulas are continuous in both parameters. This gives an explicit contraction of the two-turn loop with the base point fixed.

For $k=1$ the scalar part at the end is $B^2-C^2$, strictly between $-1$ and $1$ for $0<s<1$. At $s=1/2$ the final rotation is a half-turn. This attempt loses the loop condition. [Exercise 3](#ex-6-3) explains why every attempted contraction of a single turn must fail.

::: compute Follow the sign through two turns
Rotate about $e_3$ through angle $\theta$. Use the half-angle quaternion $(a,0,0,d)$ and evaluate its action on $e_1$. Compare what repeats after one full turn with what repeats after two.
```python
from math import pi, sin, cos

def clean(x):
    return 0.0 if abs(x) < 1e-12 else round(x, 4)

for j in range(9):
    theta = j*pi/2
    a, d = cos(theta/2), sin(theta/2)
    point = a*a-d*d, 2*a*d, 0
    print(j, (clean(a), clean(d)), tuple(round(x) for x in point))
```
```output
0 (1.0, 0.0) (1, 0, 0)
1 (0.7071, 0.7071) (0, 1, 0)
2 (0.0, 1.0) (-1, 0, 0)
3 (-0.7071, 0.7071) (0, -1, 0)
4 (-1.0, 0.0) (1, 0, 0)
5 (-0.7071, -0.7071) (0, 1, 0)
6 (0.0, -1.0) (-1, 0, 0)
7 (0.7071, -0.7071) (0, -1, 0)
8 (1.0, 0.0) (1, 0, 0)
```
A continuous choice of sign along this path matters. Forcing the scalar component always to be nonnegative would introduce a jump when it crosses zero.
:::

## Exercises {#exercises}

:::: exercise The order of multiplication {#ex-6-1} ★
Compute the quaternion products of the pure basis vectors $e_1,e_2$ in both orders, then find their Lie bracket $e_1e_2-e_2e_1$.
::: solution
The scalar parts vanish by orthogonality. The vector parts are $e_3$ and $-e_3$. Subtracting gives $2e_3$. The factor two is consistent with the differential of the covering.
```check
Q1=diag(I,-I)
Q2=Matrix([[0,1],[-1,0]])
Q3=Matrix([[0,I],[I,0]])
same((Q1*Q2-Q3).norm(),0)
same((Q1*Q2-Q2*Q1-2*Q3).norm(),0)
```
:::
::::

:::: exercise A quarter-turn {#ex-6-2} ★★
Give both unit quaternions representing a positive quarter-turn around $e_3$. Find the image of $e_2$.
::: solution
Take the half-angle $\pi/4$. The two quaternions are $\pm(1,0,0,1)/\sqrt2$. The scalar and axial coefficients have equal squares, the dot product with $e_2$ vanishes, and the cross term gives $e_3\times e_2=-e_1$.
```check
q=(eye(2)+Q3)/sqrt(2)
same((q*Q2*q.conjugate().T+Q1).norm(),0)
```
:::
::::

:::: exercise Can a full rotation contract? {#ex-6-3} ★★★
In $SO(3)$ consider the based loop $\theta\mapsto e^{\theta\widehat{e_3}}$ for $0\le\theta\le2\pi$. Show it cannot contract through based loops.
::: solution nocheck
Its lift from $1$ is $(\cos(\theta/2),e_3\sin(\theta/2))$, ending at $-1$. The constant loop lifts from $1$ to itself. A [fixed-endpoint homotopy](../algebraic-topology/module_04_EN.html#square) would give equal lift endpoints, impossible. This argument detects a nontrivial loop. A classification of all loops would need more work.
:::
::::

## Check yourself {#quiz}

```quiz

? Which norm condition defines a unit quaternion $(a,u)$?
- [ ] $a+\|u\|=1$
- [x] $a^2+\|u\|^2=1$
- [ ] $a=1$ regardless of $u$
> This scalar equals the determinant of the representing matrix.

? What is the kernel of the rotation action?
- [x] $\{1,-1\}$
- [ ] All pure unit quaternions
- [ ] Only $1$
> A quaternion acting trivially commutes with every pure vector.

? What angle does $(\cos s,b\sin s)$ generate about unit $b$?
- [ ] $s/2$
- [ ] $s$
- [x] $2s$ modulo $2\pi$
> The conjugation formula contains double-angle coefficients.
```
