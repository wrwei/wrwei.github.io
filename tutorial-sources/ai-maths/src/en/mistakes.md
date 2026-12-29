---
title: Common mistakes
lead: Diagnose errors in probability, evaluation, optimisation and finite arithmetic.
---

## Probability and evaluation {#probability}

- **Reversing the condition without recomputing the denominator.** In [Module 1](module_01_EN.html#bayes), $P(A\mid S)=3/5$ while $P(S\mid A)=1/2$. Compute the marginal of the observed event.
- **Omitting the stop token from an exact sequence probability.** If the prefix probability is $3/20$ and the conditional stop probability is $2/3$, the probability of that exact completed sequence is $1/10$.
- **Randomly splitting related paragraphs across training and test.** A document can supply similar material to both sets. Group by document before splitting. See [Module 2](module_02_EN.html#held-out).
- **Treating tokens in the same document as independent replicates.** Such a count can overstate how much evidence you have. Choose sampling units and weights that match the estimand.

## Information and decoding {#information}

- **Giving every vocabulary item the same weight in cross-entropy.** Cross-entropy weights negative log probabilities by the data distribution. An observed single target contributes its own negative log probability.
- **Averaging document perplexities to get corpus perplexity.** Add the losses on the log scale and divide by the number of scored tokens before exponentiating. See [Module 4](module_04_EN.html#loss).
- **Scoring the original model with probabilities renormalised after top-k truncation.** Report which distribution you score. The discarded tokens can have zero probability under the sampling rule.

## Updates and finite precision {#precision}

- **Using the smallest eigenvalue to choose a stable quadratic step.** The largest eigenvalue sets the upper limit on the step size. See [Module 5](module_05_EN.html#curvature).
- **Treating Adam's squared-gradient average as a variance.** It estimates a raw second moment. A variance also subtracts the square of the mean.
- **Exponentiating large logits and then taking a logarithm.** Use the shifted expression from [Module 7](module_07_EN.html#stable) and keep the result on the log scale when you need a loss.
- **Applying a half-step quantisation bound after clipping.** With scale $1/4$ and largest reconstruction $3/4$, a value of $1.20$ has error $0.45$, which exceeds half a step.

## Generative models and feedback {#models}

- **Reading the ELBO as the log-likelihood.** It is a lower bound, and the gap is the KL divergence from $q$ to the posterior. See [Module 9](module_09_EN.html#elbo).
- **Assuming that an answer-dependent baseline always preserves the expected gradient.** The proof that a baseline leaves the gradient unchanged needs $b$ fixed with respect to the sample. See [Module 12](module_12_EN.html#baseline).
- **Interpreting a negative sample estimate as a negative KL divergence.** Single values of $k_1$ can be negative; $k_3=u-\ln u-1$ cannot. See [Module 13](module_13_EN.html#kl).
- **Differentiating $k_3$ at fixed samples and expecting the gradient of $D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$.** Hold each answer fixed during differentiation, then average under $\pi_\theta$. The result is the gradient of $D_{\rm KL}(\pi_{\rm ref}\|\pi_\theta)$. See [Module 13](module_13_EN.html#kl).
- **Expecting DPO to raise the chosen answer's probability.** The loss constrains only the difference of the two log-ratios, so both probabilities can fall. See [Module 14](module_14_EN.html#dpo).

## Networks, evaluation and cost {#costing}

- **Widening attention heads and keeping unscaled scores.** Under the initialisation assumptions the standard deviation of $q\cdot k$ grows like $\sqrt{d_k}$ and can saturate the softmax. See [Module 15](module_15_EN.html#scale).
- **Using the DFT product for linear convolution without padding.** The inverse DFT of that product gives circular convolution. For lengths $N_x$ and $N_w$, zero-pad both to the same length of at least $N_x+N_w-1$. See [Module 16](module_16_EN.html#fourier).
- **Judging a single step by the eigenvalues.** A matrix with both eigenvalues $0.5$ can still more than double a vector's length in one step. The largest singular value bounds that growth. See [Module 17](module_17_EN.html#products).
- **Comparing two models on the same test set using separate accuracy intervals.** Pair them on the same cases and test the discordant ones. See [Module 18](module_18_EN.html#paired).
- **Adding small updates straight to bf16 weights.** Under round-to-nearest, an update between 0 and $2^{-8}$ leaves a weight of 1 unchanged. Apply updates to fp32 master weights. See [Module 19](module_19_EN.html#mixed).
- **Expecting batching to make every operation compute-bound.** When each sequence reads its own KV cache, attention can remain bandwidth-bound. See [Module 20](module_20_EN.html#roofline).
