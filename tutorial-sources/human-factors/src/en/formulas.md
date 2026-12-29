---
title: Human factors reference sheet
lead: Name the unit of observation every time you report a number.
---

## A single free worker {#times}

With arrivals in order, the first worker availability is $f_0=0$. For arrival $a_i$ and service duration $t_i$, start at $s_i=\max(a_i,f_{i-1})$, finish at $f_i=s_i+t_i$ and wait $s_i-a_i$. This assumes no pre-emption or additional setup.

## Condition on the right set {#alerts}

Let $H,M,F,Q$ count hits, misses, false alarms and correct silence. A zero denominator leaves a rate undefined.

| Measure | Calculation | Population |
| --- | --- | --- |
| Sensitivity | $H/(H+M)$ | Actual problems |
| False alarm rate | $F/(F+Q)$ | Problem absent |
| Positive predictive value | $H/(H+F)$ | Warnings |

## Compare task results {#study}

Combine mandatory steps by intersection. Combine complete alternatives by union. In a paired timing study calculate $B_i-A_i$ within each complete pair, summarise those differences and report failures separately for both designs.
