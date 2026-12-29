---
title: Formula sheet
lead: Count operations in a specified model and record when each bound applies.
---

## Search and storage {#structures}

| Operation | Bound | Condition |
| --- | --- | --- |
| Lower bound search | $\lceil\log_2(n+1)\rceil$ probes at most | Sorted random-access array |
| Append $n\ge1$ times | $n+C-1<3n$ writes | Start empty with one slot, double when full, end at $C$ |
| Unsuccessful chain search | $n/m$ expected key comparisons | $n$ keys and the query hash independently and uniformly to $m$ slots |
| Minimum size of an AVL tree of height $h$ | $N(h)=1+N(h-1)+N(h-2)$ | $h\ge2$, $N(0)=0$, $N(1)=1$ |

## Networks {#graphs}

Relax $u\to v$ by taking the smaller of $d(v)$ and $d(u)+w(u,v)$. For Dijkstra’s algorithm, require nonnegative weights. A binary heap with stale entries uses $O(V+E)$ auxiliary space.

A connected undirected graph on $V\ge1$ vertices needs $V-1$ edges in a spanning tree. Union by size bounds parent depth by $\lfloor\log_2 V\rfloor$.

## Schedules {#plans}

Sort positive-duration talks by finish time. At one venue, $D[i]$ is the best value from the first $i$ talks. Let $p(i)$ count those finishing by $s_i$. Then $D[0]=0$ and $D[i]=\max(D[i-1],w_i+D[p(i)])$.

Across venues, $F[j]$ is the best value of a plan ending at talk $j$. Start with $F[0]=0$ at the initial venue. Compute $F[j]=w_j+\max_i F[i]$ over reachable predecessors with $f_i+d(v_i,v_j)\le s_j$. Here $d$ is the shortest travel time. Skip $j$ if there is no such predecessor. The answer is the largest reachable value, including $F[0]$.
