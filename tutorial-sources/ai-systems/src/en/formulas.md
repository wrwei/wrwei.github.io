---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## Concurrency {#concurrency}

| Quantity | Formula | Conditions |
|---|---|---|
| Amdahl's law | $S(p)=\dfrac{1}{(1-f)+f/p}$ | $f$ is the fraction of the time that can be shared among $p$ workers; $S<1/(1-f)$. |
| Gustafson's law | $S_{\rm scaled}(p)=(1-f)+fp$ | The parallel part grows with $p$ while the serial part stays the same. |
| Karp–Flatt metric | $e=\dfrac{1/S-1/p}{1-1/p}$ | The serial fraction implied by a measured speed-up $S$ on $p$ workers. |
| Interleavings | $\binom{m+n}{m}$; $\dfrac{(km)!}{(m!)^k}$ | Two threads of $m$ and $n$ steps; $k$ threads of $m$ steps each. |
| CAS attempts, worst case | $1+2+\cdots+n=\tfrac{n(n+1)}{2}$ | $n$ threads that all load before any CAS. |
| Pipeline throughput | $1/\max_k t_k$ | Stage times $t_k$; the slowest stage is the bottleneck. |
| Pipeline latency, unloaded | $\sum_k t_k$ | Every stage free when the item arrives. |
| Little's law | $L=\lambda W$ | Steady state: items in the system, arrival rate, time each spends there. |
