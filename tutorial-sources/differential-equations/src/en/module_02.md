---
title: Linear equations and forcing
part: 1
minutes: 60
needs: Module 1, product rule and definite integrals
lead: Switch a heater on for one minute and then off. Find the temperature throughout the experiment and the influence of each earlier input.
goals:
  - Construct an integrating factor from the coefficient of the unknown function
  - Interpret an integral as the accumulated effect of an input
  - Match a solution across a switching time without resetting its state
---

## A product rule in disguise {#factor}

A sensor's reading may drift towards the ambient temperature while a heater adds energy. When the input changes with time the simple separation in [Module 1](module_01_EN.html#separation) may no longer work. Consider a first-order linear problem on an interval where $a$ and $b$ are continuous,

$$
y'+a(t)y=b(t),\qquad y(t_0)=y_0.
$$

We want to turn the left side into the derivative of a product. For a multiplier $M$, $(My)'=My'+M'y$. Compare this with $My'+Ma y$ to see that $M'=aM$ will work. Choose the positive **integrating factor**

$$
M(t)=\exp\left(\int_{t_0}^{t} a(s)\,ds\right).
$$

Now $(My)'=Mb$ and $M(t_0)=1$. Integrate once and divide by $M(t)$ to obtain

$$
y(t)=\frac{1}{M(t)}
\left(y_0+\int_{t_0}^t M(s)b(s)\,ds\right).
$$

The formula gives the unique solution on the coefficient interval. A nonzero constant multiplying $M$ cancels if you retain the initial product $M(t_0)y_0$ when integrating.

::: example A varying coefficient
Solve $y'+y/t=t$ for $y(1)=2$. On $t>0$, $M(t)=e^{\log t}=t$. Thus $(ty)'=t^2$ and $ty=2+(t^3-1)/3$, giving $y=t^2/3+5/(3t)$. The singularity at zero prevents extending this solution through the origin.
```check
y_=t**2/3+5/(3*t)
same(diff(y_,t)+y_/t,t)
same(y_.subs(t,1),2)
```
:::

## A system remembers recent inputs {#forcing}

Take $t_0=0$ and a constant $a>0$. Move the factor outside the integral into its integrand to get

$$
y(t)=e^{-at}y_0+\int_0^t e^{-a(t-s)}b(s)\,ds.
$$

The first term is the freely decaying **transient**. An input acting near time $s$ is weighted at time $t$ by $e^{-a(t-s)}$. An input one time constant $1/a$ in the past retains a fraction $e^{-1}$ of its effect. This weighted integral is a **convolution** on nonnegative time.

If $b(t)=B$ is constant, the integral is $(B/a)(1-e^{-at})$. Consequently the solution approaches the equilibrium $B/a$, and the initial distance from equilibrium decays exponentially. Subtracting any two solutions with the same forcing leaves $d'=-ad$. Thus the uncertainty from their initial values has the same decay rule even when the forcing varies.

::: example One minute of heating
Let $y$ be the excess temperature above ambient, initially zero. Heat at 6 degrees per minute with loss coefficient 2 per minute until $t=1$, then switch off. The model is $y'+2y=6$ before the switch and $y'+2y=0$ after it. Matching the temperature at $t=1$ gives

$$
y(t)=\begin{cases}
3(1-e^{-2t}),&0\le t\le1,\\
3(1-e^{-2})e^{-2(t-1)},&t>1.
\end{cases}
$$

At the switch the right derivative is 6 less than the left derivative, so there is no two-sided derivative. The solution is continuous and solves the equation separately on both open time intervals. A bounded input over a vanishingly short interval cannot cause a finite jump in temperature.
```check
on_=3*(1-exp(-2*t))
off_=on_.subs(t,1)*exp(-2*(t-1))
same(diff(on_,t)+2*on_,6)
same(diff(off_,t)+2*off_,0)
same(off_.subs(t,1),on_.subs(t,1))
same((diff(off_,t)-diff(on_,t)).subs(t,1),-6)
```
:::

::: compute Move the switch
The first factor accumulates heat for the shorter of the elapsed time and the heating period. The second models cooling since the switch. Predict how the peak changes if you halve the heating period.
```python
from math import exp

def excess(t, stop):
    hot = min(t, stop)
    cold = max(0, t-stop)
    return 3*(1-exp(-2*hot))*exp(-2*cold)

for t in (0, 0.5, 1, 1.5, 2, 3):
    print(t, round(excess(t, 1), 5))
```
```output
0 0.0
0.5 1.89636
1 2.59399
1.5 0.95428
2 0.35106
3 0.04751
```
:::

## Continuous decay and a discrete approximation {#steps}

After switching off, an exact step of duration $h$ multiplies the state by $e^{-2h}$. Approximating the derivative by a forward difference gives Euler's step $y_{j+1}=(1-2h)y_j$. The factor can turn negative even when the true temperature excess stays positive.

::: widget name=euler-cooling
Start with one degree of excess and $a=2$. Compare $h=0.25,0.5,0.75,1,1.05$. Which run alternates and decays? Which oscillates without dying away? Change $a$ and try to restore positive decay.
:::

For general $a>0$, Euler's multiplier is $1-ah$. There are two separate requirements. Decay in magnitude needs $|1-ah|<1$, or $0<ah<2$. A positive initial excess stays strictly positive only for $ah<1$. At $ah=1$ the entire excess disappears in one step. For $a=2$, the step $0.75$ gives the multiplier $-1/2$ and $1.05$ gives $-1.1$. A zigzag can be purely numerical.

To compare accuracy at a **fixed** elapsed time $T$, use $n$ steps of length $T/n$. The answer for unit initial excess is $(1-aT/n)^n$, which tends to $e^{-aT}$. For $aT=1$ the values for two, four and eight steps are approximately $0.2500,0.3164,0.3436$ against $e^{-1}\approx0.3679$. Halving a step with the number of steps unchanged would also change the final time.
```check
for j_,digits_ in [(2,2500),(4,3164),(8,3436)]:
    same(round(10000*(1-Rational(1,j_))**j_),digits_)
same(1-2*Rational(3,4),-Rational(1,2))
same(1-2*Rational(105,100),-Rational(11,10))
```

## Exercises {#exercises}

:::: exercise A ramp input {#ex-2-1} ★
Solve $y'+y=t$ with $y(0)=0$.
::: solution
Using $M=e^t$ gives $e^t y=\int_0^t se^s\,ds=(t-1)e^t+1$. Thus $y=t-1+e^{-t}$. The output eventually trails the input by about one unit.
```check
same(integrate(s*exp(s),(s,0,t)),(t-1)*exp(t)+1)
```
:::
::::

:::: exercise After the peak {#ex-2-2} ★★
How long after switching off does the excess first fall to one tenth of its peak?
::: solution
Let $\tau$ denote the time since switching off. Divide the cooling solution by its peak to obtain $e^{-2\tau}=1/10$, so $\tau=(\log 10)/2\approx1.151$ minutes.
```check
rounds(log(10)/2,"1.151")
same(off_.subs(t,1+log(10)/2),on_.subs(t,1)/10)
```
:::
::::

:::: exercise An input that repeats {#ex-2-3} ★★★
Find the periodic response of $y'+2y=\cos t$. Why is it the only periodic solution?
::: solution
Try $A\cos t+B\sin t$. Then $2A+B=1$ and $2B-A=0$, giving $A=2/5,B=1/5$. Every other solution adds $Ce^{-2t}$, unbounded as $t\to-\infty$ for $C\ne0$. A continuous periodic function on the real line is bounded.
```check
per_=(2*cos(t)+sin(t))/5
same(diff(per_,t)+2*per_,cos(t))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which equation for the integrating factor works for every continuous pair $a,b$?
- [ ] $M'=-aM$
- [ ] $M'=bM$
- [x] $M'=aM$
> The extra product-rule term must be $May$.

? Which formula gives the equilibrium for every constant $a>0$ and constant input $B$?
- [x] $B/a$
- [ ] $aB$
- [ ] $B$
> At equilibrium the derivative vanishes.

? What must match across the heater switch?
- [ ] The slope
- [x] The temperature
- [ ] The input
> The bounded input changes the slope instantaneously while temperature remains continuous.
```
