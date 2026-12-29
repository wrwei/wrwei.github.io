---
title: Formula sheet
lead: Read each construction with its assumptions and the order of its choices.
---

## Finite memory {#finite}

Let $C$ denote silent closure and $\delta(q,a)$ the set of destinations from $q$ on symbol $a$. The determinised start is $C(\{s\})$ and a set $U$ steps on $a$ to

$$
C\left(\bigcup_{q\in U}\delta(q,a)\right).
$$

It accepts exactly when $U\cap F\ne\varnothing$, with $F$ the original accepting set and $U$ the final active set. For a complete DFA, complement replaces $F$ by $Q\setminus F$. Eliminating internal state $k$ replaces $R_{ij}$ by $R_{ij}+R_{ik}(R_{kk})^*R_{kj}$.

## Two necessary conditions {#pumping}

In either lemma, some positive integer $p$ works for every word of the language of length at least $p$. For each word, a suitable split must work for **all** nonnegative $i$.

**Regular.** $w=xyz$, $|xy|\le p$, $|y|>0$ and $xy^iz\in L$.

**Context-free.** $w=uvxyz$, $|vxy|\le p$, $|vy|>0$ and $uv^ixy^iz\in L$.

## Binary parsing {#parsing}

For a grammar with only terminal and binary nonempty rules, use terminal rules for spans of length one. For longer spans, insert $P$ in $T[i,j]$ if some rule $P\to QR$ has $Q\in T[i,k]$ and $R\in T[k,j]$ for a split $i<k<j$. There are $\binom{n+1}{2}$ positive spans and $\binom{n+1}{3}$ split triples. The empty input needs a separate check.
