---
title: Continuous-time chains and generators
part: 2
minutes: 100
needs: Modules 1, 3 and 4, matrix multiplication and first-order differential equations
lead: A device alternates between working and repair. In the long run, half of its state changes start a repair, yet it spends only a quarter of its time under repair.
goals:
  - Transform competing exponential clocks into transition rates
  - Derive the forward equations and a Poisson series for the transition matrix
  - Distinguish observation at jump times from observation at ordinary times
---

## Choose a destination and a waiting time {#clocks}

Consider a device that works for an exponential time of mean one hour, then spends an independent exponential time of mean twenty minutes under repair. Repeat with fresh independent waits. At state changes the sequence necessarily alternates. At a randomly chosen hour of a long run, which state should we expect more often? The answer depends on both the visited states and the time spent in each.

For a finite-state **continuous-time Markov chain**, specify a rate $q_{ij}\ge0$ from $i$ to every different state $j$. In state $i$, start independent exponential clocks with these positive rates, omitting zero-rate moves. Take the first clock to ring, jump to its destination and start fresh clocks. Write $q_i=\sum_{j\ne i}q_{ij}$. If $q_i=0$, the state is absorbing.

For $q_i>0$, write $H$ for the holding time and $J$ for the destination. Independence gives $P_i(H>t)=\prod_{j\ne i}e^{-q_{ij}t}=e^{-q_i t}$. For clock $j$ to win at time $t$, every other clock must survive that long. The joint density with respect to time is

$$
q_{ij}e^{-q_{ij}t}\prod_{k\ne i,j}e^{-q_{ik}t}=q_i e^{-q_i t}\frac{q_{ij}}{q_i}.
$$

This factors into the density of $H$ and the probability of $J=j$. Thus the holding time and destination are independent given the current state. The sequence of states visited at actual jumps is the **embedded jump chain** with transition probabilities $R_{ij}=q_{ij}/q_i$ for $i\ne j$ and no self-loops at states with positive exit rates. Exponential memorylessness also lets us predict from a time between jumps without knowing the age of the current visit.

Could infinitely many jumps use up only a finite time? On a finite state space take $c>0$ no smaller than any exit rate. At each jump generate a fresh unit-rate exponential $E$ and use $E/q_i$ as the next holding time in state $i$ with $q_i>0$. This is at least $E/c$. The sum of the independent lower bounds diverges almost surely by the strong law. An absorbing state ends the sequence earlier. We can therefore speak of the state at every finite time.

## Read a rate matrix in units of time {#generator}

The **generator** $Q$ has off-diagonal entries $q_{ij}$ and diagonal entries $q_{ii}=-q_i$. Rows sum to zero. Its units are inverse time. Write $P(t)_{ij}=P_i(X_t=j)$ for the transition probabilities over a duration $t$. Here $P(0)=I$ and the Markov property gives $P(s+t)=P(s)P(t)$.

In a short time $h>0$, the chance of at least one jump from $i$ is $1-e^{-q_i h}=q_i h+O(h^2)$. Write $c=\max_i q_i$. A second jump in the same interval would require two successive holding times each at most $h$, so its probability is at most $(1-e^{-ch})^2=O(h^2)$. Thus

$$
P(h)=I+hQ+O(h^2),\qquad Q=\lim_{h\downarrow0}\frac{P(h)-I}{h}.
$$

Insert the expansion into $P(t+h)=P(t)P(h)$ and into $P(h)P(t)$. This gives the right derivative. At $t>0$, $P(t)-P(t-h)=P(t-h)(P(h)-I)$ first gives left continuity as $h\downarrow0$, since the stochastic matrices are bounded. Divide the same identity by $h$ to get the matching left derivative. The finite-dimensional equations are

$$
P'(t)=P(t)Q=QP(t),\qquad P(t)=e^{tQ}=\sum_{k=0}^\infty\frac{t^k Q^k}{k!}.
$$

The series converges absolutely in matrix norm and differentiation verifies the equation and initial value. With the row convention a distribution evolves by $\mu'(t)=\mu(t)Q$. For a column of rewards $f$, the expected reward from every start is $u(t)=P(t)f$ and satisfies $u'=Qu$. These are the forward and backward descriptions.

::: example The device at the end of a shift
Use hours and order the states working, repair. The generator is $Q=\begin{pmatrix}-1&1\\3&-3\end{pmatrix}$. Starting in working order, let $r(t)$ be the probability of being under repair. The forward equation gives $r'=1-r-3r=1-4r$ and $r(0)=0$. Hence $r(t)=(1-e^{-4t})/4$. After half an hour the probability is about $0.2162$. The chance that repair has **started** at least once by then is $1-e^{-1/2}\approx0.3935$. A repair may already have ended.
```check
Q_=Matrix([[-1,1],[3,-3]])
r_=(1-exp(-4*t))/4
same(diff(r_,t),1-4*r_)
same(r_.subs(t,0),0)
rounds(r_.subs(t,Rational(1,2)),"0.2162")
rounds(1-exp(-Rational(1,2)),"0.3935")
```
:::

## A single clock that may leave the state unchanged {#uniformisation}

Choose a rate $c>0$ at least as large as every exit rate. The matrix $K=I+Q/c$ is stochastic. At the events of an independent Poisson clock of rate $c$, take a step using $K$, allowing a self-loop. While in state $i$, a tick causes a genuine departure with probability $q_i/c$. The splitting rule from [Module 4](module_04_EN.html#split) gives the correct exponential holding time, and, conditional on leaving, the destination has law $R_{ij}$.

This construction, called **uniformisation**, proves there are almost surely finitely many jumps on any bounded time interval. The number of actual changes is at most the number of ticks. For an infinite state space with unbounded rates that conclusion needs separate justification. Conditioning on the number of ticks gives a nonnegative series.

$$
P(t)=e^{-ct}\sum_{n=0}^\infty \frac{(ct)^n}{n!}K^n.
$$

Every term is an ordinary discrete-time transition matrix times a Poisson probability. Stop at $n=M$ without renormalising. For any set of final states, the partial sum of their probabilities is a lower bound, and its error is at most $P(\operatorname{Poisson}(ct)>M)$. The omitted probability is exactly the missing row sum in exact arithmetic.

::: compute Enclose the repair probability
Take $c=4$ per hour and $t=1/2$ hour. Update Poisson weights by a ratio and propagate the distribution one tick at a time.
```python
from math import exp

K = ((0.75, 0.25), (0.75, 0.25))
law = (1.0, 0.0)
mean = 2.0
weight = exp(-mean)
mass = repair = 0.0
for n in range(16):
    mass += weight
    repair += weight * law[1]
    if n in (1, 3, 6, 10, 15):
        print(n, f"{repair:.8f}", f"{repair + 1 - mass:.8f}")
    law = tuple(sum(a*b for a, b in zip(law, col))
                for col in zip(*K))
    weight *= mean/(n+1)
print(f"{(1-exp(-2))/4:.8f}")
```
```output
1 0.06766764 0.66166179
3 0.18044704 0.32332358
6 0.21503273 0.21956653
10 0.21616410 0.21617241
15 0.21616618 0.21616618
0.21616618
```
The last line is the analytic value. The bounds concern truncation in exact arithmetic. Rounding to eight places and floating-point cancellation in `1 - mass` require separate care for certified numerical enclosures. For very large means the first weight may underflow, so use shorter time intervals or a method centred near the Poisson mode.
:::

### What happens if we speed up the auxiliary clock? {#tail}

::: widget name=repair-bounds
Keep $t=1/2$ hour and $M=6$. Compare rates $c=3,4,8$. Does the actual repair probability move? Increase the cutoff and observe how much mass is still omitted.
:::

Write $v_n$ for the chance of repair after exactly $n$ ticks, starting in working order. The repair column of $K$ gives $v_{n+1}=(1-v_n)/c+(1-3/c)v_n$. Thus $v_{n+1}-1/4=(1-4/c)(v_n-1/4)$. When $c=4$ a single tick makes both initial states indistinguishable in distribution. However, the probability of **no** tick up to time $t$ is $e^{-4t}$. Hence $r(t)=(1-e^{-4t})/4$ as before.

A faster clock inserts more fictitious self-loops and places more of the Poisson mass beyond a fixed cutoff. To see the latter, couple the two clocks by adding independent ticks to the slower one. This cannot decrease its count. The graph shows terms through 36 and estimates the omitted tail by summing through 140. For the largest displayed mean, 16, the next-term ratios after 140 are at most $16/141$, so a geometric tail bound makes the remaining error less than $10^{-75}$. The displayed endpoints are rounded approximations.
```check
c_,v_=symbols("c_ v_")
same((1-v_)/c_+(1-3/c_)*v_-Rational(1,4),(1-4/c_)*(v_-Rational(1,4)))
holds(exp(-16)*16**141/factorial(141)/(1-Rational(16,141))<Rational(1,10**75))
```

## Whose stationary distribution? {#observation}

A row law $\pi$ is invariant at all times exactly when $\pi Q=0$. Differentiate $\pi P(t)=\pi$ at time zero for necessity. For sufficiency apply the equation to every power of $Q$ in the exponential series. If the finite chain is irreducible, choose $c$ strictly above the maximum exit rate. The uniformised chain is then irreducible with positive self-loops. Its unique invariant law satisfies $\pi K=\pi$ precisely when $\pi Q=0$. Its convergence carries over because the number of Poisson ticks tends to infinity almost surely. The bounded entries of $K^n$ allow taking the limit inside the expectation.

If all $q_i>0$, the actual jump chain has invariant law $\eta_i=\pi_i q_i/\sum_j\pi_jq_j$. Indeed, $(\eta R)_j$ is proportional to $\sum_{i\ne j}\pi_iq_{ij}=\pi_j q_j$. Watching only jumps overrepresents states with high exit rates. For the device, $\pi=(3/4,1/4)$ while $\eta=(1/2,1/2)$. A second derivation uses repeated work and repair cycles. The ratio of mean repair time to mean cycle time is $(1/3)/(1+1/3)=1/4$. The strong law applied to the independent cycles gives the long-run time fraction.

| Observation rule | Fraction of observations under repair | Reason |
|---|---:|---|
| Ordinary time | $1/4$ | Weight each visit by duration |
| Every actual jump | $1/2$ | States alternate |
| Every uniformisation tick | $1/4$ | $K$ preserves the time-stationary distribution |

## Exercises {#exercises}

:::: exercise A race between clocks {#ex-5-1} ★
A state has two possible departures with rates two and three per minute. Find the mean holding time and the probability that the slower clock wins within one minute.
::: solution
The total rate is five per minute, giving $1/5$ minute. The destination and holding time are conditionally independent, so the required probability is $(2/5)(1-e^{-5})\approx0.3973$.
```check
same(integrate(exp(-5*t),(t,0,oo)),Rational(1,5))
same(integrate(2*exp(-5*t),(t,0,1)),Rational(2,5)*(1-exp(-5)))
rounds(Rational(2,5)*(1-exp(-5)),"0.3973")
```
:::
::::

:::: exercise Return to a two-slot buffer {#ex-5-2} ★★
The occupancy increases at rate two per minute when below two and decreases at rate three when positive. Write the generator and find the stationary law.
::: solution
Each diagonal cancels its row's outgoing rates. Pairwise balance gives $\pi_{i+1}/\pi_i=2/3$ across both links, so normalising yields

$$
Q=\begin{pmatrix}-2&2&0\\3&-5&2\\0&3&-3\end{pmatrix},\qquad\pi=(9,6,4)/19.
$$
```check
buffer_=Matrix([[-2,2,0],[3,-5,2],[0,3,-3]])
stationary_=Matrix([[9,6,4]])/19
same(buffer_*ones(3,1),zeros(3,1))
same(stationary_*buffer_,zeros(1,3))
same(sum(stationary_),1)
```
:::
::::

:::: exercise Time to fill in continuous time {#ex-5-3} ★★★
For the same buffer, find the expected time to fill from empty. How does the first-step calculation differ from Module 2?
::: solution
Pay the mean holding time in each state. The equations are $h_0=1/2+h_1$ and $h_1=1/5+(3/5)h_0$. Solving gives $h_0=7/4$ minutes and $h_1=5/4$ minutes. Finiteness follows from the finite mean number of jumps to the target in the embedded chain and bounded mean holding times.
```check
same((-buffer_[:2,:2]).inv()*ones(2,1),Matrix([7,5])/4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which row sum is correct for a generator?
- [x] Zero
- [ ] One
- [ ] The stationary probability
> The diagonal is the negative total exit rate.

? What can a uniformisation clock tick represent?
- [ ] Only an actual change
- [ ] A mandatory return to the initial state
- [x] A real transition or a self-loop
> The common clock runs at least as fast as every exit rate.

? What quantity corrects a jump-chain frequency back to a time fraction?
- [ ] Multiply by the exit rate and normalise.
- [x] Multiply by mean holding time and normalise.
- [ ] Use the frequency unchanged for all chains.
> States with long visits contribute more time per visit.
```
