---
title: Joint service reference sheet
lead: Write a separate condition for each kind of compatibility.
---

## Paths and time {#contract}

For a monotone capability rule, a working set is minimal if deleting any one member breaks it. A path that uses a shuttle at departure $d$ must have ready time $r\le d$ when boarding at equality is allowed. With travel and processing time $t$ and an exclusive closing time $b$, also require $d+t<b$.

## Queues and loss {#impact}

When every unfinished request carries over and a busy desk uses all available capacity, $q_{i+1}=\max(0,q_i+a_i-c_i)$ for arrivals $a_i$ and capacity $c_i$ available to the pooled work. For independent admission windows with expiring demand, count lost admissions as $\sum_i\max(0,B_i-S_i)$ against baseline counts $B_i$ and observed counts $S_i$.

## Information and decisions {#response}

If the disruption $s$ is reported before dispatch $d$, seek a reservation $x$ such that $\forall s\,\exists d\colon P(x,s,d)$. With no report seek $x,d$ such that $\forall s\colon P(x,s,d)$. Here $P$ tests every agreement condition. A late report changes which choices can depend on the event.
