---
title: Implicit functions and constant rank
part: 2
minutes: 90
needs: Modules 2–4, matrix rank and block matrices
lead: An equation can specify a smooth curve even when the coordinate you first try to solve for stops working. Rank tells you when a different choice will succeed.
goals:
  - Solve systems locally by inverting a block map
  - Recover the tangent directions to a regular level set
  - Derive the local normal form of a constant-rank map
---

## Keep the parameters and replace the unknowns {#implicit}

Suppose $F(x,y)=0$ is a system of $m$ equations, with $x\in\R^p$ treated as parameters and $y\in\R^m$ as unknowns. At a known solution $(a,b)$ we want a whole family of nearby solutions. The idea is to replace $y$ by the residual $F(x,y)$ while retaining $x$.

::: theorem Implicit function theorem
Let $F$ be $C^r$, $r\ge1$, on an open neighbourhood of $(a,b)$, with $F(a,b)=0$ and $D_y F(a,b)$ invertible. There are open neighbourhoods $X,Y$ of $a,b$ and a $C^r$ function $\phi:X\to Y$ such that in $X\times Y$ the equation holds exactly at $y=\phi(x)$. Moreover
$$
D\phi(x)=-[D_yF(x,\phi(x))]^{-1}D_xF(x,\phi(x)).
$$
:::
::: proof
Set $\Phi(x,y)=(x,F(x,y))$. Its derivative has block form
$$
D\Phi=\begin{pmatrix}I&0\\D_xF&D_yF\end{pmatrix}.
$$
It is invertible at $(a,b)$, so Module 4 supplies a local inverse near $(a,0)$. The first component is forced, giving $\Phi^{-1}(x,z)=(x,\psi(x,z))$. Choose a product of open balls $X_0\times Y$ around $(a,b)$ inside the neighbourhood of injectivity. Shrink $X_0$ to $X$ so $(x,0)$ is in the inverse domain and $\phi(x)=\psi(x,0)$ lies in $Y$, using continuity at $(a,0)$. This gives existence and uniqueness in the stated product. Differentiate $F(x,\phi(x))=0$ to obtain $D_xF+D_yF D\phi=0$. The lower diagonal block stays invertible there since $D\Phi$ is invertible.
:::

## What fails at a turning point? {#fold}

Take $F(s,y)=y^2-s$. Near $(1,1)$ the positive branch $y=\sqrt s$ has derivative $1/(2y)$. Near $(1,-1)$ the same implicit formula gives a negative derivative. At $(0,0)$, $F_y=0$. There is no graph of all nearby solutions over an open interval about $s=0$, since negative $s$ gives no solution and positive $s$ gives two. Yet $F_s=-1$, and solving for $s=y^2$ works without difficulty. The solution curve is smooth throughout. Its projection onto the $s$ coordinate folds back.

::: compute Test a derivative near the fold
On the positive branch, double $s$ and compare the true increment with the derivative prediction. Then use a one-percent increment. Rationalise the difference of square roots to avoid subtractive cancellation.
```python
from math import sqrt

for s in (1, .01, .0001):
    row = []
    for fraction in (1, .01):
        d = fraction*s
        change = d/(sqrt(s+d)+sqrt(s))
        linear = d/(2*sqrt(s))
        row.append(f"{(linear-change)/change:.7f}")
    print(f"{s:.4f} {1/(2*sqrt(s)):.3f}", *row)
```
```output
1.0000 0.500 0.2071068 0.0024938
0.0100 5.000 0.2071068 0.0024938
0.0001 50.000 0.2071068 0.0024938
```
The derivative grows without bound as $s$ shrinks. The relative prediction error is $(\sqrt{1+d/s}-1)/2$, controlled by the relative step. Merely making the absolute step small while keeping $d=s$ leaves a fixed relative error.
:::

## Which velocities are possible? {#tangent}

Let $G:U\subset\R^n\to\R^m$ be $C^1$ and $DG(a)$ have rank $m$. After a coordinate permutation choose $m$ dependent coordinates with invertible partial matrix. Apply the theorem to $G-G(a)$. The level set near $a$ is a graph over $n-m$ independent coordinates. A velocity $v$ of a differentiable curve in the level set through $a$ satisfies $DG(a)v=0$ by the chain rule.

Conversely write $a=(x_0,y_0)$ and $v=(u,w)$ in these coordinates. The kernel equation forces $w=D\phi(x_0)u$. The curve $(x_0+tu,\phi(x_0+tu))$ realises that velocity. Thus the tangent space is **exactly** $\ker DG(a)$. If rank fails the kernel may overestimate possible velocities. At zero the level $x^2+y^2=0$ is a point although the derivative vanishes on every vector.

## Redundant measurements {#rank}

Suppose now $G$ has **constant rank** $k$ in a neighbourhood of $a$. We show that suitable local $C^1$ coordinate changes in source and target turn it into $(u,v)\mapsto(u,0)$ with $u\in\R^k$. At rank zero the segment estimate makes $G$ constant on a small ball. For $k>0$ permute coordinates to place an invertible $k\times k$ minor first. Write $G=(G_1,G_2)$ with $G_1$ the first $k$ components, and use $(u,v)=(G_1(x,y),y)$ as source coordinates by Module 4.

In these coordinates $G$ becomes $(u,H(u,v))$. Its derivative has first block row $(I,0)$ and lower block row $(D_uH,D_vH)$. Rank is unchanged by invertible coordinate changes. Any nonzero column of $D_vH$ would supply a new independent direction beyond the first $k$ columns. Thus $D_vH=0$ throughout a small product of balls. Integrating along each $v$ segment gives $H(u,v)=h(u)$. Finally change target coordinates by $(u,z)\mapsto(u,z-h(u))$, invertible by adding $h(u)$ back. Rank at just one point would give no such conclusion, as $y\mapsto y^2$ at zero illustrates.

## Exercises {#exercises}

:::: exercise A local branch {#ex-5-1} ★
For $y^3+xy=2$ compute $y'$ and $y''$ at $(1,1)$.
::: solution
Since $3y^2+x=4$ there, a smooth branch exists. Differentiation gives $(3y^2+x)y'=-y$ and $(3y^2+x)y''=-6y(y')^2-2y'$. Hence $y'=-1/4$ and $y''=1/32$.
```check
p=-S.One/4
same((-6*p**2-2*p)/4,S.One/32)
```
:::
::::

:::: exercise A tangent line in space {#ex-5-2} ★★
For $x^2+y^2+z^2=1$ and $x+z=1$, find the tangent space and the tangent line to their intersection at $(1,0,0)$.
::: solution
The rows $(2,0,0)$ and $(1,0,1)$ are independent. Their common kernel consists of $(0,t,0)$, and regularity guarantees actual curves with those velocities. Translating this tangent space to the point gives the tangent line $(1,t,0)$ for $t\in\R$.
```check
A=Matrix([[2,0,0],[1,0,1]])
same(A.rank(),2)
same(A*Matrix([0,t,0]),zeros(2,1))
```
:::
::::

:::: exercise Remove a redundancy {#ex-5-3} ★★★
Reduce $G(x,y)=(xe^y,x^2e^{2y})$ to constant-rank normal form by explicit coordinate changes.
::: solution nocheck
Take $u=xe^y$, $v=y$, with inverse $x=ue^{-v}$, $y=v$. The map is now $(u,u^2)$. Subtract the square of the first target coordinate from the second to get $(u,0)$. Both changes work globally in this example.
:::
::::

## Check yourself {#quiz}

```quiz
? Which block must be invertible to solve for $y$ by the theorem?
- [ ] $D_xF$
- [ ] $F(a,b)$
- [x] $D_yF$
> Retain the parameters and replace the unknowns.

? Which space gives tangent velocities at a regular level?
- [x] $\ker DG(a)$
- [ ] $\operatorname{im} DG(a)$
- [ ] All output vectors
> The graph supplies a curve for each kernel vector.

? Why is a neighbourhood rank hypothesis important?
- [ ] It forces the map to be linear in the original coordinates.
- [x] It makes the redundant derivatives vanish throughout a product neighbourhood.
- [ ] It guarantees a global inverse.
> The segment argument uses every intermediate point.
```
