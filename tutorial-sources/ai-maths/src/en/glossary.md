---
title: Glossary
lead: Read the terms used in the probability, training and inference examples.
---

## Distributions and evaluation {#distributions}

| Term | Meaning |
|---|---|
| Token | One item from a model's vocabulary. |
| Joint probability | Probability that events occur together. |
| Marginal probability | Probability for an event obtained by summing or integrating over other possible outcomes. |
| Prior and posterior | Distributions for an unknown quantity before and after conditioning on observations. |
| Likelihood | Probability or density of fixed observations viewed as a function of candidate parameters. |
| Held-out data | Observations reserved for an evaluation. |
| Standard error | Standard deviation of a sampling distribution, often estimated from observed data. |

## Loss and generation {#generation}

| Term | Meaning |
|---|---|
| Nat | Unit of information when the logarithm is natural. |
| Entropy | Expected surprise under a distribution. |
| Cross-entropy | Expected log loss under one distribution from predicting with another. |
| Logit | A score converted to a probability by normalising exponentials. |
| Teacher forcing | Use observed preceding tokens as the model's input when scoring next tokens. |
| Perplexity | Exponential of the mean natural-log loss per scored token. |
| Temperature | Positive scaling parameter dividing the logits before normalisation for sampling. |

## Optimisation and precision {#precision}

| Term | Meaning |
|---|---|
| Hessian | Matrix of second partial derivatives. |
| Mini-batch | A subset or sample of training observations used for one update. |
| Moving average | A summary of recent values with exponentially decreasing weights in Adam. |
| Mixed precision | Using different floating-point formats within one calculation. |
| Quantisation | Mapping continuous or high-precision values to a finite set of codes. |
| Clipping | Replacing an out-of-range value by the nearest allowed endpoint. |

## Generative and representation learning {#generative}

| Term | Meaning |
|---|---|
| Latent variable | An unobserved value that a model uses to explain an observation. |
| Evidence lower bound | A lower bound on a log-likelihood; its gap is the KL divergence to the posterior. |
| Reparameterisation trick | Writing a sample as a differentiable function of the parameters and of noise that does not depend on them. |
| Diffusion model | A generator trained to undo many small steps of added Gaussian noise. |
| Score | The gradient of a log-density, $\nabla_x\ln p(x)$, which points locally towards higher density where nonzero. |
| Contrastive learning | Learning a representation by telling matching pairs from non-matching ones. |
| Mutual information | The KL divergence from a joint distribution to the product of its marginals. |

## Learning from feedback {#feedback}

| Term | Meaning |
|---|---|
| Policy | A distribution over answers or actions that a model samples from. |
| Log-derivative trick | For $\pi>0$, the identity $\nabla\pi=\pi\,\nabla\ln\pi$, which turns the gradient of an expectation into an expectation. |
| Baseline | A reference value subtracted from the reward. An answer-independent baseline preserves the expected policy gradient. |
| Advantage | In the single-answer example, the reward minus the baseline. The group-relative version also divides by the group standard deviation when it is positive. |
| Importance ratio | $\pi_\theta/\pi_{\rm old}$, which reweights answers sampled from an older policy. |
| Reference policy | The policy that a KL penalty keeps the trained policy close to. |
| Bradley–Terry model | A model of pairwise preferences as a logistic function of a reward difference. |
| Direct preference optimisation | Fitting the Bradley–Terry model with rewards written through the policy itself. |

## Structure inside networks {#structure}

| Term | Meaning |
|---|---|
| Rotary position embedding | Rotating coordinate pairs of queries and keys by angles proportional to their positions. |
| Toeplitz matrix | A matrix that is constant along each diagonal. |
| Transposed convolution | Multiplication by the transpose of a convolution's matrix, which scatters values back. |
| Circular convolution | A convolution in which indices wrap round modulo the length. |
| Spectral radius | The largest absolute value of a matrix's eigenvalues. |
| Over-smoothing | Repeated propagation can erase information specific to each node. With the symmetric normalisation in Module 17, the limiting features in a component are proportional to the square roots of the degrees including self-loops. |

## Measuring and costing models {#costing}

| Term | Meaning |
|---|---|
| Discordant case | A test case on which exactly one of two models is right. |
| Paired bootstrap | Resampling whole test cases while keeping both models' results for each case together. |
| Subnormal number | A nonzero floating-point number whose magnitude is below the smallest positive normal, with reduced relative precision. |
| Loss scaling | Multiplying the loss by a factor to reduce underflow in small gradients. |
| Master weights | A high-precision copy of the weights to which the updates are applied. |
| FLOP | One floating-point operation, such as an addition or a multiplication. |
| Arithmetic intensity | FLOPs per byte moved between memory and the compute units. |
| Ridge point | The intensity at which a device's bandwidth limit meets its compute limit. |
| KV cache | The stored keys and values of earlier tokens, reused at each decoding step. |
