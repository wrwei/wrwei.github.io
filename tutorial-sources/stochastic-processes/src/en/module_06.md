---
title: Martingales and stopping times
part: 3
minutes: 100
needs: Modules 1–2, conditional expectation and limits of expectations
lead: If a monitor checks for a rate change after every packet, how can one threshold control false alarms over the entire run?
goals:
  - Identify martingales relative to the available information
  - Prove optional stopping for bounded times and justify extensions
  - Design a sequential alarm with a bound valid over time
---

## What is known before a decision? {#information}

A fair random walk starts at zero. You may choose after each step whether to stop. A colleague proposes waiting until the walk first reaches one. In [Module 2](module_02_EN.html#recurrence) we saw that this eventually happens with probability one. How can a walk with zero expected gain end with a guaranteed gain? The words “eventually” and “expected” hide a limit that requires care.

A **filtration** $\mathcal F_0\subseteq\mathcal F_1\subseteq\cdots$ records the information available by each time. Formally each $\mathcal F_n$ is a sigma-algebra of events. On a finite tree, knowing this information means knowing the current node. For an integrable $Y$, the conditional expectation $E[Y\mid\mathcal F_n]$ averages the values of $Y$ over the possible continuations from each node with their conditional probabilities. A process $M_n$ is **adapted** when its value is known from $\mathcal F_n$ at each time.

An adapted process with $E[\lvert M_n\rvert]<\infty$ for every $n$ is a **martingale** if for each $n$ the following equality holds almost surely.

$$
E[M_{n+1}\mid\mathcal F_n]=M_n.
$$

Repeated conditioning gives $E[M_m\mid\mathcal F_n]=M_n$ for $m\ge n$ by the tower property. In particular expectations are constant. The converse fails. If $Z$ is a fair sign revealed at time zero, then $M_n=(-1)^n Z$ has constant expectation zero. Its next value is already known to be the negative of the current one.

::: example Two martingales from one walk
Let $S_n=i+\sum_{k=1}^n \xi_k$ for independent fair signs, and observe only the signs to date. Since the next sign has conditional mean zero, $S_n$ is a martingale. Expanding $S_{n+1}^2=S_n^2+2S_n\xi_{n+1}+1$ gives conditional expectation $S_n^2+1$. Subtract the predictable drift of one per step to obtain a second martingale $S_n^2-n$.
```check
same(((x+1)+(x-1))/2,x)
same(((x+1)**2+(x-1)**2)/2,x**2+1)
```
:::

## Why a bounded stopping rule preserves the mean {#stopping}

A nonnegative integer-valued time $T$, possibly infinite, is a **stopping time** if $\{T\le n\}\in\mathcal F_n$ for every $n$. The first time an observed process exceeds a fixed threshold qualifies. The location of its largest value over the next hundred steps usually does not. A crucial consequence is that the event $\{T\ge k\}$ is known by time $k-1$.

::: theorem Bounded optional stopping
For a martingale $M_n$ and a stopping time $T\le N$ almost surely for some fixed finite $N$, we have $E[M_T]=E[M_0]$.
:::

**Proof.** A step contributes its increment precisely when we have decided to take it. Write the stopped value as a finite sum.

$$
M_T=M_0+\sum_{k=1}^N\mathbf1\{T\ge k\}(M_k-M_{k-1}).
$$

Condition each summand on $\mathcal F_{k-1}$. The indicator is known, so it factors out. The remaining conditional expectation is zero. Taking expectations and summing proves the claim. If we could choose whether to include a step after looking at its sign, the indicator could no longer be taken outside this expectation.

For unbounded $T$, apply this theorem to $T\wedge n=\min(T,n)$. If $T$ is finite almost surely, then $M_{T\wedge n}\to M_T$ almost surely. To pass the expectation through the limit we need a reason. One sufficient condition is a common integrable upper bound on $\lvert M_{T\wedge n}\rvert$. Another useful case follows immediately. If absolute increments are bounded by $C$ and $E[T]<\infty$, then $\lvert M_0\rvert+CT$ provides such a bound.

## Stop at either wall {#exits}

Start the fair walk at an integer $0<i<L$ and let $T$ be the first time it reaches zero or $L$. The [finite block argument](module_02_EN.html#equations) proves a finite mean exit time. All stopped positions lie in $[0,L]$, so dominated convergence in $E[S_{T\wedge n}]=i$ yields $E[S_T]=i$. Since $S_T$ takes only the values zero and $L$, the chance of hitting the upper boundary is $i/L$.

Now stop the square martingale. Rearrange before passing to the limit.

$$
E[T\wedge n]=E[S_{T\wedge n}^2]-i^2.
$$

The left side increases to $E[T]$ by monotone convergence. The square on the right is bounded by $L^2$. Thus $E[T]=L^2(i/L)-i^2=i(L-i)$. This recovers both formulas from Module 2 without solving recurrences.

**Remove the lower wall.** Return to the opening proposal, starting at zero and setting $T=\inf\{n\ge0:S_n=1\}$. We have $E[S_{T\wedge n}]=0$ at every finite deadline but $E[S_T]=1$. In fact,

$$
E[S_n\mathbf1\{T>n\}]=-P(T\le n)\longrightarrow-1.
$$

The unfinished paths become rare while their total contribution to expectation stays substantial. The mean waiting time is infinite. There can be no common integrable bound for these stopped positions, since it would imply the false limiting equality.

## A threshold for the whole run {#alarm}

Suppose each packet receives a binary mark $X_k$. Under the baseline model the marks are independent Bernoulli with parameter $p_0=1/2$. We are looking for evidence of a sustained rate $p_1=3/4$. The probability of the observed sequence under the second model divided by its probability under the first gives the likelihood ratio

$$
M_0=1,\qquad M_n=\prod_{k=1}^n(3/2)^{X_k}(1/2)^{1-X_k}.
$$

Under the baseline, the next multiplier has conditional mean $(3/2+1/2)/2=1$. Thus $M_n$ is a nonnegative martingale. Let $T$ be the first time $M_n\ge a$ for $a>1$. Stop at $T\wedge N$. On a crossing the stopped value is at least $a$. On paths with no crossing the value is nonnegative. Hence

$$
1=E_0[M_{T\wedge N}]\ge aP_0(T\le N),\qquad P_0(T<\infty)\le1/a.
$$

The subscript zero denotes the baseline model here. The second inequality follows by increasing $N$ to infinity in the crossing event. This is **Ville's inequality** for a nonnegative martingale starting at one. A threshold of 20 bounds the probability of **ever** sounding a false alarm by 5% under this model. It says nothing about the delay to detect an actual change. Restarting the monitor after each drop or choosing an alternative model after seeing the sequence changes the procedure and requires a new analysis.

::: compute Compute crossing probabilities without simulation
After $n$ observations with $k$ ones, $M_n=3^k/2^n$. Merge paths with the same $k$ **only if they have not yet crossed**. Propagate their exact baseline masses and remove new crossings at every step. Integer comparisons avoid rounding near the threshold.
```python
from collections import defaultdict
from fractions import Fraction as F

alive = {0: F(1)}
crossed = F(0)
for n in range(1, 101):
    new = defaultdict(F)
    for k, mass in alive.items():
        for j in (k, k+1):
            if 3**j >= 20 * 2**n:
                crossed += mass/2
            else:
                new[j] += mass/2
    alive = new
    assert crossed + sum(alive.values()) == 1
    assert crossed <= F(1, 20)
    if n in (5, 10, 20, 50, 100):
        print(n, round(float(crossed), 6))
```
```output
5 0.0
10 0.003906
20 0.021137
50 0.03759
100 0.04089
```
Extending the deadline cannot decrease the crossing probability. The threshold may be overshot, and the surviving paths still carry positive likelihood ratios. Each effect can make the bound strict. Try changing the threshold and its matching assertion together.
:::

## What does checking more often buy? {#tradeoff}

::: widget name=sequential-alarm
Set $a=20$ and move from eight observations to nine. Why can a single check become less likely to signal while the chance of having signalled never falls? Compare both curves with the chance of detecting a sustained change to $p_1=3/4$.
:::

After eight marks, only eight ones cross. After nine, even eight ones and one zero give $3^8/2^9<20$. Thus a check only at time nine requires nine ones. Under the baseline its probability is $1/512$. A running alarm has already caught every path starting with eight ones, including the paths whose ninth mark is zero. Its probability by time nine remains $1/256$.
```check
holds(3**8<20*2**9)
holds(3**9>=20*2**9)
same(Rational(1,2)**9,Rational(1,512))
```

To compute detection under the alternative, keep the same boundary $3^k\ge a2^n$ and change the probabilities assigned to the edges of the tree. Under either model the event of a crossing **by** a deadline grows with that deadline. The single-time events need not be nested.

For an indefinite run started under the alternative, the strong law gives $\log M_n/n\to(3/4)\log 3-\log 2>0$ almost surely, since $3^3>2^4$. Therefore every fixed threshold is eventually crossed with probability one. This argument assumes the marks have the new rate **from the first observation**. A change after a long baseline period is a different detection problem because earlier evidence may have driven the ratio far below one.

## Exercises {#exercises}

:::: exercise A predictable stake {#ex-6-1} ★
For a fair walk with independent signs, choose $H_k$ using only the signs observed by time $k-1$, with $\lvert H_k\rvert\le2$. Show that $G_n=\sum_{k=1}^n H_k\xi_k$ is a martingale. What if $H_k=\xi_k$?
::: solution nocheck
The bounded stakes give integrability at each time. By conditioning, $E[H_k\xi_k\mid\mathcal F_{k-1}]=H_k E[\xi_k\mid\mathcal F_{k-1}]=0$. Choosing after seeing the sign gives $H_k\xi_k=1$ and $G_n=n$. The stake then uses information unavailable at the decision time.
:::
::::

:::: exercise A biased walk and an exponential martingale {#ex-6-2} ★★
For independent steps taking $+1$ with probability $p=2/3$ and $-1$ otherwise, find $r\in(0,1)$ making $r^{S_n}$ a martingale. Starting from two, use this martingale to find the probability of reaching five before zero.
::: solution
The conditional multiplier has mean $(2/3)r+(1/3)/r$. Setting it to one gives $r=1/2$ or the trivial root one. The stopped exponential lies between $r^5$ and one, so we may take limits. If $u$ is the upper exit probability, $r^2=(1-u)+ur^5$, giving $u=24/31$.
```check
same_set(solve(2*r**2-3*r+1,r),[Rational(1,2),1])
same(solve(Eq(Rational(1,4),1-u+u/32),u),[Rational(24,31)])
```
:::
::::

:::: exercise Can the alarm ring at the eighth observation? {#ex-6-3} ★★★
Use the likelihood ratio and threshold 20. Find the earliest possible crossing and its baseline probability.
::: solution
All ones maximise the product. Since $(3/2)^7<20\le(3/2)^8$, eight is earliest. Replacing one success by zero divides this product by three and puts it below 20. The crossing probability by time eight is $2^{-8}=1/256$.
```check
holds(Rational(3,2)**7<20)
holds(Rational(3,2)**8>=20)
holds(Rational(3,2)**8/3<20)
same(Rational(1,2)**8,Rational(1,256))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which event must be known before taking step $k$ in the stopped sum?
- [ ] The next increment is positive.
- [x] $T\ge k$
- [ ] $T=k$
> The event that we have not already stopped is decided by time $k-1$.

? Does almost sure finiteness of a stopping time alone justify taking expectations through the limit?
- [ ] Always
- [ ] Whenever each increment is bounded
- [x] No, rare unfinished paths may still matter.
> First passage to one by a fair walk illustrates the failure.

? Which error does threshold 20 control under the specified baseline?
- [x] The probability of ever crossing
- [ ] The delay in detecting a change
- [ ] The probability the baseline is true after an alarm
> Nonnegativity bounds the crossing event at every finite horizon, and those events increase.
```
