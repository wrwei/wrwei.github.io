---
title: Choosing quantities and checking units
part: 1
minutes: 40
needs: Ratios, units and elementary functions
lead: How much water does a print studio need to rinse a tank? First give the question a precise meaning. Two reasonable definitions of “finished” lead to different answers.
goals:
  - Turn a practical question into a measurable prediction
  - Separate state, input, parameter and observation
  - Use dimensions and limiting cases to reject equations
---

## What would count as an answer? {#question}

A tank contains 120 litres of blue rinse water. Fresh water flows in at 6 litres per minute and the same volume flows out. After 20 minutes one tankful of fresh water has passed through. Is the tank clear?

Imagine two arrangements. In one, a piston pushes a sharp front through a cylinder, displacing the original fluid. In the other, a stirrer distributes incoming water throughout the tank, so some fresh water also leaves early. Both arrangements match every number in the question. They need different models. Draw the inlet, outlet and place where a sample will be taken before choosing one.

We will model a stirred tank. Let $M(t)$ be the mass of dye remaining, in milligrams, and $V$ the volume in litres. The volume average concentration is $C(t)=M(t)/V$. Choose a target $C_*=0.1C(0)$ with $C(0)>0$. Predict the first time $T$ at which $C(t)\le C_*$. Under constant flow $q$ the corresponding water use is $W=qT$. All numbers in this course describe an invented studio experiment.

A different task would be to predict when the **outlet reading** drops below 10% of its initial value. An outlet next to the inlet might clear while a corner remains blue. Even in a uniform tank a sensor can have a nonzero reading in clear water. Write the observation as $Y(t)=aC(t)+b+\varepsilon(t)$ with gain $a$, offset $b$ and error $\varepsilon$. We will return to that distinction in [Module 5](module_05_EN.html).

## Give each quantity a job {#roles}

The **state** should contain enough information, together with future inputs and fixed parameters, to predict how the system evolves under the model. In a perfectly mixed tank of fixed volume one mass $M$ suffices. In two poorly connected compartments the same total mass can be distributed differently, giving different outlet concentrations. We might then track two masses.

Here the pump setting $q$ is an **input** we can change. Tank volume $V$ is a fixed **parameter** for a run. A reading $Y$ is an **observation**. The distinction depends on the experiment. If the pump setting is unknown, we might treat its constant flow as a parameter to estimate.

## The unit test {#dimensions}

Write $[q]=\mathsf{V}/\mathsf{T}$ for volume per time. A predicted duration must have dimension $\mathsf{T}$. Suppose the only inputs to that prediction are $V$, $q$ and the dimensionless target fraction $r=C_*/C(0)$. In a product $V^i q^j$ the time exponent is $-j$ and the volume exponent is $i+j$. Hence $j=-1$ and $i=1$. The only time scale built from those two quantities is proportional to $V/q$.

Choose $V$ as the unit of volume and $V/q$ as the unit of time. Both $V$ and $q$ now have numerical value one. If the answer is independent of the choice of units, the remaining numerical prediction can only be a function of $r$. In the original units,

$$
T=\frac{V}{q} f(r).
$$

For $r=1$ we already meet the target, so $f(1)=0$. A stricter target cannot have an earlier first crossing on the same trajectory. Thus $f$ must be nonincreasing on $(0,1]$ wherever these times are finite. Both $1-r$ and $-\log r$ pass. To choose between them we need a physical argument.

::: compute Change litres to millilitres
One candidate below treats the numerical value of $q$ as if it were dimensionless. Predict which expression changes before running the script.
```python
from math import log

r = 0.1
for unit, scale in [("L", 1), ("mL", 1000)]:
    V, q = 120 * scale, 6 * scale
    print(unit, round(V/q*(1-r), 3), round(-V/q*log(r), 3),
          round(V/q**2, 6))
```
```output
L 18.0 46.052 3.333333
mL 18.0 46.052 0.003333
```
The last column fails even though its numerical answer looked plausible in litres. The first two still disagree by more than a factor of two. [Mass balance](module_02_EN.html#balance) will decide between them for ideal mixing.
:::

## Exercises {#exercises}

:::: exercise What did the instrument see? {#ex-1-1} ★
Initially $C=8$ mg/L. A sensor reads $Y=3C+6$ without noise. What reading corresponds to a 90% reduction in concentration?
::: solution
The new concentration is $0.8$ mg/L and the reading is $8.4$. A tenth of the initial reading would be $3$, which falls below the clear-water reading of $6$.
```check
same(3*8+6,30)
same(3*Rational(8,10)+6,Rational(84,10))
```
:::
::::

:::: exercise A second clock {#ex-1-2} ★★
Suppose dye also fades at rate $k$ with units of inverse time. Give a dimensionless group and a possible general form for $T$.
::: solution nocheck
$kV/q$ compares fading with rinsing. Measuring time in units of $V/q$ gives $T=(V/q)F(r,kV/q)$. Unit changes alone cannot determine $F$.
:::
::::

:::: exercise The sharp front {#ex-1-3} ★★★
For perfect displacement without mixing, find the first time the volume average reaches fraction $r$ and compare it with the first time the outlet falls to or below that fraction for $0<r<1$.
::: solution nocheck
At time $t$ before the front reaches the outlet the original liquid occupies $V-qt$. The average fraction is $1-qt/V$, so $T=(1-r)V/q$. The outlet remains at full concentration until the front arrives at $V/q$, when it drops to zero. The two observations give different stopping times.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $V/q$ measure?
- [ ] The mass left in the tank
- [x] The time for one tank volume to flow through
- [ ] The fraction removed
> Volume divided by volume per minute gives minutes. It says nothing yet about the dye leaving.

? What would rule out a prediction formula?
- [x] Changing volume units changes the predicted minutes
- [ ] It contains a logarithm of $r$
- [ ] It assumes constant flow in one experiment
> Converting units leaves the physical experiment unchanged.

? Why might equal total masses give different outlet readings?
- [ ] The volume average must always equal the outlet concentration
- [ ] A litre changes size with the flow rate
- [x] The dye can be distributed differently near the outlet
> Mass alone is enough only if the model also fixes the relevant distribution.
```
