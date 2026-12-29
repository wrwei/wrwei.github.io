---
title: Riemann integration and the fundamental theorem
part: 3
minutes: 95
needs: Modules 1, 5 and 6
lead: Make upper and lower estimates agree, then prove why an accumulated integral has the original function as its derivative.
goals:
  - Use upper and lower sums to test Riemann integrability
  - Explain exactly where uniform continuity enters the proof
  - Prove both parts of the fundamental theorem of calculus
---

## How much can the sample point matter? {#sums}

Consider a bounded function $f:[a,b]\to\R$ with $a<b$. Split the interval into pieces and multiply each width by a sampled height. Sampling near a peak may give a larger sum than sampling near a trough. We can measure this uncertainty before choosing a single sample point.

::: definition Darboux sums
A **partition** $P$ consists of $a=x_0<x_1<\cdots<x_n=b$. On $I_i=[x_{i-1},x_i]$ let $m_i=\inf f(I_i)$, $M_i=\sup f(I_i)$ and $\Delta_i=x_i-x_{i-1}$. Define the lower and upper sums by
$$
L(f,P)=\sum_{i=1}^n m_i\Delta_i,\qquad
U(f,P)=\sum_{i=1}^n M_i\Delta_i.
$$
Every sampled sum $\sum_i f(t_i)\Delta_i$ with $t_i\in I_i$ lies between them.
:::

Adding partition points can only raise the lower sum or leave it unchanged, since each smaller piece has an infimum at least as large. Similarly the upper sum cannot increase. Any two partitions $P,Q$ have a common refinement $P\cup Q$, so

$$
L(f,P)\le L(f,P\cup Q)\le U(f,P\cup Q)\le U(f,Q).
$$

All sums are bounded in absolute value by $(b-a)\sup\abs f$. Completeness gives $\sup_P L(f,P)\le\inf_Q U(f,Q)$. When these two numbers agree, $f$ is **Riemann integrable** and their common value is $\int_a^b f(x)\,\dd x$. This equivalent formulation of the Riemann integral is called the Darboux definition.

## Close the gap with one partition {#criterion}

::: theorem Integrability criterion
A bounded $f$ is Riemann integrable on $[a,b]$ exactly when for each $\varepsilon>0$ there is a partition $P$ with $U(f,P)-L(f,P)<\varepsilon$.
:::

::: proof
Such a gap bounds the difference between the upper and lower integrals, forcing it to be zero. Conversely, if both integrals equal $I$, choose a lower sum above $I-\varepsilon/2$ and an upper sum below $I+\varepsilon/2$. Use the common refinement of their partitions to keep both inequalities.
:::

A continuous $f$ on $[a,b]$ is bounded and uniformly continuous by Module 5. Take $\delta$ for output tolerance $\varepsilon/(b-a)$ and choose a partition whose widths are all below $\delta$. On each closed piece the maximum and minimum are attained, so $M_i-m_i<\varepsilon/(b-a)$. Multiplying each oscillation by its width and summing yields $U-L<\varepsilon$. This proves **continuous functions on closed bounded intervals are integrable**.

::: example nocheck Oscillation that survives every refinement
On $[0,1]$, let $f$ be $1$ on rational inputs and $0$ elsewhere. Every positive-length interval contains a rational by Module 1. It also contains an irrational, obtained by choosing a rational in the interval translated by $-\sqrt2$ and adding $\sqrt2$ back. Thus every lower sum is $0$ and every upper sum is $1$. This bounded function is Riemann nonintegrable.
:::

::: compute Squeeze the integral of the square
On $[0,1]$ the square is increasing, so the endpoints give the true lower and upper sums. The printed width comes from cancellation of all the shared heights.
```python
from fractions import Fraction

for n in (4, 16, 64, 256):
    lower = Fraction(sum(k*k for k in range(n)), n**3)
    upper = Fraction(sum(k*k for k in range(1, n+1)), n**3)
    print(n, lower, upper, upper - lower)
```
```output
4 7/32 15/32 1/4
16 155/512 187/512 1/16
64 2667/8192 2795/8192 1/64
256 43435/131072 43947/131072 1/256
```
:::

## The derivative of accumulated area {#ftc}

Use $\int_a^a f=0$ and $\int_b^a f=-\int_a^b f$. We need two properties for continuous functions. If $m\le f\le M$ on $[u,v]$, then $m(v-u)\le\int_u^v f\le M(v-u)$ by the sums. Also $\int_u^v f=\int_u^c f+\int_c^v f$ for $u<c<v$. To see this, refine to include $c$, which cannot worsen either estimate. Lower sums now split into two independently chosen lower sums, so their supremum is the sum of the two suprema, as in Module 1.

::: theorem Fundamental theorem of calculus
If $f$ is continuous on $[a,b]$, the function $F(x)=\int_a^x f(t)\,\dd t$ is continuous on $[a,b]$ and satisfies $F'(x)=f(x)$ on $(a,b)$. For any $G$ continuous on $[a,b]$ with $G'=f$ on $(a,b)$,
$$
\int_a^b f(t)\,\dd t=G(b)-G(a).
$$
:::

::: proof
A bound $\abs f\le B$ gives $\abs{F(y)-F(x)}\le B\abs{y-x}$ by the two properties above. For interior $x$ and small nonzero $h$,
$$
\frac{F(x+h)-F(x)}{h}=\frac1h\int_x^{x+h} f(t)\,\dd t.
$$
This average lies between the minimum and maximum of $f$ on the segment from $x$ to $x+h$. When $h<0$ both the orientation and the denominator reverse sign. By continuity at $x$, for small enough $\abs h$ every value on the segment is within $\varepsilon$ of $f(x)$. So is the average, proving $F'(x)=f(x)$.

Finally $G-F$ has derivative zero throughout the interior and is continuous up to both endpoints. By the mean value theorem it is constant. Evaluating at the endpoints gives the claimed formula since $F(a)=0$.
:::

Taking $G(x)=x^3/3$, whose difference quotient tends to $x^2$ by expansion, identifies the number between our computed bounds as $1/3$.

## Exercises {#exercises}

:::: exercise Predict the printed widths {#ex-7-1} ★
Show that for any nondecreasing function on $[0,1]$ and $n$ equal pieces, $U-L=(f(1)-f(0))/n$.
::: solution nocheck
The gap is $\sum_{i=1}^n[f(i/n)-f((i-1)/n)]/n$. Only the first and last endpoint values survive cancellation. The criterion also proves integrability even if the function jumps.
:::
::::

:::: exercise One exceptional value {#ex-7-2} ★★
Let $f(1/2)=1$ and $f(x)=0$ elsewhere on $[0,1]$. Prove integrability and find the integral.
::: solution nocheck
All lower sums vanish. Put partition points at $1/2-h$ and $1/2+h$ with $0<h<\min(1/2,\varepsilon/2)$ and no point between them. The upper sum is $2h<\varepsilon$, so the integral is $0$.
:::
::::

:::: exercise Where can differentiation fail? {#ex-7-3} ★★★
Take $f(x)=0$ for $x<0$ and $f(x)=1$ for $x\ge0$ on $[-1,1]$. Find $F(x)=\int_{-1}^x f(t)\,\dd t$ and test differentiability at zero.
::: solution nocheck
The function is nondecreasing so integrable by the same telescoping estimate as in Exercise 1 with the interval width adjusted. The endpoint value at zero contributes no area on the left by the estimate of Exercise 2 using just the final short interval. Thus $F(x)=\max(0,x)$. The left and right quotients at zero are $0$ and $1$. The continuity hypothesis on $f$ fails there.
:::
::::

## Check yourself {#quiz}

```quiz
? What can happen when a partition is refined?
- [ ] The upper sum increases.
- [x] The gap shrinks or stays unchanged.
- [ ] The lower sum decreases.
> On a smaller interval the range can only narrow or stay the same.

? Why is uniform continuity useful in the integrability proof?
- [x] One mesh size controls every piece.
- [ ] It makes every lower sum exact.
- [ ] It forces the function to be constant.
> The same input tolerance bounds the oscillation on all pieces.

? Which result proves that two continuous primitives on a closed interval with equal interior derivatives differ by a constant?
- [ ] Intermediate value theorem
- [ ] Monotone convergence for sequences
- [x] Mean value theorem
> Apply it on each subinterval to their difference.
```
