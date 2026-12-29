---
title: Hitting times and returns
part: 1
minutes: 90
needs: Module 1, geometric series and elementary recurrences
lead: Time how long a buffer takes to fill. A walk on the integers then shows how a return can be almost sure even when the mean wait is infinite.
goals:
  - Specify when the clock starts and which visits count
  - Solve a first-step system and justify that the answer is finite
  - Distinguish transience, null recurrence and positive recurrence
---

## Three clocks for the same path {#clocks}

A monitor records $2,2,1,0,1,2$ starting at time zero. When did it reach two? The first reading already qualifies. When did it next visit two? One second later. When did it first get back to two **after leaving**? At second five. A claim about the mean wait is ambiguous until we choose a clock.

| Observation rule | Time on this path | Counts a self-loop? |
|---|---:|---|
| First visit to two | 0 | Already there |
| First return to two | 1 | Yes |
| Return after a departure | 5 | Only a departure starts the search |

For a set $A$, the **hitting time** and **first positive visit time** are

$$
T_A=\inf\{n\ge0:X_n\in A\},\qquad T_A^+=\inf\{n\ge1:X_n\in A\}.
$$

Use $\inf\varnothing=\infty$. For a single state $i$, abbreviate $T_{\{i\}}$ to $T_i$. Starting at $i$, its **first return time** is $T_i^+$. A self-loop counts. Waiting until a departure and starting a new clock is a separate experiment.

A random time $T$ is a **stopping time** for the observed history if we can decide by time $n$ whether $T\le n$, for every $n$. Both clocks above qualify. The last visit before a fixed deadline generally requires future information. At a stopping time the chain can be restarted from the observed state. To see why in discrete time, restrict to paths with $T=n$ and a particular history through $n$. The event of stopping is decided by that history. The path multiplication formula gives the ordinary future law from $X_n$. Sum over histories and over the finite values of $n$. This **strong Markov property** describes the future on $\{T<\infty\}$.

## Prove finiteness before solving for a mean {#equations}

Return to the [buffer](module_01_EN.html#markov). For the target $A=\{2\}$ we can retain just the transition weights among states zero and one. The resulting matrix loses mass each time a path enters the target.

$$
Q=\begin{pmatrix}1/2&1/2\\1/4&1/2\end{pmatrix}.
$$

Starting outside the target, the entry $(Q^n)_{ij}$ adds exactly the probabilities of paths ending in $j$ at step $n$ without hitting the target. Sum over final states to obtain $P_i(T_A>n)=(Q^n\mathbf1)_i$. Since $T_A=\sum_{n\ge0}\mathbf1\{T_A>n\}$, summing tails gives the mean, possibly infinite. The exchange with expectation is justified by nonnegativity.

From zero, the two steps $0\to1\to2$ have probability $1/8$. From one, already the first step reaches two with probability $1/4$. Hence, conditional on any surviving history, the chance of hitting within the next two steps is at least $1/8$. Applying this repeatedly gives

$$
P_i(T_A>2k)\le(7/8)^k,\qquad E_i[T_A]\le2\sum_{k\ge0}(7/8)^k=16.
$$

The same argument works for any finite chain where every state outside a nonempty target has a positive-probability path into it. Choose one such path from each state, use the longest length as the block size and the smallest path probability as the success bound.

::: example How many seconds until full?
Put $h_i=E_i[T_A]$. We have $h_2=0$. Starting elsewhere, pay for one step and condition on the next state. The remaining mean wait is the corresponding component of $h$.

$$
h_0=1+\tfrac12h_0+\tfrac12h_1,\qquad h_1=1+\tfrac14h_0+\tfrac12h_1.
$$

The first gives $h_0=2+h_1$. Substitution in the second gives $h_1=6$, so $h_0=8$. Starting full, spend one step. Half the time we have returned and half the time we need the wait from one. Thus $E_2[T_2^+]=1+6/2=4$.
```check
Q_=Matrix([[2,2],[1,2]])/4
h_=(eye(2)-Q_).inv()*ones(2,1)
same(h_,Matrix([8,6]))
same(1+h_[1]/2,4)
same((Q_**2)*ones(2,1),Matrix([7,5])/8)
```
:::

In vector form on the surviving states, $h=\mathbf1+Qh$. Iterating leaves a remainder $Q^n h$ bounded in each row by $\max_i h_i$ times the survival probability. That remainder tends to zero. The same argument applied to the difference of two solutions proves uniqueness. Summing the matrix series gives the **fundamental matrix**

$$
F=\sum_{n=0}^\infty Q^n=(I-Q)^{-1},\qquad h=F\mathbf1.
$$

The identity follows by multiplying a partial sum by $I-Q$ and letting $Q^{n+1}$ vanish. Each $F_{ij}$ counts the expected visits to $j$ before hitting, including the starting observation when appropriate.

::: compute How much waiting lies beyond the cutoff?
Add the first $n$ survival probabilities to get $E_0[\min(T_A,n)]$. Multiply the remaining masses by their respective mean waits to recover the missing tail.
```python
from fractions import Fraction

a, b = Fraction(1), Fraction(0)
elapsed = 0
for n in range(1, 41):
    elapsed += a + b
    a, b = a/2 + b/4, a/2 + b/2
    tail = 8*a + 6*b
    assert elapsed + tail == 8
    if n in (2, 5, 10, 20, 40):
        print(n, *(round(float(x), 4) for x in (a+b, elapsed, tail)))
```
```output
2 0.875 2.0 6.0
5 0.5469 4.2656 3.7344
10 0.2478 6.3081 1.6919
20 0.0509 7.6527 0.3473
40 0.0021 7.9854 0.0146
```
Compare the first and last numerical columns after the time. The first is a probability, the last a duration averaged over **all** runs. Dividing the latter by the former gives the mean extra wait conditional on still waiting.
:::

## Which boundary comes first? {#boundaries}

A random walk on $0,\ldots,L$ moves up with probability $p\in(0,1)$ and down with probability $q=1-p$ until it reaches either endpoint. Independent steps and the finite-block argument give a finite mean exit time. Set $u_i=P_i(T_L<T_0)$. Its boundary values are $u_0=0$, $u_L=1$, and conditioning on the first step gives $u_i=pu_{i+1}+qu_{i-1}$ in the interior.

Neighbouring differences $d_i=u_i-u_{i-1}$ satisfy $d_{i+1}=(q/p)d_i$. Their sum over the interval must be one. Summing a geometric series, or constant differences in the fair case, yields

$$
u_i=\begin{cases} i/L & p=q,\\ (1-(q/p)^i)/(1-(q/p)^L)& p\ne q.\end{cases}
$$

For a fair walk the mean time to either boundary solves $e_i=1+(e_{i-1}+e_{i+1})/2$ with zero boundary values. The second difference is $-2$, so a quadratic works. Substituting verifies $e_i=i(L-i)$. The first-step uniqueness argument identifies the answer.

### The price of a bias {#drift}

How does the mean exit time change when one direction is favoured? Let $p\ne q$. The quantity $L u_i$ is the expected final position. Define $v_i=L u_i-i$, the expected net displacement. At the two walls $v_i=0$. In the interior, using the recurrence for $u_i$ gives

$$
p v_{i+1}+q v_{i-1}
= L u_i-p(i+1)-q(i-1)=v_i-(p-q).
$$

Divide by $p-q$. The resulting equation adds one step in the interior and has zero boundary values, just like the equation for mean exit time, so uniqueness gives $e_i=(L u_i-i)/(p-q)$. The numerator and denominator can both be negative. For the fair walk this expression is $0/0$ and we use the earlier quadratic.

::: widget name=exit-race
Set $L=10$ and the initial fraction $i/L=0.4$, so the walk starts at 4. Sweep $p$ from 0.35 to 0.65. Does increasing the chance of an upper exit always shorten the wait? Then set $p=1/2$ and double the interval length with the starting fraction held fixed.
:::

At $p=0.4$ the walk usually exits through the nearby lower wall. Raising $p$ to $0.5$ lengthens the average wait. At $p=0.65$ the drift towards the upper wall is strong enough to make the mean shorter again. In the fair case, doubling both $L$ and $i$ multiplies $i(L-i)$ by four while leaving $i/L$ unchanged.
```check
for p_ in [Rational(2,5),Rational(13,20)]:
    r_=(1-p_)/p_
    e_=(10*(1-r_**4)/(1-r_**10)-4)/(2*p_-1)
    holds(0<e_)
    holds(e_<24)
```

## A certain return with infinite mean {#recurrence}

A state $i$ is **transient** if $P_i(T_i^+<\infty)<1$ and **recurrent** if the probability is one. A recurrent state is **positive recurrent** when the mean return time is finite and **null recurrent** otherwise.

Start a fair walk at one on the entire integer line. For every integer $L>1$, its probability of ever reaching zero is at least the probability of reaching zero before $L$, namely $1-1/L$. Letting $L$ grow proves almost sure arrival. Yet the time to zero dominates the time to either zero or $L$, whose mean is $L-1$. No finite number bounds these expectations. By symmetry and a first step from zero, zero is null recurrent.

## Exercises {#exercises}

:::: exercise Count the visits before filling {#ex-2-1} ★
Find $F$ for the buffer. Starting empty, how many readings of one do we expect before the first full reading?
::: solution
We obtain $F=\begin{pmatrix}4&4\\2&4\end{pmatrix}$. Row zero, column one gives four such readings. The row sum is eight, matching the mean time until full.
```check
same((eye(2)-Q_).inv(),Matrix([[4,4],[2,4]]))
```
:::
::::

:::: exercise A biased contest {#ex-2-2} ★★
Start at two, take $L=5$ and $p=2/3$. Find the probability of reaching the upper endpoint first. Check its direction against the fair game.
::: solution
Here $q/p=1/2$, so $u_2=(1-1/4)/(1-1/32)=24/31$. This exceeds $2/5$ as the upward bias suggests.
```check
same((1-Rational(1,4))/(1-Rational(1,32)),Rational(24,31))
holds(Rational(24,31)>Rational(2,5))
```
:::
::::

:::: exercise When the walker can escape {#ex-2-3} ★★★
Start at one on the integer line with $p>1/2$ and $p<1$. Find the probability of ever hitting zero. Justify the passage from finite intervals to the line.
::: solution nocheck
The events $T_0<T_L$ increase as $L$ grows. Their union is $\{T_0<\infty\}$ because every finite path to zero has a finite maximum. By continuity of probability from below, take the limit of $1-u_1$. Since $r=q/p<1$, this gives $1-(1-r)=r$. With positive probability the walk never hits zero, so its unconditional mean hitting time is infinite.
:::
::::

## Check yourself {#quiz}

```quiz
? A chain starts at the target and stays for one step. What is the first return time?
- [ ] Zero
- [x] One
- [ ] The next time after a departure
> A return requires a positive step number and permits a self-loop.

? Why keep the lost probability mass out of the surviving row?
- [x] Its row sum gives the survival probability.
- [ ] The surviving row must always sum to one.
- [ ] It makes the target unreachable in the original chain.
> Only paths avoiding the target are retained.

? Which description fits a null recurrent state?
- [ ] No positive chance of returning
- [ ] A finite mean return time
- [x] Certain eventual return with infinite mean time
> The fair walk on the integer line provides an example.
```
