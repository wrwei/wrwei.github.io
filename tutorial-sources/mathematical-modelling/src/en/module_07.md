---
title: Sensitivity and worst-case bounds
part: 3
minutes: 55
needs: Module 6, partial derivatives and monotonicity
lead: How long might a rinse take if neither the inlet concentration nor the effective rate is known exactly? Replace a long list of trial values with a proof about two corners.
goals:
  - Derive a crossing time and its domain of validity
  - Use derivative signs to propagate bounded uncertainty
  - Distinguish a conditional bound from a probability statement
---

## Specify a range before calculating {#range}

Retain the model with background concentration from [Module 6](module_06_EN.html#validation). The pump is on its usual setting. Use $k$ as an effective rate fitted to this setup. The nominal value is $q/V$, but we allow a discrepancy in how quickly water exchanges with the stirred liquid. Such a model is a hypothesis to test when the setup changes.

Suppose independent calibration work justifies the following **assumed bounds** for the next run. We use them as a design exercise. The four later readings in the previous lesson could not establish these bounds by themselves.

$$
0.2\le B\le0.4\ \mathrm{mg/L},\qquad
0.047\le k\le0.053\ \mathrm{min}^{-1}.
$$

Allow every pair in this rectangle. That expresses a set of possibilities. We have assigned neither probabilities to the pairs nor a confidence level to the set. Assume an initial $C_0=8$ and a target $C_*=0.8$ in mg/L, both fixed.

## Solve before simulating {#corners}

For $k>0$ and $B<C_*<C_0$ the curve $B+(C_0-B)e^{-kt}$ is strictly decreasing and crosses the target exactly once. Solving gives

$$
T(B,k)=\frac1k\log\frac{C_0-B}{C_*-B}.
$$

If $C_0\le C_*$ the first qualifying time is zero. If $C_0>C_*$ and $B\ge C_*$, the curve stays above the target for every finite time. The crossing formula is invalid in this case. The proposed rinse cannot meet the target.

Within the rectangle, differentiating gives

$$
\frac{\partial T}{\partial k}=-\frac{T}{k}<0,\qquad
\frac{\partial T}{\partial B}=
\frac1k\left(\frac1{C_*-B}-\frac1{C_0-B}\right)>0.
$$

The slowest rinse has the highest inlet concentration and the lowest rate. The fastest has the opposite combination. Thus

$$
T(0.2,0.053)\le T(B,k)\le T(0.4,0.047).
$$

The endpoints are approximately 48.40 and 62.65 minutes. If the controller operates in whole minutes, the smallest fixed duration meeting the target throughout the rectangle is 63. Rounding the nominal prediction of 54.69 to 55 would leave some scenarios uncovered.

::: compute A bound with a witness
```python
from itertools import product
from math import ceil, exp, log

def crossing(B, k, target=0.8):
    if k <= 0:
        raise ValueError("positive rate required")
    if target >= 8:
        return 0.0
    if target <= B:
        return float("inf")
    return log((8-B)/(target-B))/k

corners = list(product((0.2, 0.4), (0.047, 0.053)))
for B, k in corners:
    print(B, k, round(crossing(B,k), 3))
B, k = max(corners, key=lambda pair: crossing(*pair))
n = ceil(crossing(B,k))
def concentration(t):
    return B + (8-B)*exp(-k*t)
for t in (n-1, n):
    print(t, round(concentration(t), 5))
assert concentration(n-1) > 0.8 >= concentration(n)
```
```output
0.2 0.047 54.573
0.2 0.053 48.395
0.4 0.047 62.648
0.4 0.053 55.555
62 0.81236
63 0.79343
```
The four evaluations give candidates. Monotonicity rules out a worse interior point. The failure at 62 minutes also proves that 63 minutes is the shortest guaranteed fixed duration in whole minutes.
:::

## Local sensitivity has a different job {#local}

At $B=0.3$, $k=0.05$, the derivative with respect to $B$ is about 37.4 minutes per mg/L. An increase of $0.01$ mg/L therefore adds about $0.37$ minutes by linear approximation. As $B$ approaches $C_*$ from below, this derivative becomes arbitrarily large. Extrapolating the nominal derivative all the way to the threshold would predict a finite change even though the actual time diverges.

A joint calibration might rule out the worst corner. In that case the rectangular bound remains valid if it contains all feasible pairs, but it may be unnecessarily conservative. For example, a constraint that higher background comes with faster exchange would require optimising along the allowed boundary.

## Exercises {#exercises}

:::: exercise What if the range widens? {#ex-7-1} ★
Suppose $B$ could reach 0.8 while all other assumptions stay fixed. Can any finite fixed duration guarantee a level at most 0.8?
::: solution nocheck
No. With $B=0.8$, the excess $7.2e^{-kt}$ is positive at every finite time. Even if $B<0.8$ but can approach it arbitrarily closely, the required times are unbounded over the range.
:::
::::

:::: exercise Relative sensitivity {#ex-7-2} ★★
Hold $B$ fixed and increase $k$ by 10%. Does the time decrease by exactly 10%?
::: solution
The new time is $T/1.1=10T/11$, so the reduction is $1/11$ of the original, about 9.09%. The differential relation $dT/T=-dk/k$ is a local approximation for small finite changes.
```check
same(1-Rational(10,11),Rational(1,11))
```
:::
::::

:::: exercise A measurement-based rule {#ex-7-3} ★★★
A sensor reads $Y$ with $|Y-C|\le0.05$ mg/L. What is the largest threshold $y_*$ such that $Y\le y_*$ guarantees $C\le0.8$ under this bound alone?
::: solution
Use $C\le Y+0.05$. The threshold $0.75$ suffices. For any larger threshold choose a reading just above $0.75$ and a true value higher by $0.05$. That reading would qualify too early. This rule alone does not guarantee when it will trigger.
```check
same(75+5,80)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which pair yields the latest crossing?
- [x] High $B$, low $k$
- [ ] Low $B$, high $k$
- [ ] High $B$, high $k$
> The derivative signs hold on the entire rectangle.

? Why is checking the four corners enough here?
- [ ] Every smooth function has its maximum at a corner
- [ ] The two parameters must be statistically independent
- [x] Monotonicity in each variable has been proved
> A smooth function can also have an interior maximum. The derivative signs exclude that possibility here.

? How should the interval of times be interpreted?
- [ ] A 95% confidence interval
- [x] A conditional range for all allowed parameters under the model
- [ ] A guarantee that every real tank follows the curve
> A probability statement would need additional assumptions or a sampling procedure.
```
