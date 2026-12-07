# Maths for AI and LLMs, lessons 9–20: plan

Agreed 7 December 2026 and written as Modules 9–20, in English and Chinese, with the three demonstrations. The decisions taken are at the end.

## Why these lessons

The AI series (From Machine Learning to Large Language Models) assumes calculus, linear algebra and
basic probability. The four maths series on the site already teach that, and most of the ten topics
agreed for a maths-for-AI series in `tutorial-sources/maths/SCOPE.md` (October 2026):

| SCOPE topic | Where it is taught now |
|---|---|
| 1–2 Linear algebra, eigenvalues, SVD | Linear Algebra 1–12; Mathematical Foundations 9–14 |
| 3 Calculus, matrix calculus, autodiff | Calculus 4–8, 15, 17–18; Foundations 16, 18 |
| 4 Probability | Foundations 21–24; Maths for AI 1 |
| 5 Statistics and inference | Foundations 25–26; Maths for AI 2 |
| 6 Information theory | Foundations 27; Maths for AI 3–4 |
| 7 Optimisation | Calculus 8, 18; Foundations 19–20, 28; Maths for AI 5–6 |
| 8 Numerical computing | Foundations 29; Maths for AI 7–8 |

What is left is the maths that the later AI modules lean on and that no maths series teaches. A
keyword search of the sources (December 2026) gives, for each topic, its mentions in the AI series and
in the four maths series together:

| Topic | AI series | Maths series |
|---|---|---|
| Policy gradients, PPO, GRPO | 71 (Module 9) | 0 |
| ELBO and variational inference | 59 (Module 5) | 5 |
| Contrastive learning, InfoNCE | 49 (Module 5) | 0 |
| Diffusion, scores | 35 (Module 5) | 0 |
| Rotary position embedding | 45 (Modules 6, 8, 10) | 0 |
| The 1/√d scale of attention | 36 (Modules 4, 6, 8) | 0 |
| Fourier transform | 19 (Modules 1, 5) | 1 |
| Vanishing and exploding gradients | 26 (Module 4) | 2 |
| Graph adjacency and Laplacian | 16 (Modules 3, 5) | 9 |
| Paired model comparison (McNemar, paired bootstrap) | 47 (Modules 1, 7, 9) | 0 |
| bf16, fp8, mixed precision | 220 (Modules 2, 6–10) | 0 |
| FLOPs, bytes, roofline | 258 (Modules 2, 3, 6–10) | 0 |

The AI modules derive these results where they use them, but at the pace of a 10–15 hour module about
something else. The new lessons teach each tool on its own, with small numbers worked by hand, so that
those derivations read easily. Each lesson names the AI sections that use it, and those sections link
back to it.

**Left out on purpose.** MDPs, value functions and Bellman equations: the AI series treats LLM
reinforcement learning at the level of whole sequences and never uses them (0 mentions). Brownian
motion, SDEs and Langevin dynamics: its diffusion is discrete-time (one mention of an SDE). KKT,
duality, kernels and learning theory: taught in Foundations 20 and 30, and barely used by the AI
series. These can be added later if the AI series grows into them.

## Where the lessons live

**Recommended:** lessons 9–20 of Maths for AI and LLMs (`tutorial-sources/ai-maths`), in its existing
format, as four new parts. The series is already the bridge between the general maths series and the
AI series, its short lesson format suits one tool per lesson, and its toolchain, bilingual pipeline and
Python download already exist.

**Alternative:** a separate series in the format SCOPE.md describes (10-hour modules with labs,
15–20 exercises and guided readings, built with the AI series toolchain). It would go deeper, but would
repeat much of what the AI modules already derive, and would take several times longer to write.

## Format

The same as lessons 1–8 (see `src/en/module_06.md`):

- Front matter: `title`, `part`, `minutes` (70–90), `needs`, `lead`, `goals` (three).
- Two or three sections. Worked examples in `::: example` blocks, every number confirmed by a `check`
  block. One `::: compute` Python example with its `output`, standard library only.
- Three exercises (★, ★★, ★★★) with worked solutions, and three self-check questions (`quiz` block).
- Entries in `formulas.md`, `glossary.md` and `mistakes.md`.
- New: a short last section, "In the AI series", linking the sections that use the lesson.
- Notation as in the AI series where they overlap: ᾱ_t and β_t for diffusion, β for the KL weight, ε
  for PPO's clip range, n_kv and d_head for the KV cache.
- English and Simplified Chinese.

## The lessons

### Part 5: Generative and representation learning (AI Module 5)

#### 9. The ELBO and the reparameterisation trick

80 minutes. Needs: Lessons 2 and 3; Gaussian distributions (Foundations 22).
Lead: Turn a log-likelihood you cannot compute into a bound you can maximise, and differentiate through
a random sample.

Goals:
- Derive the ELBO with Jensen's inequality, and from the identity log p(x) = ELBO + KL(q(z) ‖ p(z | x)).
- Compute the KL divergence between two Gaussians and the ELBO of a two-state latent model.
- Explain why writing z = μ + σε gives a gradient through a sample.

Sections and worked examples:
1. *A bound on the log of a sum.* Two latent states with p(z) = ½ each, p(x | z=0) = 0.2,
   p(x | z=1) = 0.6, so log p(x) = log 0.4 = −0.916. For q = (½, ½) the ELBO is −1.060; the gap 0.144
   equals the KL from q to the posterior (0.25, 0.75), and vanishes when q is the posterior.
2. *Gaussians.* KL(N(μ₁, σ₁²) ‖ N(μ₂, σ₂²)) = log(σ₂/σ₁) + (σ₁² + (μ₁ − μ₂)²)/(2σ₂²) − ½. For
   N(1, 0.5²) against N(0, 1): 0.818 nats.
3. *A gradient through the sample.* For z ~ N(μ, σ²), E[z²] = μ² + σ², so ∂/∂μ = 2μ. The sample itself
   has no derivative; z = μ + σε with ε ~ N(0, 1) moves the randomness out of the parameters.

Python: estimate ∂E[z²]/∂μ by averaging 2(μ + σε) over 10,000 seeded draws and compare with 2μ.
Exercises: ★ the ELBO and the gap for q = (0.4, 0.6); ★★ KL(N(0, 2²) ‖ N(0, 1)); ★★★ show that the
ELBO is largest when q is the posterior.
In the AI series: Module 5, "Variational autoencoders: the ELBO and the reparameterisation trick", "The
evidence lower bound, two ways", "Getting a gradient through the sample".

#### 10. Noise, scores and diffusion

85 minutes. Needs: Lesson 9; the variance of a sum of independent variables (Foundations 23).
Lead: Add Gaussian noise one step at a time, then learn to take it away.

Goals:
- Derive q(x_t | x₀) = N(√ᾱ_t x₀, (1 − ᾱ_t) I) from the one-step noising rule.
- Recover x₀ from x_t and the noise, and explain why predicting the noise is enough to denoise.
- Compute the score of a Gaussian and relate the noise prediction to it: score = −ε/√(1 − ᾱ_t).

Sections and worked examples:
1. *Adding noise step by step.* x_t = √(1 − β_t) x_{t−1} + √β_t ε keeps unit variance; with β = 0.1
   then 0.2, ᾱ₂ = 0.72, and x₀ = 2 gives x₂ with mean 1.697 and variance 0.28. The steps form a Markov
   chain.
2. *Undoing a step.* The Gaussian posterior q(x_{t−1} | x_t, x₀) (the AI series' Equation 5.5) in
   numbers; x₀ = (x_t − √(1 − ᾱ_t) ε)/√ᾱ_t; the loss ‖ε − ε_θ‖².
3. *The same loss as score estimation.* The score of N(μ, σ²) is −(x − μ)/σ²; for q(x_t | x₀) it is
   −ε/√(1 − ᾱ_t), so a noise predictor is a scaled score estimate.

Python: simulate the two-step chain 10,000 times and compare the sample mean and variance with the
closed form.
Exercises: ★ ᾱ₃ for β = (0.1, 0.2, 0.3); ★★ recover x₀ from given x_t and ε; ★★★ the posterior mean
and variance for given numbers, checked against the formula.
In the AI series: Module 5, "Diffusion I: the forward process and the training objective", "From the
ELBO to predicting the noise", "The same loss, seen as score estimation", "Diffusion II: sampling,
guidance, latent diffusion and cost".

#### 11. Contrastive learning and InfoNCE

70 minutes. Needs: Lessons 3 and 4; cosine similarity (Linear Algebra 1).
Lead: Learn a representation by picking each example's partner out of a batch.

Goals:
- Write InfoNCE as cross-entropy over N candidates and compute it for a small batch.
- Explain what the temperature and normalising to cosine similarity do to the loss.
- State the bound I(X; Y) ≥ log N − L and why it can never exceed log N.

Sections and worked examples:
1. *Find the partner.* Three pairs, a 3 × 3 matrix of similarities divided by τ, and a softmax
   cross-entropy along each row. With positives scoring 1, negatives 0 and τ = 1, each row's loss is
   −log(e/(e + 2)) = 0.551.
2. *Temperature and the bound.* Smaller τ sharpens the softmax; with N = 3 candidates the bound is at
   most log 3 = 1.099 nats, which is why larger batches (more negatives) help.

Python: InfoNCE for a 3 × 3 similarity matrix at τ = 1 and τ = 0.1.
Exercises: ★ the loss at τ = 0.5; ★★ the symmetric (two-direction) loss; ★★★ the bound for N = 256
and a given loss.
In the AI series: Module 5, "Contrastive and self-supervised learning", "InfoNCE is a classification
loss", Lab 5 (contrastive pretraining).

### Part 6: Learning from feedback (AI Module 9)

#### 12. The gradient of a sampling policy

80 minutes. Needs: Lessons 1, 4, 5 and 6.
Lead: Differentiate an expected reward when the model chooses what to sample.

Goals:
- Derive ∇ E_{y∼π_θ}[r(y)] = E[r(y) ∇ log π_θ(y)] and compute it exactly for a three-answer softmax
  policy.
- Show that subtracting a baseline keeps the estimate unbiased, and compute how much it cuts the
  variance in an example.
- Compute group-relative advantages for a group of sampled answers, and say what a group with equal
  rewards teaches.

Sections and worked examples:
1. *Differentiate an expectation you sample.* For a softmax over three answers, ∇ log π(a) = e_a − π;
   the exact gradient Σ π(a) r(a)(e_a − π) against single-sample REINFORCE estimates.
2. *Baselines and advantages.* E[∇ log π] = 0, so any baseline that does not depend on the sampled
   answer leaves the mean unchanged; the variance with b = 0 against b = E[r]. Group advantages
   (r_i − mean)/std for rewards (1, 0, 0, 1); for (1, 1, 1, 1) they are all zero. A sequence's
   log-probability is a sum over its tokens, so one advantage weights every token's gradient.

Python: exact gradient against the mean of 10,000 REINFORCE estimates, with and without a baseline.
Exercises: ★ ∇ log π for one answer; ★★ the variance with and without a baseline; ★★★ group advantages
and what normalising by the standard deviation changes.
In the AI series: Module 9, "The gradient of a sampling policy", "A group baseline and its limits",
"Which groups teach, and what normalisation changes".

#### 13. Importance ratios: PPO's clipped update and estimating KL

80 minutes. Needs: Lessons 3 and 12.
Lead: Reuse samples from an older policy, and measure how far the new one has moved.

Goals:
- Reweight samples from π_old with ρ = π_θ/π_old, and compute PPO's clipped objective
  min(ρA, clip(ρ, 1 − ε, 1 + ε)A) in each of its four cases.
- Estimate KL(π_θ ‖ π_ref) from samples with k1 = −log r and k3 = (r − 1) − log r, where
  r = π_ref/π_θ, and explain why k3 is never negative.
- Say which quantities are fixed numbers from the rollout and which carry gradients.

Sections and worked examples:
1. *Reuse samples.* With ε = 0.2: ρ = 1.5 and A = +1 gives 1.2; ρ = 0.5 and A = −1 gives −0.8. The
   clip removes the incentive to move further, never the penalty.
2. *Estimate KL from samples.* π_θ = (0.5, 0.3, 0.2), π_ref = (0.4, 0.4, 0.2): KL = 0.0253; k1 takes
   the values 0.223, −0.288 and 0, k3 the values 0.023, 0.046 and 0, and both average 0.0253.

Python: the clipped objective over a grid of ratios, and the mean and variance of k1 and k3.
Exercises: ★ clipped values for four (ρ, A) pairs; ★★ k1 and k3 for one sample; ★★★ show E[k3] = KL.
In the AI series: Module 9, "PPO's clipped update", "Four models and a generation loop", "Estimate
reference KL carefully".

#### 14. Preferences and the KL-regularised optimum

80 minutes. Needs: Lessons 3 and 13; the logistic function.
Lead: Turn pairwise preferences into a reward, then solve for the best policy near a reference.

Goals:
- Fit the Bradley–Terry model P(a ≻ b) = σ(r_a − r_b) to preference counts.
- Solve max_π E_π[r] − β KL(π ‖ π_ref) over a finite set of answers: π*(y) ∝ π_ref(y) e^{r(y)/β}.
- Substitute the optimum into Bradley–Terry and obtain the DPO loss for one pair.

Sections and worked examples:
1. *From choices to a reward.* r_a − r_b = 1 means a is preferred 73.1% of the time; only differences
   of rewards are identified.
2. *The best policy near a reference.* π_ref = (0.5, 0.3, 0.2), r = (1, 0, 0), β = 1 gives
   π* = (0.731, 0.161, 0.108); larger β stays closer to π_ref.
3. *DPO.* r(y) = β log(π*(y)/π_ref(y)) + β log Z, the normaliser cancels in a difference, and the loss
   is −log σ(β[log-ratio of the chosen − log-ratio of the rejected]).

Python: π* for several β, and the DPO loss and its gradient sign for one pair.
Exercises: ★ a preference probability; ★★ π* for β = 0.5; ★★★ which log-probability the DPO gradient
raises, and why the rejected answer can fall in absolute terms.
In the AI series: Module 9, "From noisy choices to a scalar reward", "Solve the regularised objective",
"Substitute the optimum into preference probabilities", "Beta, data and stopping".

### Part 7: Structure inside networks (AI Modules 3–6 and 8)

#### 15. The geometry of attention: √d scaling and rotary positions

85 minutes. Needs: Lesson 4; dot products (Linear Algebra 1); Euler's formula (Calculus 15).
Lead: See why attention divides by √d, and how rotating vectors encodes how far apart two tokens are.

Goals:
- Show that the dot product of two random d-dimensional vectors with independent unit-variance entries
  has variance d, and why dividing by √d keeps the softmax away from saturation.
- Write a rotation of a coordinate pair as multiplication by e^{iθ}, and show that rotating queries and
  keys by their positions makes their dot product depend only on the offset.
- Compute the RoPE frequencies θ_i = b^{−2i/d} and their wavelengths, and say what context extension
  changes.

Sections and worked examples:
1. *How large is a dot product?* For d = 64 the standard deviation is 8; logits 8 apart give
   probabilities 0.9997 and 0.0003, logits 1 apart give 0.73 and 0.27. The same argument sets the
   fan-in scale of initialisation.
2. *Rotations encode offsets.* ⟨R_m q, R_n k⟩ = ⟨q, R_{n−m} k⟩, checked with numbers. For d = 8 and
   b = 10,000 the frequencies are 1, 0.1, 0.01 and 0.001, with wavelengths 6.3, 63, 628 and 6,283
   tokens.

Python: check numerically that the rotated dot product depends only on the offset; print the
wavelengths for a model's d and base.
Exercises: ★ the scale for d = 128; ★★ verify offset invariance for two positions; ★★★ which pairs of
coordinates complete a full turn within 4,096 tokens, and what interpolating the positions does.
In the AI series: Module 6, "Scaled dot-product attention", "Why the scores are scaled", "Rotary
position embedding", "What the frequencies do", "Extending a trained context", Lab 2 (RoPE); Module 8,
"QK-norm and attention-logit growth".

#### 16. Convolution as a matrix, and its Fourier view

80 minutes. Needs: matrices and transposes (Linear Algebra 3); complex numbers (Calculus 15).
Lead: Write a convolution as a matrix to see its weight sharing and its backward pass, then see it
become multiplication in the Fourier domain.

Goals:
- Write a 1-D cross-correlation with a small kernel as a banded matrix, and count its parameters
  against a dense layer.
- Show that the backward pass multiplies by the transpose, which is the transposed convolution used
  for upsampling.
- Compute a 4-point discrete Fourier transform, verify the convolution theorem for circular
  convolution, and say what keeping only the low frequencies does.

Sections and worked examples:
1. *A sliding dot product is a matrix.* The kernel (1, 0, −1) on a length-5 input is a 3 × 5 matrix
   with three parameters; its transpose scatters an output gradient back to the input.
2. *Frequencies turn convolution into multiplication.* The 4-point DFT, a circular convolution
   checked both ways, and a layer that keeps two frequencies and weights them: the Fourier neural
   operator's layer.

Python: the matrix against a direct loop; the convolution theorem with a hand-written DFT (cmath).
Exercises: ★ the matrix of a given kernel and stride; ★★ apply the transpose to an output gradient;
★★★ count the multiplications of direct and FFT-based convolution for N = 1,024.
In the AI series: Module 3, "Cross-correlation or convolution", "The backward pass, and the transposed
convolution", "Upsampling and the transposed convolution"; Module 5, "The Fourier neural operator".

#### 17. Powers of a matrix: gradients through time and message passing

80 minutes. Needs: eigenvalues and singular values (Linear Algebra 9–11); Lesson 5.
Lead: Multiply by the same matrix many times, through time in a recurrent network and across the edges
of a graph.

Goals:
- Bound a product of Jacobians by the product of their largest singular values, and explain
  vanishing and exploding gradients.
- Predict the long-run size of h_{t+1} = W h_t from W's eigenvalues, and clip a gradient by its norm.
- Build the normalised adjacency D^{−1/2}(A + I)D^{−1/2} of a small graph, apply one propagation step,
  and show that repeating it smooths the features.

Sections and worked examples:
1. *Growth and decay.* 0.9⁵⁰ = 0.005 and 1.1⁵⁰ = 117; clipping (3, 4) to norm 1 gives (0.6, 0.8).
2. *Averaging over neighbours.* A three-node path graph: A, A + I, the degrees, the normalised matrix,
   one step on features, and many steps converging to a degree-weighted constant.

Python: iterate a 2 × 2 recurrence and print the norms; power the normalised adjacency.
Exercises: ★ 0.95¹⁰⁰ and 1.05¹⁰⁰; ★★ clip a gradient; ★★★ one propagation step on a star graph, and two
graphs that message passing cannot tell apart.
In the AI series: Module 4, "Vanishing and exploding gradients", "A bound from the singular values",
"Cliffs, and clipping"; Module 5, "Graph neural networks I: message passing and the GCN", "From
message passing to the GCN", "What message passing cannot tell apart".

### Part 8: Measuring and costing models (AI Modules 1–3 and 6–10)

#### 18. Comparing two models on one test set

75 minutes. Needs: Lesson 2; the binomial distribution (Foundations 22); confidence intervals
(Foundations 26).
Lead: Decide whether one model really beats another on the same examples.

Goals:
- Compute the standard error of an accuracy and the test-set size a given difference needs.
- Compare two models on the same examples with McNemar's exact test on the discordant pairs.
- Use a paired bootstrap for other metrics, and adjust for several comparisons (Bonferroni, Holm).

Sections and worked examples:
1. *How noisy is one score?* √(0.8 × 0.2/1,319) = 0.0110, the AI series' GSM8K example.
2. *Paired evidence.* Only the examples the models disagree on matter: with 15 and 5 discordant pairs,
   the exact two-sided p-value is 2 × P(X ≤ 5 | n = 20, ½) = 0.041.

Python: McNemar's exact p-value with `math.comb`; a seeded paired bootstrap of an accuracy difference.
Exercises: ★ the standard error at 70% on 14,042 examples (0.0039, as in the AI series); ★★ McNemar for
8 and 2 discordant pairs; ★★★ Holm's procedure on three p-values.
In the AI series: Module 1, "McNemar's test" and Lab 4 (intervals and McNemar's exact test); Module 7,
"Baselines and uncertainty"; Module 9, "Paired evidence on small suites".

#### 19. Number formats and mixed precision

75 minutes. Needs: Lesson 7.
Lead: Read range and precision from a format's bits, and see why training mixes them.

Goals:
- Read the largest value, the smallest normal value and the machine epsilon of fp32, fp16, bf16 and
  fp8 (E4M3, E5M2) from their exponent and mantissa bits.
- Explain why fp16 training needs loss scaling and bf16 usually does not.
- Explain why small updates vanish when added to large low-precision weights, and how fp32 master
  weights and accumulation avoid it.

Sections and worked examples:
1. *Bits for range, bits for precision.* fp16: largest 65,504, epsilon 2⁻¹⁰; bf16: largest about
   3.4 × 10³⁸, epsilon 2⁻⁷; E4M3: largest 448; E5M2: largest 57,344.
2. *Mixed precision as it is run.* A gradient that underflows in fp16 and survives after scaling the
   loss; 1.0 + 0.001 rounds back to 1.0 in bf16, whose spacing at 1 is 2⁻⁷.

Python: round fp32 values to bf16 with `struct` and show the lost update.
Exercises: ★ range and epsilon of a format from its bits; ★★ the smallest loss scale that keeps a
gradient of 10⁻⁸ representable in fp16; ★★★ how many bf16 additions of 0.001 change a weight of 1.0.
In the AI series: Module 2, "Mixed precision, and variances"; Module 8, "Mixed precision as it is run".

#### 20. Counting FLOPs, bytes and time

80 minutes. Needs: matrix multiplication (Linear Algebra 3); Lesson 19.
Lead: Estimate the compute, memory and time of training and serving before running anything.

Goals:
- Count the FLOPs of a matrix product (2mnk) and of training a transformer (about 6N per token for N
  parameters).
- Count the bytes of weights, gradients, optimiser state and the KV cache, and compute arithmetic
  intensity.
- Use the roofline model to decide whether a step is compute-bound or bandwidth-bound, and bound the
  decode speed by the memory bandwidth.

Sections and worked examples:
1. *Operations.* 6 × 1.35 × 10⁸ × 2 × 10¹² = 1.6 × 10²¹ FLOPs for the labs' 135M model on 2T tokens.
2. *Bytes and the roofline.* About 16 bytes per parameter for mixed-precision Adam; the KV cache
   2·L·n_kv·d_head·b·T·B (b bytes per value, T tokens, B sequences), 131,072 bytes per token for
   Llama-3.1-8B in bf16; the ridge point 989/3.35 = 295 FLOP/byte for an H100, as in the AI series'
   datasheet table.

Python: a calculator for the FLOPs, memory and roofline position of a configuration.
Exercises: ★ the FLOPs of a 512 × 1,024 by 1,024 × 256 product; ★★ the KV cache at 4,096 tokens; ★★★
whether a batch-1 decode step is compute-bound or bandwidth-bound on a given device.
In the AI series: Module 2, "Parameters, FLOPs and memory"; Module 3, "Counting parameters, MACs and
FLOPs"; Module 8, "Step 2: training compute and elapsed time"; Module 10, "The roofline model:
compute-bound and bandwidth-bound", "The KV cache in depth", "Hardware: the three numbers on a
datasheet".

## Series updates

- `course.json`: four new parts, "Generative and representation learning", "Learning from feedback",
  "Structure inside networks" and "Measuring and costing models".
- `src/en/index.md` and `src/zh/index.md`: the "Start here" text describes twenty modules in two halves.
- `formulas.md`, `glossary.md` and `mistakes.md` in both languages: the new formulas and terms, and
  mistakes such as reading the ELBO as the log-likelihood, a baseline that depends on the sampled
  answer, comparing two models with separate intervals instead of pairing, and adding a small update
  to a large bf16 weight.
- The series card on `docs/tutorials/index.md`, and the Python download.
- Optional demonstrations, if the toolchain's widget set allows: PPO's clipped objective (Lesson 13),
  RoPE rotations (Lesson 15) and the roofline (Lesson 20).

## Links back from the AI series

Each AI section listed under "In the AI series" gets a one-line maths refresher pointing to its lesson,
in English and Chinese. Then rebuild the AI site and regenerate its LaTeX edition.

## Checking and review

- Every number in a `check` block; `python3 -I ../linear-algebra/tools/check.py --course .` passes in
  both languages; the build succeeds.
- A fresh-eyes review of each part: the derivations, agreement with the AI series' notation and numbers,
  and the lesson format. Fixes applied before translation.
- The Chinese edition checked the same way.

## Order of work

Part 6 first (the largest gap, used throughout Module 9), then Parts 5, 7 and 8. Each part can be
reviewed and published on its own.

## Decisions (7 December 2026)

1. Lessons 9–20 of Maths for AI and LLMs, as recommended, rather than a separate series in the SCOPE.md format.
2. Chinese alongside each part, as for lessons 1–8.
3. The three demonstrations: PPO's clipped objective (`ppo-clip`), RoPE's rotating pairs (`rope`) and the roofline (`roofline`), added to the shared widget script `tutorial-sources/math/assets/widgets.js`.
4. Nothing added or dropped for now; MDPs, Bellman equations and continuous-time diffusion stay out.

SCOPE.md now points here.
