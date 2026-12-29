---
title: Formula sheet
lead: Identify your space and the structure your map preserves before choosing a theorem.
---

## Motions and curves {#curves}

For a [plane isometry](module_01_EN.html#axes),

$$
f(p)=Ap+b,\qquad A^\mathsf T A=I.
$$

The inverse sends $q$ to $A^\mathsf T(q-b)$. The determinant of the linear part is $1$ for a motion preserving orientation and $-1$ for one reversing it.

For a continuously differentiable [plane curve](module_02_EN.html#length) $\gamma(t)=(x(t),y(t))$ the speed is $v=\|\gamma'\|$ and the length on $[a,b]$ is

$$
L=\int_a^b\sqrt{x'^2+y'^2}\,dt.
$$

For a twice continuously differentiable regular curve with $v>0$, $T=\gamma'/v$ is the unit tangent and the unsigned [curvature](module_02_EN.html#curvature) is

$$
\kappa=\frac{\|T'\|}{v}
=\frac{|x'y''-y'x''|}{v^3}.
$$

## Local tests {#local}

| Object | Condition |
|---|---|
| [Open ball](module_03_EN.html#metric) | $B(x,r)=\{y:d(x,y)<r\}$ for $r>0$. |
| [Limit](module_03_EN.html#limit) | $x_n\to p$ if every ball about $p$ contains all sufficiently late terms. |
| [Openness](module_04_EN.html#open) | In a metric space, each point of the set is the centre of an open ball contained in the set. |
| [Boundary](module_04_EN.html#relative) | $\partial A=\overline A\setminus\operatorname{int}A$ in the chosen space. |
| [Continuity](module_05_EN.html#preimage) | Every open set in the target has an open preimage. |

## Global theorems {#global}

- [Compactness](module_06_EN.html#covers) passes to closed subsets and continuous images. In Euclidean space it is equivalent to being closed and bounded.
- [Extrema](module_06_EN.html#extrema) exist for continuous real-valued functions on nonempty compact spaces. Continuous maps from compact metric spaces to metric spaces are uniformly continuous.
- A continuous bijection from a compact space to a metric space is a [homeomorphism](module_06_EN.html#ex-6-3).
- [Path connectedness](module_07_EN.html#paths) implies connectedness. Both properties pass to continuous images. A connected subset of $\R$ contains every number between any two of its points.
- A finite polygonal decomposition of a closed surface gives [Euler characteristic](module_08_EN.html#euler) $\chi=V-E+F$. The sphere has $\chi=2$ and the torus has $\chi=0$.
