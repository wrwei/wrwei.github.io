---
title: Markov chains and path probabilities
part: 1
minutes: 75
needs: Conditional probability and matrix multiplication
lead: A monitor records a buffer every second. Reconstruct a missing reading, then see how a simpler display can hide memory.
goals:
  - Choose a state description and formulate a testable Markov assumption
  - Calculate path, endpoint and intermediate-state probabilities
  - Detect information lost by merging states
---

## What varies from run to run? {#paths}

A buffer holds at most two packets. At the start of every second a monitor records how many slots are occupied. One record begins $0,1,2,2,1,0$. Another begins $0,0,1,0,1,1$. We want a model that answers questions about whole records. How likely is it that the buffer filled during the first three seconds? Given that the last reading is two, where was the buffer one second earlier?

A **stochastic process** is a collection of random variables $(X_t)_{t\in I}$ on one probability space. Fix the time and $X_t$ varies across runs. Fix the run $\omega$ and the function $t\mapsto X_t(\omega)$ is a **sample path**. Here $I=\{0,1,2,\ldots\}$ and the state space is $S=\{0,1,2\}$. Record the initial law $\mu_0(i)=P(X_0=i)$ as part of the model.

Knowing the distribution at each time leaves out the dependence between times. A fair coin tossed once and copied forever has the same one-time distributions as a fresh fair toss every second. The probability of two consecutive heads at two specified times is $1/2$ in the first model and $1/4$ in the second. Events about paths need a joint law.

## Which past can be left out? {#markov}

Write $P_{ij}$ for the chance of moving from state $i$ to state $j$ in one second. A **time-homogeneous Markov chain** assumes that for every history of positive probability,

$$
P(X_{n+1}=j\mid X_0=i_0,\ldots,X_n=i)=P_{ij}.
$$

There are two decisions here. The current state contains the information needed to predict the next state. The same transition rule also works at each time. If a known timetable changes the traffic each hour, the first assumption may still hold with a matrix $P_n$ that changes over time.

Use the following synthetic model, with rows and columns in increasing order of occupancy. Each row is a probability distribution. Rows index the current state and columns index the next state. The top right zero forbids filling an empty buffer in one step.

$$
P=\begin{pmatrix}1/2&1/2&0\\1/4&1/2&1/4\\0&1/2&1/2\end{pmatrix}.
$$

Apply the multiplication rule for conditional probabilities one step at a time. Each factor involving the entire past reduces to an entry of $P$. We obtain the **path probability**

$$
P(X_0=i_0,\ldots,X_n=i_n)=\mu_0(i_0)\prod_{r=0}^{n-1}P_{i_r i_{r+1}}.
$$

If an initial state or a move is impossible, the product is zero. For possible prefixes, the reduction uses conditional independence of the next step from the earlier history given the present. Consecutive states themselves can be strongly dependent.

## Add paths with a common destination {#endpoints}

Let $P_i$ denote probability when $X_0=i$. To find $P_i(X_{m+n}=j)$, split the event according to the state $k$ at time $m$. The Markov property applies successively to all $n$ remaining steps. This yields the **Chapman–Kolmogorov equations** for the transition probabilities $p_{ij}(n)=P_i(X_n=j)$.

$$
p_{ij}(m+n)=\sum_k p_{ik}(m)p_{kj}(n).
$$

At time zero the matrix of these probabilities is the identity. Taking $n=1$ repeatedly proves $p_{ij}(m)=(P^m)_{ij}$. For a row distribution $\mu_0$ and a column of rewards $f(i)$, this gives two useful ways to multiply.

$$
\mu_m=\mu_0P^m,\qquad E_i[f(X_m)]=(P^m f)_i.
$$

The first propagates a distribution forward. The second computes the expected future reward at each possible starting state. If $f(i)=i$, the second gives the expected future occupancy. For $f(i)=\mathbf 1\{i=2\}$ it gives the probability of being full.

::: example Recover a missing reading
The buffer starts empty and is full at second three. There are only three possible paths. They are $0012$, $0112$ and $0122$, each with probability $1/16$ before conditioning on the endpoint. Thus $P_0(X_3=2)=3/16$. The second reading after the start is one on the first two paths, so $P_0(X_2=1\mid X_3=2)=2/3$.
```check
P_=Matrix([[2,2,0],[1,2,1],[0,2,2]])/4
same(P_*ones(3,1),ones(3,1))
for path_ in ((0,0,1,2),(0,1,1,2),(0,1,2,2)):
    same(prod(P_[i_,j_] for i_,j_ in zip(path_,path_[1:])),Rational(1,16))
same((P_**3)[0,2],Rational(3,16))
same((P_**2)[0,1]*P_[1,2]/(P_**3)[0,2],Rational(2,3))
```
:::

In general, conditioning on an endpoint produces a **Markov bridge**. For $0<r<n$ and $(P^n)_{ij}>0$, divide the probability of visiting $k$ and then reaching $j$ by the probability of reaching $j$.

$$
P_i(X_r=k\mid X_n=j)=\frac{(P^r)_{ik}(P^{n-r})_{kj}}{(P^n)_{ij}}.
$$

Even when the original rule is constant, the number of steps left to reach the endpoint now matters. With only one step left to reach a full buffer, an empty intermediate state gets zero conditional weight.

::: compute Watch two quantities diverge
Track the law of the occupancy and, separately, the probability mass of paths that have **never** been full. Each step advances both rows. Discard the mass that reaches state two in the second row.
```python
from fractions import Fraction as F

P = [[F(x, 4) for x in row]
     for row in ((2, 2, 0), (1, 2, 1), (0, 2, 2))]

def advance(row):
    return [sum(v * p for v, p in zip(row, column))
            for column in zip(*P)]

law = [F(1), F(0), F(0)]
survivors = law.copy()
for step in range(1, 7):
    law = advance(law)
    survivors = advance(survivors)
    survivors[2] = 0
    print(step, law[2], 1 - sum(survivors))
```
```output
1 0 0
2 1/8 1/8
3 3/16 1/4
4 7/32 23/64
5 15/64 29/64
6 31/128 273/512
```
The columns are time, probability of being full now, and probability of having filled at least once. At time three the gap is the probability of the path $0121$. Do not renormalise the surviving row. Its shrinking total carries the information we need.
:::

## Run the chain with a known destination {#bridge}

::: widget name=buffer-bridge
Keep the empty start and set $n=3$. Change the last reading from 2 to 1. Why do the conditional and unconditional bars coincide now? Then set $n=1$ and ask for a full buffer.
:::

Every row of $P$ assigns probability $1/2$ to state one. If the final reading is one, every possible preceding state gets the same likelihood factor, so nothing changes after normalising. A full buffer after just one step from zero is impossible. There we have no conditional distribution to plot.

There is also a way to **generate** paths with a prescribed destination $j$ at time $n$. Define $h_s(i)=(P^{n-s})_{ij}$, the chance of being at $j$ at time $n$ starting from $i$ at time $s$. For $s<n$ with $P(X_s=i)>0$ and $h_s(i)>0$, the next-step law on the conditioned path is

$$
P(X_{s+1}=k\mid X_s=i,X_n=j)=P_{ik}\frac{h_{s+1}(k)}{h_s(i)}.
$$

Multiply the chance of the step by the chance of finishing from its destination, then divide by the current success probability. Chapman–Kolmogorov makes each new row sum to one. The same calculation holds given the entire history to date, provided the conditioning event has positive probability. In a product along a successful path, the consecutive $h$ factors cancel, leaving exactly its old probability divided by $h_0(i_0)$ for a fixed start.

From an empty start heading for state two at time three, the chance of moving to one immediately becomes $(1/2)(1/4)/(3/16)=2/3$. At time two, if the state is one, the final step goes to two with certainty. Conditioning preserves the Markov property here, while changing its time dependence.
```check
P_=Matrix([[2,2,0],[1,2,1],[0,2,2]])/4
same((P_**2)[1,2],Rational(1,4))
same(P_[0,1]*(P_**2)[1,2]/(P_**3)[0,2],Rational(2,3))
```

## Does the busy light retain enough information? {#state}

Replace the numerical reading by a light $Y_n=\mathbf 1\{X_n>0\}$. Start from an empty buffer. Compare two histories with the light on at time two.

- If the light was off at time one, then $X_2=1$. The chance that it goes out next is $1/4$.
- If the light was on at time one, then $X_1=1$. Given it is still on, the weights for states one and two are $1/2$ and $1/4$, normalised to $2/3$ and $1/3$. The chance of going out is now $(2/3)(1/4)=1/6$.

The same current light yields different predictions at the same time. This disproves the Markov property for the light process. A sufficient condition for a merger to work for every initial distribution is that all original states in a group send the same total probability to each destination group. Then conditioning on the hidden state and averaging within a group leaves the same answer whatever the history. This criterion is called **strong lumpability**.

## Exercises {#exercises}

:::: exercise Predict a reward {#ex-1-1} ★
Starting empty, find the distribution at time two and the expected number of occupied slots then.
::: solution
Multiply $(1/2,1/2,0)$ by $P$ to obtain $(3/8,1/2,1/8)$. The expected occupancy is $0(3/8)+1(1/2)+2(1/8)=3/4$.
```check
same((P_**2)[0,:],Matrix([[3,4,1]])/8)
same((P_**2*Matrix([0,1,2]))[0],Rational(3,4))
```
:::
::::

:::: exercise Condition at a different time {#ex-1-2} ★★
Given an empty start and a full buffer at second three, find the chance of still being empty at second one. Compare with the unconditioned chance.
::: solution
Only $0012$ qualifies among the three equally weighted paths, giving $1/3$. Without the endpoint condition the chance is $1/2$. Observing a full buffer increases the weight of paths that start filling early.
```check
same(P_[0,0]*(P_**2)[0,2]/(P_**3)[0,2],Rational(1,3))
same(P_[0,0],Rational(1,2))
```
:::
::::

:::: exercise A different two-colour display {#ex-1-3} ★★★
Group the extreme states $\{0,2\}$ together and put $\{1\}$ in its own group. Does the resulting display have the Markov property? What stronger conclusion follows after time zero?
::: solution
From every original state, the chance of each group at the next step is $1/2$. The conditional law given any past is constant. Repeated multiplication shows the displays at times $1,2,\ldots$ are independent fair binary observations, independent also of the initial display.
```check
groups_=Matrix([[1,0],[0,1],[1,0]])
same(P_*groups_,ones(3,2)/2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a row of $P^3$ describe?
- [ ] The distribution of the third return time
- [x] The distribution of the state after three steps from a specified start
- [ ] Three independent readings
> Matrix multiplication sums the weights of all compatible paths.

? Which event has the larger probability starting empty?
- [ ] Being full at time three
- [ ] Both are equally likely
- [x] Having been full by time three
> The path $0121$ contributes only to the last event.

? What would disprove the Markov property?
- [x] Two possible histories at the same time with the same current state but different next-step laws
- [ ] Different predictions from different current states
- [ ] A positive chance of remaining in the same state
> The prediction must agree whenever the present agrees at a fixed time.
```
