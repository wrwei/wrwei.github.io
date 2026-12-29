---
title: Linear systems and phase portraits
part: 2
minutes: 95
needs: Module 3, eigenvalues, eigenvectors and matrix multiplication
lead: Classify a planar flow from its matrix and explain how a system with two decaying modes can still amplify a disturbance before it settles.
goals:
  - Construct the flow of a linear autonomous system
  - Classify planar equilibria by trace, determinant and eigenspaces
  - Separate long-time decay from transient amplification
---

## Exponentiate the generator {#exponential}

For $\dot x=Ax$ with a real constant $d\times d$ matrix $A$, try $x(t)=e^{\lambda t}v$. This is a nonzero solution precisely when $Av=\lambda v$ with $v\ne0$. If real eigenvectors form a basis, expand $x_0$ in that basis and evolve each coefficient by its exponential. When the eigenvectors fall short we need a definition that always works.

::: definition Matrix exponential
$$
e^{At}=\sum_{n=0}^\infty\frac{t^nA^n}{n!},\qquad A^0=I.
$$
For a submultiplicative operator norm and $\abs t\le T$, the series of norms is bounded by $e^{T\norm A}$. Its derivative series has the additional factor $\norm A$ in the bound.
:::

Uniform convergence on compact time intervals allows termwise differentiation, producing $\frac{\dd}{\dd t}e^{At}=Ae^{At}$. Since the value at zero is $I$, the flow is $\Phi_t(x_0)=e^{At}x_0$. The flow law yields $e^{At}e^{As}=e^{A(t+s)}$. For $A=PBP^{-1}$ the powers telescope to give $e^{At}=Pe^{Bt}P^{-1}$. The change of basis may stretch circles into ellipses, but it preserves convergence to zero.

## Read the trace and determinant {#classification}

For a real $2\times2$ matrix set $T=\operatorname{tr}A$, $D=\det A$ and $\Delta=T^2-4D$. The characteristic polynomial is $\lambda^2-T\lambda+D$. The trace is the sum of the two eigenvalues and the determinant is their product. A **phase portrait** shows trajectories in the state plane with arrows indicating increasing time.

| Condition | Shape near the origin | Reason |
| --- | --- | --- |
| $D<0$ | Saddle | Two real eigenvalues of opposite sign |
| $D>0,\ \Delta>0$ | Node | Distinct real eigenvalues of the same sign |
| $D>0,\ \Delta<0,\ T\ne0$ | Spiral | Complex pair with real part $T/2$ |
| $D>0,\ T=0$ | Centre | Two nonzero imaginary eigenvalues |

For the nodes and spirals, $T<0$ gives a sink and $T>0$ a source. At a saddle an eigenvector for the negative eigenvalue spans the stable line, where all trajectories tend to zero forward. An eigenvector for the positive eigenvalue spans the unstable line. Any nonzero unstable component eventually dominates. We analyse the repeated and zero eigenvalues separately below.

## Derive the spiral and repeated cases {#blocks}

If the eigenvalues are $a\pm ib$ with $b>0$, the characteristic identity gives $(A-aI)^2=-b^2I$. Grouping even and odd powers yields
$$
e^{At}=e^{at}\left(I\cos(bt)+\frac{A-aI}{b}\sin(bt)\right).
$$
For $a=0$ every nonzero trajectory is an ellipse. Indeed $x_0$ and $Ax_0/b$ are linearly independent since there is no real eigenvector. They map the unit circle by an invertible linear transformation. For $a\ne0$ the same periodic motion is multiplied by $e^{at}$. Determine clockwise or anticlockwise orientation by evaluating $Ax$ at a point, for example $x=(1,0)$.

For a repeated eigenvalue $\lambda=T/2$, the same characteristic identity gives $N^2=0$ with $N=A-\lambda I$. Now
$$
e^{At}=e^{\lambda t}(I+tN).
$$
If $N=0$, every direction is an eigenvector direction. If $N\ne0$ there is only one eigenline and a shear term grows linearly before the exponential scaling. When $\lambda<0$ both $e^{\lambda t}$ and $te^{\lambda t}$ tend to zero as $t\to\infty$. For $\lambda=0$ the shear alone makes the origin unstable whenever $N\ne0$. If $A=0$ every point is stationary.

Finally, if $D=0$ but $T\ne0$ the eigenvalues are $0,T$. The kernel of $A$ is a line of equilibria. For $T<0$ each trajectory approaches a point on that line determined by its initial zero-mode component. The origin is stable without attracting all nearby starts. For $T>0$ it is unstable.

## A stable system can amplify a disturbance {#transient}

::: example A shear inside exponential decay
Take $A=\begin{pmatrix}-1&20\\0&-1\end{pmatrix}$ and $x_0=(0,1)^\top$. The repeated-root formula gives $x(t)=e^{-t}(20t,1)^\top$. Both components tend to zero. At $t=1$, however, the Euclidean norm is $\sqrt{401}/e>7$ from a unit start. The eigenvalues describe long-time decay, while the off-diagonal term controls a substantial early transfer.
```check
A = Matrix([[-1,20],[0,-1]])
sol = exp(-t)*Matrix([20*t,1])
same(sol.diff(t),A*sol)
same(sol.subs(t,0),Matrix([0,1]))
holds(sqrt(401)/E > 7)
```
:::

The general squared norm satisfies $\frac{\dd}{\dd t}\norm x_2^2=x^\top(A^\top+A)x$. If $A^\top+A$ is negative semidefinite, every Euclidean norm is nonincreasing. For this example its eigenvalues are $-2\pm20$, allowing instantaneous growth in some directions. In Module 5 we will choose a different quadratic form adapted to the dynamics.

::: compute Compare three shear strengths
Vary the off-diagonal entry while keeping the eigenvalues fixed. Estimate the largest norm on a time grid for the same initial vector.
```python
from math import exp, hypot

for shear in (0, 5, 20):
    grid = [j/100 for j in range(1001)]
    norms = [exp(-t)*hypot(shear*t, 1) for t in grid]
    peak = norms.index(max(norms))
    print(shear, f"{grid[peak]:.2f}", f"{norms[peak]:.5f}",
          f"{norms[-1]:.5f}")
```
```output
0 0.00 1.00000 0.00005
5 0.96 1.87735 0.00227
20 1.00 7.36678 0.00908
```
In exact arithmetic the grid maximum is a lower bound on the continuous maximum for this particular start. The printed value is rounded. Finding the worst initial direction at fixed time requires the largest singular value of $e^{At}$.
:::

::: widget name=shear-gain
Replace $20$ by $b\ge0$ and take a unit start $x_0=(\cos\theta,\sin\theta)^\top$. Predict the gain $\norm{x(t)}_2$ at $\theta=0^\circ$ and $90^\circ$. Now find the available angle that comes closest to the green curve at $t=1$ with $b=8$. That curve maximises over the initial direction separately at each time.

Write $e^{At}=e^{-t}S$ with $S=\begin{pmatrix}1&bt\\0&1\end{pmatrix}$. The first direction gives $e^{-t}$, the second $e^{-t}\sqrt{1+b^2t^2}$. To obtain the green curve, note that $S^\top S$ has trace $2+b^2t^2$ and determinant one. For $t\ge0$, taking the square root of its largest eigenvalue and restoring the exponential gives
$$
\max_{\norm{x_0}_2=1}\norm{x(t)}_2=e^{-t}\frac{\sqrt{4+b^2t^2}+bt}{2}.
$$
Its logarithmic derivative is $-1+b/\sqrt{4+b^2t^2}$. Thus $b\le2$ rules out amplification. For $b>2$ the peak occurs at $t=\sqrt{1-4/b^2}$ although both eigenvalues of $A$ remain $-1$.
:::

## Exercises {#exercises}

:::: exercise A damped oscillator {#ex-4-1} ★
Write $\ddot q+2\dot q+5q=0$ as a system in $(q,\dot q)$ and classify the origin.
::: solution
The matrix is $\begin{pmatrix}0&1\\-5&-2\end{pmatrix}$. Its eigenvalues are $-1\pm2i$, so trajectories spiral inward. At $(1,0)$ the velocity is $(0,-5)$, giving clockwise rotation.
```check
M = Matrix([[0,1],[-5,-2]])
same_set(M.eigenvals().keys(),[-1+2*I,-1-2*I])
same(M*Matrix([1,0]),Matrix([0,-5]))
```
:::
::::

:::: exercise A line of equilibria {#ex-4-2} ★★
Solve $\dot x=-x+y$, $\dot y=0$ from $(x_0,y_0)$ and identify the limiting point.
::: solution
We have $y=y_0$ and $x=y_0+(x_0-y_0)e^{-t}$. The limit is $(y_0,y_0)$ on the line $x=y$. Only starts on $y=0$ tend to the origin.
```check
xt = b+(a-b)*exp(-t)
same(diff(xt,t),-xt+b)
same(limit(xt,t,oo),b)
```
:::
::::

:::: exercise From flow to sampled map {#ex-4-3} ★★★
Let the real $2\times2$ matrix $A$ have eigenvalues $\pm ib$ with $b>0$. At which positive sampling intervals $h$ is every state fixed by $e^{Ah}$? What happens at half the smallest such interval?
::: solution nocheck
By the trigonometric formula $e^{Ah}=I\cos(bh)+(A/b)\sin(bh)$. For a nonzero real vector the two directions are independent, so returning requires $\cos(bh)=1$ and $\sin(bh)=0$. This occurs for positive integer multiples of $2\pi/b$. At $h=\pi/b$ the map is $-I$, giving every nonzero vector least period two.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $\det A<0$ imply for the planar system $\dot x=Ax$ with real $A$?
- [ ] A centre
- [x] A saddle
- [ ] A stable spiral
> The eigenvalues of $A$ are real with opposite signs. The time map $e^{At}$ itself has positive determinant since it varies continuously from the identity and stays invertible.

? Which term can appear for a repeated eigenvalue with one eigenline?
- [x] $te^{\lambda t}$
- [ ] $1/t$ at the initial instant
- [ ] A jump discontinuity
> The nilpotent part contributes a linear factor.

? What controls instantaneous change of squared Euclidean norm?
- [ ] The determinant alone
- [ ] The trace alone
- [x] The quadratic form of $A^\top+A$
> Different initial directions can have different signs of energy change.
```
