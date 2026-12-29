---
title: Distributed systems reference sheet
lead: Every bound has a model. Check the participants, storage and delivery assumptions first.
---

## Ordering and merging {#clocks}

**Scalar receive.** $L'=\max(L,L_m)+1$. A causal path implies increasing timestamps. Sorting concurrent events by timestamp adds an order that the messages did not require.

**Vector receive at $i$.** First $V'_j=\max(V_j,M_j)$ for each $j$, then increment component $i$. Under fixed identities and complete clock history, $e\to f$ exactly when $V(e)\le V(f)$ componentwise and the vectors differ. A grow-only counter also merges by maximum but increments only on a local counted event.

## Counting replicas and tickets {#threshold}

**Fixed membership.** Minimum read/write overlap is $\max(0,R+W-N)$. A majority is $\lfloor N/2\rfloor+1$. With $f$ unreachable replicas the threshold $W$ is attainable only if $W\le N-f$. This arithmetic cannot establish that messages arrive in time.

**Fixed quotas.** With $K$ places and split $q$, demands $a,b$ for distinct tickets yield $\min(a,q)+\min(b,K-q)$ sales if both desks process every order. Compare with $\min(K,a+b)$ to measure the cost of the split.
