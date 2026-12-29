---
title: Nonlinear stability and Lyapunov functions
part: 3
minutes: 110
needs: Modules 3 and 4, gradients and compactness
lead: Prove convergence without solving the trajectory, then find the extra argument needed when energy can stop decreasing for an instant.
goals:
  - Turn a scalar function into a stability proof
  - Justify local linearisation when all modes decay
  - Prove convergence of a damped pendulum inside an energy barrier
---

## Replace trajectories by level sets {#criterion}

Let $\dot x=f(x)$ on an open subset of $\R^d$ containing zero, with $f$ continuously differentiable and $f(0)=0$. Translate coordinates first if the equilibrium lies elsewhere. Use the stability definitions of Module 2 with all real times $t\ge0$ in place of iteration numbers, requiring forward existence for the nearby solutions.

A $C^1$ function $V$ is **positive definite near zero** if $V(0)=0$ and $V(x)>0$ for all sufficiently small $x\ne0$. Its derivative along the field can be evaluated at any state, before computing a trajectory.
$$
\dot V(x)=\nabla V(x)\cdot f(x).
$$
If $\dot V\le0$, trajectories can only cross level sets towards lower values or stay on them. The level sets need not be spheres.

::: theorem Lyapunov's direct method
For $V$ positive definite near zero, $\dot V\le0$ nearby implies stability. If instead $\dot V(x)<0$ for every sufficiently small $x\ne0$, the origin is asymptotically stable.
:::

::: proof
Take a sufficiently small radius $\varepsilon$ so the closed ball lies where the hypotheses hold. Compactness gives $m=\min_{\norm x=\varepsilon}V(x)>0$. By continuity there is a smaller ball where $V<m$. Solutions starting there cannot first reach the sphere since $V$ never increases on the way. They exist for all future time by the compact continuation criterion of Module 3. This proves stability.

Under strict decrease, $V(x(t))$ tends to some $\ell\ge0$. If $\ell>0$, the trajectory stays in the compact set inside the closed ball where $V\ge\ell$. This set excludes zero, so the maximum of $\dot V$ there is strictly negative. Integration would force $V$ below zero, a contradiction. Hence $\ell=0$. Any subsequence staying a positive distance from zero would have a convergent subsequence in the ball with nonzero limit and $V=0$, again impossible.
:::

A useful quantitative version is $\dot V\le-\gamma V$ with $\gamma>0$. Differentiate $e^{\gamma t}V(x(t))$ to obtain $V(x(t))\le e^{-\gamma t}V(x_0)$. If $V$ is comparable to squared distance, the resulting distance estimate involves $e^{-\gamma t/2}$.

## Construct a quadratic function from a decaying linear flow {#linearisation}

Write $A=Df(0)$ for the Jacobian and $f(x)=Ax+R(x)$ with $\norm{R(x)}/\norm x\to0$. Suppose $\norm{e^{At}}\le M e^{-\beta t}$ for $t\ge0$ with $M,\beta>0$. Module 4 proves such a bound for a planar sink, since a polynomial factor times a decaying exponential is bounded by a slower decaying exponential times a constant. In higher dimensions the same statement follows from the Jordan form when every eigenvalue has negative real part.

Define a symmetric matrix by integrating the energy of the linear flow,
$$
P=\int_0^\infty e^{A^\top t}e^{At}\,\dd t .
$$
The exponential bound gives convergence. For $x\ne0$ the integral of $\norm{e^{At}x}^2$ is positive since at time zero the integrand is positive. Thus $P$ is positive definite. Differentiate the integrand and integrate from zero to infinity to get
$$
A^\top P+PA=-I.
$$
Now set $V(x)=x^\top P x$. Along the nonlinear flow, with Euclidean norms and the induced matrix norm,
$$
\dot V=-\norm x^2+2x^\top P R(x)
\le-\norm x^2+2\norm P\norm x\norm{R(x)}
\le-\tfrac12\norm x^2
$$
for sufficiently small $x$. This proves local asymptotic stability. Since $V\le\norm P\norm x^2$ and $V\ge\lambda_{\min}(P)\norm x^2$, it also gives local exponential decay. The reasoning allows transient growth in Euclidean norm.

## When the derivative can vanish {#invariance}

Nonpositive $\dot V$ alone can describe a centre with closed orbits. To prove convergence we must ask which trajectories can **stay** where $\dot V=0$.

::: theorem A compact invariance argument
Suppose $K$ is compact and forward invariant, and $\dot V\le0$ on $K$. Every limit point $p$ of a trajectory in $K$ along times $t_n\to\infty$ starts a forward trajectory entirely in $\{\dot V=0\}\cap K$.
:::

::: proof
The scalar $V(x(t))$ decreases weakly to a finite limit $\ell$ by compactness. If $x(t_n)\to p$, continuity of the flow in initial conditions for a $C^1$ field gives $x(t_n+s)\to\Phi_s(p)$ for each fixed $s\ge0$. Apply continuity of $V$ to obtain $V(\Phi_s(p))=\ell$ for every $s\ge0$. Differentiation gives the conclusion.
:::

## A damped pendulum {#pendulum}

Use the unwrapped angle $\theta$ and angular velocity $v$ in the equations $\dot\theta=v$ and $\dot v=-\sin\theta-bv$ with $b>0$. The mechanical energy satisfies
$$
V=1-\cos\theta+\tfrac12 v^2,\qquad
\dot V=\sin\theta\,v+v(-\sin\theta-bv)=-bv^2 .
$$
For $0<E<2$ consider $K=\{(\theta,v):\abs\theta\le\pi,\ V\le E\}$. It is compact since $\abs v\le\sqrt{2E}$. Energy cannot increase, and reaching $\theta=\pm\pi$ would require energy at least two. Thus $K$ is forward invariant. Although $\dot V=0$ everywhere on $v=0$, a trajectory staying there also needs $\dot v=-\sin\theta=0$. In $K$ only the origin qualifies. Every forward limit point is therefore zero, and compactness forces convergence.

::: compute Energy loss along an approximate trajectory
Use a midpoint step and accumulate the predicted dissipation $b\int v^2\,\dd t$. Compare the energy balance at the same final time under refinement.
```python
from math import cos, sin

def energy(q, v):
    return 1-cos(q)+v*v/2

for n in (100, 200, 400, 800):
    h, b = 10/n, 0.4
    q, v, loss = 1.5, 0.0, 0.0
    start = energy(q,v)
    for j in range(n):
        qm = q+h*v/2
        vm = v-h*(sin(q)+b*v)/2
        q, v = q+h*vm, v-h*(sin(qm)+b*vm)
        loss += h*b*vm**2
    end = energy(q,v)
    print(n, f"{end:.7f}", f"{abs(end+loss-start):.3e}")
```
```output
100 0.0180866 1.303e-03
200 0.0182151 3.704e-04
400 0.0182510 9.807e-05
800 0.0182604 2.519e-05
```
The second number is the remaining energy, and the third is a numerical balance error. The proof of long-time convergence relied on the exact equations and compactness.
:::

## Exercises {#exercises}

:::: exercise A radial test {#ex-5-1} ★
For $\dot x=-x^3-y$, $\dot y=x-y^3$ use $V=(x^2+y^2)/2$ to determine the basin of the origin.
::: solution
We obtain $\dot V=-x^4-y^4<0$ off zero. Every closed ball centred at zero is a compact forward invariant sublevel set. Apply the strict decrease argument to each such ball to obtain convergence from every point in the plane.
```check
same(x*(-x**3-y)+y*(x-y**3),-x**4-y**4)
```
:::
::::

:::: exercise Tilt the level sets {#ex-5-2} ★★
Find a symmetric $P$ satisfying $A^\top P+PA=-I$ for $A=\begin{pmatrix}-1&2\\0&-1\end{pmatrix}$ and verify positive definiteness.
::: solution
Writing the entries of $P$ as $p,q,q,r$ in row order gives $2p=1$, $2p-2q=0$, $4q-2r=-1$. Thus $P=\frac12\begin{pmatrix}1&1\\1&3\end{pmatrix}$. Its leading minors are $1/2$ and $1/2$, both positive.
```check
A = Matrix([[-1,2],[0,-1]])
P = Matrix([[1,1],[1,3]])/2
same(A.T*P+P*A,-eye(2))
same(P.det(),S.Half)
```
:::
::::

:::: exercise When the barrier includes the top {#ex-5-3} ★★★
Why can we no longer claim convergence of every pendulum state in the displayed set to zero when $E=2$? Is nonincrease of energy lost?
::: solution nocheck
The set now contains $(\pi,0)$ and $(-\pi,0)$, stationary inverted pendulums of energy two. They stay where $\dot V=0$. The energy formula remains valid. The argument identifying the origin as the only invariant trajectory inside the zero-derivative set fails.
:::
::::

## Check yourself {#quiz}

```quiz
? Which property of a positive definite $V$ gives stability by the direct method?
- [ ] $\dot V>0$ away from zero
- [ ] $V$ has only circular level sets.
- [x] $\dot V\le0$ near zero
> A small sublevel set traps the trajectory.

? Why does the integral defining $P$ converge?
- [x] The linear flow has an exponential decay bound.
- [ ] Every matrix exponential is bounded on the entire half-line.
- [ ] The nonlinear remainder vanishes identically.
> The integrand norm is at most $M^2e^{-2\beta t}$.

? At a turning point of the damped pendulum with $0<\theta<\pi$, what happens when $v=0$?
- [ ] Motion stops permanently.
- [x] The rate of energy loss is momentarily zero while acceleration is nonzero.
- [ ] The energy immediately increases.
> The restoring force is $-\sin\theta$.
```
