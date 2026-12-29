---
title: Computational experiments and verification
part: 1
minutes: 90
needs: Taylor expansion, linear systems and basic Python
lead: Test a steady heat solver against a case where even the discretisation error can be predicted exactly. Then decide what a small residual actually establishes.
goals:
  - Separate modelling, discretisation and algebraic errors
  - Design a manufactured solution and derive its grid error
  - Report a refinement rate and a residual in compatible units
---

## Decide what the experiment tests {#question}

A laboratory records temperatures along a thin rod heated from within. We want to infer the spatial pattern of heating from those measurements. The first task is easier to state. Given a known source, can a program predict the temperature correctly?

Use scaled units, a constant conductivity of one and no side losses. Hold both ends at zero temperature relative to a reference. At steady state the balance of heat flux gives
$$
-u''(x)=f(x),\quad 0<x<1,\qquad u(0)=u(1)=0.
$$
Here $u$ is temperature and $f$ the source per unit length. A positive source gives a concave temperature profile. For $f=2$, direct integration gives $u=x(1-x)$. This checks the sign, the boundary conditions and the rough scale.

There are three comparisons to keep apart. **Validation** compares a physical prediction with suitable observations and their uncertainties. **Discretisation error** compares the exact grid solution with samples of the differential equation's solution. **Algebraic error** compares a computed vector with the exact solution of the grid equations. A perfect result in the last comparison can coexist with a poor model of a real rod.

## Predict an error with its sign {#manufactured}

Take $N$ equal intervals, $h=1/N$, $x_i=ih$ and $n=N-1$ interior unknowns. Extend a grid vector $w$ by $w_0=w_N=0$ and define
$$
(A_h w)_i=\frac{2w_i-w_{i-1}-w_{i+1}}{h^2},\qquad 1\le i\le n.
$$
The grid solution $U$ satisfies $A_h U=f_h$, where $f_h$ denotes source samples. For a smooth function $u$ with samples $u_h$, Taylor expansion of the two neighbours at $x_i$ gives
$$
(A_hu_h)_i=-u''(x_i)-\frac{h^2}{12}u^{(4)}(x_i)+O(h^4)
$$
when the sixth derivative is bounded. The quadratic test above has zero fourth derivative. A program can pass it without displaying the expected second-order error.

For a **manufactured solution**, choose the temperature first and derive the required source by differentiating it. Take
$$
u(x)=x-2x^3+x^4,\qquad f(x)=12x(1-x).
$$
The endpoint values vanish. The fourth derivative is $24$ and all higher derivatives vanish. Consequently $A_hu_h=f_h-2h^2\mathbf 1$ exactly. Subtract this equation from the grid equation and use $A_h[x_i(1-x_i)]_i=2\mathbf 1$. Uniqueness then gives
$$
U_i-u(x_i)=h^2x_i(1-x_i).
$$
Uniqueness follows already from the homogeneous recurrence. If $A_hw=0$ then successive differences $w_{i+1}-w_i$ are constant. With zero endpoints the slope and hence every entry vanish. For even $N$ the grid contains $x=1/2$, giving an exact maximum error $h^2/4$.

## A linear-time reference solver {#solve}

Multiply the equations by $h^2$. The diagonal is $2$, both adjacent diagonals are $-1$ and the right side is $b_i=h^2 f_i$. Eliminate the unknown immediately to the left in each row by adding the preceding reduced row divided by its pivot. Starting with $d_1=2$, $y_1=b_1$, obtain
$$
d_i=2-1/d_{i-1},\quad y_i=b_i+y_{i-1}/d_{i-1},\qquad
U_i=(y_i+U_{i+1})/d_i .
$$
The first two recurrences run forwards, the last backwards from $U_N=0$. Induction gives $d_i=(i+1)/i>1$. Every row costs a bounded number of operations. The Python lists of source values, pivots and reduced right-hand sides start at the first interior node, index zero in those lists. The solution list includes both endpoints, so its first interior value has index one.

::: compute Verify the predicted error
For a computed solution $\widehat U$ form the physical-scale residual $r=f_h-A_h\widehat U$. Print $N$, the maximum temperature error $E_N$, the ratio $E_N/h^2$, the observed order $\log_2(E_{N/2}/E_N)$ and whether the residual maximum is below $10^{-9}$.
```python
from math import log2

def solve(f):
    n = len(f)
    h = 1/(n+1)
    d = [2.0]*n
    y = [h*h*fi for fi in f]
    for i in range(1, n):
        d[i] -= 1/d[i-1]
        y[i] += y[i-1]/d[i-1]
    u = [0.0]*(n+2)
    for i in reversed(range(n)):
        u[i+1] = (y[i]+u[i+2])/d[i]
    return u

previous = None
for N in (8, 16, 32, 64, 128):
    h = 1/N
    x = [i*h for i in range(N+1)]
    f = [12*t*(1-t) for t in x[1:-1]]
    u = solve(f)
    err = max(abs(a-(t-2*t**3+t**4)) for a,t in zip(u, x))
    res = [fi-(2*u[i]-u[i-1]-u[i+1])/h**2
           for i,fi in enumerate(f, 1)]
    rate = "---" if previous is None else f"{log2(previous/err):.3f}"
    print(N, f"{err:.9f}", f"{err/h**2:.6f}", rate,
          max(map(abs, res)) < 1e-9)
    previous = err
```
```output
8 0.003906250 0.250000 --- True
16 0.000976562 0.250000 2.000 True
32 0.000244141 0.250000 2.000 True
64 0.000061035 0.250000 2.000 True
128 0.000015259 0.250000 2.000 True
```
The residual test already passes on the coarsest grid, while the temperature error continues to fall with refinement. Rescaling the equations rescales the residual as well. For the equations multiplied by $h^2$ the residual would be $h^2r$.
:::

## A bound for the algebraic error {#bound}

If $A_hw\ge0$ componentwise with zero endpoints, then $w\ge0$. A negative minimum would occur inside. At such a point $2w_i-w_{i-1}-w_{i+1}\le0$, so both neighbours must equal the minimum. Repetition reaches an endpoint, a contradiction. This is the discrete minimum principle.

Let $z_i=x_i(1-x_i)/2$ and $e=U-\widehat U$. Then $A_hz=\mathbf 1$ and $A_he=r$. Apply the principle to $\norm r_\infty z\pm e$ to get
$$
\norm{U-\widehat U}_\infty\le \tfrac18\norm r_\infty .
$$
This bound uses the specific operator and unscaled residual. It can set a stopping tolerance for an iterative solver once the discretisation error target is known. A computed residual also has rounding error, especially after division by $h^2$.

## Exercises {#exercises}

:::: exercise Odd interval count {#ex-1-1} ★
Find the manufactured maximum error for odd $N\ge3$.
::: solution
The closest nodes to $1/2$ lie at $1/2\pm h/2$. Since $x(1-x)=1/4-(x-1/2)^2$, the maximum is $h^2(1-h^2)/4$.
```check
same(h**2*(S.Half+h/2)*(S.Half-h/2),h**2*(1-h**2)/4)
```
:::
::::

:::: exercise Another manufactured solution {#ex-1-2} ★★
Choose $u=x^2(1-x)^2$. Find the source and the signed grid error.
::: solution
The source is $-u''=-2+12x-12x^2$. The fourth derivative is again $24$, so the same argument gives $U_i-u(x_i)=h^2x_i(1-x_i)$. The new source changes sign even though $u$ is nonnegative.
```check
profile = x**2*(1-x)**2
same(-diff(profile,x,2),-2+12*x-12*x**2)
same(diff(profile,x,4),24)
same((2*profile-profile.subs(x,x-h)-profile.subs(x,x+h))/h**2,-diff(profile,x,2)-2*h**2)
```
:::
::::

:::: exercise How small a residual? {#ex-1-3} ★★★
For even $N$ require the algebraic maximum error to be at most one tenth of $h^2/4$. Give sufficient residual thresholds for both equation scalings.
::: solution
It suffices that $\norm r_\infty/8\le h^2/40$, or $\norm r_\infty\le h^2/5$. For the scaled equations require $\norm{h^2r}_\infty\le h^4/5$. These are sufficient thresholds for the exact residual of the supplied vector.
```check
same((h**2/5)/8,h**2/40)
same(h**2*(h**2/5),h**4/5)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which calculation directly tests algebraic accuracy?
- [ ] Measuring the room temperature
- [x] Bounding the grid solution error using the residual
- [ ] Counting the grid points
> The residual is tied to the discrete equations.

? Why use a quartic manufactured temperature here?
- [x] It exposes a nonzero and exactly calculable stencil error.
- [ ] It guarantees accurate laboratory data.
- [ ] It makes the boundary conditions unnecessary.
> The fourth derivative is constant and nonzero.

? Under second-order convergence, what does halving $h$ do to the leading error?
- [ ] Double it
- [ ] Halve it
- [x] Divide it by four
> The leading term scales as $h^2$.
```
