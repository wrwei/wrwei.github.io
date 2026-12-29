---
title: Flows and phase lines
part: 2
minutes: 85
needs: Modules 1 and 2, first-order ordinary differential equations
lead: Read the direction of motion from a scalar differential equation and check whether a trajectory exists for all the times you want to study.
goals:
  - Derive the flow law from uniqueness of solutions
  - Classify equilibria using arrows and invariant intervals
  - Distinguish finite-time escape from long-time growth
---

## Let the clock vary continuously {#flow}

A population can be recorded once per generation or modelled by its instantaneous rate of change. For continuous time consider the autonomous equation $\dot x=f(x)$ on an open domain $D\subseteq\R^d$. The rate depends only on the current state. An equilibrium $p$ satisfies $f(p)=0$, so the constant path at $p$ is a solution.

We use the local existence and uniqueness theorem for locally Lipschitz vector fields, in particular $C^1$ fields. Through each initial state there is a unique solution on a maximal open time interval containing zero. If a finite endpoint is approached while the solution stays in a compact subset of $D$, the solution can be extended. To see this last fact, bounded speed there makes the path Cauchy near that endpoint. Its limit belongs to the compact set, so local existence restarts the solution.

::: definition Local flow
Write $\Phi_t(x_0)$ for the solution at time $t$ starting from $x_0$ at time zero. Whenever the indicated paths are defined,
$$
\Phi_0(x)=x,\qquad \Phi_t(\Phi_s(x))=\Phi_{t+s}(x).
$$
A global flow is defined for all real times and all initial states in the domain. For evolution defined only forward one uses the term semiflow when the law holds for all nonnegative times.
:::

The flow law follows because the shifted path $r\mapsto\Phi_{s+r}(x)$ solves the same equation and starts at $\Phi_s(x)$. Uniqueness identifies it with the restarted path. In particular $\Phi_{-t}$ inverts $\Phi_t$ wherever those maps apply. Distinct initial states cannot meet at a common time while both solutions exist, since one could solve backwards from the meeting point.

## A phase line is a proof of direction {#phase}

For a scalar state, mark the zeros of $f$ on a line. On each interval between consecutive zeros, a continuous nonzero $f$ has constant sign. Draw an arrow to the right for $f>0$ and to the left for $f<0$. Under uniqueness no solution can cross an equilibrium.

::: theorem Motion between two equilibria
Let $a<b$ be consecutive zeros of a locally Lipschitz $f$ with $[a,b]\subset D$. If $f>0$ on $(a,b)$, any interior trajectory exists for all time and tends to $b$ forwards and $a$ backwards. For $f<0$ the two limits are reversed.
:::

::: proof
The interval traps the trajectory by uniqueness, and compactness gives continuation at every finite time. For $f>0$ the forward trajectory increases and is bounded above, so it has a limit $L$. If $L<b$, continuity would give $f\ge c>0$ near $L$ and hence $\dot x\ge c$ for all sufficiently large time. Integrating this inequality contradicts boundedness. Thus $L=b$. Reverse time for the other limit. The negative case follows by reversing the arrows.
:::

Near a simple zero $p$, the sign of $f'(p)$ determines the arrows. If $f'(p)<0$, both sides point inward and small initial errors decrease towards zero. If $f'(p)>0$, both point outward. The continuous-time threshold is zero. A discrete map, by comparison, uses the magnitude of a multiplier relative to one.

## Growth with a carrying capacity {#logistic}

For rate $a>0$ and capacity $K>0$, consider $\dot x=ax(1-x/K)$. On $0<x<K$ the arrow points right. On $x>K$ it points left. A positive initial state stays in the compact interval between itself and $K$ for forward time, and the only possible limit is $K$. Zero is an unstable equilibrium even relative to $[0,\infty)$.

For $x_0>0$ write $y=K/x-1$. Then $\dot y=-ay$ and the solution is
$$
\Phi_t(x_0)=\frac K{1+(K/x_0-1)e^{-at}} .
$$
The denominator stays positive for $t\ge0$. Sampling every $h>0$ gives the exact update $\Phi_h$. Its derivative at $K$ is $e^{-ah}$, always positive and below one. A positive trajectory cannot jump from one side of $K$ to the other.

The forward Euler approximation is $E_h(x)=x+hax(1-x/K)$. It has derivative $1-ha$ at $K$. For $1<ha<2$ initial states sufficiently close to but distinct from $K$ converge to $K$ with alternating error signs, while for $ha>2$ that equilibrium is unstable for the numerical map. Discretisation alone can change the qualitative behaviour.

::: compute Sample the flow and step the approximation
With $K=a=1$, start just below the capacity and compare the exact flow with Euler at two step sizes. Each row prints the signed errors relative to $K$.
```python
from math import exp

x0 = 0.99
for h in (1.5, 2.2):
    x = x0
    for n in range(1, 7):
        x += h*x*(1-x)
        exact = 1/(1+(1/x0-1)*exp(-n*h))
        print(h, n, f"{exact-1:.8f}", f"{x-1:.8f}")
```
```output
1.5 1 -0.00224877 0.00485000
1.5 2 -0.00050265 -0.00246028
1.5 3 -0.00011220 0.00122106
1.5 4 -0.00002504 -0.00061277
1.5 5 -0.00000559 0.00030582
1.5 6 -0.00000125 -0.00015305
2.2 1 -0.00111797 0.01178000
2.2 2 -0.00012400 -0.01444129
2.2 3 -0.00001374 0.01687074
2.2 4 -0.00000152 -0.02087105
2.2 5 -0.00000017 0.02408694
2.2 6 -0.00000002 -0.03018073
```
For both step sizes the exact error approaches zero from below. The sign reversals occur only in the approximate dynamics.
:::

## Where the flow can end {#escape}

The smooth field $\dot x=x^2$ has solution $x(t)=x_0/(1-tx_0)$ on the interval containing zero where the denominator is positive. For $x_0>0$ the trajectory tends to infinity at $t=1/x_0$. The compact continuation criterion fails because the orbit leaves every bounded interval. In contrast $\dot x=x$ with $x_0>0$ grows as $x_0e^t$ and exists at every finite time. Smoothness by itself proves neither boundedness nor global existence.

## Exercises {#exercises}

:::: exercise Verify the flow law {#ex-3-1} ★
Show directly that $\Phi_t(x)=x/(1-tx)$ satisfies the flow law on its domain. Why must we retain the domain restriction?
::: solution
Substitution gives $\Phi_t(\Phi_s(x))=x/(1-sx-tx)$. The intermediate point needs $1-sx>0$ and the second step needs $1-t\Phi_s(x)>0$. Without checking the intervals an algebraic expression could appear to continue a trajectory through a pole.
```check
phi = x/(1-t*x)
same(phi.subs(x,x/(1-s*x)),x/(1-(t+s)*x))
same(diff(phi,t),phi**2)
```
:::
::::

:::: exercise Find the basins {#ex-3-2} ★★
Classify the equilibria of $\dot x=x-x^3$ on $\R$ and find their forward basins.
::: solution nocheck
The zeros are $-1,0,1$. From left to right the four arrows are right, left, right, left. Negative starts tend to $-1$, positive starts to $1$, and zero stays fixed. Thus the attracting equilibria have basins $(-\infty,0)$ and $(0,\infty)$. The unstable equilibrium has basin $\{0\}$. All trajectories stay bounded forwards by the adjacent equilibria or their initial position.
:::
::::

:::: exercise Exclude a cycle {#ex-3-3} ★★★
Prove a locally Lipschitz autonomous scalar equation on an interval has no nonconstant periodic solution. Which step fails for a forced equation?
::: solution nocheck
A periodic differentiable solution attains a maximum at some time $t_*$. Periodicity lets us view it as an interior maximum, so $0=\dot x(t_*)=f(x(t_*))$. This state is an equilibrium, and uniqueness makes the whole solution constant. With time-dependent forcing, vanishing velocity at one instant need not give an equilibrium for all times.
:::
::::

## Check yourself {#quiz}

```quiz
? What guarantees that restarting an autonomous trajectory gives the same continuation?
- [ ] Boundedness of every vector field
- [ ] The existence of a periodic orbit
- [x] Uniqueness for the same current state
> Time translation preserves the autonomous equation.

? Which condition gives local attraction at a simple scalar equilibrium?
- [x] $f'(p)<0$
- [ ] $f'(p)>0$
- [ ] $\abs{f'(p)}<1$ regardless of sign
> The sign tells us which way the arrows point.

? For $\dot x=x^2$ and $x_0=2$, when is the forward blow-up time?
- [ ] $2$
- [x] $1/2$
- [ ] Only at infinite time
> The denominator is $1-2t$.
```
