---
title: Safety analysis reference sheet
lead: Identify the loss and the operating context before choosing a calculation.
---

## Three ways to examine a handover {#trace}

| Method | Start with | Follow up |
| --- | --- | --- |
| Failure modes and effects | A function and a deviation | Local effect, propagated effect, loss, detection and action |
| Fault tree | Precisely bounded top event | Sufficient combinations, common causes and omitted paths |
| Control analysis | Controller, action, process and feedback | Omission, provision, timing and duration in context |

## Boolean rules and probability {#logic}

A repeated event obeys $C\land C=C$. Absorption gives $C\lor(C\land B)=C$. In a monotone tree keep only sufficient sets with no sufficient proper subset. For the club, $T=C\lor(A\land B)\lor(B\land D)$.

For cut events $K_i$, $\max_i P(K_i)\le P(\bigcup_i K_i)\le\min(1,\sum_i P(K_i))$. Restrict the club model to requests lacking a complete current copy. With shared cause probability $c$ and conditionally independent local events of probability $q$ in its absence, false permission has probability $c+(1-c)q[1-(1-q)^2]$ on those requests.

## Review a claim {#case}

For a single loss path write exposure probability times conditional permission probability times conditional probability of acting before correction. Document competing paths. For each claim state the version, assumptions, argument, linked evidence, unresolved objections and what a change would reopen.
