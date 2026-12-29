---
title: The heat equation on a grid
part: 3
minutes: 90
needs: Modules 6 and 7, partial derivatives and the heat equation
lead: Simulate a cooling rod, prove a stability condition and predict the error reduction before refining the grid.
goals:
  - Derive a finite-difference scheme from Taylor expansions
  - Prove a maximum-norm stability bound and exhibit an unstable mode
  - Measure convergence against an exact solution and estimate the computational cost
---

## Replace a field by samples {#grid}

The [heat equation](../differential-equations/module_07_EN.html#heat) describes temperature $u(x,t)$ in a rod. Take length one, diffusivity $\kappa>0$, fixed zero endpoints and an initial temperature $f$ vanishing at both ends.

$$
u_t=\kappa u_{xx},\quad u(0,t)=u(1,t)=0,\quad u(x,0)=f(x).
$$

Divide space into $N$ intervals of width $h=1/N$ and time into steps of size $\tau$. We use $U_j^n$ to approximate $u(jh,n\tau)$. For an interior grid point, Taylor expansions to the left and right cancel the odd powers when added. With a bounded fourth spatial derivative,

$$
\frac{u(x-h,t)-2u(x,t)+u(x+h,t)}{h^2}
=u_{xx}(x,t)+O(h^2).
$$

Use forward Euler for the time derivative, with the spatial difference evaluated at the old time. Let $r=\kappa\tau/h^2$. The update is

$$
U_j^{n+1}=rU_{j-1}^n+(1-2r)U_j^n+rU_{j+1}^n.
$$

Initialise $U_j^0=f(jh)$ and fix the two boundary values to zero at every step. Compute a whole new row from the previous row. Updating entries in place would mix old and new times and implement a different method.

## A stability bound from an average {#stability}

For $0\le r\le1/2$, the weights are nonnegative and sum to one. Each new interior value lies between the smallest and largest of the three old values used in its update. In particular nonnegative initial temperatures remain nonnegative. For the difference $E^n$ between any two numerical solutions satisfying the same zero boundary conditions, linearity gives the identical update. Hence

$$
\|E^{n+1}\|_\infty=\max_j|E_j^{n+1}|
\le\max_j|E_j^n|=\|E^n\|_\infty .
$$

No initial perturbation grows in maximum norm. This sufficient restriction, $\tau\le h^2/(2\kappa)$, ties the space and time grids together. Halving the spatial step requires one quarter of the maximum time step.

::: example A mode that grows instead of cooling
For $V_j=\sin(m\pi j/N)$ with $1\le m<N$, the sine addition identity gives $V_{j-1}+V_{j+1}=2\cos(m\pi/N)V_j$. One update multiplies the entire mode by

$$
G_m=1-4r\sin^2\left(\frac{m\pi}{2N}\right).
$$

For $N=4,m=3,r=1$, $G_m=-1-\sqrt2$. Each step flips the sign and magnifies the mode by about 2.414. A smooth starting profile can hide the problem until small high-frequency errors grow.
```check
G_=1-4*sin(3*pi/8)**2
same(G_,-1-sqrt(2))
rounds(abs(G_),"2.414")
```
:::

### A sharp threshold for one grid {#modes}

::: widget name=mode-grid
Fix $N=16$ and $r=0.6$. Compare $m=1$ with $m=15$ over the first six steps. The graph rescales with amplitude, so read the coefficient as well as the shape. Now try $N=4$, $m=3$ and $r=0.55$. Has the mode grown?
:::

As $m$ increases, the multiplier decreases, and $G_1\le1$. Thus $|G_m|\le1$ for **all** grid modes precisely when $G_{N-1}\ge-1$. Substituting $m=N-1$ gives

$$
r\le\frac{1}{2\cos^2(\pi/(2N))}.
$$

The update on the $N-1$ interior values is a real symmetric matrix with these sine vectors as eigenvectors. For $r>0$ its eigenvalues are distinct, so the vectors are orthogonal and span the interior space. In this basis the squared Euclidean norm is a sum of squared coefficients weighted by squared mode norms. None can increase under the bound above. For $r=0$ the update is the identity.

For $N=4$, the threshold is $2-\sqrt2\approx0.586$. Thus $r=0.55$ gives decay of all modes on this grid, even though a positive spike can turn negative. As $N$ increases the threshold tends to $1/2$. The stricter nonnegative-weight condition retains positivity on every grid.
```check
same(1/(2*cos(pi/8)**2),2-sqrt(2))
holds(2-sqrt(2)>Rational(55,100))
```

## Turn consistency into convergence {#convergence}

Let the exact solution have bounded continuous $u_{tt}$ and $u_{xxxx}$ on the closed space-time region up to $T$, with respective bounds $M_t,M_x$ on their absolute values. Inserting exact grid values into one update gives a discrepancy bounded by

$$
\frac{M_t\tau^2}{2}+\frac{\kappa M_x\tau h^2}{12}.
$$

The first term is the time Taylor remainder. The second comes from two spatial remainders of size at most $M_x h^4/24$, multiplied by $\kappa\tau/h^2$. The heat equation cancels the leading derivative terms. Dividing by $\tau$ leaves an error tending to zero, which expresses **consistency**.

For $r\le1/2$ stability prevents earlier errors growing. With exact initial and boundary values and ignoring roundoff, add at most $T/\tau$ such discrepancies to get the bound for $n\tau\le T$,

$$
\max_j|U_j^n-u(jh,n\tau)|
\le T\left(\frac{M_t\tau}{2}+\frac{\kappa M_x h^2}{12}\right).
$$

Keeping $r$ fixed makes $\tau$ proportional to $h^2$. The predicted global error is then $O(h^2)$. If derivatives become unbounded near an initial corner, this proof needs modification.

## Verify the solver {#experiment}

Choose $\kappa=1$ and $f(x)=\sin(\pi x)$. The exact temperature is $e^{-\pi^2 t}\sin(\pi x)$. Check the boundary values and differentiate to confirm the equation. At $T=1/8$ with $r=1/4$ and even $N$, the number of steps is exactly $N^2/2$.

::: compute Estimate the order by refining the grid
Each row reports the number of spatial intervals, the maximum error and the previous error divided by the current one.
```python
from math import pi, sin, exp

def solve(n):
    r = 0.25
    u = [0.] + [sin(pi*j/n) for j in range(1, n)] + [0.]
    for step in range(n*n//2):
        u = [0.] + [u[j]+r*(u[j-1]-2*u[j]+u[j+1])
                    for j in range(1, n)] + [0.]
    return max(abs(u[j]-exp(-pi*pi/8)*sin(pi*j/n))
               for j in range(n+1))

previous = None
for n in (8, 16, 32, 64):
    err = solve(n)
    print(n, f"{err:.5e}", round(previous/err, 3) if previous else "-")
    previous = err
```
```output
8 2.32319e-03 -
16 5.78037e-04 4.019
32 1.44338e-04 4.005
64 3.60738e-05 4.001
```
The ratios approach four. Doubling $N$ requires about twice as much work per step and four times as many steps. This implementation spends about eight times as much work for a fourfold decrease in error.
:::

## Project a second mode onto the grid {#project}

Change the initial profile to $\sin(\pi x)+0.1\sin(3\pi x)$. Predict the exact temperature from the two decay rates and rerun the experiment with an updated reference. Also track the maximum absolute temperature after each step. Repeat with $r=1$ on $N=16$ intervals, updating the step count for the same end time and adding $10^{-8}\sin(15\pi x)$ to the initial data. Compare the measured growth of this perturbation with $|G_{15}|^n$ by subtracting runs with and without the perturbation.

### A reference run {#comparison}

With no perturbation the exact temperature is $e^{-\pi^2t}\sin(\pi x)+0.1e^{-9\pi^2t}\sin(3\pi x)$. The high-frequency perturbation evolves independently by linearity. Its initial grid maximum is exactly $10^{-8}$ because the midpoint is an antinode. Thus the expected maximum difference after 32 steps at $r=1$ is $10^{-8}|G_{15}|^{32}$.

::: compute Track the perturbation separately
The first rows give errors at stable step sizes and test whether the maximum magnitude stayed nonincreasing. A printed `True` means that it never rose. Then compare predicted and measured amplification on the unstable grid. The last row lists the peak magnitudes every eight updates. The step counts here are integers for the specified grids.
```python
from math import pi, sin, exp

def run(N, r, perturbation=0.0):
    u = [0.] + [sin(pi*j/N) + 0.1*sin(3*pi*j/N)
                + perturbation*sin(15*pi*j/N)
                for j in range(1,N)] + [0.]
    peaks = [max(map(abs, u))]
    for step in range(round(N*N/(8*r))):
        u = [0.] + [u[j]+r*(u[j-1]-2*u[j]+u[j+1])
                    for j in range(1,N)] + [0.]
        peaks.append(max(map(abs, u)))
    return u, peaks

def reference(x):
    return exp(-pi*pi/8)*sin(pi*x) + 0.1*exp(-9*pi*pi/8)*sin(3*pi*x)

for N in (8,16,32,64):
    u, peaks = run(N, 0.25)
    error = max(abs(y-reference(j/N)) for j,y in enumerate(u))
    decreasing = all(b <= a for a,b in zip(peaks, peaks[1:]))
    print(N, f"{error:.5e}", decreasing)
base, _ = run(16, 1)
trial, peaks = run(16, 1, 1e-8)
difference = max(abs(a-b) for a,b in zip(base,trial))
G = 1-4*sin(15*pi/32)**2
print(f"{G:.6f}", f"{abs(G)**32:.4e}", f"{difference/1e-8:.4e}")
print([f"{v:.3g}" for v in peaks[::8]])
```
```output
8 2.32243e-03 True
16 5.77809e-04 True
32 1.44278e-04 True
64 3.60587e-05 True
-2.961571 1.2266e+15 1.2266e+15
['0.9', '0.727', '0.867', '2.07e+03', '1.23e+07']
```
:::

The unstable run initially looks like cooling. By step 32 the difference has reached about $1.23\times10^7$ even though the exact PDE damps that mode. The measured gain agrees with the discrete prediction to the displayed precision. Adding tiny values to a profile of order one and subtracting two rounded runs both limit how many digits can be trusted.

## Exercises {#exercises}

:::: exercise Choose the time step {#ex-8-1} ★
For $h=0.02,\kappa=2$, what is the largest time step allowed by the nonnegative-weight condition?
::: solution
Use $\tau\le h^2/(2\kappa)$. The maximum is $0.02^2/4=0.0001$.
```check
same(Rational(2,100)**2/4,Rational(1,10000))
```
:::
::::

:::: exercise A negative temperature from positive data {#ex-8-2} ★★
Take $r=0.6$ and the three adjacent interior values $0.1,1,0.1$. Compute the next central value. Which guarantee fails?
::: solution
The weighted value is $0.6(0.1)-0.2+0.6(0.1)=-0.08$. The negative central weight invalidates the argument for positivity preservation.
```check
same(2*Rational(6,10)*Rational(1,10)-Rational(2,10),-Rational(8,100))
```
:::
::::

:::: exercise An implicit alternative {#ex-8-3} ★★★
For a backward Euler step, evaluate the spatial differences at the new time. What linear system results? Find the multiplier for mode $m$.
::: solution
Moving the new values to the left gives a tridiagonal matrix with diagonal $1+2r$ and adjacent entries $-r$. The old values form the right-hand side. The sine identity yields the multiplier $1/(1+4r\sin^2(m\pi/(2N)))$, between zero and one for $r>0$. Stability improves at the cost of a solve at every step.
```check
same(1+2*r-2*r*cos(x),1+4*r*sin(x/2)**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which ratio controls the explicit heat update?
- [ ] $\kappa h/\tau$
- [x] $\kappa\tau/h^2$
- [ ] $\kappa h^2/\tau$
> Multiply the diffusivity by the time step and divide by the square of the spatial step.

? How should the interior values be updated?
- [x] Build a fresh row from the old row.
- [ ] Overwrite each old entry immediately.
- [ ] Set the boundary equal to the midpoint.
> The derivation uses only the previous time level on the right.

? What ratio of coarse-grid error to fine-grid error is expected when $N$ doubles at fixed stable $r$ and the leading spatial-scale error is proportional to $h^2$?
- [ ] 2
- [ ] 8
- [x] 4
> Halving $h$ quarters its square.
```
