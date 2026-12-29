---
title: The Lie algebra at the identity
part: 2
minutes: 85
needs: Tangent spaces, flows and the matrix exponential
lead: An initial velocity at the identity determines a unique one-parameter subgroup. Prove that the matrix exponential stays in the group and derive the Lie bracket on the tangent space.
goals:
  - Show that every tangent generator exponentiates inside the group
  - Derive the matrix commutator from left-invariant fields
  - Use exponential coordinates near the identity with the correct scope
---

## A velocity at every point {#left}

Let $G$ be an embedded matrix Lie group with identity $I$. Write $\mathfrak g=T_IG$, a real vector space of matrices even when the group has complex entries. For $X\in\mathfrak g$, use left translation to give a vector field

$$
\widetilde X(g)=gX.
$$

It is tangent by [Module 1](module_01_EN.html#translations) and smooth since the ambient formula is linear in $g$. It is **left invariant** because $d(L_h)_g\widetilde X(g)=hgX=\widetilde X(hg)$. Conversely every left-invariant field has this form by translating its value at $I$.

::: theorem A tangent generator gives a subgroup
For $X\in T_IG$ we have $e^{tX}\in G$ for every real $t$. Conversely, if $e^{tX}\in G$ for all sufficiently small $t$, then $X\in T_IG$.
:::
::: proof
The [local flow theorem](../smooth-manifolds/module_04_EN.html#flow) applied to the smooth field $\widetilde X$ gives a curve $A(t)$ in $G$ for small $|t|$, satisfying $A(0)=I$ and $A'=AX$. In the ambient matrix space differentiate $A(t)e^{-tX}$. The two terms $AXe^{-tX}$ and $-AXe^{-tX}$ cancel. Thus the product is constantly $I$, giving $A(t)=e^{tX}$ locally.

For an arbitrary $t$ choose a positive integer $m$ large enough that $t/m$ lies in that interval. Since $e^{tX}=(e^{(t/m)X})^m$, group closure gives the result globally. For the converse, the exponential curve through $I$ has initial derivative $X$ by Module 2. This is a tangent vector by definition.
:::

Starting at $g$, the integral curve of $\widetilde X$ is $ge^{tX}$. Notice that a left-invariant field flows by multiplying on the **right**. A smooth homomorphism $A:(\mathbb R,+)\to G$ is called a **one-parameter subgroup**. Every such homomorphism is $A(t)=e^{tX}$ for $X=A'(0)$. Differentiate $A(t+s)=A(t)A(s)$ in $s$ at zero to get the same differential equation with $A(0)=I$.

## Why a bracket appears {#bracket}

The vector field bracket convention is $[U,V]f=U(Vf)-V(Uf)$. In local coordinates it is $DV\,U-DU\,V$. To compute with our fields, apply the bracket to the ambient matrix entries restricted to $G$, using real and imaginary parts if needed. These functions together detect every tangent vector since the inclusion is an immersion.

The derivative of $g\mapsto gY$ in direction $gX$ is $gXY$. The reverse term is $gYX$. We obtain

$$
[\widetilde X,\widetilde Y](g)=g(XY-YX).
$$

The bracket of smooth fields is a tangent field, so evaluating at $I$ proves that $[X,Y]=XY-YX$ lies in $\mathfrak g$. This matrix **commutator** is bilinear and antisymmetric. It satisfies the **Jacobi identity**

$$
[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0.
$$

Indeed $[X,[Y,Z]]=XYZ-XZY-YZX+ZYX$. Add the other two cyclic permutations. Each ordered triple product occurs once with each sign. A real vector space with such a bracket is a **Lie algebra**. Ordinary matrix multiplication need not keep us in the tangent space.

::: example Three trace-zero directions
In $\mathfrak{sl}(2,\mathbb R)$ use $E=E_{12}$, $F=E_{21}$ and $H=\operatorname{diag}(1,-1)$. Direct multiplication gives

$$
[E,F]=H,\quad[H,E]=2E,\quad[H,F]=-2F.
$$

For example $EF=E_{11}$ has trace one and $FE=E_{22}$ also has trace one. Their difference has trace zero, as required.
```check
Em=Matrix([[0,1],[0,0]])
Fm=Em.T
Hm=diag(1,-1)
same((Em*Fm-Fm*Em-Hm).norm(),0)
same((Hm*Em-Em*Hm-2*Em).norm(),0)
same((Hm*Fm-Fm*Hm+2*Fm).norm(),0)
```
:::

## A local coordinate system {#local}

The exponential restricts to a smooth map $\mathfrak g\to G$ by embeddedness and the theorem above. Its derivative at zero is the identity from $\mathfrak g$ to $T_IG$. The [inverse function theorem](../smooth-manifolds/module_03_EN.html#inverse) gives neighbourhoods of zero and $I$ on which it is a diffeomorphism. Choosing a basis of $\mathfrak g$ turns the local inverse into a chart.

This conclusion is local. The exponential curve of the unit-speed plane rotation generator has period $2\pi$, while matrices of negative determinant in $GL(n,\mathbb R)$ are missed entirely.

::: compute Four short moves
Use the two shear generators $E,F$ above. Since their squares vanish, their exponentials are exactly $I+tE$ and $I+tF$. Compute the group commutator $C(t)=e^{tE}e^{tF}e^{-tE}e^{-tF}$. Inspect $(C(t)-I)/t^2$.
```python
def mul(a, b):
    return [[sum(x*y for x, y in zip(row, col)) for col in zip(*b)]
            for row in a]

for t in (0.5, 0.125, 0.03125):
    c = [[1, 0], [0, 1]]
    for h in (t, -t):
        c = mul(c, [[1, h], [0, 1]])
        c = mul(c, [[1, 0], [h, 1]])
    print(t, [[(c[i][j]-(i == j))/t**2 for j in range(2)]
              for i in range(2)])
```
```output
0.5 [[1.25, -0.5], [0.5, -1.0]]
0.125 [[1.015625, -0.125], [0.125, -1.0]]
0.03125 [[1.0009765625, -0.03125], [0.03125, -1.0]]
```
The limiting diagonal has entries one and minus one. Here the factors are appended on the right starting at $I$, exactly the order of the left-invariant flows.
:::

## Exercises {#exercises}

:::: exercise A skew commutator {#ex-3-1} ★
If $X^\top=-X$ and $Y^\top=-Y$, prove $[X,Y]^\top=-[X,Y]$ directly.
::: solution nocheck
Transposition reverses product order. Thus $(XY-YX)^\top=Y^\top X^\top-X^\top Y^\top=YX-XY$. This also verifies bracket closure in $\mathfrak{so}(n)$ independently.
:::
::::

:::: exercise The first nonzero term {#ex-3-2} ★★
For the experiment multiply out $C(t)$ and verify the limit.
::: solution
The first two factors give rows $(1+t^2,t)$ and $(t,1)$. Right multiplication by $I-tE$ changes the second column to $(-t^3,1-t^2)^\top$. The last factor subtracts $t$ times that column from the first. Hence

$$
\frac{C(t)-I}{t^2}=\begin{pmatrix}1+t^2&-t\\t&-1\end{pmatrix}.
$$

This tends to $H$.
```check
M=eye(2)
for h in [t,-t]:
    M=M*(eye(2)+h*Em)*(eye(2)+h*Fm)
for value in ((M-eye(2))/t**2-Matrix([[1+t**2,-t],[t,-1]])):
    same(cancel(value),0)
```
:::
::::

:::: exercise Use right-invariant fields {#ex-3-3} ★★★
If $U_X(g)=Xg$ and $U_Y(g)=Yg$, compute $[U_X,U_Y](I)$.
::: solution nocheck
Differentiating $Yg$ along $Xg$ gives $YXg$. The reverse term is $XYg$. At the identity the bracket is $YX-XY=-[X,Y]$. Changing the invariant fields while retaining the vector field bracket convention reverses the sign.
:::
::::

## Check yourself {#quiz}

```quiz

? Which curve is the flow of $\widetilde X(g)=gX$ through $g$?
- [ ] $e^{tX}g$ for every $g$
- [x] $ge^{tX}$
- [ ] $g+tX$ for every $X$
> Differentiating gives the current matrix multiplied by $X$ on the right.

? What algebraic operation preserves $T_IG$ for every matrix Lie group?
- [x] $XY-YX$
- [ ] $XY$
- [ ] $X^{-1}$ for every tangent vector
> The commutator comes from the bracket of two left-invariant fields.

? What does $D\exp_0=I$ guarantee?
- [ ] Global uniqueness of every logarithm
- [ ] The group is connected
- [x] A local smooth inverse near the identity
> Apply the inverse function theorem at zero.
```
