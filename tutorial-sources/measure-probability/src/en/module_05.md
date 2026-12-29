---
title: Martingale convergence
part: 2
minutes: 110
needs: Modules 2–4, conditional Jensen inequality and Fatou's lemma
lead: Read a number one binary digit at a time. Prove that successive forecasts settle down, then identify the information captured by their limit.
goals:
  - Prove that successive changes in a forecast are orthogonal
  - Prove almost sure and mean-square convergence for martingales with uniformly bounded second moments
  - Use upcrossings and uniform integrability to distinguish path limits from expectation limits
---

## Information arrives in stages {#forecasts}

A uniform $U$ on $[0,1)$ is being read in binary. After each digit, predict the event $U<1/3$. If the very first binary digit after the point is one, then $U\ge1/2$, so the event is already ruled out. A prefix matching the binary expansion of $1/3$ keeps it open. Your best current prediction changes as information arrives. In what sense must these forecasts converge?

A **filtration** $(\mathcal F_n)$ is an increasing sequence of sigma-algebras. A real process $M_n$ is a **martingale** for this filtration if each $M_n$ is integrable and $\mathcal F_n$-measurable, and $E[M_{n+1}\mid\mathcal F_n]=M_n$ almost surely. The tower property gives $E[M_m\mid\mathcal F_n]=M_n$ for $m\ge n$. A standard example takes any integrable $X$ and sets $M_n=E[X\mid\mathcal F_n]$. Each prediction is the conditional mean of every later prediction.

::: example Prediction from binary digits
At level $n$, the available events form unions of dyadic cells of length $2^{-n}$. The conditional mean of a uniform input in each cell is its midpoint. Set $M_n=E[U\mid\mathcal F_n]$. The two possible next midpoints lie at distances $2^{-n-2}$ to either side. Their average is the current prediction. Integrating squared distance from a midpoint gives $E[(U-M_n)^2]=4^{-n}/12$.
```check
d_=symbols('d_',positive=True)
same(integrate((x-d_/2)**2,(x,0,d_))/d_,d_**2/12)
same(((d_/4)+(3*d_/4))/2,d_/2)
```
:::

## Count the energy of new information {#orthogonal}

Now suppose every $M_n$ is square-integrable. Write $D_k=M_k-M_{k-1}$ for $k\ge1$. Each increment has conditional mean zero given $\mathcal F_{k-1}$. For $j<k$, $D_j$ is already known at that time, so $E[D_jD_k]=0$. This uses the [square-integrable test identity](module_04_EN.html#prediction). Increments need not be independent. A large early movement might make subsequent fluctuations larger without changing their conditional mean.

Similarly $E[M_n(M_m-M_n)]=0$ for $m\ge n$. Expanding squares twice yields

$$
E[(M_m-M_n)^2]=\sum_{k=n+1}^m E[D_k^2]=E[M_m^2]-E[M_n^2].
$$

If $\sup_n E[M_n^2]<\infty$, the increasing sequence of second moments has a finite limit $L$. The last identity makes every late difference small in mean square. It remains to control an entire tail of the path, including unusually large excursions at unpredictable times.

## Control all future deviations together {#maximal}

::: theorem A maximal inequality
For a square-integrable martingale, fixed $n<m$ and $\varepsilon>0$,

$$
P\!\left(\max_{n\le k\le m}\lvert M_k-M_n\rvert\ge\varepsilon\right)\le\frac{E[(M_m-M_n)^2]}{\varepsilon^2}.
$$
:::

**Proof.** Partition the event by the first crossing index $k$, with event $A_k\in\mathcal F_k$. Conditional Jensen gives $E[(M_m-M_n)^2\mid\mathcal F_k]\ge(M_k-M_n)^2$. Multiply by $\mathbf1_{A_k}$ and take expectations. The right side contributes at least $\varepsilon^2P(A_k)$. The first-crossing events are disjoint, so the sum of the left sides is at most the terminal second moment of the difference. Divide by $\varepsilon^2$.

::: theorem Square-integrable martingale convergence
If $\sup_n E[M_n^2]<\infty$, then $M_n$ converges almost surely and in $L^2$ to a square-integrable variable $M_\infty$. Moreover $M_n=E[M_\infty\mid\mathcal F_n]$.
:::

Increase $m$ to infinity in the crossing event. By continuity from below, the probability of **some** deviation of size at least $\varepsilon$ after $n$ is at most $(L-E[M_n^2])/\varepsilon^2$. Choose increasing $n_j$ with $L-E[M_{n_j}^2]\le2^{-3j}$ and take threshold $2^{-j}$. The resulting probabilities are bounded by $2^{-j}$ and hence summable.

By Borel–Cantelli, almost surely for all sufficiently large $j$ every value after $n_j$ lies within $2^{-j}$ of $M_{n_j}$. On each such path the sequence is Cauchy, so it has a finite limit $M_\infty$. Assign zero on the exceptional null event. Fatou's lemma gives $E[M_\infty^2]\le L$ and, for fixed $n$,

$$
E[(M_\infty-M_n)^2]\le\liminf_{m\to\infty}E[(M_m-M_n)^2]=L-E[M_n^2]\to0.
$$

This proves mean-square convergence and hence $L^1$ convergence by Cauchy–Schwarz. For any $A\in\mathcal F_n$ the integrals of $M_m$ and $M_n$ over $A$ agree whenever $m\ge n$. Passing to the $L^1$ limit identifies $M_n$ as the indicated conditional expectation.

## What if some information never arrives? {#limit}

Let $M_n=E[X\mid\mathcal F_n]$ with $X\in L^2$ and put $\mathcal F_\infty=\sigma(\bigcup_n\mathcal F_n)$. Conditional Jensen bounds $E[M_n^2]$ by $E[X^2]$. The limit of the forecasts is $\mathcal F_\infty$-measurable. For every event in any $\mathcal F_n$, the integrals of $M_\infty$ and $X$ agree. The increasing union of the sigma-algebras is closed under finite intersections, so the π–λ argument extends the identity to $\mathcal F_\infty$. Hence

$$
M_n\longrightarrow E[X\mid\mathcal F_\infty]\quad\text{a.s.},\quad\lVert M_n-E[X\mid\mathcal F_\infty]\rVert_2\to0
$$

The limit equals $X$ if all of $X$ becomes observable. If $X=U+Z$ where $Z$ is an independent centred square-integrable noise and we observe only the digits of $U$, the limit is $U$. Learning a component perfectly cannot reveal an independent unseen component.

::: compute Track the one unresolved binary cell
For the opening event, the threshold $1/3$ lies inside exactly one dyadic cell at every level. Only that cell has conditional variance above zero. Let $p$ be the fraction of it below the threshold. The mean squared prediction error is $2^{-n}p(1-p)$.
```python
from fractions import Fraction as F

a = F(1, 3)
for n in range(8):
    m = 2**n
    cell = int(a*m)
    p = a*m - cell
    error = p*(1-p)/m
    prediction_mean = (cell + p)/m
    assert prediction_mean == a
    print(n, cell, p, error)
```
```output
0 0 1/3 2/9
1 0 2/3 1/9
2 1 1/3 1/18
3 2 2/3 1/36
4 5 1/3 1/72
5 10 2/3 1/144
6 21 1/3 1/288
7 42 2/3 1/576
```
The unresolved forecast keeps alternating between two probabilities. It does so along the single exceptional input $U=1/3$ forever. The probability of being in that cell tends to zero, and every other input is eventually classified with certainty.
:::

## What remains with only a first moment? {#upcrossings}

Suppose instead $\sup_n E[\lvert M_n\rvert]\le C$. Choose rational levels $a<b$. Start holding one unit when the process is at most $a$, release it when it reaches at least $b$, and repeat. Let $U_N(a,b)$ count completed **upcrossings** by time $N$. Each step's holding indicator is chosen from the previous history. Thus the sum $G_N$ of held increments has expectation zero by conditional expectation.

Each completed crossing earns at least $b-a$. If one holding remains open its loss is at most $(a-M_N)^+=\max(a-M_N,0)$. Consequently

$$
G_N\ge(b-a)U_N(a,b)-(a-M_N)^+,\qquad E[U_N(a,b)]\le\frac{\lvert a\rvert+C}{b-a}.
$$

By monotone convergence each rational interval has only finitely many upcrossings almost surely. Use countability to obtain this simultaneously. A path with different lower and upper limits would cross some rational interval infinitely often. Thus an extended real limit exists almost surely. Fatou applied to absolute values bounds its first absolute moment by $C$, excluding infinite limits. This proves almost sure convergence under the first-moment bound.

For $L^1$ convergence, [Vitali's theorem](module_03_EN.html#tails) requires uniform integrability. For independent fair tosses let $A_n$ mean the first $n$ are all heads. With the tosses observed so far, the martingale $M_n=2^n\mathbf1_{A_n}$ has mean one at every time and tends to zero almost surely. Each surviving value doubles with conditional probability one half, preserving the current mean. Its tail integrals fail to vanish uniformly.

## Exercises {#exercises}

:::: exercise How much improvement does the next digit buy? {#ex-5-1} ★
For the midpoint forecast, compute $E[(M_{n+1}-M_n)^2]$ in two ways.
::: solution
Each move has magnitude $2^{-n-2}$, giving $4^{-n}/16$ after squaring. Orthogonality also gives the decrease in prediction error $4^{-n}/12-4^{-n-1}/12=4^{-n}/16$.
```check
same(d_**2/12-(d_/2)**2/12,(d_/4)**2)
```
:::
::::

:::: exercise Future deviation budget {#ex-5-2} ★★
For the midpoint forecasts, use the maximal inequality to bound the probability of a deviation from $M_5$ of at least $0.05$ at some later time. Compare with the actual possible range.
::: solution
The remaining mean-square error is $4^{-5}/12$. Dividing by $0.05^2$ gives $25/768\approx0.03255$. Every future midpoint is in the same cell of length $1/32$, so its distance from the current midpoint is at most $1/64<0.05$. The true probability is zero.
```check
same(Rational(1,4**5*12)*400,Rational(25,768))
rounds(Rational(25,768),"0.03255")
holds(Rational(1,64)<Rational(1,20))
```
:::
::::

:::: exercise Predict a bounded event indefinitely {#ex-5-3} ★★★
If $M_n=E[\mathbf1_A\mid\mathcal F_n]$ for an event $A$, prove convergence in mean without assuming $A$ belongs to any finite information set. When is the limit exactly the indicator?
::: solution nocheck
Each $M_n$ lies in $[0,1]$ almost surely, giving uniform integrability and a uniform second moment bound. Thus convergence holds in mean to $E[\mathbf1_A\mid\mathcal F_\infty]$. This agrees with $\mathbf1_A$ exactly when $A$ agrees up to a null set with an event in $\mathcal F_\infty$. For necessity take the event where the limiting prediction exceeds one half.
:::
::::

## Check yourself {#quiz}

```quiz
? For a square-integrable martingale, what is guaranteed for its one-step increments at two different times?
- [ ] Independence
- [x] Zero covariance
- [ ] Identical laws
> The earlier increment is known when conditioning the later one.

? Which assumption gives both almost sure and mean-square convergence?
- [x] A uniform second moment bound
- [ ] A constant expectation alone
- [ ] A bounded first absolute moment alone
> The remaining squared increments form the tail of a summable series.

? What can fail for the doubling martingale?
- [ ] Adaptedness
- [ ] Almost sure convergence
- [x] Preservation of expected value at the limit
> The sequence loses uniform integrability through rare large outcomes.
```
