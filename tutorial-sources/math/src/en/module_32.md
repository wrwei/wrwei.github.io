## Project contract and required artefacts {#contract}

Implement and defend a small binary classifier from a fixed generative model through an honest final evaluation. Use CPU NumPy; no GPU, paid API or downloaded dataset is needed. The sixteen-hour core has four four-hour stages. The reference scripts below run independently in the pinned NumPy environment, generate their own inputs, and expose actual results. Write your derivations and predict the faults before inspecting the reference solution.

Submit a data/split manifest, training-only transformation specification, mathematical appendix, runnable model, derivative-check evidence, validation selection table, four-fault diagnosis, frozen test report, three generated diagnostic plots, and one complete prediction/update trace. Separate the reference's results from a learner submission. If you change data, draw order, optimiser, penalty or budget, execute your variant and report its actual output rather than copying these numbers.

The fixed protocol evaluates mean log-loss as the selection metric and accuracy at threshold .5 as a predeclared decision metric. It also reports Brier score, confusion counts and five fixed probability calibration bins. The final model is selected across a predeclared grid on validation only; a PCA comparison and constant-probability baseline are frozen before final testing. The test scores are estimates for the stated sampling/mixture interpretation, not a guarantee of future deployment performance.

::: figure #fig-32-1
Data generation and stratified splitting precede all fitted transformations; validation controls the choices and final test remains frozen.
:::

## Stage 1 · define and inspect · 4 hours {#st1}

Generate 1,000 independent examples using NumPy default_rng with data seed 7. For exact reproducibility, draw one shape-(1000,5) standard-normal matrix in row-major order, with columns z1,z2,z3,e1,e2, then draw 1,000 uniform values for Bernoulli labels. The random generator is PCG64 in the pinned NumPy 1.26.4 environment. Recording the integer seed without the generator and draw order is insufficient to reproduce this dataset.

Let $\sigma(t)=1/(1+e^{-t})$. In this generation step, write $Z_i=(z_{1i},z_{2i},z_{3i},e_{1i},e_{2i})$ for the five independent normal draws for row $i$. Set the five features and the conditional label law as follows. Generate each label by comparing its uniform draw to the stated probability. The first and third features are nearly linearly dependent because they share $z_1$, but the third also contains independent noise. The fifth adds no information about the label. In fact the success probability is already a logistic function of the observed features, with raw slopes $(1.5,-0.02,0,0.5,0)$ and intercept zero.

$$X_i=(z_{1i},100z_{2i},z_{1i}+0.02e_{1i},z_{3i},e_{2i}),\qquad Y_i\mid Z_i\sim\operatorname{Bernoulli}\!\left(\sigma(1.5z_{1i}-2z_{2i}+0.5z_{3i})\right).$$

Use an independent split generator with seed 11 and exact sizes 600/200/200. Allocate positive labels proportionally with largest remainders: floor the three positive quotas, give leftover positive counts to the largest fractional parts with train/validation/test tie order, and fill remaining slots with negatives. Shuffle indices separately within each class, allocate them, then shuffle each resulting split. This preserves proportions as closely as integer counts allow without duplicating rows. The reference has 503 positives, allocated 302/101/100.

The split uses labels to fix class counts. Fit the scaler, PCA basis and each candidate's weights using the training rows. Use validation labels to select among candidates. Leave test features and labels out of every fitting and selection decision. A fixed-count test set estimates risk for a particular class mixture. Specify that mixture before interpreting uncertainty.

Fit feature means μ_j and population-convention standard deviations s_j with ddof=0 using training rows only. Transform every split by (x_j−μ_j)/s_j. Reject a zero training scale or specify a predeclared constant-feature policy; the generated reference has positive scales. Add an intercept column after scaling. Fit PCA only to the standardised training matrix, using its right singular vectors; validation selects retained component count. Do not whiten in this reference, and do not refit either scaler or PCA on test data.

### Dataset, split, and curvature reference {#lab1}

{{LAB:lab1}}

The centred raw training design has singular values ranging from about $0.350$ to $2439$. Standardisation reduces the maximum to $34.81$, while the small contrast between features 1 and 3 still produces a singular value near $0.362$. The numerical rank is five. The least variable principal component accounts for about $4.37\times10^{-5}$ of total variance. Full rank can coexist with serious ill-conditioning.

**Stage gate:** reproduce the data hash and split counts in the tested environment, prove the index sets are disjoint and complete, list transformation-fit rows, and explain each singular mode. The SHA256 hash is a reproducibility identifier for these generated bytes; it is separate from Module 31's educational modular checksum.

## Stage 2 · derive and implement · 4 hours {#st2}

### Mathematical appendix: likelihood, shapes, and gradient {#appendix}

Write $A=[\mathbf1,Z]$ for the design with $n$ rows and $q=d+1$ columns after training-only scaling. Parameters $\theta=(b,w)$ have $q$ entries. Logits $t=A\theta$, labels $y$ and probabilities $p=\sigma(t)$ each have $n$ entries. Under the original independent sampling model, the conditional Bernoulli likelihood is

$$
\prod_{i=1}^n p_i^{y_i}(1-p_i)^{1-y_i}.
$$

For one example the negative log is $\log(1+e^{t_i})-y_i t_i$, obtained by substituting the sigmoid. We use its empirical mean as the training loss. Conditioning on fixed class counts couples the labels, so this product need not be the joint likelihood conditional on the stratified design.

Penalise only the slopes. Multiplying the mean-loss objective below by $n$ multiplies the penalty by $n$ too. For finite logits evaluate the individual loss as $\max(t,0)-yt+\log(1+e^{-|t|})$ using `log1p`. Use the positive and negative branches of the sigmoid separately. A floating-point probability can round to zero or one even while the logit loss is accurate. Clipping the probability would change the objective.

$$F(\theta)=\frac1n\sum_i\left[\log(1+e^{t_i})-y_it_i\right]+\frac\lambda2\|w\|_2^2,\quad t=A\theta,\quad \nabla_\theta F=\frac{A^\top(p-y)}n+\lambda(0,w).$$

Differentiating $\log(1+e^t)$ gives $\sigma(t)$. The label term contributes $-y$, so the chain rule through $t=A\theta$ gives $A^\top(p-y)/n$. The penalty gradient is $(0,\lambda w)$. In NumPy, the product of a `(q,n)` matrix and an `(n,)` vector produces a `(q,)` vector. A label column of shape `(n,1)` would broadcast against `(n,)` into an unintended `(n,n)` array. Check shapes before subtraction.

Let $D$ be diagonal with entries $p_i(1-p_i)$. Each is in $(0,1/4]$ for finite real logits. For $\lambda\ge0$ the Hessian is positive semidefinite, with spectral norm at most $\|A\|_2^2/(4n)+\lambda$. For $\lambda>0$ and $n>0$ any nonzero slope perturbation has positive penalty curvature. A pure intercept perturbation has positive data curvature. Hence the Hessian is positive definite at each finite point. It has no uniform positive lower bound over all intercepts, since the probabilities can approach one together. With $\lambda=0$ separation can prevent a finite optimum even when the design has full rank.

$$\nabla^2 F=\frac{A^\top D A}{n}+\lambda\operatorname{diag}(0,1,\ldots,1),\qquad 0\preceq D\preceq\tfrac14 I.$$

For this fixture, the unpenalised raw Hessian upper bound is about 2478.62, versus .504813 after scaling. Rate .2 on raw coordinates lies far outside the conservative reciprocal-curvature scale; the actual training NLL rises from log2≈.693 to about 76.18 after one step and 104.50 after ten. The same stable arithmetic computes these bad updates accurately. The repair changes coordinates and chooses rates appropriate to the transformed objective, rather than masking the large losses with probability clipping.

### Proof and derivative obligations {#proofs}

Check the same smooth penalised objective using central differences on the first eight training rows. Set $\theta=$ `linspace(-.2,.3,6)` and $\lambda=0.03$. The intercept is unpenalised in both the scalar loss and its analytic derivative. A step sweep in the reference environment gives the following approximate Euclidean errors.

| Step $h$ | $10^{-2}$ | $10^{-4}$ | $10^{-5}$ | $10^{-6}$ | $10^{-8}$ |
|---|---:|---:|---:|---:|---:|
| Gradient error | $3.69\times10^{-6}$ | $3.69\times10^{-10}$ | $1.55\times10^{-11}$ | $8.87\times10^{-11}$ | $6.45\times10^{-9}$ |

The initial improvement is consistent with second-order truncation error. At very small $h$ cancellation becomes important. This checks one point. Explain why changing only the data-gradient divisor would cause a persistent mismatch.

Write the training SVD as $Z_{\rm train}=U\Sigma V^\top$. With $V_k$ of shape $d\times k$, each projected row has $k$ entries, and the classifier uses $k+1$ parameters. The variance share $\sigma_j^2/\sum_i\sigma_i^2$ cancels the common covariance denominator. PCA maximises retained input variance. Whether that variance predicts the label is a separate question.

::: figure #fig-32-2
Follow the n×d feature matrix into n×(d+1) design, n logits, and a (d+1)-entry gradient; PCA changes d to k.
:::

**Stage gate:** show a finite-logit loss calculation, gradient dimensions and numerical evidence. Use the curvature bound to identify the risk of a large raw step. Exceeding a sufficient step bound alone does not establish that the loss rises, so verify the increase from the training trace. Distinguish near dependence, exact rank deficiency and PCA truncation.

## Stage 3 · select and diagnose · 4 hours {#st3}

### Complete reference pipeline {#lab2}

Train each candidate for exactly 800 full-batch updates from zero. The full-feature grid uses rates .05,.2,1 and λ=0,.01,.1. The PCA comparison uses k=2,3,4,5, rate .2 and λ=.01. Fit the shared scaler and PCA basis once on training only; select across the thirteen fixed configurations by validation mean NLL, with first-grid-entry tie order. A constant model predicts the training positive fraction, about .503333. Freeze these rules, accuracy threshold .5 and five equal-width probability bins before any final test metric.

The primary model selected on validation uses all five standardised features without PCA with step $0.05$ and $\lambda=0$. A fixed update budget lets the step size affect how far training progresses. A winning step at 800 updates need not win at convergence. The best PCA candidate keeps all five components.

**Why do two rows of the validation table agree?** At $k=5$ the basis $V$ is orthogonal. Replace $Z$ by $ZV$ and slopes $w$ by $V^\top w$. Both logits and $\|w\|^2$ are preserved. The slope gradient is multiplied by $V^\top$, so from zero the two fits have identical predictions at every step in exact arithmetic if their rates and penalties match. Compare the two validation losses at rate $0.2$ and $\lambda=0.01$. This provides a check on the implementation. Keeping five components has achieved no dimensional reduction.

The script prints its frozen choices before evaluating test rows. It keeps those trained weights rather than silently refitting on train plus validation, which would produce a different final fitting procedure. If you want such a refit, define it before testing and explain how the scaler, PCA, update count and penalty are refit; do not quietly substitute it for this reference contract.

{{LAB:lab2}}

### Four mandatory fault diagnoses {#lab3}

The fault script isolates each failure and repair. It is separate from the final-model comparison, so deliberate corruptions do not become hidden candidate choices. Provide a prediction, measured failure and mathematical repair for all four:

| Fault | Required evidence | Repair and reason |
|---|---|---|
| Preprocessing leakage | A large held-out sentinel changes the all-data mean but leaves the training-only mean unchanged. | Fit transformations using training rows only; the future feature value must not influence past fitting. |
| Overflowing logits | Naive extreme-logit probability losses become infinite; stable finite-logit NLL is 1000. | Use branched sigmoid and logit loss, preserving the original objective. |
| Missing mean-gradient factor | Correct central difference agrees; unnormalised sum gradient has a persistent mismatch. | Divide by n for the mean objective and retain the same penalty convention. |
| Misleading prevalence metric | Always-zero accuracy changes .95→.05 while positive recall remains zero. | Declare prevalence, confusion counts, threshold/cost and probability evidence; accuracy alone omits the intended behaviour. |

{{LAB:lab3}}

The leakage sentinel is a dependence test, not a claim that leakage always improves an observed score. The overflow example does not imply the generated dataset itself contains logits of magnitude 1000; it tests a controlled numerical boundary. The prevalence example changes the label mixture, not the original final test dataset. State these distinctions so the fault demonstrations remain interpretable.

::: figure #fig-32-3
Mean reduction and unpenalised intercept define the objective; stable evaluation and the derivative check must implement those same conventions.
:::

**Stage gate:** submit the complete validation table and all four diagnosed faults. Freeze your final configuration in a written record before proceeding to test. Missing leakage or derivative diagnosis prevents passing regardless of total score.

## Stage 4 · evaluate and explain · 4 hours {#st4}

The executed primary test mean NLL is about .401414, accuracy .825 at .5, and Brier score .129401. The frozen constant baseline has NLL .693169 and accuracy .5. Confusion counts are TP=79,FP=14,FN=21,TN=86; they sum to 200 and imply 165 correct. The separately frozen PCA comparison has NLL about .406029. These are results of the declared reference experiment; test differences do not trigger reselection or justify claims about every random dataset.

Calibration compares average predicted probability with observed positive fraction in five predeclared bins. Include each count: a close pair of numbers in a small bin is weaker evidence than a large independent evaluation, and empty bins have no empirical fraction. The actual plot and output show 57,30,32,36,45 observations across bins. This finite diagnostic does not prove conditional calibration at every input or under changed prevalence. Predefining bins avoids using the held-out labels to design an attractive summary.

### Uncertainty, seed interpretation, and mathematical trace {#assessment}

The reference uses 1,000 stratified bootstrap replicates with PCG64 seed 32032. It samples test indices with replacement separately within the observed label classes, preserving their counts and pairing model/baseline losses on each sampled example. The percentile 95% intervals are approximate: NLL about [.339206,.467994], accuracy [.77,.875], and primary-minus-baseline mean NLL difference about [−.353963,−.225175]. The negative difference favours the primary model for this frozen comparison and conditional mixture estimate.

This procedure assumes the within-class evaluation examples represent independent conditional draws from their declared class populations and freezes the fitted models. The intervals are conditional on observed class counts, omit uncertainty in population prevalence and omit variation from refitting/scaling/selection. They are not exact finite-sample guarantees or unconditional IID-binomial intervals. If the goal is performance of the whole learning algorithm over new datasets, repeat the full independent generation/fitting procedure or use a justified procedure for that target. Multiple dependent splits or seeds are not independent test people.

Zero initialisation and full-batch updates make this reference deterministic for fixed data and arithmetic. Changing an optimiser seed has no effect because that algorithm uses none. Changing data seed changes observations; changing split seed changes allocation; introducing minibatches or random starts adds algorithmic variation. Record generator and draw order and distinguish these sources as in Modules 28–30. Small platform-specific numeric differences should be assessed with meaningful tolerances rather than impossible promises about all devices.

The complete trace uses first training row ID 623, whose standardised features are approximately (−.365375,.046370,−.372031,.046522,−.671813) and label zero. Initial θ=0 gives logit zero, probability .5 and loss log2. Its individual gradient contribution is .5 times the intercept-augmented row. The full mean gradient averages all 600 rows and is approximately (−.003333,−.172027,.230107,−.171787,−.083415,.006681). At selected rate .05 the first update is −.05 times this vector; the first row's updated probability is about .498428.

The final logit for row 623 is about $-0.570055$ and the predicted probability is $0.361224$. Its label is zero, so the loss is $-\log(1-0.361224)\approx0.448202$. The decision at threshold $0.5$ is correctly negative. Trace the raw input through the training scaler, dot product, sigmoid and loss. The script prints rounded arrays and more digits for selected scalars. Recompute from the original arrays when checking small residuals.

::: figure #fig-32-4
The report distinguishes optimisation, numerical evidence, sampling uncertainty and the target population.
:::

## Cost, risk, and report obligations {#complexity}

For n training rows and d features, each dense full-batch gradient costs O(nd), with O(nd) design storage and O(d) weights. Thirteen 800-step candidate fits are a declared comparison budget, while full-feature and PCA candidate widths differ. A thin SVD for n≥d costs order nd² and stores a d×d right-vector basis; projecting each split costs order ndk. Kernel-style n² storage is unnecessary for this linear model. Wall-time constants depend on numerical libraries and hardware, so the small reference is not a deployment benchmark.

The empirical objective uses fixed training labels, and the final metrics estimate risk under a declared test design. Population Bayes uncertainty remains because Bernoulli labels are random even at a fixed input. Small training gradient, convexity, low training NLL or a successful derivative check alone does not establish generalisation. Distribution shift can alter all reported metrics. Feature scaling changes optimisation coordinates and the geometry of a slope penalty; the standardised λ is not silently the same raw-coordinate prior.

Write a report of roughly 1,500–2,500 words plus code, appendix and figures. Include the draw/split manifest and hash, dimensions, likelihood/objective/gradient, Hessian argument, rank/PCA interpretation, controlled derivative checks, raw-versus-scaled behaviour, validation choices, mandatory faults, frozen test/baseline/calibration results, conditional uncertainty limits and the full prediction/update trace. Cite actual outputs and identify any changed protocol. This is the final mathematical integration task, not a score-only model demo.

## Assessment rubric and saved defence {#rubric}

| Criterion | Weight | Evidence required for full credit |
|---|---:|---|
| Model and assumptions | 15% | Exact generator, split, label law, independent units and target interpretation. |
| Derivations and gradient verification | 25% | Likelihood, normalisation, shapes, unpenalised intercept, Hessian and independent check. |
| Numerical implementation | 20% | Stable logits, scaling repair, runnable CPU fits and PCA diagnostics. |
| Experimental design and evaluation | 25% | Training-only fitting, validation selection, all four faults and frozen conditional test evidence. |
| Reproducibility and explanation | 15% | Versions, seeds, commands, plots, trace and limitations. |

Recommended pass is at least 80/100, **with leakage and derivative faults correctly diagnosed**. Give each criterion a score and link its supporting artefact. A high accuracy does not compensate for those missing obligations.

<div class="free-response" data-free-response data-key="math-series:m32:report">
<label for="q10-response">Defence report: derive your mean objective and gradient, trace one update, explain training-only transformations and four faults, then interpret frozen test estimates and their uncertainty limits.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="8" placeholder="State data dependence, dimensions, numerical evidence, fixed choices and the target of each estimate."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I correctly diagnosed leakage and derivative faults and supported each evaluation claim.</label>
</div>

::: answer
The appendix derives Aᵀ(p−y)/n plus λ(0,w), validates it on the identical smooth objective, and traces a mean update separately from one row's contribution. Fit μ,s,V only on training, choose the predeclared grid on validation, then freeze models and metrics. Stable logits repair arithmetic, scaling repairs curvature, and prevalence requires an appropriate metric interpretation. Conditional stratified bootstrap evidence omits refitting/prevalence uncertainty; test risk is an estimate, not a general guarantee.
:::

## Optional extension, reading, and completion {#reading}

Outside the sixteen-hour core, implement a two-layer network or a three-token attention calculation, derive its backward pass, and test derivatives on a smooth controlled example. Compare its numerical dynamics and fitting capacity with this convex linear reference. Preserve training-only transformations, declared selection and frozen test discipline.

Revisit Modules [14](module_14_EN.html), [18](module_18_EN.html), [26](module_26_EN.html), [27](module_27_EN.html), [28](module_28_EN.html), [29](module_29_EN.html) and [30](module_30_EN.html). The project appendix derives its own likelihood, gradient and curvature rather than relying on library fitting. You have reached the final module; use the [course overview](index.html) to revisit gaps or follow the complementary CS route.
