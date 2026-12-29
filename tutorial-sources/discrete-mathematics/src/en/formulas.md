---
title: Choosing a counting or graph argument
lead: Check the assumptions in the middle column before you apply the result.
---

## Counting {#counting}

| Problem | Assumption | Method |
|---|---|---|
| [Choose a team](module_01_EN.html) | $0\le k\le n$ distinct members, order irrelevant | $\binom nk=n!/(k!(n-k)!)$ |
| [Count a union](module_02_EN.html) | Two finite sets | Add their sizes and subtract their overlap. |
| [Force a collision](module_03_EN.html) | $n$ objects, $m>0$ boxes | Some box has at least $\lceil n/m\rceil$ objects. |
| [Count tilings](module_04_EN.html) | One type of tile of each length, 1 and 2 | $T_0=T_1=1$ and $T_n=T_{n-1}+T_{n-2}$ for $n\ge2$. |
| [Combine two choices](module_05_EN.html) | Sizes add and choices are independent | $[x^n]A(x)B(x)=\sum_{k=0}^n a_k b_{n-k}$ for ordinary generating functions. |

## Proving a graph claim {#graphs}

- [Euler tour](module_06_EN.html). For a finite loopless undirected graph with at least one edge, check that all vertices of positive degree lie in one component and all degrees are even.
- [Hall's condition](module_07_EN.html). In a finite bipartite graph, a matching covering the left side exists exactly when every subset of that side has at least as many neighbours as members.
- [Flow certificate](module_08_EN.html). Give a feasible flow and a cut of equal value and capacity. The inequality between every flow and every cut proves both are optimal.
