---
title: Formula sheet
lead: Identify the clock, initial distribution, event and conditioning information before applying a formula.
---

## Discrete-time chains {#discrete}

**[Paths and bridges](module_01_EN.html#endpoints).** For a time-homogeneous Markov chain with row law $\mu$ and transition matrix $P$, the probability of path $i_0,\ldots,i_n$ is $\mu_{i_0}\prod_{k=1}^n P_{i_{k-1}i_k}$. The law at step $n$ is $\mu P^n$. For a fixed start and an endpoint with positive probability,

$$
P_i(X_r=k\mid X_n=j)=\frac{(P^r)_{ik}(P^{n-r})_{kj}}{(P^n)_{ij}}\quad(0<r<n).
$$

**[First visit](module_02_EN.html#equations).** Write $T_A=\inf\{n\ge0:X_n\in A\}$. Use $n\ge1$ for a first return. In a finite chain where every state outside $A$ can reach it, let $D$ be the transition submatrix outside $A$. For starts outside the target,

$$
P_i(T_A>n)=(D^n\mathbf1)_i,\qquad E_i[T_A]=((I-D)^{-1}\mathbf1)_i.
$$

**[Equilibrium](module_03_EN.html#cycles).** A probability row satisfies $\pi P=\pi$ in equilibrium. Pairwise balance $\pi_iP_{ij}=\pi_jP_{ji}$ is sufficient. A finite irreducible chain has a unique invariant distribution $\pi$. Its time fractions converge almost surely to the corresponding entries of $\pi$, and $E_i[T_i^+]=1/\pi_i$. Aperiodicity also gives convergence of the one-time laws from every start.

## Continuous time {#clocks}

**[Poisson counts](module_04_EN.html#counts).** For a homogeneous Poisson process of rate $\lambda>0$, disjoint intervals have independent counts. Interarrival times are independent exponentials of mean $1/\lambda$. Conditional on $N(t)=k$, the arrival times have the law obtained by sorting $k$ independent uniform draws on $(0,t)$. For $k\ge1$,

$$
P(S_k>t)=P(N(t)<k)=e^{-\lambda t}\sum_{j=0}^{k-1}\frac{(\lambda t)^j}{j!}.
$$

**[Rate matrix](module_05_EN.html#uniformisation).** A finite generator $Q$ has nonnegative off-diagonals and zero row sums. The holding rate at $i$ is $q_i=-q_{ii}$. If positive, the probability of moving to $j\ne i$ at departure is $q_{ij}/q_i$. Stationarity is $\pi Q=0$. For $c>0$ at least the maximum exit rate,

$$
P(t)=e^{tQ}=e^{-ct}\sum_{k=0}^\infty\frac{(ct)^k}{k!}(I+Q/c)^k.
$$

## Stopping and crossing {#stopping}

**[Martingales](module_06_EN.html#stopping).** For an integrable adapted process with $E[M_{n+1}\mid\mathcal F_n]=M_n$, a bounded stopping time satisfies $E[M_T]=E[M_0]$. For an almost surely finite stopping time, a common integrable bound on $\lvert M_{T\wedge n}\rvert$ suffices. If $M_n\ge0$ and $M_0=1$, the probability of ever reaching or exceeding $a>1$ is at most $1/a$.

**[Standard Brownian motion](module_07_EN.html#reflection).** The covariance is $\min(s,t)$. Starting at zero, for $a,t>0$,

$$
P(\tau_a\le t)=2[1-\Phi(a/\sqrt t)].
$$

Given two observations $x,y<a$ separated by $h>0$, the conditional probability of reaching $a$ between them is $\exp[-2(a-x)(a-y)/h]$.

## Finite queue {#queue}

**[M/M/1/K](module_08_EN.html#delay).** For positive offered and service rates $\lambda,\mu$, set $\rho=\lambda/\mu$. Capacity includes the packet in service. With first-come first-served operation and the independent exponential model,

$$
\pi_i=\frac{\rho^i}{\sum_{j=0}^K\rho^j},\quad B=\pi_K,\quad \lambda_{\rm eff}=\lambda(1-B),\quad E[W]=\frac{\sum_i i\pi_i}{\lambda_{\rm eff}}.
$$

Here $W$ includes service for an admitted packet. Conditional on admission and $i$ already present, $W$ is a sum of $i+1$ independent exponential service times. The mixture weights are $\pi_i/(1-\pi_K)$ for $i<K$.
