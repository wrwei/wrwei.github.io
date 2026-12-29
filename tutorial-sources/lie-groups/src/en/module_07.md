---
title: Orbits and stabilisers
part: 3
minutes: 90
needs: Group actions, regular level sets and linear rank
lead: A three-parameter rotation can aim a camera in any direction on a two-dimensional sphere. Where did the third parameter go? Study the motions that leave the view direction unchanged.
goals:
  - Describe a group orbit using the cosets of a stabiliser
  - Prove constant rank for an orbit map and identify its kernel
  - Explain the sphere as a quotient of the rotation group
---

## Which motions are indistinguishable? {#orbit}

A smooth **left action** of $G$ on a manifold $M$ is a smooth map $(g,p)\mapsto g\cdot p$ satisfying $I\cdot p=p$ and $(gh)\cdot p=g\cdot(h\cdot p)$. For fixed $g$, the map $a_g(p)=g\cdot p$ is a diffeomorphism with inverse $a_{g^{-1}}$. For fixed $p$ define the orbit map and stabiliser

$$
\begin{aligned}
\Phi_p(g)&=g\cdot p,\\
G_p&=\{g:g\cdot p=p\}.
\end{aligned}
$$

Its image $\Phi_p(G)=G\cdot p$ is the **orbit**. The stabiliser is a subgroup since products and inverses of motions fixing $p$ also fix $p$. If $g\cdot p=h\cdot p$, applying $h^{-1}$ gives $h^{-1}g\in G_p$, or $g\in hG_p$. The converse follows by applying the action law. Thus the left cosets correspond bijectively to points of the orbit.

At this stage $G/G_p$ denotes a set of cosets. It need not carry a quotient group law because $G_p$ need not be normal. We can always equip it with the quotient topology, declaring a set open if its preimage under $g\mapsto gG_p$ is open in $G$.

## Why the orbit map has constant rank {#rank}

For each $g$ the identity $\Phi_p\circ L_g=a_g\circ\Phi_p$ follows directly from the action law. Differentiating at $I$ gives

$$
d(\Phi_p)_g\circ d(L_g)_I
=d(a_g)_p\circ d(\Phi_p)_I.
$$

Both translation and the action by fixed $g$ have invertible differentials. Therefore the rank is the same at every group element. Denote it by $r$.

::: theorem A stabiliser is an embedded subgroup
For a smooth action of a matrix Lie group $G$ the stabiliser $G_p$ is an embedded Lie subgroup. Its tangent space at $I$ is $\ker d(\Phi_p)_I$, and its dimension is $\dim G-r$.
:::
::: proof
Consider any smooth map of constant rank $r$ in coordinates near one point of a fibre. Reorder input and output coordinates so the first $r$ outputs have an invertible derivative block in the first $r$ inputs. Use these outputs together with the remaining inputs as new source coordinates $(u,v)$ by the inverse function theorem. The map now has the form

$$
(u,v)\longmapsto (u,h(u,v)).
$$

The first $r$ columns of the Jacobian are independent, with identity block on top. Every $v$ column has zero top block and must be a combination of the first $r$ columns. It can only be zero. On a small product of open balls this implies $h$ is independent of $v$ by integrating along segments. The same reasoning for $r=0$ says the map is locally constant.

The fibre is the coordinate slice $u=u_0$ with tangent space the differential kernel. Apply this argument at each point of $\Phi_p^{-1}(\{p\})=G_p$. The slice has dimension $\dim G-r$, and the group operations restrict smoothly by embeddedness.
:::

The image directions arising from initial group velocities are $d(\Phi_p)_I X=\left.\frac{d}{dt}\right|_0 e^{tX}\cdot p$. The local form above explains their dimension. Constant rank by itself does not guarantee the entire orbit is embedded with its subspace topology.

## Aim a camera {#sphere}

Let $SO(3)$ act on $S^2$ by matrix multiplication. Every unit vector $p$ is the image of $e_3$. Choose a unit $b$ perpendicular to $p$. Then $b,p\times b,p$ form a right-handed orthonormal basis, since $b\times(p\times b)=p$. The matrix with these columns is a rotation sending $e_3$ to $p$.

The stabiliser of $e_3$ consists of rotations of the perpendicular plane. In block form these are $\operatorname{diag}(A,1)$ with $A\in SO(2)$. At the identity,

$$
d(\Phi_{e_3})_I(\widehat u)
=u\times e_3=(u_2,-u_1,0).
$$

The kernel is the axis direction, accounting for one parameter of roll. The other two change the view direction. The induced bijection $SO(3)/SO(2)\to S^2$ is continuous by the quotient topology. The group $SO(3)$ is closed by its defining equations and bounded since its columns are unit vectors, so is compact. Its quotient is compact, and the sphere is Hausdorff. The continuous bijection is therefore a homeomorphism.

::: compute Change roll while holding the view fixed
Build the first and third columns of $R_y(\theta)R_z(\phi)$. The rightmost rotation fixes $e_3$. Thus the final view direction stays fixed while the image of $e_1$ turns.
```python
from math import sin, cos, pi

def clean(v):
    return tuple(round(a, 4) if abs(a) > 1e-12 else 0 for a in v)

theta = pi/3
for phi in (0, pi/2, pi, 3*pi/2):
    side = cos(theta)*cos(phi), sin(phi), -sin(theta)*cos(phi)
    view = sin(theta), 0, cos(theta)
    dot = sum(x*y for x, y in zip(side, view))
    print(clean(side), clean(view), abs(dot) < 1e-12)
```
```output
(0.5, 0, -0.866) (0.866, 0, 0.5) True
(0, 1.0, 0) (0.866, 0, 0.5) True
(-0.5, 0, 0.866) (0.866, 0, 0.5) True
(0, -1.0, 0) (0.866, 0, 0.5) True
```
Reverse the two factors on paper. The new view direction is $R_z(\phi)(\sin\theta,0,\cos\theta)^\top$. Why does it now depend on $\phi$ whenever $\sin\theta\ne0$? What happens if the camera still points along the vertical axis?
:::

## Exercises {#exercises}

:::: exercise A velocity that tilts the view {#ex-7-1} ★
Find every $u$ with $u\times e_3=(2,-3,0)$.
::: solution
Compare $u_2=2$ and $-u_1=-3$. The solutions are $(3,2,t)$ with $t$ arbitrary. The free component lies in the stabiliser algebra.
```check
w=Matrix([3,2,t]).cross(Matrix([0,0,1]))
same((w-Matrix([2,-3,0])).norm(),0)
```
:::
::::

:::: exercise Why the sphere quotient has no induced group law {#ex-7-2} ★★
Show that the subgroup fixing $e_3$ is not normal in $SO(3)$.
::: solution nocheck
Conjugation by a rotation sending $e_3$ to $e_1$ takes the stabiliser to the stabiliser of $e_1$. This follows by applying $ghg^{-1}$ to $ge_3$, and the reverse inclusion uses $g^{-1}$. A positive quarter-turn about $e_1$ fixes $e_1$ and moves $e_3$. Thus the subgroups differ.
:::
::::

:::: exercise Stabilising an unoriented line {#ex-7-3} ★★★
Let $K$ be the subgroup of rotations sending the line $\mathbb R e_3$ to itself. Show that $K$ is the union of exactly two left cosets of the stabiliser $H$ of $e_3$ and has the same tangent space at $I$.
::: solution nocheck
A rotation preserving the line sends $e_3$ to $e_3$ or $-e_3$. The first case gives $H$. Choose a half-turn $g$ about $e_1$, which sends $e_3$ to $-e_3$. The second case gives $gH$ by the orbit fibre calculation. Near $I$ continuity excludes a jump to $-e_3$, so $K$ agrees locally with $H$ and has the same tangent space there.
:::
::::

## Check yourself {#quiz}

```quiz

? Which coset is the fibre of $\Phi_p$ through $g$?
- [x] $gG_p$
- [ ] $G_pg$ for every action
- [ ] $G_p$ for every $g$
> The equation $h\cdot p=g\cdot p$ gives $g^{-1}h\in G_p$.

? Why is the orbit map's rank constant?
- [ ] The stabiliser is always finite
- [x] Its differentials are related by invertible differentials
- [ ] Every group is compact
> Use left translation in the group and the action on the target.

? How many infinitesimal degrees of freedom remain after fixing a view direction in $SO(3)$?
- [ ] Two
- [ ] Three
- [x] One
> Rotation about the view axis leaves the view direction fixed.
```
