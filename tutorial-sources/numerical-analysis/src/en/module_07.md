---
title: Time stepping
part: 3
minutes: 80
needs: Module 6 and first-order differential equations
lead: Advance an initial value problem one step at a time. Track how local errors accumulate and why an accurate formula can still generate growing oscillations.
goals:
  - Derive a global bound from the one-step error of Euler's method
  - Implement midpoint and fourth-order Runge–Kutta updates
  - Choose a stable step for a decay problem and identify stiffness
---

## From a slope to a trajectory {#euler}

For $y'=f(t,y)$, $y(0)=y_0$, take a constant time step $h>0$ and let $t_j=jh$. The exact change over one step is the integral of $f(t,y(t))$ over that step. Replace the integral by a left rectangle and insert the current numerical value $y_j$. This gives **forward Euler**.

$$
y_{j+1}=y_j+h f(t_j,y_j).
$$

Assume the exact solution is twice continuously differentiable with $|y''|\le M$ on $[0,T]$. Starting a step from the exact value incurs a **local error** at most $Mh^2/2$ by Taylor's theorem. Later steps start from an imperfect value. Suppose $f$ satisfies a Lipschitz bound $|f(t,u)-f(t,v)|\le L|u-v|$ with $L>0$ on a region containing both trajectories.

Let $e_j=|y(t_j)-y_j|$. Subtract the numerical update from the exact Taylor expansion and apply the triangle inequality. Ignoring roundoff gives

$$
e_{j+1}\le(1+hL)e_j+Mh^2/2.
$$

With an exact initial value, repeated substitution gives a geometric sum. For $t_n\le T$,

$$
e_n\le\frac{Mh}{2L}\big((1+hL)^n-1\big)
\le\frac{Mh}{2L}(e^{LT}-1).
$$

The **global error** at a fixed final time is bounded by a constant times $h$. About $T/h$ steps have accumulated the local errors. This estimate establishes first-order convergence but can be conservative for decaying solutions.

## Spend more evaluations per step {#rk}

The explicit **midpoint method** first predicts the halfway state by a half Euler step. It uses the slope there for the entire step.

$$
k_1=f(t_j,y_j),\qquad
y_{j+1}=y_j+h f(t_j+h/2,y_j+hk_1/2).
$$

Start from the exact value $y_j=y(t_j)$ and assume $f$ has two continuous derivatives on a neighbourhood of the trajectory. Along the solution, $y''=f_t+f_y f$. Expanding the predicted midpoint slope about $(t_j,y_j)$ gives $f+(h/2)(f_t+f_yf)+O(h^2)$. The update matches the exact Taylor expansion through $h^2$, giving a one-step error of order $h^3$.

To accumulate these errors, compare two starting values a distance $e$ apart. With Lipschitz constant $L$ covering all stages, the half-step predictions differ by at most $(1+hL/2)e$. The full updates therefore differ by at most $[1+hL(1+hL/2)]e$. For $hL\le1$ this is at most $(1+3hL/2)e$. The same geometric sum as for Euler now accumulates $O(h^3)$ local errors to $O(h^2)$ over a fixed time interval.

The classical fourth-order **Runge–Kutta method** (RK4) uses four slopes. Starting from $t,y$, compute

$$
\begin{aligned}
k_1&=f(t,y),\\
k_2&=f(t+h/2,y+hk_1/2),\\
k_3&=f(t+h/2,y+hk_2/2),\\
k_4&=f(t+h,y+hk_3),\\
y_{\rm next}&=y+\tfrac h6(k_1+2k_2+2k_3+k_4).
\end{aligned}
$$

Its global error is of order $h^4$ on a fixed interval for sufficiently smooth problems and small steps. Four function evaluations cost more than one, so compare both error and cost when choosing a method.

::: compute Follow exponential decay for one time unit
Take $y'=-y$, $y(0)=1$. Compare absolute errors at $t=1$ in the order Euler, midpoint and RK4. For roughly equal evaluation budgets compare Euler at 32 steps with midpoint at 16 and RK4 at 8.
```python
from math import exp

for n in (4, 8, 16, 32):
    h = 1/n
    euler = midpoint = rk = 1.0
    for j in range(n):
        euler += -h*euler
        midpoint += -h*(midpoint-h*midpoint/2)
        k1 = -rk
        k2 = -(rk+h*k1/2)
        k3 = -(rk+h*k2/2)
        k4 = -(rk+h*k3)
        rk += h*(k1+2*k2+2*k3+k4)/6
    print(n, *(f"{abs(y-exp(-1)):.3e}" for y in (euler, midpoint, rk)))
```
```output
4 5.147e-02 4.650e-03 1.476e-05
8 2.427e-02 1.054e-03 8.308e-07
16 1.181e-02 2.511e-04 4.928e-08
32 5.824e-03 6.130e-05 3.001e-09
```
:::

## Stability and stiffness {#stiffness}

Consider the test problem $y'=-\lambda y$, $\lambda>0$. The exact step multiplies by $e^{-\lambda h}$. Forward Euler multiplies by $1-\lambda h$. For the computed solution to decay we need $|1-\lambda h|<1$, or $0<h<2/\lambda$. To preserve nonnegativity from a positive initial state we also require $h\le1/\lambda$.

::: example A fast mode controls the step
Take $u'=-u$, $v'=-1000v$, both starting at 1. At $t=0.1$ the second component is $e^{-100}$. Even so, a forward Euler step $h=0.01$ multiplies errors in that mode by $-9$. Stability forces $h<0.002$ although the remaining solution changes on the much slower unit time scale. This gap between stability and accuracy requirements is a sign of **stiffness**.
```check
same(1-1000*Rational(1,100),-9)
same(Rational(2,1000),Rational(1,500))
holds(exp(-100)<Rational(1,10**40))
```
:::

**Backward Euler** evaluates the slope at the new point. It solves $y_{j+1}=y_j+h f(t_{j+1},y_{j+1})$. For the test equation the multiplier is $1/(1+\lambda h)$, between zero and one for every positive step. This removes the explicit stability barrier on this problem. Accuracy still requires an appropriate time step, and a nonlinear $f$ may require a [root solve](module_03_EN.html#newton) at each step.

## Compare methods at equal time or equal cost {#budget}

::: widget name=decay-step
Start with forward Euler and $\lambda=2$. Compare $h=0.5,0.75,1,1.05$. Identify a decaying but inaccurate trajectory and a bounded trajectory that never decays. At $h=1.05$ try all four methods. Which one stays positive but grows?
:::

The multiplier $R$ answers the long-time question, while $|R^n-e^{-n\lambda h}|$ measures the error after a particular number of steps from unit initial data. At $h=0.5$ forward Euler erases the solution in a single step, leaving a first-step error $e^{-1}$. At $h=1$ it simply flips the sign forever. With $h=1.05$ the explicit midpoint multiplier is $1-2.1+2.1^2/2=1.105$. The numerical values are positive and move away from zero.
```check
z_=Rational(21,10)
same(1-z_+z_**2/2,Rational(1105,1000))
```

Now set $\lambda=1$ and allow eight evaluations of the right-hand side up to time $T=2$. The choices below all spend that budget. Each row uses the multiplier of its own method.

| Method | $h$ | $n$ | Computed $y(2)$ | Absolute error |
|---|---|---|---|---|
| Forward Euler | $1/4$ | 8 | $0.100113$ | $0.035222$ |
| Explicit midpoint | $1/2$ | 4 | $0.152588$ | $0.017253$ |
| RK4 | $1$ | 2 | $0.140625$ | $0.005290$ |

RK4 wins this comparison for a smooth scalar problem. With an extra fast mode, two large steps might lie outside its stability range. An implicit solve also has a different cost from a single explicit slope evaluation. Always state what the budget counts.
```check
for result_,y6_,e6_ in [(Rational(3,4)**8,100113,35222),(Rational(5,8)**4,152588,17253),(Rational(3,8)**2,140625,5290)]:
    same(round(10**6*result_),y6_)
    same(round(10**6*abs(result_-exp(-2))),e6_)
```

## Exercises {#exercises}

:::: exercise A single step {#ex-7-1} ★
For $y'=-3y$ and $y(0)=2$, take $h=1/4$. Compare forward and backward Euler after one step.
::: solution
Forward Euler gives $2(1-3/4)=1/2$. Backward Euler gives $2/(1+3/4)=8/7$. The exact value $2e^{-3/4}$ lies between them.
```check
holds(2*exp(-Rational(3,4))>Rational(1,2))
holds(2*exp(-Rational(3,4))<Rational(8,7))
```
:::
::::

:::: exercise Midpoint stability {#ex-7-2} ★★
For $y'=-\lambda y$, put $z=\lambda h>0$. Find the explicit midpoint multiplier and the range for decay.
::: solution
The half-step state is $(1-z/2)y_j$. Thus the multiplier is $1-z+z^2/2=((z-1)^2+1)/2$. It is positive and less than one precisely when $0<z<2$.
```check
same(1-z*(1-z/2),((z-1)**2+1)/2)
same_set(solve(-z+z**2/2,z),[0,2])
```
:::
::::

:::: exercise Recover the RK4 polynomial {#ex-7-3} ★★★
Apply RK4 to $y'=\lambda y$ and write the one-step multiplier as a polynomial in $z=h\lambda$.
::: solution
Starting with $y_j=1$, the scaled slopes $hk_i$ are $z$, $z+z^2/2$, $z+z^2/2+z^3/4$ and $z+z^2+z^3/2+z^4/4$. Insert the RK4 weights to get $1+z+z^2/2+z^3/6+z^4/24$. This matches the exponential through degree four.
```check
a_=z
b_=z*(1+a_/2)
c_=z*(1+b_/2)
d_=z*(1+c_)
same(1+(a_+2*b_+2*c_+d_)/6,series(exp(z),z,0,5).removeO())
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the typical order of forward Euler's one-step error from exact data for a smooth problem?
- [ ] One
- [x] Two
- [ ] Four
> The Taylor remainder begins with a term in $h^2$.

? What happens for $\lambda h=2$ in forward Euler on the decay equation with a nonzero initial value?
- [x] The sign alternates at constant magnitude.
- [ ] The answer becomes zero.
- [ ] The magnitude doubles.
> The multiplier is $-1$.

? Why might backward Euler cost more per step?
- [ ] It always evaluates four explicit slopes.
- [ ] It always requires a smaller step.
- [x] The new unknown appears inside the slope evaluation.
> An implicit equation must be solved.
```
