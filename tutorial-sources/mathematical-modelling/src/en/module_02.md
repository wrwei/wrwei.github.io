---
title: Conservation and a continuous balance
part: 1
minutes: 50
needs: Derivatives, integrals and the quantities in Module 1
lead: Track every milligram that enters and leaves. The fraction remaining after one tank volume is a prediction we can test with a single observation.
goals:
  - Distinguish conservation from the mixing assumption
  - Solve a linear differential equation with a constant inlet level
  - Check the total dye collected at the outlet
---

## Start with an inventory {#balance}

The 120 L tank starts at 8 mg/L. It contains 960 mg of dye. The pump delivers 6 L/min and drains the same volume. For the moment assume that dye neither forms nor disappears inside the tank. It can cross the boundary only in the liquid streams. Let $B$ be the constant concentration entering and $C_{\rm out}(t)$ the concentration leaving. Then over any interval of length $h>0$,

$$
M(t+h)-M(t)=\int_t^{t+h}q\big[B-C_{\rm out}(s)\big]\,ds.
$$

The integrand has units of mass per time. Dividing by $h$ and shrinking the interval gives $M'=q(B-C_{\rm out})$ where the outlet concentration is continuous. We still have two unknowns. Conservation tells us how a known outlet would change the stored quantity. It does not decide what comes out.

The **mixing assumption** closes the equation. Suppose the dye is uniform throughout the volume at each instant. Then $C_{\rm out}=M/V=C$. Since $V$ is constant, $M'=VC'$. Use $k=q/V>0$ to write

$$
C'=-k(C-B),\qquad C(0)=C_0.
$$

## A solution with a built-in check {#solution}

Differentiate $e^{kt}(C(t)-B)$. Its derivative is zero by the equation, so this product stays at its initial value $C_0-B$. This argument also handles $C_0=B$ without dividing by a quantity that may vanish.

$$
C(t)=B+(C_0-B)e^{-kt}.
$$

This is a weighted average of the inlet and initial concentrations. Both weights are nonnegative and sum to one for $t\ge0$. A result below both concentrations would expose a mistake in a simulation of this model. When $C_0>B$, the gap to $B$ decreases at every instant but remains strictly positive at every finite time.

::: example Rinsing with fresh water nocheck
Set $B=0$. After 20 minutes the fraction left is $e^{-1}\approx0.368$. The initial outflow carries 48 mg/min. Multiplying that rate by 20 minutes would account for all 960 mg, but the rate is already lower by the end of minute one. To reach $C_*=0.8$ mg/L solve $e^{-T/20}=1/10$. It takes $20\ln 10\approx46.05$ minutes and uses about 276.31 L.
:::

## Check an integral against the inventory {#check}

We can estimate the dye collected in a bucket by adding each short interval's volume times a midpoint concentration. Independently the balance predicts the exact amount $M(0)+qBt-M(t)$. If $B>0$, some of the dye in the bucket arrived through the inlet.

::: compute Collect the outflow for 20 minutes
```python
from math import exp, fsum

q, V, C0, B = 6, 120, 8, 0.2
def C(t):
    return B + (C0-B)*exp(-q*t/V)

t = 20
expected = V*(C0-C(t)) + q*B*t
for n in [5, 20, 80, 320]:
    h = t/n
    bucket = q*h*fsum(C((j+0.5)*h) for j in range(n))
    print(n, f"{bucket:.5f}", f"{expected-bucket:.7f}")
assert abs(bucket-expected) < 0.001
```
```output
5 614.67988 0.9849588
20 615.60322 0.0616273
80 615.66099 0.0038520
320 615.66460 0.0002407
```
Halving the step twice should cut the error by a factor close to 16 for this smooth integrand. This checks our integration against a consequence of the model. To test the mixing assumption itself, compare an outlet sample with samples from different points in the tank.
:::

## Exercises {#exercises}

:::: exercise Is the target reachable? {#ex-2-1} ★
Take $C_0=8$, $C_*=0.8$ and $k=0.05$. Find $T$ for $B=0.4$ and for $B=0.8$.
::: solution
For $B=0.4$ the gap must fall from $7.6$ to $0.4$, giving $T=20\ln19\approx58.89$ minutes. For $B=0.8$ the gap would have to vanish. No finite time suffices.
```check
same(Rational(80-4,8-4),19)
```
:::
::::

:::: exercise A variable pump {#ex-2-2} ★★
Suppose $q=q(t)\ge0$ is continuous and both flows still match. Find the remaining fraction for $B=0$ in terms of the water used.
::: solution nocheck
Write $W(t)=\int_0^t q(s)\,ds$. The derivative of $C(t)e^{W(t)/V}$ is zero, so $C(t)/C_0=e^{-W(t)/V}$ when $C_0>0$. Pump schedules using the same volume predict the same fraction under perfect mixing.
:::
::::

:::: exercise When the volume changes {#ex-2-3} ★★★
Let constant inlet and outlet flows be $q_i$ and $q_o$ with $V'=q_i-q_o$. Show that the outlet rate cancels from the equation for $VC'$ under perfect mixing. Why can it still affect $C$?
::: solution nocheck
By the product rule $VC'+CV'=q_iB-q_oC$. Substituting gives $VC'=q_i(B-C)$. The changing volume $V(t)$ still depends on $q_o$. This equation applies while the volume remains positive and the tank does not overflow.
:::
::::

## Check yourself {#quiz}

```quiz
? Which equality uses perfect mixing?
- [ ] $M=VC$ for the volume average
- [ ] $V'=q_i-q_o$ for volume balance
- [x] $C_{\rm out}=M/V$
> The outlet samples one location. Uniformity lets us replace that sample by the average.

? If $C_0<B$, what happens?
- [ ] $C$ falls indefinitely
- [x] $C$ increases towards $B$
- [ ] $C$ jumps instantly to $B$
> The negative initial gap is multiplied by a positive decreasing exponential.

? What can the bucket calculation check without any physical measurements?
- [x] Consistency between two calculations in the model
- [ ] Whether the real tank is perfectly mixed
- [ ] Whether the sensor is calibrated correctly
> Both computations use the same mixing law. A shared false assumption could survive both checks.
```
