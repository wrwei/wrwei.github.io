---
title: Formula sheet
lead: State the resource, encoding and quantifiers before applying an asymptotic bound.
---

## Input length and resources {#bounds}

A positive integer $T$ uses $\lfloor\log_2 T\rfloor+1$ bits without leading zeros. Let $N$ count the entire encoded input, including separators. Polynomial time means $O(N^c)$ for a fixed exponent $c$.

$$
\mathrm{P}\subseteq\mathrm{NP}\subseteq\mathrm{PSPACE}\subseteq\mathrm{EXPTIME}.
$$

P is closed under complement and lies in both NP and coNP. A language $L$ belongs to NP if and only if there exist a polynomial-time deterministic verifier $V$ and a polynomial $p$ such that for every input $x$ of length $N$,

$$
x\in L\iff\exists y\ (|y|\le p(N)\land V(x,y)=1).
$$

## Direction and witness size {#reductions}

$A\le_p B$ means a total polynomial-time translation $f$ with $x\in A\iff f(x)\in B$. To solve A use a solver for B. To prove B NP-hard, give such a reduction from a known NP-hard A. To prove NP-completeness, also show that B belongs to NP.

| From | To | Parameter |
| --- | --- | --- |
| 3-SAT | Independent Set | Threshold equals clause count |
| Independent Set | Vertex Cover | Budget $n-k$ for $n$ vertices and threshold $0\le k\le n$ |
| Vertex Cover | Set Cover | Same budget, one requirement per edge |

## Search bounds {#limits}

For an integer budget $k\ge 0$, branching on the endpoints of an uncovered edge makes at most $2^{k+1}-1$ calls, including the initial call. A matching of $r$ edges forces any cover to use at least $r$ vertices. If this matching is maximal, its endpoints give a cover of size $2r$.
