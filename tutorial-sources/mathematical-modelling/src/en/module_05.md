---
title: Identifiability and better experiments
part: 2
minutes: 55
needs: The balance equation in Module 2 and elementary linear algebra
lead: A perfect exponential curve can fix a combination of two physical parameters without determining either one separately. Find what the curve does identify, then choose one extra experiment that separates the parameters.
goals:
  - Exhibit different parameter values with identical predictions
  - Recover separate effects by changing a known input
  - Explain why a small experimental contrast amplifies error
---

## A second way to lose colour {#confounding}

Suppose the dye fades in the light. Let the instantaneous loss rate of visible dye be $dM$, where $d\ge0$ is a constant rate per minute. With clear water and perfect mixing we have

$$
M'=-qM/V-dM,\qquad
\frac{C(t)}{C_0}=e^{-(q/V+d)t}.
$$

We measure the flow $q$ accurately. Here we treat the effective mixed volume $V$ and fading rate $d$ as unknown, with no upper bound on $V$ imposed by the tank label. Imagine that an instrument supplies the entire curve with no noise and $C_0>0$. For any $t>0$ we can recover

$$
k=-\frac{1}{t}\log\frac{C(t)}{C_0}=\frac qV+d.
$$

For $q=6$ and $k=0.06$, one explanation is $V=100$ and $d=0$. Another is $V=120$ and $d=0.01$. In fact every $V\ge100$ paired with $d=0.06-6/V$ works. Repeating measurements on that same curve can narrow the uncertainty in $k$ but cannot pick a point on this family.

A parameter is **structurally identifiable** for an experiment if two admissible parameter choices giving exactly the same ideal observations must agree on that parameter. Here $k$ is identifiable, and $V$ and $d$ separately are not. A prediction for a repeat at the same flow may still be well determined. A prediction at another flow depends on the separate parameters.

## Change the input {#contrast}

Use the same tank and lighting for two runs. Assume both are equally well mixed and that changing the pump leaves $V$ and $d$ unchanged. Write $a=1/V$. Then $k_1=aq_1+d$ and $k_2=aq_2+d$. Subtraction gives

$$
a=\frac{k_2-k_1}{q_2-q_1},\qquad d=k_1-aq_1.
$$

Distinct flows determine the slope and intercept uniquely. A physical fit also needs $a>0$ and $d\ge0$. For $q_1=6$, $q_2=12$, $k_1=0.06$ and $k_2=0.11$ we find $a=1/120$ per litre and $d=0.01$ per minute. A third run at $q=3$ should give $k=0.035$. If the observed rate differs substantially, consider whether slower stirring has changed the effective volume.

## When a unique answer is fragile {#sensitivity}

If each fitted rate is off by at most $\epsilon$, their difference can be off by $2\epsilon$. With exact flows the error in the slope is therefore at most $2\epsilon/|q_2-q_1|$. Two nearly equal flows make this bound large. The reciprocal $V=1/a$ further magnifies an error if the estimated slope approaches zero. This is a problem of **practical identifiability**.

::: compute Contrast two designs under the same errors
Perturb the lower-flow rate up and the higher-flow rate down. Both estimates of the slope remain positive in this example.
```python
V, d = 120, 0.01
q1, eps = 6, 0.0005
for q2 in [6.2, 12]:
    k1 = q1/V + d + eps
    k2 = q2/V + d - eps
    slope = (k2-k1)/(q2-q1)
    bound = 2*eps/(q2-q1)
    assert abs(slope-1/V) <= bound + 1e-15
    print(q2, round(1/slope, 2), round(k1-q1*slope, 5),
          f"{bound:.7f}")
```
```output
6.2 300.0 0.0405 0.0050000
12 122.45 0.0115 0.0001667
```
A large separation helps only while the same model applies to both runs. A useful alternative is a closed-tank experiment with the pump off and a separate stirrer running. Then fading acts alone.
:::

## Could a nonzero tail be a sensor error? {#offset}

Return to the model without fading and let the inlet contain a small concentration $B$. With unit gain and a constant sensor offset $b$, the ideal reading is $Y(t)=(B+b)+(C_0-B)e^{-kt}$. If $C_0$ is also unknown, adding the same amount to $B$ and $C_0$ and subtracting it from $b$ changes no reading. A separate reading in water known to be clear gives $b$ directly. This is why calibration belongs in the design of the experiment.

## Exercises {#exercises}

:::: exercise One flow, two predictions {#ex-5-1} ★
Use the two parameter choices at the start of this lesson to predict $k$ when $q=12$. What did the original experiment leave unresolved?
::: solution
They give $12/100=0.12$ and $12/120+0.01=0.11$. The experiment could predict at $q=6$ but left the response to a change of flow uncertain.
```check
same(Rational(12,120)+Rational(1,100),Rational(11,100))
```
:::
::::

:::: exercise Check feasibility {#ex-5-2} ★★
Exact rates $0.06$ and $0.14$ are reported at flows 6 and 12. Does the fading model admit these numbers?
::: solution
The fitted slope is $0.08/6$ and the intercept is $0.06-0.08=-0.02$. Negative fading violates the model. With noisy estimates, examine the error bounds before concluding that the model fails.
```check
same(6-(14-6),-2)
```
:::
::::

:::: exercise An unknown flow calibration {#ex-5-3} ★★★
Suppose the dial says $p$ but actual flow is $q=gp$ with unknown gain $g>0$. Can arbitrarily many dial settings identify $V$ and $g$ separately?
::: solution nocheck
The line is $k=(g/V)p+d$. Scaling $g$ and $V$ by the same positive factor preserves it. Measure the delivered volume over a known time at one nonzero setting to fix $g$ independently.
:::
::::

## Check yourself {#quiz}

```quiz
? Why can ten thousand perfect readings at one flow fail to determine $V$?
- [x] They all depend on $V$ and $d$ through the same combination
- [ ] Exponentials are always impossible to fit
- [ ] There are fewer readings than parameters
> Only $q/V+d$ enters the observed curve.

? What experiment directly estimates $d$ under these assumptions?
- [ ] Double the recording frequency at $q=6$
- [ ] Switch from litres to millilitres
- [x] Turn off the pump and maintain mixing and lighting
> With zero flow the decay rate is exactly the fading rate.

? Which observation fixes a constant additive sensor offset with unit gain?
- [ ] The tank diameter
- [x] A reading on a known zero-concentration sample
- [ ] The time the pump started
> At zero true concentration the ideal instrument displays its offset.
```
