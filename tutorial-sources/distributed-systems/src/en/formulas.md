---
title: Distributed systems reference sheet
lead: Every bound has a model. Check the participants, storage and delivery assumptions first.
---

## Ordering and merging {#clocks}

**Scalar receive.** $L'=\max(L,L_m)+1$. A causal path implies increasing timestamps. Sorting by timestamp and breaking ties by process ID orders even concurrent events.

**Vector receive at $i$.** First $V'_j=\max(V_j,M_j)$ for each $j$, then increment component $i$. Under fixed identities and complete clock history, $e\to f$ exactly when $V(e)\le V(f)$ componentwise and the vectors differ. A grow-only counter also merges by maximum but increments only on a local counted event.

## Counting replicas and tickets {#threshold}

**Fixed membership.** For read and write sets of $R$ and $W$ distinct replicas drawn from the same $N$ replicas, the minimum overlap is $\max(0,R+W-N)$. The smallest majority is $\lfloor N/2\rfloor+1$. With $f$ unreachable replicas the threshold $W$ is attainable only if $W\le N-f$. This arithmetic cannot establish that messages arrive in time.

**Fixed quotas.** With $K$ places and quotas $q$ and $K-q$, let $d_A,d_B$ count distinct one-ticket orders assigned to each desk. If both desks fill orders until their quotas run out, total sales are $\min(d_A,q)+\min(d_B,K-q)$. Compare with $\min(K,d_A+d_B)$ to measure the cost of the split.
