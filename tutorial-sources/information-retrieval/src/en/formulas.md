---
title: Formula sheet
lead: Record the conventions alongside a score. Start ranks at one and word positions at zero.
---

## Counts and directions {#counts}

For a term with count $f$ in one document and document frequency $n$ among $N$ documents, use $f\ln(N/n)$ for each TF–IDF coordinate, with $n>0$. Ignore unknown terms. For nonzero vectors use $\cos(q,d)=\sum_i q_i d_i/(\sqrt{\sum_i q_i^2}\sqrt{\sum_i d_i^2})$.

## Sum over different kinds of evidence {#ranking}

For [BM25](module_04_EN.html#scores) use $K=k_1(1-b+bL/\bar L)$ for length $L$ with positive mean $\bar L$. Each distinct matched query term adds $\ln(1+(N-n+0.5)/(n+0.5))\,(k_1+1)f/(f+K)$. Here $k_1=1.2$ and $b=0.75$ for the archive.

For [rank fusion](module_05_EN.html#fusion) sum $1/(k+r)$ across retained lists containing the item at rank $r$. Here $k=2$ and each branch contributes at most three results.

## Evaluate a deduplicated list {#evaluate}

With $H_j$ hits in the first $j$ positions and $R>0$ relevant items, use $P@j=H_j/j$ and $\mathrm{Recall}@j=H_j/R$ for $j>0$. Average precision sums $P@j$ over relevant ranks and divides by $R$. Reciprocal rank uses only the first relevant rank $r$, giving $1/r$, or zero if none is found within the cutoff.

For grade $g_r$ at rank $r$, sum $(2^{g_r}-1)/\log_2(r+1)$ through the cutoff. Divide by the same sum for the ideal order if positive. See the [worked comparison](module_06_EN.html#gain).
