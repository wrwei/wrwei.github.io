---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## What a foundation model is {#part1}

| Quantity | Formula | Conditions |
|---|---|---|
| Chain rule | $p(x_1,\dots,x_T)=\prod_tp(x_t\mid x_{<t})$ | Any sequence model. |
| Cross-entropy | $\mathcal L=-\frac1T\sum_t\log_2p(x_t\mid x_{<t})$ | A held-out text of $T$ tokens; in bits, or in nats with $\ln$; 1 bit $=\ln2\approx0.693$ nats. |
| Perplexity | $2^{\mathcal L}$, or $e^{\mathcal L}$ in nats | Per token. |
| Bits per byte | $\dfrac{-\log_2p(\text{text})}{\text{bytes}}=\text{bits per token}\times\text{tokens per byte}$ | Compares models with different tokenizers. |
| n-gram estimate | $p(w\mid c)=\#(c,w)/\#(c)$ | Context $c$ of $n-1$ tokens; zero for pairs unseen in training. |
| Add-$k$ smoothing | $p_k(w\mid c)=\dfrac{\#(c,w)+k}{\#(c)+kV}$ | $V$ words in the vocabulary; $k=1$ is add-one. |
| Cross-entropy and KL | $H(p,q)=H(p)+\mathrm{KL}(p\,\|\,q)\ge H(p)$ | Equality only when $q=p$. |
| Entropy per token | $H(\text{sentence})/\mathbb E[\text{length}]$ | Independent sentences, each ending in an end token. |
| Cosine similarity | $\dfrac{u\cdot v}{\|u\|\,\|v\|}$ | 1 for vectors pointing the same way. |
| Embedding parameters | $Vd$, or $2Vd$ with an untied output layer | Vocabulary $V$, width $d$. |
| Unigram segmentation | $\mathrm{best}(i)=\max_{j<i}\mathrm{best}(j)\,p(x_{j:i})$ | $\mathrm{best}(0)=1$; the Viterbi algorithm over positions in the word. |
