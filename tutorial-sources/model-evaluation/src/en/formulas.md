---
title: Model evaluation reference sheet
lead: Write down the meaning of a positive before calculating any fraction.
---

## Binary decisions {#counts}

Use $TP,FP,FN,TN$ for correct flags, unnecessary flags, misses and correct non-flags. A zero denominator leaves the corresponding fraction undefined.

| Measure | Calculation | Condition on |
| --- | --- | --- |
| Precision | $TP/(TP+FP)$ | Predicted positive |
| Recall | $TP/(TP+FN)$ | Actual positive |
| False positive rate | $FP/(FP+TN)$ | Actual negative |

## Scores and probabilities {#rank}

For positive and negative group sizes $P,N>0$, ROC area is $(W+T/2)/(PN)$ for $W$ positive wins and $T$ tied pairs with linear interpolation. For probability forecasts the binary Brier score is $\sum_i(p_i-y_i)^2/n$ on $n>0$ cases.

## Work and cost {#policy}

A capacity of $k$ requires $TP+FP\le k$. Here a miss costs $c$ and a false alarm costs one, giving $c\,FN+FP$. If a simple random sample of $n$ out of $N$ automatic requests finds $m$ misses, estimate total misses as $Nm/n$ for $n>0$.
