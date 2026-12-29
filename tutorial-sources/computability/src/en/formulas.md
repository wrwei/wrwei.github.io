---
title: Formula sheet
lead: Read a criterion together with the hypotheses that make it valid.
---

## Finite automata {#automata}

For deterministic total transitions, extend $\delta$ from symbols to words by

$$
\delta^*(q,\varepsilon)=q,\qquad
\delta^*(q,wa)=\delta(\delta^*(q,w),a).
$$

A word belongs to the language exactly if $\delta^*(s,w)\in F$. Prefixes $u,v$ require distinct states if there exists $z$ for which exactly one of $uz,vz$ belongs. Use a different $z$ for each pair if needed. For two complete machines with $m,n$ states over the same alphabet, a shortest distinguishing word, if one exists, has length at most $mn-1$.

## Recognition and decision {#machines}

Let $T(M,w,t)$ mean acceptance within $t$ transitions. Then

$$
w\in L(M)\iff \exists t\in\mathbb N\ T(M,w,t).
$$

The bounded predicate is decidable. Taking the existential quantifier gives recognisability. To conclude decidability of $L$ it suffices to recognise both $L$ and $\overline L$. In the finite-stage enumeration, a word of index $i$ accepted at step $t$ is printed by stage $\max(i,t)$.

## Codes and limits {#limits}

| Construction | Rule |
| --- | --- |
| Code of $k\ge0$ | $1^k0$ |
| Pair of words | $\langle u,v\rangle=1^{\lvert u\rvert}0uv$ |
| Index of a transition | $qg+a$ with zero-based state $q$ and symbol $a$ |
| Working configurations before exit | At most $rbg^b$ for $b$ observed cells, $r$ working states and $g$ symbols |

A total computable translation with $x\in A\iff f(x)\in B$ gives $A\le_m B$ and $\overline A\le_m\overline B$. If $A$ has no decider, neither does $B$. If $A$ lacks even a recogniser, the same holds for $B$.
