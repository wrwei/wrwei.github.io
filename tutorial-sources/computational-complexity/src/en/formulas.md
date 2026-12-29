---
title: Formula sheet
lead: State the resource, encoding and quantifiers before applying an asymptotic bound.
---

## Input length and resources {#bounds}

A positive integer $T$ uses $\lfloor\log_2 T\rfloor+1$ bits without leading zeros. Let $N$ count the entire encoded input, including separators. Polynomial time means $O(N^c)$ for a fixed exponent $c$.

$$
\mathrm{P}\subseteq\mathrm{NP}\subseteq\mathrm{PSPACE}\subseteq\mathrm{EXPTIME}.
$$

P is closed under complement and lies in both NP and coNP. For a polynomial-time verifier $V$ and polynomial $p$, the NP criterion is

$$
x\in L\iff\exists y\ (|y|\le p(N)\land V(x,y)=1).
$$

## Direction and witness size {#reductions}

$A\le_p B$ means a polynomial-time translation $f$ with $x\in A\iff f(x)\in B$. To solve A use a solver for B. To prove B NP-hard, choose a known NP-hard A. Prove membership in NP separately.

| From | To | Parameter |
| --- | --- | --- |
| 3-SAT | Independent Set | Threshold equals clause count |
| Independent Set | Vertex Cover | Budget $n-k$ for $n$ vertices and threshold $k$ |
| Vertex Cover | Set Cover | Same budget, one requirement per edge |

## Search bounds {#limits}

An at-most-$k$ vertex cover yields a branching tree of at most $2^{k+1}-1$ calls in the edge procedure. A matching of $r$ edges forces any cover to use at least $r$ vertices. If this matching is maximal, its endpoints give a cover of size $2r$.
