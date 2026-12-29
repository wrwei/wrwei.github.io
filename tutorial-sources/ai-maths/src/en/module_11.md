---
title: Contrastive learning and InfoNCE
part: 5
minutes: 70
needs: Modules 3, 4 and 7, and cosine similarity
lead: Learn a representation by picking each example's partner out of a batch.
goals:
  - Write InfoNCE as cross-entropy over $N$ candidates and compute it for a small batch
  - Explain what the temperature and normalising to cosine similarity do to the loss
  - State the bound $I(X;Y)\ge\ln N-\mathcal L$ and explain why it can never exceed $\ln N$
---

## Find the partner {#infonce}

Here we learn without class labels, using pairs such as two augmented copies of one image, an image and its caption, or two windows of one signal. Encoders map each side to a vector, and the loss asks each example to recognise its partner among the other examples in the batch. With $N$ pairs $(u_i,v_i)$, each vector normalised to unit length, the similarity of $u_i$ and $v_j$ is the cosine $s_{ij}=u_i\cdot v_j$. At temperature $\tau>0$, the loss for row $i$ is a softmax cross-entropy whose correct class is $j=i$:
$$
\mathcal L_i=-\ln\frac{e^{s_{ii}/\tau}}{\sum_{j=1}^{N}e^{s_{ij}/\tau}}.
$$
**InfoNCE** averages $\mathcal L_i$ over the rows. It has the same form as the next-token loss of [Module 4](module_04_EN.html#loss) with the batch as the vocabulary. The pair $(u_i,v_i)$ is row $i$'s **positive**, and the other $N-1$ examples are its **negatives**. Models that match images with captions also average the loss over the columns, so that each caption must find its image as well.

::: example A batch of three
If each positive pair has similarity 1, every other pair 0, and $\tau=1$, each row's loss is $-\ln\big(e/(e+2)\big)\approx0.551$ nats.
```check
rounds(-log(E/(E + 2)), "0.551")
```
:::

## Temperature and the bound {#bound}

Unit vectors keep every similarity in $[-1,1]$, so the temperature $\tau$ sets how far apart the logits $s_{ij}/\tau$ can be. With $\tau=0.1$ the batch above has logits 10 and 0, and each row's loss falls to $\ln\big(1+2e^{-10}\big)\approx9.08\times10^{-5}$. Write $p_{ij}$ for the row softmax probability. For a negative ($j\ne i$), differentiating the log denominator gives $\partial\mathcal L_i/\partial s_{ij}=p_{ij}/\tau$. Thus the negative weights within a row are proportional to $e^{s_{ij}/\tau}$. A lower temperature favours the highest-scoring negatives when the scores differ. If the positive wins by a fixed gap, all the negative gradients tend to zero as $\tau\to0$.

The expected loss also bounds how much information the two views share. Write $X$ and $Y$ for the two sides of a pair. Their **mutual information** $I(X;Y)$ is the KL divergence from their joint distribution to the product of their marginals, so it is zero exactly when the views are independent. Fix a scoring rule that takes just one $X$ and one $Y$ as input. For the expected loss $\mathcal L$ over batches of $N$ pairs drawn independently from the joint distribution,
$$
I(X;Y)\ \ge\ \ln N-\mathcal L.
$$
Here is a proof for finite alphabets. Hide the true partner at a uniformly random position $J$ among $N$ candidates. Given $J=j$, draw $(X,Y_j)$ from the joint law and all other candidates independently from the marginal of $Y$. Write $Z=(X,Y_1,\ldots,Y_N)$, $P_j$ for its law given $J=j$, $P$ for their average and $R$ for the law with all entries independent and the same marginals. In $D_{\rm KL}(P_j\|R)$ the independent candidates cancel. Splitting $\ln(P_j/R)=\ln(P_j/P)+\ln(P/R)$ on the support of $P_j$ gives
$$
I(X;Y)=\frac1N\sum_j D_{\rm KL}(P_j\|R)=I(J;Z)+D_{\rm KL}(P\|R)\ge\ln N-H(J\mid Z).
$$
Here $I(J;Z)=H(J)-H(J\mid Z)$ and $H(J)=\ln N$ because $J$ is uniform. The expected classification loss $\mathcal L$ is a cross-entropy for predicting $J$ given $Z$, so it is at least the conditional entropy $H(J\mid Z)$. Randomising the slot leaves the expected loss unchanged since each slot uses the same scoring rule. This proves the bound.

Because $\mathcal L\ge0$, the bound cannot exceed $\ln N$. A larger batch raises this ceiling. A single observed batch gives a sample loss, which can differ from its expectation.

::: example What the expected loss can certify
With $N=3$ the bound is at most $\ln3\approx1.099$ nats, and with $N=256$ at most $\ln256\approx5.545$ nats. An expected loss of $2.0$ with $N=256$ certifies $I(X;Y)\ge3.545$ nats.
```check
rounds(log(1 + 2*exp(-10)), "9.08e-5")
rounds(log(3), "1.099")
rounds(log(256), "5.545")
rounds(log(256) - 2, "3.545")
```
:::

::: compute InfoNCE for a similarity matrix
Compute the mean row loss for a $3\times3$ matrix of cosine similarities at two temperatures. The printed batch statistic $\ln N-\mathcal L_{\rm batch}$ estimates the right-hand side. One matrix alone cannot certify a population lower bound. The log-sum-exp is shifted by the largest logit, as in [Module 7](module_07_EN.html#stable).
```python
from math import exp, log

S = [[0.9, 0.1, -0.2],
     [0.0, 0.8, 0.3],
     [0.2, 0.4, 0.7]]

def info_nce(S, tau):
    losses = []
    for i, row in enumerate(S):
        logits = [s / tau for s in row]
        m = max(logits)
        log_sum = m + log(sum(exp(z - m) for z in logits))
        losses.append(log_sum - logits[i])
    return sum(losses) / len(losses)

for tau in (1.0, 0.1):
    print(f"tau={tau}: loss {info_nce(S, tau):.4f}, batch statistic {log(3) - info_nce(S, tau):.4f}")
```
```output
tau=1.0: loss 0.7173, batch statistic 0.3813
tau=0.1: loss 0.0208, batch statistic 1.0778
```
:::

## In the AI series {#ai}

[Module 5](../ai/module_05_EN.html#s11) of the AI series introduces contrastive and self-supervised learning, works InfoNCE with four candidates in "InfoNCE is a classification loss", and pretrains an encoder on unlabelled vibration signals in [Lab 5](../ai/module_05_EN.html#lab5), judged by a linear probe.

[Module 15 of the Foundation Models and Pre-training series](../llm/module_15_EN.html#modalities) trains a CLIP-style pair of encoders with this loss and watches retrieval improve.

## Exercises {#exercises}

:::: exercise Halving the temperature {#ex-11-1} ★
For the batch of three in Example 11.1, compute each row's loss at $\tau=0.5$.
::: solution
The logits are 2 and 0, so the loss is $-\ln\big(e^2/(e^2+2)\big)=\ln\big(1+2e^{-2}\big)\approx0.240$ nats.
```check
rounds(-log(exp(2)/(exp(2) + 2)), "0.240")
same(-log(exp(2)/(exp(2) + 2)), log(1 + 2*exp(-2)))
```
:::
::::

:::: exercise More negatives {#ex-11-2} ★★
Positives score 1 and negatives 0, with $\tau=1$. Compute the batch loss and the statistic $\ln N-\mathcal L_{\rm batch}$ for $N=3$ and for $N=101$.
::: solution
The loss is $\ln\big(1+(N-1)/e\big)$: about $0.551$ for $N=3$ and $3.632$ for $N=101$. The statistics are $1.0986-0.5514\approx0.547$ and $4.6151-3.6320\approx0.983$ nats. The loss grows with more negatives, and the increase in $\ln N$ is even larger.
```check
L3 = log(1 + 2/E)
L101 = log(1 + 100/E)
rounds(L3, "0.551")
rounds(L101, "3.632")
rounds(log(3) - L3, "0.547")
rounds(log(101) - L101, "0.983")
```
:::
::::

:::: exercise A margin {#ex-11-3} ★★★
Suppose that in a particular batch, every positive beats every negative in its row by at least a margin $\delta>0$. Show that each row's loss is at most $\ln\big(1+(N-1)e^{-\delta/\tau}\big)$, and evaluate it for $N=256$, $\delta=0.5$ and $\tau=0.1$.
::: solution
Divide the numerator and denominator by $e^{s_{ii}/\tau}$: $\mathcal L_i=\ln\big(1+\sum_{j\ne i}e^{(s_{ij}-s_{ii})/\tau}\big)$. Each of the $N-1$ exponents is at most $-\delta/\tau$, so the sum is at most $(N-1)e^{-\delta/\tau}$, and the logarithm is increasing. With the numbers given, $255e^{-5}\approx1.718$ and the bound is $B=\ln(1+255e^{-5})\approx1.000$ nat. If we separately establish $\mathcal L\le B$ for the expected loss, the information bound gives $I(X;Y)\ge\ln256-B\approx4.545$ nats.
```check
bound = log(1 + 255*exp(-5))
rounds(255*exp(-5), "1.718")
rounds(bound, "1.000")
rounds(log(256) - bound, "4.545")
```
:::
::::

## Check yourself {#quiz}

```quiz
? In InfoNCE, what plays the part of the wrong classes?
- [ ] Random noise vectors
- [x] The other examples in the batch
- [ ] The tokens of a vocabulary
> Each row is a classification over the batch, with its partner as the correct class.

? What happens to two logits with different fixed similarities when $\tau$ decreases?
- [x] They spread further apart, which sharpens the softmax
- [ ] They move closer together
- [ ] Nothing, because the vectors are normalised
> The logits are $s_{ij}/\tau$ with $s_{ij}\in[-1,1]$.

? With $N=64$ candidates, how much mutual information can the bound certify at most?
- [ ] $64$ nats
- [x] $\ln64\approx4.16$ nats
- [ ] Any amount, if the loss is small enough
> The loss is never negative, so $\ln N-\mathcal L\le\ln N$.
```
