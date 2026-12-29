---
title: Markov chains and hitting times
part: 2
minutes: 75
needs: Modules 1–3 and matrix multiplication
lead: Predict a service's state ten minutes from now. Then ask a different question about the first time it becomes slow.
goals:
  - Compute multi-step probabilities from a transition matrix
  - Separate stationarity, convergence and time averages
  - Set up first-step equations with the correct boundary conditions
---

## A state that summarises the past {#transition}

Every minute we record a service as fast ($F$) or slow ($S$). For a **time-homogeneous Markov chain**, each observed history with positive probability satisfies

$$
P(X_{n+1}=j\mid X_n=i,\ldots,X_0=i_0)=P_{ij}.
$$

The next-state law depends on the current state alone, and the rule stays the same over time. This assumption can fail if, for example, the chance of recovery depends on how long the service has already been slow. A richer state could record the duration as well.

Use rows for current states and columns for next states in the order $F,S$. Suppose

$$
P=\begin{pmatrix}3/4&1/4\\1/2&1/2\end{pmatrix}.
$$

Each row sums to one. For a row distribution $\mu_n$, total probability gives $(\mu_{n+1})_j=\sum_i(\mu_n)_iP_{ij}$. Iterating yields $\mu_n=\mu_0P^n$. An entry of $P^2$ sums over every possible intermediate state.

::: example Slow in two minutes
Starting fast, the paths $F,F,S$ and $F,S,S$ have respective probabilities $(3/4)(1/4)$ and $(1/4)(1/2)$. They are disjoint, giving $5/16$ in total. This includes a service that slowed down in the first minute and stayed slow.
```check
P_=Matrix([[3,1],[2,2]])/4
same((P_**2)[0,1],Rational(5,16))
same(P_*ones(2,1),ones(2,1))
```
:::

## Stationarity and convergence {#stationarity}

A **stationary distribution** is a nonnegative row vector $\pi$ summing to one with $\pi P=\pi$. If the chain starts with that distribution, each later observation has the same distribution. The individual state can still change.

Write $q_n=P(X_n=S)$. The total probability recursion simplifies to

$$
q_{n+1}=(1-q_n)/4+q_n/2=1/4+q_n/4.
$$

A fixed point solves $q_*=1/4+q_*/4$, so $q_*=1/3$ and $\pi=(2/3,1/3)$. Subtract the fixed-point equation from the recursion. The difference shrinks by a factor of four each step, giving

$$
q_n=\frac13+\left(q_0-\frac13\right)4^{-n}.
$$

We have proved convergence from *every* starting distribution for this chain. A finite chain is **irreducible** when each state is reachable from every other with positive probability in finitely many steps. A state has period one if the greatest common divisor of its possible positive return times is one. An irreducible chain with period one is **aperiodic**. Positive self-loops give period one here.

::: theorem Finite-chain limit results
A finite irreducible chain has a unique stationary distribution. Along a single trajectory, the fraction of observations in each state converges to its stationary probability with probability one. If the chain is also aperiodic, the distribution at time $n$ converges to $\pi$ from any initial distribution. We use these general results without proof. The two-state calculation above proves the last assertion directly for our matrix.
:::

::: compute A chain that alternates
Compare the service with a second chain that switches states at every step. Both start fast. The last column gives the second chain's slow-state probability.
```python
from fractions import Fraction as F

q, alternate = F(0), 0
for n in range(11):
    if n in (0, 1, 2, 5, 10):
        print(n, q, alternate)
    q = (1 - q) / 4 + q / 2
    alternate = 1 - alternate
```
```output
0 0 0
1 1/4 1
2 5/16 0
5 341/1024 1
10 349525/1048576 0
```
The alternating chain has stationary distribution $(1/2,1/2)$ and period two. The time fraction in $S$ tends to $1/2$, although the last column never converges.
:::

## First arrival in a target state {#hitting}

Define the **hitting time** $T_A=\min\{n\ge0:X_n\in A\}$, taking $\infty$ if the target is never reached. Write $h_i=E_i[T_A]$ for the mean when we start in $i$. Inside $A$ the wait is zero. Outside $A$, spend one step, then condition on the new state. The Markov property restarts the problem there.

$$
h_i=0\quad(i\in A),\qquad
h_i=1+\sum_j P_{ij}h_j\quad(i\notin A).
$$

::: example First slowdown
For $A=\{S\}$, starting fast, $P(T_A>n)=(3/4)^n$. Summing the tails gives a finite mean of four minutes, matching $h_F=1+(3/4)h_F$. By two minutes the chance of *ever* being slow is $1-(3/4)^2=7/16$. The difference from $5/16$ is the path $F,S,F$, which recovers in time for the second reading.
```check
same(summation(Rational(3,4)**k,(k,0,oo)),4)
same(1-P_[0,0]**2-(P_**2)[0,1],P_[0,1]*P_[1,0])
```
:::

For a nonnegative integer waiting time the tail sum follows by counting one unit for every integer $n\ge0$ with $n<T_A$. This is the discrete counterpart of [Module 2's area identity](module_02_EN.html#mixed).

### Compare a snapshot with an entire history {#timeline}

Start fast and replace the two transition probabilities by $a=P_{FS}$ and $b=P_{SF}$. Then $q_{n+1}=a+(1-a-b)q_n$. For $a+b>0$ the fixed point is $a/(a+b)$. Subtract it and iterate as before. To avoid a first slowdown one must stay fast every step. Hence

$$
P(X_n=S)=\frac a{a+b}\big(1-(1-a-b)^n\big),\qquad P(T_{\{S\}}\le n)=1-(1-a)^n.
$$

::: widget name=service-timeline
Keep the fast-to-slow probability at 25%. Change the recovery probability from 0% to 100% and compare the two traces. Which trace stays fixed? Finally set both probabilities to 100% to see a period-two chain.
:::

The gap between the two probabilities is the chance that the service slowed earlier and is fast again at minute $n$. Recovery cannot change whether the **first** visit has already occurred. When $a=b=0$ both states are absorbing and any starting distribution is stationary. Starting fast we never visit the slow state, so the first-step equation for a finite mean would read $h_F=1+h_F$. Before solving such equations, check that reaching the target has finite mean. [Stochastic Processes](../stochastic-processes/module_02_EN.html#equations) gives a block argument and a counterexample.

## Exercises {#exercises}

:::: exercise Returning rather than hitting {#ex-4-1} ★
Starting in $S$, find the expected number of steps until the next visit to $S$ at a strictly positive time.
::: solution
The first transition always takes one step. With probability $1/2$ we are now fast and need four further steps on average. Otherwise we have returned. The mean is $1+(1/2)4=3$.
```check
same(1+P_[1,0]*4,3)
```
:::
::::

:::: exercise How much history matters? {#ex-4-2} ★★
How many steps guarantee $|q_n-1/3|<0.01$ for every initial distribution? Find the smallest such number.
::: solution
The worst initial error is $2/3$ at $q_0=1$. After three steps it is $1/96>0.01$ and after four it is $1/384<0.01$. Four steps suffice and three do not.
```check
holds(Rational(2,3)/4**4<Rational(1,100))
holds(Rational(2,3)/4**3>Rational(1,100))
```
:::
::::

:::: exercise Two consecutive slow readings {#ex-4-3} ★★★
Starting fast, how long on average until two consecutive readings are slow?
::: solution
Use states with zero and one trailing slow reading, and a terminal state with two. Every block of two steps has conditional success probability at least $1/8$, so the mean is finite by a geometric tail bound. The equations are $h_0=1+3h_0/4+h_1/4$ and $h_1=1+h_0/2$. Thus $h_0=4+h_1=5+h_0/2$, giving 10 minutes.
```check
same(solve([x-1-3*x/4-y/4,y-1-x/2],[x,y]),{x:10,y:6})
```
:::
::::

## Check yourself {#quiz}

```quiz
? Where does the starting state index appear in our transition matrix?
- [ ] Column
- [x] Row
- [ ] Diagonal only
> One row gives the entire distribution of the next state.

? What does $\pi P=\pi$ imply for a probability vector $\pi$?
- [x] Starting with $\pi$ preserves that law.
- [ ] All paths stay in one state.
- [ ] Convergence from every start.
> The alternating chain shows why stationarity alone cannot guarantee convergence.

? What is $T_A$ when $X_0\in A$?
- [ ] 1
- [ ] $\infty$
- [x] 0
> The definition includes time zero.
```
