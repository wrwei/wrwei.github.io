---
title: Infinite series and their tails
part: 1
minutes: 75
needs: Module 2
lead: A tiny last term can hide a large remaining sum. Learn to bound the whole remainder before you stop adding.
goals:
  - Use blocks of terms to prove convergence or divergence
  - Obtain quantitative error bounds by comparison
  - Distinguish absolute convergence from conditional convergence
---

## The next thousand terms {#tails}

After adding $1+1/2+\cdots+1/1000$, the next term is less than $0.001$. How large a change could the next thousand terms make? Each is at least $1/2000$, so together they add at least $1/2$. After a million terms, the next million likewise add at least $1/2$.

::: definition Series and partial sums
The series $\sum_{k=1}^\infty a_k$ **converges** to $S$ when its partial sums $S_n=\sum_{k=1}^n a_k$ satisfy $S_n\to S$. Its remainder after $n$ terms is then $R_n=S-S_n$.
:::

By the Cauchy criterion a real series converges exactly when, for every $\varepsilon>0$, some $N$ works for **all** $m>n\ge N$ in

$$
\abs{S_m-S_n}=\abs{\sum_{k=n+1}^m a_k}<\varepsilon.
$$

Taking $m=n+1$ gives the necessary condition $a_k\to0$. Taking $m=2n$ in the harmonic series gives $S_{2n}-S_n\ge n/(2n)=1/2$. The terms go to zero and the series diverges.

## Build a library of useful bounds {#comparison}

For nonnegative terms the partial sums are nondecreasing. Monotone convergence says that any finite upper bound on **all** partial sums proves convergence. A larger, more familiar series can supply that bound.

::: example nocheck The geometric tail
For $0\le r<1$, subtract $r$ times the finite sum from itself to get
$$
\sum_{k=0}^n r^k=\frac{1-r^{n+1}}{1-r}.
$$
Here the constant term is $1$. The sequence $r^n$ for $n\ge1$ decreases weakly to some $L\ge0$ and $L=rL$ forces $L=0$. The infinite sum is $1/(1-r)$ and the remainder after power $n$ is $r^{n+1}/(1-r)$. The same formula holds for $-1<r<0$ since $\abs r^n\to0$.
:::

::: example nocheck Comparing with a telescoping sum
For $k\ge2$,
$$
0<\frac1{k^2}\le\frac1{k(k-1)}=\frac1{k-1}-\frac1k.
$$
Add from $n+1$ through $m$ for $n\ge1$. All intermediate fractions on the right cancel, leaving $1/n-1/m$. Thus the reciprocal squares pass the Cauchy test. Letting $m\to\infty$ gives $0\le R_n\le1/n$. We have a usable guarantee without knowing the exact sum.
:::

More generally, if $\abs{a_k}\le b_k$ eventually and $\sum b_k$ converges, the triangle inequality bounds any sufficiently late block of the $a_k$ by the corresponding block of the $b_k$. It works equally for $\abs{a_k}$. We call convergence of $\sum\abs{a_k}$ **absolute convergence**. It implies convergence of $\sum a_k$ by taking $b_k=\abs{a_k}$.

## When cancellation earns a smaller bound {#alternating}

::: theorem Alternating series estimate
Suppose $b_1\ge b_2\ge\cdots\ge0$ and $b_k\to0$. Then $\sum_{k=1}^\infty(-1)^{k-1}b_k$ converges and the sum lies between any two consecutive partial sums. In particular $\abs{R_n}\le b_{n+1}$.
:::

::: proof
The even partial sums increase weakly because $S_{2j+2}-S_{2j}=b_{2j+1}-b_{2j+2}\ge0$. The odd ones decrease weakly by the reversed subtraction. Every even sum is at most the next odd one, and all lie between $0$ and $b_1$. Both subsequences converge by monotonicity. Their difference $b_{2j+1}$ tends to zero, so their limits coincide. Beyond a sufficiently large pair of indices both parities are inside any prescribed error band. The common limit lies above every even sum and below every odd one, giving the bound.
:::

So $1-1/2+1/3-1/4+\cdots$ converges. Taking absolute values gives the divergent harmonic series. This is **conditional convergence**. The estimate by the next term relies on the order of the signs and the decreasing magnitudes.

::: compute Bracket the alternating harmonic sum
Print the two endpoints and the exact width of each bracket. The widths predict how many terms you would need to gain one more decimal place.
```python
from fractions import Fraction

s = Fraction(0)
for k in range(1, 1001):
    s += Fraction((-1)**(k - 1), k)
    if k in (10, 100, 1000):
        width = Fraction(1, k + 1)
        print(k, f"{float(s):.6f}", f"{float(s + width):.6f}", width)
```
```output
10 0.645635 0.736544 1/11
100 0.688172 0.698073 1/101
1000 0.692647 0.693646 1/1001
```
:::

## Exercises {#exercises}

:::: exercise A geometric stopping rule {#ex-3-1} ★
For $\sum_{k=0}^\infty 2^{-k}$, find the least final exponent $n$ giving error below $10^{-3}$.
::: solution
The tail is $2^{-(n+1)}/(1-1/2)=2^{-n}$. Since $512<1000<1024$, take $n=10$, which uses eleven terms including the constant.
```check
same(2-sum(Rational(1, 2**k) for k in range(11)), Rational(1,1024))
assert 2**9 < 1000 < 2**10
```
:::
::::

:::: exercise Get a lower bound as well {#ex-3-2} ★★
Prove $1/(n+1)\le\sum_{k=n+1}^\infty 1/k^2\le1/n$ for $n\ge1$.
::: solution nocheck
The upper bound was proved above. For the lower bound use $1/k^2\ge1/[k(k+1)]=1/k-1/(k+1)$. The sum through $m$ is at least $1/(n+1)-1/(m+1)$. Pass to the limit.
:::
::::

:::: exercise Alternation without monotonicity {#ex-3-3} ★★★
Let $a_{2j-1}=1/j$ and $a_{2j}=-1/(2j)$. Does $\sum a_k$ converge? Explain why the alternating series theorem does or does not apply.
::: solution nocheck
Each pair contributes $1/(2j)$, so $S_{2n}$ is half a harmonic partial sum and diverges. Though the terms tend to zero and alternate, the magnitude jumps from $1/(2j)$ to $1/(j+1)$ for every $j>1$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which fact immediately proves divergence of $\sum a_k$?
- [ ] Its terms have both signs.
- [ ] Its partial sums are bounded.
- [x] Its terms fail to approach zero.
> A term is the difference of consecutive partial sums.

? What makes bounded partial sums sufficient for a nonnegative series?
- [x] The partial sums are nondecreasing.
- [ ] The terms must form a geometric sequence.
- [ ] The sum must be rational.
> Monotone convergence supplies the limit.

? Which series converges conditionally?
- [ ] $\sum_{k=1}^\infty 1/k$
- [x] $\sum_{k=1}^\infty(-1)^{k-1}/k$
- [ ] $\sum_{k=1}^\infty(-1)^{k-1}/k^2$
> The middle series converges by alternation, and its absolute series diverges.
```
