---
title: Natural language processing reference sheet
lead: Keep the input string, its coordinate system and the unit of evaluation beside each result. These formulas use the garden desk conventions.
---

## Raw offsets and segmentation {#span}

A nonempty span in `text` has $0\le i<j\le n$ with $n$ code points. The raw mention is `text[i:j]`. For UTF-8 bytes take the boundaries $b(i),b(j)$ with $b(i)$ given by `len(text[:i].encode("utf-8"))`. Measure both prefixes on the same raw string. The [café example](module_01_EN.html#compare) changes length during normalisation.

For each token edge $i\to j$ with $i<j$ and cost $c(i,j)$, minimise $D[i]+c(i,j)$ over the edges ending at $j$. Set $D[0]=0$, use infinite cost for unreachable endpoints and remember a minimising predecessor for each reachable endpoint. For `茶园门口在哪` the [prefix costs](module_02_EN.html#prefix) are $0,4,2,1,3,7,4$.

## Intent classification {#class}

Let $M_c$ count messages of class $c$ among $M$ examples. Let $n_{ct}$ count occurrences of cue $t$ in that class and $N_c=\sum_t n_{ct}$. For a fixed vocabulary with $V$ entries use the prior $\pi_c=M_c/M$ and smoothed estimate $\theta_{ct}=(n_{ct}+1)/(N_c+V)$.

With positive priors and input counts $x_t$, compare $\ln\pi_c+\sum_t x_t\ln\theta_{ct}$. Ignore cues outside the vocabulary here. The [garden data](module_03_EN.html#features) give equal priors and denominators. On the raw scale, the model posterior is the class score divided by the sum of all class scores. Do not divide log scores by their sum.

## Strict BIO for one entity type {#tags}

| Previous tag | Allowed next tags | Effect of an I |
| --- | --- | --- |
| Start or O | B, O | Illegal |
| B or I | B, I, O | Extend current mention |

For raw local scores $s_t(y)$, subtract $c$ from each start score to get adjusted scores $e_t(y)$. The [Viterbi decoder](module_05_EN.html#state) updates $V_t(y)=e_t(y)+\max_{z\in A(y)}V_{t-1}(z)$ over legal predecessors $A(y)$. An unreachable state has score $-\infty$. Start with only a virtual outside state at zero. Reconstruct a path from a maximal final state.

## Names and whole suggestions {#audit}

For mention sets $P,G$ with $h$ exact matches, precision is $h/\lvert P\rvert$, recall is $h/\lvert G\rvert$ and F1 is $2h/(\lvert P\rvert+\lvert G\rvert)$. Only use a fraction when its denominator is positive. Include the message ID in every record. Pool counts before computing micro F1. Average defined group scores for macro F1 and report any excluded groups.

For $m$ messages, $k$ suggestions and $a$ correct suggestions, report coverage $k/m$, correctness among suggestions $a/k$ and the overall share helped $a/m$. The [trial](module_07_EN.html#decision) requires both offsets and the intent to match.
