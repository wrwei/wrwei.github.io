---
title: Formula sheet
lead: Each test includes its hypotheses. Rings are commutative with identity and maps of rings preserve it.
---

## Prime ideals and modules {#prime}

For a proper ideal $I$, primality is equivalent to $R/I$ being a domain and maximality to $R/I$ being a field. For any ideal,

$$
V(I)=\{\mathfrak p\in\operatorname{Spec}R:I\subseteq\mathfrak p\},\qquad
\sqrt I=\bigcap_{\mathfrak p\in V(I)}\mathfrak p.
$$

For an $R$-linear $f:M\to N$, we have $M/\ker f\simeq\operatorname{im} f$. A short exact sequence $0\to L\xrightarrow{i}M\xrightarrow{p}N\to0$ gives $M/i(L)\simeq N$. An $R$-linear section $s$ with $ps=\operatorname{id}$ gives an isomorphism $L\oplus N\to M$ sending $(l,n)$ to $i(l)+s(n)$.

## Local tests {#local}

For a multiplicative set $S$ containing 1 and $s,t\in S$, use

$$
m/s=n/t\ \Longleftrightarrow\ \exists u\in S,\quad u(tm-sn)=0.
$$

Localisation preserves exactness and $S^{-1}(M/N)\simeq S^{-1}M/S^{-1}N$ for a submodule $N\subseteq M$. The primes of $S^{-1}R$ correspond to primes disjoint from $S$. For $S=R\setminus\mathfrak p$,

$$
R_{\mathfrak p}/\mathfrak pR_{\mathfrak p}\simeq\operatorname{Frac}(R/\mathfrak p),\qquad
m/1\in M_{\mathfrak p}\setminus\{0\}\iff\operatorname{Ann}(m)\subseteq\mathfrak p.
$$

An element is zero if it vanishes at every maximal ideal after localisation. See the [proof of detection](module_04_EN.html#detection).

## Two conditions on generators {#finite}

Over a Noetherian ring, every submodule of a finitely generated module is finitely generated. Polynomial rings in finitely many variables over such a ring, quotients and localisations are Noetherian.

For a local ring $(R,\mathfrak m)$ with residue field $k$ and a finitely generated module $M$, [Nakayama's lemma](module_06_EN.html#lift) yields

$$
\mathfrak mM=M\ \Longrightarrow\ M=0,\qquad
\mu_R(M)=\dim_k(M/\mathfrak mM).
$$

Here $\mu_R(M)$ is the minimum number of generators. For $M=\mathfrak m$, the relevant vector space is the cotangent space $\mathfrak m/\mathfrak m^2$.

## Integral extensions {#integral}

For rings $A\subseteq B$ and $b\in B$, a monic equation of degree $d$ for $b$ over $A$ implies

$$
A[b]=A+Ab+\cdots+Ab^{d-1}.
$$

Conversely, membership in a finite $A$-subalgebra implies integrality. For the [normalisation of the cusp](module_08_EN.html#normal), $A=k[t^2,t^3]$, $B=k[t]$ and

$$
\operatorname{Ann}_A(B/A)=t^2k[t]=\mathfrak m,\qquad B/\mathfrak m B=k[t]/(t^2).
$$
