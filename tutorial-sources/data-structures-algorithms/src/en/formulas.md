---
title: Formula sheet
lead: Count operations in a specified model and record when each bound applies.
---

## Search and storage {#structures}

| Operation | Bound | Condition |
| --- | --- | --- |
| Lower bound search | $\lceil\log_2(n+1)\rceil$ probes at most | Sorted random-access array |
| Append $n\ge1$ times | $n+C-1<3n$ writes | Double capacity from one to $C$ |
| Unsuccessful chain search | $n/m$ expected key comparisons | Independent uniform buckets, $m$ slots |
| AVL height | $N(h)=1+N(h-1)+N(h-2)$ | Minimum nodes, $h\ge2$, bases 0 and 1 |

## Networks {#graphs}

Relax $u\to v$ by taking the smaller of $d(v)$ and $d(u)+w(u,v)$. For Dijkstra’s algorithm, require nonnegative weights. A binary heap with stale entries uses $O(V+E)$ auxiliary space.

A connected undirected graph on $V\ge1$ vertices needs $V-1$ edges in a spanning tree. Union by size bounds parent depth by $\lfloor\log_2 V\rfloor$.

## Schedules {#plans}

At one venue use $D[i]=\max(D[i-1],w_i+D[p(i)])$ with $D[0]=0$. At several venues use $F[j]=w_j+\max_i F[i]$ over reachable endings satisfying $f_i+d(v_i,v_j)\le s_j$. Include the dummy start and skip unreachable states.
