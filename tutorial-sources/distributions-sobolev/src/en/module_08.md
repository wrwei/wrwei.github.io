---
title: Resolving a point source with finite elements
part: 4
minutes: 100
needs: Modules 5–7, linear systems and orthogonality
lead: A computation can return every nodal temperature exactly and still miss the hottest point. Build a solver, measure its error between nodes and decide where an extra node belongs.
goals:
  - Assemble a stiffness matrix and a point load without replacing the load by a density
  - Prove best approximation in the energy norm
  - Predict the error exactly and test mesh refinement
---

## Replace the space of trial functions {#galerkin}

Use the [composite rod](module_07_EN.html#rod) with a unit heater at $c=1/3$. Can a computation detect this source on a grid of quarters? There is no ordinary density to sample. Even for the shrinking pulses in Module 1, all five nodes of this grid would eventually register zero since none lies at $c$. The weak formulation already tells us how to apply the load to each candidate test.

Choose nodes $0=x_0<x_1<\cdots<x_n=1$ with $1/2$ among them. Write $h_i=x_i-x_{i-1}$ and $k_i$ for the constant conductivity in the interior of element $[x_{i-1},x_i]$. Let $V_h$ consist of continuous functions that are affine on each element and vanish at $0$ and $1$. These belong to $V=H_0^1(0,1)$ because their weak derivatives are piecewise constant and the traces vanish. Seek the **Galerkin solution**
$$
u_h\in V_h,\qquad a(u_h,v_h)=v_h(c)\quad(v_h\in V_h),\qquad
a(w,v)=\int_0^1kw'v'.
$$
This finite-dimensional subspace is closed. The energy norm $\norm w_a=\sqrt{a(w,w)}$ is equivalent to the slope norm since $1\le k\le4$. Subtracting from the exact equation gives $a(u-u_h,v_h)=0$ for every $v_h\in V_h$. This says $u_h$ is the orthogonal projection of $u$ onto $V_h$ in the energy inner product, so it exists uniquely. For every $w_h\in V_h$,
$$
\norm{u-w_h}_a^2=\norm{u-u_h}_a^2+\norm{u_h-w_h}_a^2.
$$
The first term is the least squared error attainable on this mesh. This separates the choice of approximation space from roundoff in the linear solver.

## Assemble the equations {#matrix}

The hat $\varphi_j$ is one at interior node $j$, zero at all other nodes and linear between them. Testing with each hat and writing $u_h=\sum_{j=1}^{n-1}U_j\varphi_j$ gives $KU=b$ with $K_{ij}=a(\varphi_j,\varphi_i)$ and $b_i=\varphi_i(c)$. For a nonzero vector $U$, the corresponding function has positive energy $U^\top KU$. This proves positive definiteness.

On one element only its endpoint shape functions are active. Their slopes are $-1/h_i,1/h_i$. Integrate their weighted products and add the resulting block at the two node indices, omitting rows and columns of the fixed ends. If $c\in[x_{i-1},x_i]$ define $\theta=(c-x_{i-1})/h_i$. The local contributions are
$$
K^{(i)}=\frac{k_i}{h_i}\begin{pmatrix}1&-1\\-1&1\end{pmatrix},
\qquad b^{(i)}=\binom{1-\theta}{\theta}.
$$
Only the element containing the source contributes to the load. When $c$ is a node, assign the unit load there once. On four equal elements the full interior system is
$$
\begin{pmatrix}
8&-4&0\\-4&20&-16\\0&-16&32
\end{pmatrix}U
=\begin{pmatrix}2/3\\1/3\\0\end{pmatrix},
\qquad U=\begin{pmatrix}7/60\\1/15\\1/30\end{pmatrix}.
$$

## Why all the nodes are correct {#exact}

Let $I_hu$ interpolate the exact nodal values. On each element $kv_h'$ is constant, so
$$
\int_{x_{i-1}}^{x_i} k(u-I_hu)'v_h'
=k_iv_h'\big[(u-I_hu)(x_i)-(u-I_hu)(x_{i-1})\big]=0 .
$$
Summing gives Galerkin orthogonality, hence $u_h=I_hu$ by uniqueness. This relies on one dimension and constant conductivity within each element. It is unsafe to infer the same property on a mesh that crosses a seam inside an element.

Only the source element can contain an unresolved corner. In this project its conductivity is one. For element length $h$ the true slopes $s_L,s_R$ satisfy $s_L-s_R=1$, and the interpolated slope is $\theta s_L+(1-\theta)s_R$. Thus
$$
\norm{u-u_h}_a^2
=h\{\theta(1-\theta)^2+(1-\theta)\theta^2\}
=h\theta(1-\theta).
$$
There is a second way to measure this error. With $e=u-u_h$, orthogonality and the exact equation give $\norm e_a^2=a(u,e)=e(c)$. The missing temperature **at the true source** equals the squared energy error. It need not equal the difference between the two maximum values since the computed maximum may occur elsewhere.

## Project and decision {#project}

::: compute Solve the assembled problem using rational arithmetic
The system is tridiagonal. Store its diagonal and neighbouring entries, eliminate from left to right, then substitute backwards. Positive definiteness ensures positive pivots. Compare a uniform mesh to one augmented by the source point. Print element count, computed temperature at $c$, squared energy error from the stiffness work, and the independently predicted error.
```python
from fractions import Fraction as F
from bisect import bisect_left

c, seam, peak = F(1,3), F(1,2), F(7,45)

def solve(nodes):
    w = [(1 if b <= seam else 4)/(b-a)
         for a,b in zip(nodes, nodes[1:])]
    m = len(nodes)-2
    diag = [w[i]+w[i+1] for i in range(m)]
    off = [-w[i] for i in range(1,m)]
    i = bisect_left(nodes, c)
    h = nodes[i]-nodes[i-1]
    theta = (c-nodes[i-1])/h
    b = [F(0)] * (m+2)
    b[i-1], b[i] = 1-theta, theta
    rhs = b[1:-1]
    for j in range(1,m):
        factor = off[j-1]/diag[j-1]
        diag[j] -= factor*off[j-1]
        rhs[j] -= factor*rhs[j-1]
    u = [F(0)] * (m+2)
    for j in range(m-1,-1,-1):
        r = rhs[j] if j+1 == m else rhs[j]-off[j]*u[j+2]
        u[j+1] = r/diag[j]
    reading = sum(x*y for x,y in zip(b,u))
    work = sum(a*(y-x)**2 for a,x,y in zip(w,u,u[1:]))
    predicted = h*theta*(1-theta)
    assert work == reading and peak-work == predicted
    print(m+1, reading, peak-work, predicted)

for n in (2, 4, 8, 16, 32):
    mesh = [F(j,n) for j in range(n+1)]
    solve(mesh)
    solve(sorted(mesh+[c]))
```
```output
2 2/45 1/9 1/9
3 7/45 0 0
4 1/10 1/18 1/18
5 7/45 0 0
8 23/180 1/36 1/36
9 7/45 0 0
16 17/120 1/72 1/72
17 7/45 0 0
32 107/720 1/144 1/144
33 7/45 0 0
```
When $n$ is a power of two, $\theta$ alternates between $1/3$ and $2/3$. The squared error is $2/(9n)$. Doubling the mesh count reduces the energy norm error by a factor of $\sqrt2$. Adding the one missing corner makes the result exact for this piecewise constant material and pure point source.
:::

The decision is to place nodes at **both** material interfaces and known point sources. With distributed heating the exact profile can curve even inside an aligned element. Then a refinement study remains necessary. The argument above provides an exact benchmark for checking signs, assembly and the treatment of concentrated loads before that extension.

::: widget name=heater-mesh
Start with four equal elements, $c=8/24$ and right conductivity four. Try six elements, then eight. Does increasing the element count always reduce the error? Return to four elements and compare $c=9/24$ with $c=15/24$. Both positions bisect an element. Why are the two orange gaps different?

With six elements the heater is a node. With eight it lies two thirds of the way through the third element, so the squared error returns to $1/36$. These two meshes are not nested. By contrast bisecting **every** old element preserves the old trial space inside the new one, so the best error cannot increase. For a unit source in material $k_i$ the slope jump has magnitude $1/k_i$ and the squared error is weighted by $k_i$, giving $h\theta(1-\theta)/k_i$. The two midpoint gaps are therefore $1/16$ and $1/64$. The dashed vertical line marks the material division. The scale follows the true peak.
:::

## Exercises {#exercises}

:::: exercise A point value between nodes {#ex-8-1} ★
Check the four-element solution against the system. Compare $u_h(c)$ with $\max u_h$ and the true peak.
::: solution
Multiplication gives $(2/3,1/3,0)^\top$. Interpolation yields $u_h(c)=1/10$, whereas $\max u_h=7/60$ at $1/4$. The true peak $7/45$ exceeds the source reading by $1/18$.
```check
K=Matrix([[8,-4,0],[-4,20,-16],[0,-16,32]])
U=Matrix([7,4,2])/60
b=Matrix([2,1,0])/3
same(K*U,b)
same(b.dot(U),Rational(1,10))
same(Rational(7,45)-b.dot(U),Rational(1,18))
```
:::
::::

:::: exercise Move and scale the source {#ex-8-2} ★★
For a source of power $P$ in an element of conductivity $k$ and length $h$, find the squared energy error if the mesh contains all seams and there is no other source.
::: solution
The slope difference is $P/k$ and the integral is weighted by $k$. Hence the squared error is $P^2h\theta(1-\theta)/k$. Orthogonality now gives $P e(c)$ for the same quantity.
```check
same(z*(x*(1-x)**2+(1-x)*x**2)*(y/z)**2,y**2*x*(1-x)/z)
```
:::
::::

:::: exercise A missed interface {#ex-8-3} ★★★
Consider the source-free rod with endpoints zero and one, $k=1$ up to $1/4$ and $k=4$ thereafter. Use two equal elements and exact integration. Compare the computed and exact values at $1/2$.
::: solution
The exact value is the resistance ratio $(1/4+1/16)/(1/4+3/16)=5/7$. For the left element the stiffness multiplier is $(1/4+4/4)/(1/2)^2=5$, and for the right it is $8$. Thus the discrete equation $5U+8(U-1)=0$ gives $8/13$. With variable conductivity inside an element, the weighted test slope can no longer be pulled outside its integral.
```check
same((Rational(1,4)+Rational(1,16))/(Rational(1,4)+Rational(3,16)),Rational(5,7))
same(solve(5*x+8*(x-1),x)[0],Rational(8,13))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What gives the load vector for a unit point source?
- [ ] Samples of a density at the nodes
- [x] Hat function values at the source
- [ ] The element lengths alone
> The distribution acts directly on each test.

? Which error is minimised by this Galerkin solution?
- [ ] Maximum slope error
- [ ] Maximum temperature error in all problems
- [x] The energy norm of the error
> The solution error is orthogonal to the trial space in the energy inner product.

? Why is the solution exact when both corners are mesh nodes in the project?
- [x] The exact profile lies in the trial space.
- [ ] All finite element solutions are exact.
- [ ] The point source disappears.
> Orthogonal projection leaves a member of the subspace fixed.
```
