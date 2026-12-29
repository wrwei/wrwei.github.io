---
title: Posterior simulation and diagnostics
part: 3
minutes: 120
needs: Module 6, finite Markov chains, covariance and the law of large numbers
lead: Use a posterior small enough to sum exactly as a test of a sampling algorithm. Derive a Markov chain with the right invariant law and calculate how dependence changes the error in a posterior average.
goals:
  - Estimate posterior averages with independent draws and conditional averaging
  - Prove detailed balance for a Metropolis–Hastings transition
  - Separate posterior spread, simulation error and initialisation effects
---

## What is random in a numerical posterior calculation? {#independent}

For the fixed training record in [Module 6](module_06_EN.html#marginal), let $\pi_h$ denote the posterior masses on the 24 hyperparameter pairs. They determine the number $q=\sum_h\pi_h f(h)$ exactly for any fixed function $f$. For example $f(h)=\mu$ gives the predictive defect probability of the first item in a new batch. Running a simulation adds a new source of uncertainty to our calculation of that number.

With independent posterior draws $H_1,\ldots,H_N$, estimate $q$ by $\bar f_N=N^{-1}\sum_{i=1}^N f(H_i)$. Conditional on the data, this estimate is unbiased with variance $\sigma_f^2/N$, where $\sigma_f^2=\operatorname{Var}_\pi(f(H))$. The square root is the **Monte Carlo standard error**. A longer run can reduce this error even if the actual posterior distribution remains wide.

A finite distribution can be sampled directly. Order the states, form cumulative masses, draw $U$ uniformly on $(0,1)$ and return the first state whose cumulative mass reaches $U$. The interval assigned to state $h$ has length $\pi_h$. To simulate a full posterior draw of batch probabilities, next draw each from its conditional beta posterior given that state and the data.

::: example Estimate a probability without simulating a defect
One option for the new-item probability is to simulate the batch probability and then a binary outcome $X$. Another is to record $E[X\mid H]=\mu$. Their simulation variances per independent draw satisfy

$$
\operatorname{Var}(X)=\operatorname{Var}(\mu)+E[\mu(1-\mu)].
$$

The second term is positive here. Averaging the conditional means removes the variation of the simulated outcomes given the hyperparameters. For an equally weighted toy posterior on $\mu=0.05,0.15$, the conditional means have variance $0.0025$ versus $0.09$ for simulated binary outcomes. This is the same orthogonality behind [Rao–Blackwell improvement](../statistical-inference/module_04_EN.html#improve).
```check
same(((Rational(1,20)-Rational(1,10))**2+(Rational(3,20)-Rational(1,10))**2)/2,Rational(25,10000))
same(Rational(1,10)*Rational(9,10),Rational(9,100))
```
:::

## Local moves with the correct stationary law {#mh}

In larger models we may only be able to evaluate positive unnormalised posterior weights $w(h)$ at selected states. A Markov chain can use ratios of weights. We derive the finite-state algorithm first so that every transition can be checked. Let $Q(h,j)$ be the probability of proposing state $j$ from $h$. For a proposed different state with $Q(h,j)>0$, use acceptance probability

$$
A(h,j)=\min\left(1,\frac{w(j)Q(j,h)}{w(h)Q(h,j)}\right).
$$

On rejection stay at the current state and **record the repeated state**. A proposal to stay also leaves the state unchanged. Thus $P(h,j)=Q(h,j)A(h,j)$ for $j\ne h$ with positive proposal probability, zero for impossible proposals, and the diagonal makes each row sum to one.

::: theorem Detailed balance of the Metropolis–Hastings kernel
For $Z=\sum_h w(h)$ and $\pi_h=w(h)/Z$, the transition matrix satisfies

$$
\pi_hP(h,j)=\frac{\min(w(h)Q(h,j),w(j)Q(j,h))}{Z}=\pi_jP(j,h)\qquad(h\ne j).
$$
:::

The formula follows by multiplying out the acceptance rule and includes one-way proposals, which cannot be accepted. Summing detailed balance over origins gives $\pi P=\pi$. The unknown normalising constant cancels from the algorithm. Invariance alone is insufficient for convergence from arbitrary starts. We also need the chain to reach the intended state space and avoid cycling.

For our rectangular grid choose one of the four coordinate directions with probability $1/4$. A step outside the rectangle stays put. Off-diagonal proposal probabilities are symmetric. Every nearest-neighbour move has positive acceptance probability, so the grid is connected by possible transitions. Boundary self-loops make the irreducible chain aperiodic. The [finite-chain theorem](../stochastic-processes/module_03_EN.html#periods) gives geometric convergence to the unique invariant law. Dropping the outside directions and choosing only among legal neighbours would require a proposal correction at boundaries.

## Count correlated draws honestly {#errors}

Assume for the next calculation that the chain starts in stationarity. Put $g=f-q$ and $\gamma_k=E_\pi[g(H_0)g(H_k)]$. The autocovariance can be computed from $\gamma_k=\sum_h\pi_h g(h)(P^kg)(h)$. Expanding the variance of the average, there are $N-k$ pairs at positive lag $k$ in each temporal order. Thus

$$
\operatorname{Var}_\pi(\bar f_N)=\frac1N\left[\gamma_0+2\sum_{k=1}^{N-1}\left(1-\frac kN\right)\gamma_k\right].
$$

If $\gamma_0>0$, divide the bracket by $\gamma_0$ to obtain the finite-run variance ratio $\tau_N$ relative to independent draws. When positive, $N/\tau_N$ is the **effective sample size** for this particular average. A different function on the same chain can have a very different ratio. Negative correlations may even reduce the variance.

Here finite-state geometric convergence and bounded $g$ make the autocovariances absolutely summable. Indeed $(P^kg)(h)$ approaches its stationary mean zero geometrically, uniformly over starts. The bracket stays bounded, so the stationary average converges in mean square. Since every starting state has positive stationary mass, its conditional mean squared error is at most the stationary mean squared error divided by that mass. This proves convergence for each start, though a short run can remain severely biased.

## Compare two samplers with an exact answer {#benchmark}

::: compute Four starts and an exact stationary standard error
The script constructs the transition matrix separately from the accept-or-reject simulation. It propagates a centred function through that matrix to compute the exact finite-run variance under stationarity, up to floating point error. The four simulated paths start at different corners and discard an initial segment, so this variance is a reference for them.
```python
from bisect import bisect_left
from itertools import accumulate, product
from math import exp, fsum, lgamma, sqrt
from random import Random

data = [0, 1, 0, 2, 0, 8, 1, 4]
means, strengths = [0.025,0.05,0.1,0.15,0.2,0.3], [3,10,30,100]
grid = list(product(range(len(means)), range(len(strengths))))
directions = [(0,1),(0,-1),(1,0),(-1,0)]

def lb(a,b):
    return lgamma(a)+lgamma(b)-lgamma(a+b)

def logweight(i,j):
    a = means[i]*strengths[j]
    b = (1-means[i])*strengths[j]
    return fsum(lb(a+k,b+20-k)-lb(a,b) for k in data)

L = {h: logweight(*h) for h in grid}
offset = max(L.values())
w = {h: exp(L[h]-offset) for h in grid}
z = fsum(w.values())
pi = {h:w[h]/z for h in grid}
f = {h:means[h[0]] for h in grid}
q = fsum(pi[h]*f[h] for h in grid)
P = {}
for h in grid:
    row = {}
    for di,dj in directions:
        v = (h[0]+di, h[1]+dj)
        if v in pi:
            row[v] = min(1, pi[v]/pi[h])/4
    row[h] = 1-fsum(row.values())
    P[h] = row
for h in grid:
    for v in P[h]:
        assert abs(pi[h]*P[h][v]-pi[v]*P[v][h]) < 1e-14

N = 4000
g = {h:f[h]-q for h in grid}
g0 = fsum(pi[h]*g[h]**2 for h in grid)
u, bracket = g, g0
for k in range(1,N):
    u = {h:fsum(p*u[v] for v,p in P[h].items()) for h in grid}
    cov = fsum(pi[h]*g[h]*u[h] for h in grid)
    bracket += 2*(1-k/N)*cov
print(f"exact {q:.6f} iid-SE {sqrt(g0/N):.6f}")
print(f"chain-SE {sqrt(bracket/N):.6f} ESS {N*g0/bracket:.1f}")

rng = Random(17)
cdf = list(accumulate(pi[h] for h in grid))
cdf[-1] = 1.0
direct = fsum(f[grid[bisect_left(cdf,rng.random())]] for _ in range(N))
print(f"direct {direct/N:.6f}")
for seed,h in enumerate([(0,0),(0,3),(5,0),(5,3)],1):
    rng = Random(seed)
    draws = []
    for t in range(N+300):
        di,dj = directions[int(4*rng.random())]
        v = (h[0]+di,h[1]+dj)
        if v in L and rng.random() < exp(min(0,L[v]-L[h])):
            h = v
        if t >= 300:
            draws.append(f[h])
    print(seed, f"{fsum(draws)/N:.6f}")
```
```output
exact 0.116046 iid-SE 0.000729
chain-SE 0.002630 ESS 307.5
direct 0.116706
1 0.113112
2 0.115869
3 0.116500
4 0.116619
```
The numerical simulation should be judged against the scale of Monte Carlo error for the matching sampling method. Compare the gap to the exact answer with the two standard errors. Agreement in a few runs is useful evidence for this calculation. It cannot certify a general algorithm. If a model permits direct enumeration this cheaply, use it for the final numerical result.
:::

## What if enumeration is impossible? {#diagnostics}

Run independently seeded chains from dispersed plausible starts. Inspect traces of the actual quantities used for decisions and compare early and late parts of runs. Look for long stays in one region and check whether independent runs visit other regions. Repeated failures to move may indicate that the proposed steps are too large or that the proposal cannot reach another part of the support. A high acceptance rate can also come from tiny moves with strong dependence.

For a long, approximately stationary mixing run, divide the retained sequence into many contiguous batches much longer than the visible dependence scale. The sample standard deviation of the batch averages divided by the square root of the number of batches estimates Monte Carlo error when batches are nearly independent. Vary their lengths and extend the run. If diagnostics or decisions change substantially, investigate before reporting. No finite choice of discarded steps or single diagnostic can guarantee convergence for all targets.

## Exercises {#exercises}

:::: exercise A two-state acceptance rule {#ex-7-1} ★
The target masses are $4/5,1/5$. From either state propose the other with probability $1/2$, otherwise stay. Find the transition matrix and verify detailed balance.
::: solution
The move to the state with smaller posterior mass has acceptance probability $1/4$ and the reverse move is always accepted. The rows are $(7/8,1/8)$ and $(1/2,1/2)$. Flow in either direction is $1/10$.
```check
P_=Matrix([[Rational(7,8),Rational(1,8)],[Rational(1,2),Rational(1,2)]])
pi_=Matrix([[Rational(4,5),Rational(1,5)]])
same(pi_*P_,pi_)
same(pi_[0]*P_[0,1],Rational(1,10))
```
:::
::::

:::: exercise The price of dropping rejections {#ex-7-2} ★★
For the two-state chain, record only actual state changes. What fraction of recorded states will be the second one in a long run?
::: solution nocheck
Every change goes to the other state, so the sequence of recorded changes alternates and the fraction tends to $1/2$. The intended target mass is $1/5$. The missing holding times contain information about the stationary weights.
:::
::::

:::: exercise Exact large-run variance ratio {#ex-7-3} ★★★
For the indicator of the second state in the same stationary chain, show the lag-$k$ correlation is $(3/8)^k$ and find the limiting ratio of the average's variance to the independent-draw variance.
::: solution
The centred indicator vector is $g=(-1/5,4/5)^\top$. Matrix multiplication gives $Pg=(3/8)g$, so $\gamma_k=(3/8)^k\gamma_0$. The limit of the variance ratio is $1+2(3/8)/(1-3/8)=11/5$ by the geometric series.
```check
g_=Matrix([-Rational(1,5),Rational(4,5)])
same(P_*g_,Rational(3,8)*g_)
same(1+2*Rational(3,8)/(1-Rational(3,8)),Rational(11,5))
```
:::
::::

## Check yourself {#quiz}

```quiz
? For independent posterior draws of a quantity with finite positive variance, what does a longer Monte Carlo run directly reduce?
- [ ] The posterior variance of the parameter
- [ ] The discrepancy between the model and reality
- [x] The simulation variance of the sample average
> A fixed posterior is being integrated more accurately.

? What should be recorded after a rejected proposal?
- [x] The current state again
- [ ] Only the next accepted state
- [ ] An independent prior draw
> Repeated states give the correct holding times.

? When can proposal factors be cancelled in the acceptance ratio?
- [ ] Whenever the posterior is discrete
- [x] When the forward and reverse proposal probabilities agree and are positive
- [ ] Whenever every move is accepted
> Asymmetric proposals require the reverse-to-forward probability ratio.
```
