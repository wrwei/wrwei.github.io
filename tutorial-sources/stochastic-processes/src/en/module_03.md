---
title: Invariant laws and convergence
part: 1
minutes: 100
needs: Modules 1–2, geometric sequences and the strong law of large numbers
lead: Why does a buffer spend a quarter of its time full? Derive the answer from both flow balance and return times, then bound the effect of starting empty.
goals:
  - Find an invariant distribution using balance equations
  - Relate long-run occupancy to the mean first return time
  - Prove a geometric convergence bound and identify when periodicity prevents convergence
---

## A distribution that survives a step {#balance}

Imagine a large room of independent copies of the [buffer](module_01_EN.html#markov). At noon a quarter are empty, half hold one packet and a quarter are full. After a second many buffers have changed state. Will the expected proportions change?

A probability row $\pi$ is **invariant** if $\pi P=\pi$. This says all incoming probability flows to state $j$ sum to $\pi_j$. If the chain starts with this distribution, every shifted block of consecutive observations has the same joint law as the original block of the same length. Indeed, the probability of a block starts with the same initial factor $\pi_i$ and then uses the same transition factors. This stronger property of the process is **stationarity**.

A convenient sufficient condition is **detailed balance**, $\pi_iP_{ij}=\pi_jP_{ji}$ for each pair. Sum over $i$ and use the row sum at $j$ to verify invariance. Positive masses also give a path interpretation. Multiply the pairwise identities along a path and cancel interior masses. Under detailed balance, starting the chain in its invariant distribution gives every finite path the same probability as its reverse. Such a chain is **reversible**.

::: example Equal flow across the two links
For the buffer, balance across $0,1$ gives $\pi_0/2=\pi_1/4$, and across $1,2$ gives $\pi_1/4=\pi_2/2$. Normalisation yields $\pi=(1/4,1/2,1/4)$. The room's expected proportions are unchanged. A stationary buffer can still be predictable. Its probability of being full next given that it is full now is $1/2$, while the marginal probability is $1/4$.
```check
P_=Matrix([[2,2,0],[1,2,1],[0,2,2]])/4
pi_=Matrix([[1,2,1]])/4
same(pi_*P_,pi_)
flow_=diag(*list(pi_))*P_
same(flow_,flow_.T)
same(P_[2,2],Rational(1,2))
```
:::

## Read the law from return cycles {#cycles}

A chain is **irreducible** if each state is reachable from every other in finitely many steps with positive probability. In a finite irreducible chain, the block argument of [Module 2](module_02_EN.html#equations) gives a finite mean time to hit any specified state. One initial step also gives a finite mean return time.

Start at state $a$. Put $\tau=T_a^+$ and let $V_j=\sum_{n=0}^{\tau-1}\mathbf1\{X_n=j\}$ count visits in the first cycle. Include the first observation and leave the return observation for the next cycle. The total over states is $\tau$. Set $\pi_j=E_a[V_j]/E_a[\tau]$. These nonnegative numbers sum to one. Why are they invariant?

At step $n$ the condition $n<\tau$ is already known. Replacing $P_{X_n j}$ by the indicator of arrival at $j$ one step later preserves the expectation in the sum below.

$$
\begin{aligned}\sum_i E_a[V_i]P_{ij}&=E_a\!\left[\sum_{n=0}^{\tau-1}P_{X_nj}\right]\\&=E_a\!\left[\sum_{n=1}^{\tau}\mathbf1\{X_n=j\}\right]=E_a[V_j].\end{aligned}
$$

The last equality swaps the initial visit to $a$ for the final visit to $a$. Divide by $E_a[\tau]$ to get invariance. Also $V_a=1$, so the mean return time to $a$ equals $1/\pi_a$. The four-second return time for a full buffer agrees with the balance calculation.

::: theorem Time averages for finite irreducible chains
From every starting state, the fraction of the first $N$ observations in state $j$ converges almost surely to $\pi_j$. The invariant distribution is unique. No assumption on periods is needed.
:::

**Proof.** At successive returns to $a$, the strong Markov property gives independent cycles with the same law. The strong law says averages of independent identically distributed integrable variables converge almost surely to their mean. Apply it once to cycle lengths and once to cycle visit counts. Their ratio over complete cycles tends to $E_a[V_j]/E_a[\tau]$.

Write $S_k$ for the end time of cycle $k$. As $S_k/k\to E_a[\tau]>0$, we have $S_{k+1}/S_k\to1$. At any time between these two endpoints the unfinished cycle occupies a vanishing fraction of elapsed time. An initial wait to reach $a$ from a different start is almost surely finite and also negligible. Finally, starting with any invariant law $\nu$ makes the expected fraction equal to $\nu_j$ for every $N$. Fractions lie in $[0,1]$, so bounded convergence identifies $\nu_j=\pi_j$.

## From any start to equilibrium {#mixing}

A time fraction and a distribution at a particular late time answer different questions. If a chain flips deterministically between two states, both time fractions approach $1/2$, yet a fixed start determines every later state. The **period** of state $i$ is the greatest common divisor of $\{n\ge1:(P^n)_{ii}>0\}$. This example has period two. An irreducible chain is **aperiodic** when its states have period one.

For probability rows define the **total variation distance** by

$$
d(\mu,\nu)=\tfrac12\sum_j\lvert\mu_j-\nu_j\rvert=\max_{A\subseteq S}\lvert\mu(A)-\nu(A)\rvert.
$$

The positive and negative parts of $\mu-\nu$ have equal mass. Taking the positive coordinates as $A$ proves the second equality. Multiplication by a stochastic matrix cannot increase this distance. Apply the triangle inequality to each output coordinate and sum the row probabilities.

Suppose $K=P^m$ has column minima $b_j=\min_i K_{ij}$ with sum $\alpha>0$. Each row contains the common mass $b$. If $\alpha=1$, the rows coincide and the distance after one block is zero. For $0<\alpha<1$, remove that mass and divide by $1-\alpha$ to leave a stochastic matrix $R$. For any two starting laws,

$$
d(\mu K,\nu K)=(1-\alpha)d(\mu R,\nu R)\le(1-\alpha)d(\mu,\nu).
$$

Taking $\nu=\pi$ and iterating gives $d(\mu P^n,\pi)\le(1-\alpha)^{\lfloor n/m\rfloor}$ when $0<\alpha<1$. In the buffer, column one alone supplies a common mass of $1/2$ every step. Thus seven steps suffice for an error below $0.01$ for **every** event and starting law.

::: example What the bound leaves unused
At the first step the row starting at zero differs from $\pi$ by $(1/4,0,-1/4)$. Direct multiplication shows this difference is halved each step. Hence $d(P^n(0,\cdot),\pi)=2^{-n-1}$ for $n\ge1$. A six-step wait suffices from zero. The start at two is symmetric and state one reaches equilibrium in a single step.
```check
delta_=P_[0,:]-pi_
same(delta_,Matrix([[1,0,-1]])/4)
same(delta_*P_,delta_/2)
same(P_[1,:],pi_)
holds(Rational(1,2)**7<Rational(1,100))
holds(Rational(1,2)**6>Rational(1,100))
```
:::

## Why the finite-chain convergence theorem works {#periods}

| Finite chain | Unique invariant law? | Limiting distribution from every start? |
|---|---|---|
| Two absorbing states, no others | No | Yes, it depends on the initial law |
| Two states alternating deterministically | Yes | No |
| Three-state buffer | Yes | Yes, the same law for every start |

Every finite irreducible aperiodic chain has some strictly positive power of $P$. Here is the key number-theoretic step. At a reference state choose finitely many possible return lengths with greatest common divisor one. A finite choice suffices because successive greatest common divisors are positive integers and can decrease only finitely often. Let one chosen length be $r$.

By Bézout's identity, integer combinations of these lengths can represent every residue modulo $r$. Replace each negative coefficient by a nonnegative one congruent to it modulo $r$. Concatenating the corresponding returns gives a feasible length for each residue. Add copies of the length $r$ to obtain all sufficiently large lengths. Route any pair of states through the reference state and insert such returns. Finitely many pairs allow one common sufficiently large time. The contraction above then proves convergence from all starts.

::: compute Remove a period by allowing a pause
On a directed cycle of three states, compare moving at every step with independently pausing half the time. Print the total variation distance from the uniform law after each step.
```python
from fractions import Fraction as F

def step(row, pause):
    return [pause*x + (1-pause)*row[i-1] for i, x in enumerate(row)]

def distance(row):
    return sum(abs(x-F(1, 3)) for x in row)/2

a = b = [F(1), F(0), F(0)]
for n in range(9):
    print(n, distance(a), distance(b))
    a = step(a, F(0))
    b = step(b, F(1, 2))
```
```output
0 2/3 2/3
1 2/3 1/3
2 2/3 1/6
3 2/3 1/12
4 2/3 1/24
5 2/3 1/48
6 2/3 1/96
7 2/3 1/192
8 2/3 1/384
```
The uniform law balances both chains. The paused version has a positive two-step matrix. What common mass can you read from its three column minima?
:::

## Sample at a random time {#average}

For a three-state clockwise cycle, pause independently with probability $p$ and advance with probability $q=1-p$. Start at zero. Let $J$ be uniform on $\{0,\ldots,n\}$, independent of the chain. Averaging over $J$ gives the distribution of a reading taken at this random time.

$$
P(X_J=i)=\frac{1}{n+1}\sum_{j=0}^{n}P(X_j=i)
=E\!\left[\frac{1}{n+1}\sum_{j=0}^n\mathbf1\{X_j=i\}\right].
$$

The right side is the **expected** time fraction. For a random chain it need not equal the fraction in one finite record. The experiment compares this averaged law and the law at $n$ with the uniform distribution.

::: widget name=cycle-average
With no pauses, choose $n=8$ and then $n=9$. Why does the orange distance rise again? Try a pause probability of $1/2$ and then one. When is uniform still invariant but no longer unique?
:::

With no pauses, nine readings give three visits to each state. The tenth gives counts $(4,3,3)$, so the distance rises from zero to $1/15$. At $p=1$ the chain never moves, and **every** law is invariant. For $0<p<1$ the possible numbers of advances in two steps have probabilities $p^2,2pq,q^2$. Each column sees each of these once, giving $\alpha=3\min(p^2,2pq,q^2)$. The displayed bound keeps the initial distance $2/3$ as a factor.
```check
same(sum(abs(Rational(i_,10)-Rational(1,3)) for i_ in (4,3,3))/2,Rational(1,15))
```

## Exercises {#exercises}

:::: exercise Common mass on the cycle {#ex-3-1} ★
Compute the two-step contraction bound for the three-state cycle when the pause probability is $p=1/2$.
::: solution
The number of moves in two steps has probabilities $(1/4,1/2,1/4)$. The rows are rotations, so every column minimum is $1/4$ and $\alpha=3/4$. The factor per two steps is at most $1/4$.
```check
cycle_=Matrix([[0,1,0],[0,0,1],[1,0,0]])
K_=((eye(3)+cycle_)/2)**2
same(sum(min(K_[:,j_]) for j_ in range(3)),Rational(3,4))
```
:::
::::

:::: exercise Invariance without reversibility {#ex-3-2} ★★
Prove that the directed cycle without pauses is stationary under a uniform start yet fails detailed balance.
::: solution
Every column sums to one, so the uniform row is invariant. The flow from zero to one is $1/3$ and the reverse flow is zero.
```check
uniform_=ones(1,3)/3
same(uniform_*cycle_,uniform_)
same(uniform_[0]*cycle_[0,1],Rational(1,3))
same(uniform_[1]*cycle_[1,0],0)
```
:::
::::

:::: exercise A return cycle as a reward experiment {#ex-3-3} ★★★
The buffer earns one point each second it contains exactly one packet. Starting full, how many points are expected before the next full reading? Give two derivations.
::: solution
The cycle formula gives $E_2[V_1]=\pi_1 E_2[T_2^+]=2$. Alternatively, the first step goes to one with probability $1/2$. From one the fundamental matrix in Module 2 gives four expected visits to one. Multiplication gives the same answer.
```check
same(pi_[1]/pi_[2],2)
same(P_[2,1]*(eye(2)-P_[:2,:2]).inv()[1,1],2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does detailed balance imply for a probability row?
- [ ] All rows of the transition matrix coincide.
- [ ] The chain is irreducible.
- [x] The row is invariant.
> Summing each pairwise equation over the starting state proves invariance.

? Which conclusion holds for every finite irreducible chain?
- [x] Almost sure convergence of time fractions
- [ ] Pointwise convergence from every start
- [ ] Reversibility
> Return cycles give the time average even when a period remains.

? A common mass of $0.3$ is found in every row of $P^4$. What contraction factor does this give?
- [ ] $0.3$ per step
- [x] At most $0.7$ per four steps
- [ ] At most $0.7$ per step
> Only the remaining mass can preserve differences across starts.
```
