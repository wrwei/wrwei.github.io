---
title: Initial values and separation
part: 1
minutes: 60
needs: Derivatives, integrals and logarithms
lead: A cup cools towards room temperature. Recover its entire temperature curve from a rule about the slope at each instant.
goals:
  - Translate a rate statement into an initial value problem
  - Separate variables and recover any equilibrium solutions excluded by division
  - Check where a solution exists and when the data determine it uniquely
---

## A slope at every point {#initial}

Place an 80 °C drink in a room held at 20 °C. Suppose the rate of heat loss is proportional to the temperature difference and the drink has uniform temperature. Measure time $t$ in minutes. With a positive constant $k$ in inverse minutes, the temperature $T$ satisfies

$$
T'=-k(T-20),\qquad T(0)=80.
$$

The prime denotes differentiation in time. Above room temperature the slope is negative. Below it the slope is positive. At room temperature the constant function $T=20$ satisfies the differential equation. Such a constant solution is an **equilibrium**.

An **ordinary differential equation** (ODE) relates a function of one independent variable to its derivatives. Its order is the highest derivative present. A solution of this first-order **initial value problem** is a differentiable function on an interval containing zero that satisfies both the equation throughout the interval and the given value at zero.

Subtract the equilibrium and write $y=T-20$. The equation becomes $y'=-ky$. Differentiating $e^{kt}y$ gives zero, so $e^{kt}y$ is constant. The initial condition gives $y(0)=60$ and therefore $T(t)=20+60e^{-kt}$. This also proves uniqueness because every solution must have this form.

::: example Estimate the rate
Suppose a reading at minute 3 is 50 °C. The excess over room temperature has halved. Thus $e^{-3k}=1/2$ and $k=(\log 2)/3$. After another three minutes the excess halves again. The predicted temperature is 35 °C.
```check
k_=log(2)/3
T_=20+60*exp(-k_*t)
same(diff(T_,t),-k_*(T_-20))
same([T_.subs(t,j_) for j_ in (0,3,6)],[80,50,35])
```
:::

## Integrate along a solution {#separation}

For $y'=g(t)h(y)$ with continuous $g,h$, first record any zeros of $h$. Each gives a constant solution. On an interval containing $t_0$ where $h(y(t))$ never vanishes, put $y_0=y(t_0)$ and define $H$ with derivative $H'(u)=1/h(u)$. The chain rule gives

$$
\frac{d}{dt}H(y(t))=\frac{y'}{h(y)}=g(t),
\qquad
H(y(t))-H(y_0)=\int_{t_0}^{t}g(s)\,ds.
$$

This justifies **separation of variables**. You may leave the solution implicit if solving for $y$ is difficult. Check the interval on which the selected branch contains the initial value.

::: example Saturating growth
Suppose a fraction $u$ of a population has received a message. With time scaled to simplify the rate, take $u'=u(1-u)$ and $u(0)=1/10$. The equilibria are 0 and 1. In $0<u<1$, use $1/[u(1-u)]=1/u+1/(1-u)$. Integration gives

$$
\log\frac{u}{1-u}=t-\log 9,\qquad
u(t)=\frac{1}{1+9e^{-t}}.
$$

This logistic curve stays in $(0,1)$ for every finite time. Its steepest slope is $1/4$ when $u=1/2$, at time $\log 9$.
```check
u_=1/(1+9*exp(-t))
same(diff(u_,t),u_*(1-u_))
same(u_.subs(t,0),Rational(1,10))
same(diff(u_,t).subs(t,log(9)),Rational(1,4))
same(x*(1-x),Rational(1,4)-(x-Rational(1,2))**2)
```
:::

::: compute Compare two trajectories
Use $k=0.5$ for a new cooling example. The second column is temperature and the third is the fraction reached by the message. Which curve starts by getting steeper?
```python
from math import exp

for t in (0, 1, 2, 4, 8):
    temperature = 20 + 60*exp(-0.5*t)
    fraction = 1/(1 + 9*exp(-t))
    print(t, round(temperature, 3), round(fraction, 3))
```
```output
0 80.0 0.1
1 56.392 0.232
2 42.073 0.451
4 28.12 0.858
8 21.099 0.997
```
The magnitude of the cooling slope decreases from the start. The logistic slope increases until the message has reached half the population.
:::

## When does the initial value decide the future? {#uniqueness}

::: theorem A local existence and uniqueness criterion
For $y'=f(t,y)$ with $y(t_0)=y_0$, suppose $f$ and its partial derivative with respect to $y$ are continuous in an open neighbourhood of $(t_0,y_0)$. Then a unique solution exists on some open interval around $t_0$. This useful sufficient condition follows from the Picard–Lindelöf theorem.
:::

To see the role of the derivative, bound its absolute value by $M$ on a small closed rectangle. If two solutions stay there on a time interval of length $h$ starting at the same initial point, integrate their equations and apply the mean value theorem in $y$. Their largest separation $D$ is at most $hMD$. For $hM<1$ this forces $D=0$. This argument proves uniqueness locally once existence is known.

::: pitfall
Even a smooth right-hand side can give a finite lifetime. For $y'=y^2$ and $y(0)=1$ the solution $1/(1-t)$ diverges at $t=1$. Its maximal interval containing zero is $(-\infty,1)$. The same formula on $t>1$ lies on a separate branch.
:::

### How do we know a solution exists? {#picard}

The integral argument also gives a way to build a solution. Choose a rectangle with time radius $r$ and height $2b$ centred on the initial point. Suppose $|f|\le B$ and $|f_y|\le M$ there. Take $0<h\le r$ so small that $hB<b$ and $q=hM<1$. Start with the constant guess $u_0(t)=y_0$ and keep correcting it on $|t-t_0|\le h$.

$$
u_{j+1}(t)=y_0+\int_{t_0}^t f(s,u_j(s))\,ds.
$$

Every update stays in the rectangle because its distance from $y_0$ is at most $hB$. The first change is therefore at most $hB$ in absolute value. By the same mean value estimate as above the next is at most $qhB$, then $q^2hB$, and so on. From $u_j$ onwards the **total** remaining change is bounded by $hBq^j/(1-q)$ at every time.

This geometric bound tends to zero independently of $t$. The guesses converge uniformly to a continuous function $u$. The integrands also converge uniformly, since $|f(s,u_j)-f(s,u)|\le M|u_j-u|$. Passing to the limit gives the same integral equation with $u$ on both sides. The fundamental theorem of calculus now gives $u'=f(t,u)$ and substitution gives the required initial value. This construction is called **Picard iteration**.

## When the curve can wait {#wait}

Take $y'=2\sqrt{|y|}$ with $y(0)=0$. Separation on a positive branch gives $(\sqrt y)'=1$. Extending that branch back to its first zero gives a departure time $a$ and the formula $y=(t-a)^2$ for $t>a$. How long could the solution have stayed at zero beforehand?

::: widget name=delayed-start
Choose a waiting time $0<a<3$. Read the slopes just before departure, at departure and just after it. Check the join with a difference quotient in Exercise 3.
:::

## Exercises {#exercises}

:::: exercise Check before solving {#ex-1-1} ★
Does $y=3e^{-2t}$ solve $y'=-2y$, $y(0)=2$? Repair the formula if necessary.
::: solution
Differentiation gives $y'=-2y$, but the initial value is 3. Replace the coefficient by 2 to satisfy both requirements.
```check
same(diff(3*exp(-2*t),t),-6*exp(-2*t))
same((2*exp(-2*t)).subs(t,0),2)
```
:::
::::

:::: exercise A finite lifetime {#ex-1-2} ★★
Solve $y'=y^2$ for $y(0)=-2$. On which maximal interval does it exist?
::: solution
Separation gives $-1/y=t+1/2$, so $y=-2/(1+2t)$. The denominator vanishes at $-1/2$, giving $(-1/2,\infty)$. This solution approaches zero from below as time increases.
```check
v_=-2/(1+2*t)
same(diff(v_,t),v_**2)
same(solve(1+2*t,t),[-Rational(1,2)])
```
:::
::::

:::: exercise A delayed departure {#ex-1-3} ★★★
Show that $y'=2\sqrt{|y|}$, $y(0)=0$ admits a solution that waits until any chosen time $a\ge0$ and then leaves zero. Why is there no contradiction?
::: solution
Use $y=0$ for $t\le a$ and $y=(t-a)^2$ for $t>a$. At $t=a$ the difference quotient is zero for a negative increment $h$ and $h^2/h=h$ for a positive one. Both limits are zero, as the equation requires. For $t>a$, $2\sqrt{(t-a)^2}=2(t-a)=y'$. The derivative of the right-hand side with respect to $y$ fails to exist at zero, so our criterion does not apply.
```check
d_=symbols("d_",positive=True)
same(diff((t-a)**2,t).subs(t,a+d_),2*sqrt(d_**2))
same(diff((t-a)**2,t).subs(t,a),0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which solutions are lost by dividing the logistic equation by $u(1-u)$?
- [ ] Only $u=1$
- [x] $u=0$ and $u=1$
- [ ] None
> Both equilibria make the divisor zero.

? What halves in every equal half-life interval for the drink?
- [x] The excess over room temperature
- [ ] The room temperature
- [ ] The elapsed time
> The temperature difference decays exponentially.

? What does the local existence and uniqueness theorem guarantee under its assumptions?
- [ ] Existence for all future time
- [ ] A constant solution
- [x] A unique solution near the initial time
> Blow-up may limit the interval later.
```
