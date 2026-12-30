## Project contract and required artefacts {#contract}

Build a binary classifier, check its mathematics and defend your evaluation. Allow four hours for each of the four stages. The three scripts run independently on a CPU with NumPy 1.26.4 and generate their own data. Use the [NumPy primer environment](numpy_primer_EN.html#setup) with assertions enabled. Predict the effect of each fault and write your derivations before inspecting the solutions. In Stage 3, run Lab 2 with `--validation-only`. Reserve the complete run for Stage 4.

Submit a record of how you generated and split the data, a description of the transformations fitted on the training set, a mathematical appendix and a runnable model. Include your derivative checks, validation results for every candidate, diagnoses of all four faults, final test results and three diagnostic plots. Trace one prediction and one update in full. If you change the data, draw order, optimiser, penalty or update budget, run your version and distinguish your results from the reference results.

Fix the candidate grid before training. Select the model with the lowest mean negative log-likelihood (NLL, or log loss) on validation data. Before scoring any test observations, record the selected model, the best principal component analysis (PCA) candidate and the constant-probability baseline. Compare their test NLLs. For the selected model, also report accuracy at threshold 0.5, the Brier score, confusion counts and calibration in five fixed probability bins. Interpret the results for the class proportions in the test set.

::: figure #fig-32-1
Generate and split the data before fitting transformations. Use validation results to choose the model and keep the test set for final evaluation.
:::

## Stage 1 · define and inspect · 4 hours {#st1}

Generate 1,000 independent examples using `np.random.default_rng(7)`. NumPy 1.26.4 uses [PCG64 by default](https://numpy.org/doc/1.26/reference/random/generator.html). Draw a single `(1000, 5)` matrix of independent standard normal values in row-major order, with columns `z1`, `z2`, `z3`, `e1` and `e2`. Then draw 1,000 independent uniform values on $[0,1)$ for the Bernoulli labels. Record the NumPy version, generator, seed and order of draws. A seed alone cannot specify the sequence of calls.

Let $\sigma(t)=1/(1+e^{-t})$. Write $Z_i=(z_{1i},z_{2i},z_{3i},e_{1i},e_{2i})$ for the five independent normal draws for row $i$. Assign label 1 if the corresponding uniform draw falls below the success probability in the model below and 0 otherwise. The first and third features are nearly linearly dependent because both contain $z_1$ and the third adds only a little independent noise. The fifth feature carries no information about the label. The conditional success probability is a logistic function of the observed features with slopes $(1.5,-0.02,0,0.5,0)$ and intercept zero.

$$X_i=(z_{1i},100z_{2i},z_{1i}+0.02e_{1i},z_{3i},e_{2i}),\qquad Y_i\mid Z_i\sim\operatorname{Bernoulli}\!\left(\sigma(1.5z_{1i}-2z_{2i}+0.5z_{3i})\right).$$

Use a separate generator with seed 11 to split the data into 600 training, 200 validation and 200 test rows. Allocate the 503 positive labels in proportion to the split sizes. The quotas are 301.8, 100.6 and 100.6. Round down, then distribute the two remaining positives to the largest fractional remainders, breaking ties in training, validation, test order. This gives 302, 101 and 100 positives. Fill the remaining places with negatives. To reproduce the exact row order, shuffle and allocate the negative indices first, then the positive indices. Finally, shuffle the rows within each split in turn.

The split uses labels to fix the class counts. Fit the scaler, PCA basis and each candidate’s weights using the training rows alone. Use validation results to choose among candidates. Keep test features and labels out of all fitting and selection decisions. Here the 200 test rows contain 100 positives and 100 negatives, so a test average gives the two classes equal weight.

Estimate each feature mean $\mu_j$ and standard deviation $s_j$ from the training rows with `ddof=0`, so the variance denominator is the training size. Apply $(x_j-\mu_j)/s_j$ to every split. Reject zero scales or decide in advance how to handle constant features. All scales are positive here. Lab 1 inspects singular values only. In Lab 2, fit the PCA basis using the right singular vectors of the standardised training matrix and choose the number of components by validation. Do not whiten the components, so their variances can differ. Add the intercept column after scaling and any PCA projection.

### Dataset, split, and curvature reference {#lab1}

Save the three downloads in one folder as you reach each lab. Start with `python lab1_dataset_splits_and_curvature.py` in that folder. In all commands, replace `python` with the path to your NumPy environment’s interpreter if needed.

{{LAB:lab1}}

The centred raw training design has singular values ranging from about $0.350$ to $2439$. Standardisation reduces the maximum to $34.81$, while the small contrast between features 1 and 3 still produces a singular value near $0.362$. The numerical rank is five. The least variable principal component accounts for about $4.37\times10^{-5}$ of total variance. Full rank can coexist with serious ill-conditioning.

**Before moving on**, reproduce the data hash and split counts. The SHA-256 hash covers the feature and label bytes only. Separately check that each row appears in exactly one split, identify the rows used to fit the transformations and explain the singular values. Module 31 uses a different, illustrative modular checksum.

::: check
If an example has label $y$ and the model predicts probability $p$ of class 1, what loss follows from the probability of the observed label? Where does the slope penalty enter?
:::
::: answer
Taking the negative log of $p^y(1-p)^{1-y}$ gives $-y\log p-(1-y)\log(1-p)$. Average over the training rows, then add $\lambda\|w\|_2^2/2$ once for the slopes $w$. The intercept is unpenalised. In Stage 2, derive a form that also works when the computed probability rounds to zero or one.
:::

## Stage 2 · derive and implement · 4 hours {#st2}

### Mathematical appendix: likelihood, shapes, and gradient {#appendix}

From here on, $Z$ denotes the standardised feature matrix, distinct from the latent draws $Z_i$ in the generator. The design matrix $A=[\mathbf1,Z]$ has $n$ rows and $q=d+1$ columns. The parameter vector $\theta=(b,w)$ has $q$ entries, an intercept $b$ and $d$ slopes. The logits $t=A\theta$, labels $y$ and probabilities $p=\sigma(t)$ each have $n$ entries. Under the original independent sampling model, the Bernoulli likelihood conditional on the features is

$$
\prod_{i=1}^n p_i^{y_i}(1-p_i)^{1-y_i}.
$$

Substituting the sigmoid gives the negative log-likelihood $\log(1+e^{t_i})-y_i t_i$ for one example. We use the mean of these losses for training. Conditioning on fixed class counts introduces dependence between the labels, so the product above need not be their joint likelihood under the stratified design.

Penalise only the slopes. Converting the objective below to a sum by multiplying by $n$ also multiplies the penalty by $n$. For finite logits, use `log1p` to evaluate $\max(t,0)-yt+\log(1+e^{-|t|})$. Evaluate the sigmoid as $1/(1+e^{-t})$ for $t\ge0$ and $e^t/(1+e^t)$ for $t<0$. The exponential then has a nonpositive argument in either branch. A floating-point probability can round to zero or one even when the loss computed from the logit is accurate. Clipping the probability would change the objective.

$$F(\theta)=\frac1n\sum_i\left[\log(1+e^{t_i})-y_it_i\right]+\frac\lambda2\|w\|_2^2,\quad t=A\theta,\quad \nabla_\theta F=\frac{A^\top(p-y)}n+\lambda(0,w).$$

Differentiating $\log(1+e^t)$ gives $\sigma(t)$. The label term contributes $-y$, so the chain rule through $t=A\theta$ gives $A^\top(p-y)/n$. The penalty gradient is $(0,\lambda w)$. In NumPy, the product of a `(q,n)` matrix and an `(n,)` vector produces a `(q,)` vector. A label column of shape `(n,1)` would broadcast against `(n,)` into an unintended `(n,n)` array. Check shapes before subtraction.

Lab 2 names the whole parameter vector `w` in Python. In our notation `w[0]` is $b$ and `w[1:]` contains the slope vector $w$. A gradient check that penalises the intercept in both implementations could still pass. To check the convention separately, subtract the gradient at zero penalty, keeping the parameters fixed. The difference must be $(0,\lambda w)$.

Let $D$ be diagonal with entries $p_i(1-p_i)$. Each is in $(0,1/4]$ for finite real logits. For $\lambda\ge0$ the Hessian is positive semidefinite, with spectral norm at most $\|A\|_2^2/(4n)+\lambda$. To see the bound, apply the data Hessian to a unit direction $u$. Its quadratic form is $\sum_i p_i(1-p_i)(Au)_i^2/n\le\|Au\|_2^2/(4n)\le\|A\|_2^2/(4n)$. The penalty adds at most $\lambda$.

For $\lambda>0$ and $n>0$ any nonzero slope perturbation has positive penalty curvature. A pure intercept perturbation has positive data curvature. Hence the Hessian is positive definite at each finite point. It has no uniform positive lower bound over all intercepts, since the probabilities can approach one together. With $\lambda=0$ separation can prevent a finite optimum even when the design has full rank.

$$\nabla^2 F=\frac{A^\top D A}{n}+\lambda\operatorname{diag}(0,1,\ldots,1),\qquad 0\preceq D\preceq\tfrac14 I.$$

For this training set, the unpenalised Hessian norm is bounded above by about 2478.62 in raw coordinates and 0.504813 after scaling. The reciprocals are about 0.000403 and 1.98 respectively. The learning rate $\eta=0.2$ is far above the first conservative step size. Starting from zero, the training NLL in raw coordinates rises from $\ln 2\approx0.693$ to about 76.18 after one update and 104.50 after ten. The loss calculation is numerically stable even as these updates make the fit worse. Scale the features and choose the learning rate for the resulting objective.

### Proof and derivative obligations {#proofs}

Check the same smooth penalised objective by central differences on the first eight training rows. Set $\theta$ to `np.linspace(-0.2, 0.3, 6)` and use $\lambda=0.03$. Leave the intercept unpenalised in both the scalar loss and the analytic gradient. The script in Lab 2 checks $h=10^{-5}$. To reproduce the other columns, repeat its central-difference calculation at each step size below. The entries are Euclidean distances between the analytic and numerical gradients. Rounding errors may vary across platforms.

| Step $h$ | $10^{-2}$ | $10^{-4}$ | $10^{-5}$ | $10^{-6}$ | $10^{-8}$ |
|---|---:|---:|---:|---:|---:|
| Gradient error | $3.69\times10^{-6}$ | $3.69\times10^{-10}$ | $1.55\times10^{-11}$ | $8.87\times10^{-11}$ | $6.45\times10^{-9}$ |

The initial improvement is consistent with second-order truncation error. At very small $h$, subtracting nearly equal losses amplifies rounding errors in the quotient. The sweep checks one parameter vector. Explain why omitting the divisor in the data gradient alone would leave a mismatch even at a good step size.

Write the training SVD as $Z_{\rm train}=U\Sigma V^\top$. With $V_k$ of shape $d\times k$, each projected row has $k$ entries, and the classifier uses $k+1$ parameters. The variance share $\sigma_j^2/\sum_i\sigma_i^2$ cancels the common covariance denominator. PCA maximises retained input variance. Whether that variance predicts the label is a separate question.

::: figure #fig-32-2
Adding an intercept column to $n\times d$ features gives an $n\times(d+1)$ design matrix, $n$ logits and a gradient with $d+1$ entries. With PCA, replace $d$ by the number of retained components $k$.
:::

**Before moving on**, show how to evaluate the loss for a finite logit, state the gradient dimensions and report the numerical check. Exceeding a sufficient step-size bound alone does not prove that a step increases the loss. Use the training trace to verify the increase. Distinguish near dependence, exact rank deficiency and PCA truncation.

## Stage 3 · select and diagnose · 4 hours {#st3}

### Lab 2 · Select on validation data {#lab2}

<a href="labs/module_32/lab2_checked_learning_pipeline.py" download>Download lab2_checked_learning_pipeline.py</a>. Run the command below in your download folder. Keep the flag. Without it the same script goes straight on to test scoring.

```bash
python lab2_checked_learning_pipeline.py --validation-only
```

This run checks the gradient and the raw-feature update, fits all candidates and prints the frozen settings. It stops before scoring the test set. Class counts in the split summary describe the sampling design. Compare the gradient check with your own before continuing.

Start each candidate from zero and perform exactly 800 full-batch updates. For the nine full-feature candidates, try learning rates 0.05, 0.2 and 1 in that order, each with penalties $\lambda=0,0.01,0.1$ in that order. Next try the four PCA candidates with $k=2,3,4,5$, learning rate 0.2 and $\lambda=0.01$. Fit the shared scaler and PCA basis once on training data alone. Use the first $k$ rows of `Vt` from the [thin SVD](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.svd.html), transposed, for the projection.

Choose the lowest validation mean NLL among the thirteen candidates. Compare full-precision scores, breaking exact ties in favour of the first grid entry. Record the best PCA candidate separately. The constant baseline always predicts the training fraction $302/600\approx0.503333$. It does not compete on validation. Predict class 1 at probabilities of 0.5 or above. For calibration, use five equal-width bins, including the lower endpoint of each and the upper endpoint of the last.

::: check
Which configuration wins overall? How many components does the best PCA model retain? Does the learning rate that wins after 800 updates have to win at a larger budget?
:::
::: answer
The lowest validation mean NLL is about 0.439358. The model uses all five standardised features without PCA, a learning rate of $0.05$ and $\lambda=0$. The best PCA candidate keeps all five components and scores about 0.439577. At a fixed update count the rate affects how far training progresses. A longer run can change the ranking.
:::

**Why does five-component PCA match the full model at rate 0.2 and penalty 0.01?** At $k=5$ the basis $V$ is orthogonal. Replace $Z$ by $ZV$ and slopes $w$ by $V^\top w$. Both logits and $\|w\|^2$ are preserved. The slope gradient is multiplied by $V^\top$, so starting from zero both fits have identical predictions at every step in exact arithmetic. The script compares their final logits on training and validation rows. Keeping five components achieves no dimensional reduction. Two full-feature rows also print 0.474160. Their rounded scores alone cannot establish equality of the unrounded losses or the predictions.

Keep the fitted weights. If you plan to refit on the combined training and validation data, that is a different procedure. Decide before testing how you will refit the scaler, PCA basis and weights and how you will choose the update count and penalty.

The [complete reference run](#st4) includes the test results. Leave it closed until you have finished the diagnoses below and recorded your choices.

### Four mandatory fault diagnoses {#lab3}

Lab 3 isolates four faults on controlled inputs. Predict the effects first. Then run `python lab3_required_fault_diagnostics.py` and justify each repair from the measurements. Keep these experiments separate from model selection.

| Fault | Required evidence | Repair and reason |
|---|---|---|
| Preprocessing leakage | Adding one million to a feature in one validation row shifts its overall mean by 1,000 while leaving its training mean unchanged. | Fit transformations using only the training rows. |
| Extreme logits | Take logits $-1000$ and $1000$ with labels 1 and 0 respectively. The naive sigmoid overflows in the exponential for the first and rounds to one for the second. Both losses then involve the log of zero. | Evaluate the sigmoid in two branches and compute the loss directly from the logits. Both losses are 1,000 to working precision. |
| Missing mean factor | For the twelve rows without a penalty, the gradient of the sum is twelve times the mean gradient. Only the mean gradient agrees with central differences of the mean loss. | Divide the summed data gradient by $n$. When using a penalty, add its gradient separately with the original coefficient. |
| Misleading accuracy under a change in prevalence | When prevalence rises from 5% to 95%, the accuracy of an always-negative classifier falls from 95% to 5%. Its recall for the positive class is zero in both populations. | Report prevalence, confusion counts, the decision threshold and the costs of the two types of error. |

{{LAB:lab3}}

A change in a fitted statistic after altering a validation row exposes leakage. An unchanged mean alone cannot rule out leakage elsewhere, and the size of the change does not tell us what happens to the score. The extreme logits are deliberate stress cases. The prevalence comparison uses artificial label mixtures. Neither experiment changes the final test set.

::: figure #fig-32-3
The objective averages the data losses and leaves the intercept unpenalised. Use the same conventions in the loss, gradient and derivative check.
:::

**Before moving on**, submit the complete validation table and all four fault diagnoses. Write down the primary model, PCA comparison, baseline, decision threshold, calibration bins and metrics. Confirm that no test score informed these choices. Correct diagnosis of both leakage and the gradient fault is required to pass.

## Stage 4 · evaluate and explain · 4 hours {#st4}

Check your written choices against the Stage 3 run. Use the same folder, environment and unchanged script for the following command.

```bash
python lab2_checked_learning_pipeline.py --output learning-diagnostics.svg
```

This repeats the deterministic training and validation steps and then scores the test data. The weights still come from the training rows alone. The file `learning-diagnostics.svg` contains three panels showing the training and validation loss curves, test calibration and training singular values. Without arguments, the script prints the same results but writes no plot.

Compute the selected model’s [binary Brier score](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.brier_score_loss.html) as the mean squared probability error $\frac1n\sum_i(p_i-y_i)^2$ over test rows. Compare the mean prediction with the observed fraction of positives in each bin. Report the counts because estimates in small bins can be imprecise. An empty bin has no observed fraction.

<details class="answer"><summary>Lab 2 · Reveal the full reference script, test results and three plots</summary><div class="details-body">

{{LAB:lab2}}

The selected model’s mean test NLL is about 0.401414. At threshold 0.5 its accuracy is 0.825. Its Brier score is 0.129401. There are 79 true positives, 14 false positives, 21 false negatives and 86 true negatives, giving 165 correct predictions out of 200. The constant baseline has an NLL of 0.693169 and accuracy of 0.5. The PCA model selected on validation has a test NLL of about 0.406029. Choosing again on the basis of test scores would compromise the evaluation.

The five bins contain 57, 30, 32, 36 and 45 examples in order of increasing probability. In the first bin the mean prediction is about 0.078 and the observed fraction is about 0.088. Agreement in these bins cannot establish calibration at every input or under a change in prevalence.

</div></details>

### Uncertainty, seed interpretation, and mathematical trace {#assessment}

Use 1,000 stratified bootstrap replicates with PCG64 seed 32032. In each replicate draw test indices with replacement, first 100 negatives, then 100 positives. Use the same draws for the selected model and the baseline to preserve pairing. Calculate mean NLL, accuracy and the mean NLL difference (selected minus baseline). Use the 2.5th and 97.5th percentiles across replicates, with the default [linear interpolation](https://numpy.org/doc/1.26/reference/generated/numpy.quantile.html).

::: check
Why must both endpoints of the paired difference interval equal the endpoints of the selected model’s interval shifted by the same amount? Would this also follow for a baseline that makes different predictions within a class?
:::
::: answer
Every replicate has 100 examples per class. The constant predictor gives the same loss to every example of a given class. With $c=302/600$, its mean loss is always $-[\log c+\log(1-c)]/2\approx0.6931694$. Subtracting a constant shifts both percentiles by that constant. If losses vary within a class or class counts change, the baseline mean can vary across replicates.

The approximate 95% percentile intervals are $[0.339206,0.467994]$ for mean NLL, $[0.77,0.875]$ for accuracy and $[-0.353963,-0.225175]$ for the paired NLL difference. The negative difference favours the selected model for this class mixture.
:::

The bootstrap treats the fitted models as fixed and assumes independent observations within each class. The intervals do not guarantee exact 95% coverage in finite samples. These approximate intervals condition on the observed class counts. They omit uncertainty about population prevalence and variation from fitting the scaler, training the models and selecting candidates. To evaluate the full learning procedure on new datasets, repeat generation, splitting, fitting, selection and testing on independently generated data. Reusing the same observations across splits does not create new independent test cases.

With fixed data, zero initialisation and full-batch updates, the optimiser uses no random seed. The data seed controls the observations and the split seed controls their allocation. Mini-batches or random initialisation would add another source of variation. Record the generator and draw order. When comparing results across platforms, use tolerances that reflect the scale and precision of the calculations.

The first training row has original zero-based index 623 and label 0. Its standardised features, rounded to six decimal places, are

$$(-0.365375,0.046370,-0.372031,0.046522,-0.671813).$$

At $\theta=0$ its logit is zero, its probability is 0.5 and its loss is $\ln 2$. Its individual loss gradient is 0.5 times the feature vector with a leading 1 for the intercept. Average the individual gradients over all 600 training rows to obtain the initial gradient

$$g_0\approx(-0.003333,-0.172027,0.230107,-0.171787,-0.083415,0.006681).$$

With learning rate $\eta=0.05$, the first update gives $\theta_1=-0.05g_0$, after which the predicted probability for row 623 is about 0.498428.

The final logit for row 623 is about $-0.570055$ and its predicted probability is $p\approx0.361224144$. Its label is zero. Using the unrounded probability gives $-\log(1-p)\approx0.448202$. The decision at threshold $0.5$ is correctly negative. Trace the raw input through the training scaler, dot product, sigmoid and loss. The script prints rounded arrays and more digits for selected scalars. Recompute from the original arrays when checking small residuals.

::: figure #fig-32-4
The report distinguishes optimisation, numerical evidence, sampling uncertainty and the target population.
:::

## Cost, risk, and report obligations {#complexity}

For $n$ training rows and $d$ features, a dense full-batch gradient costs $O(nd)$ operations. The design matrix occupies $O(nd)$ space and the weights take $O(d)$. Each of the thirteen candidates receives 800 updates, but a PCA candidate retaining $k$ features uses only $k+1$ weights including the intercept. For $n\ge d$, a thin SVD costs $O(nd^2)$ operations and gives a $d\times d$ matrix of right singular vectors. Projecting a split of $m$ rows onto $k$ components costs $O(mdk)$. This linear model needs no $n\times n$ kernel matrix. Timings depend on the numerical libraries and hardware.

The training objective measures performance on the observed training rows and includes any specified penalty. The test metrics estimate performance for the stated class mixture. In this generator the true logit $T$ has a distribution symmetric about zero. Since $\sigma(t)+\sigma(-t)=1$, the population fraction of positives is $1/2$, even though this particular sample contains 503 positives. The balanced test set gives the two classes the same relative weight as this population. Even at a fixed input, the Bernoulli label remains random. A small training gradient, convexity, low training NLL or a successful derivative check alone cannot establish generalisation. Distribution shift can change every reported metric.

Scaling also affects the penalty. For a model without PCA, expand $b+\sum_j w_j(x_j-\mu_j)/s_j$. The raw slope is $w_j/s_j$ and the raw intercept is $b-\sum_j\mu_j w_j/s_j$. Check that both parameterisations give the same logits. Using the same penalty coefficient on the two sets of slopes generally gives different penalties.

Write a report of roughly 1,500–2,500 English words or the equivalent in Chinese, plus code, an appendix and figures. Record the data generation and split procedure, hash and array dimensions. Derive the likelihood, objective, gradient and Hessian bound. Explain the rank and PCA results, derivative checks and the effect of scaling. Include the validation table, four fault diagnoses, final comparisons with the baseline and PCA model, calibration results and limits of the uncertainty estimates. Trace one prediction and one update. Cite your outputs and identify any changes to the protocol.

## Assessment rubric and saved defence {#rubric}

| Criterion | Weight | Evidence required for full credit |
|---|---:|---|
| Model and assumptions | 15% | Generator and draw order, split, label distribution, independent observations and target population. |
| Derivations and gradient verification | 25% | Likelihood, normalisation, shapes, unpenalised intercept, Hessian and independent check. |
| Numerical implementation | 20% | Stable loss calculations, feature scaling, runnable CPU code and PCA diagnostics. |
| Experimental design and evaluation | 25% | Training-only fitting, selection by validation, all four fault diagnoses and a test evaluation conditional on class counts. |
| Reproducibility and explanation | 15% | Versions, seeds, commands, plots, trace and limitations. |

Score each criterion up to its stated weight and link the supporting artefact. Aim for at least 80/100 overall. To pass you must also **diagnose the leakage and derivative faults correctly**, regardless of accuracy.

<div class="free-response" data-free-response data-key="math-series:m32:report">
<label for="q10-response">Defence report: derive your mean objective and gradient, trace one update, explain training-only transformations and four faults, then interpret frozen test estimates and their uncertainty limits.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="8" placeholder="State data dependence, dimensions, numerical evidence, fixed choices and the target of each estimate."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I correctly diagnosed leakage and derivative faults and supported each evaluation claim.</label>
</div>

::: answer
The mean penalised objective has gradient $A^\top(p-y)/n+\lambda(0,w)$. Check it against central differences of the same objective. The first update uses the mean gradient across all training rows. Estimate $\mu,s,V$ on training rows alone, select from the predefined grid on validation data and fix the models and metrics before testing. Using held-out rows to fit the scaler leaks information. Computing the loss directly from logits avoids taking the log of a rounded zero. Dividing the summed data gradient by $n$ restores the mean. Changing prevalence can change accuracy even when positive recall stays at zero. The stratified bootstrap holds the models and class counts fixed, so it excludes uncertainty from refitting and from changes in prevalence.
:::

## Optional extension, reading, and completion {#reading}

For an optional extension beyond the sixteen-hour core, implement a two-layer network or a three-token attention calculation. Derive its backward pass and test the derivatives on a smooth example. Compare its numerical behaviour and fitting capacity with the logistic regression model. Fit transformations only on training data, use validation for selection and keep the test set for final evaluation.

Revisit Modules [14](module_14_EN.html), [18](module_18_EN.html), [26](module_26_EN.html), [27](module_27_EN.html), [28](module_28_EN.html), [29](module_29_EN.html) and [30](module_30_EN.html). The project appendix derives its own likelihood, gradient and curvature rather than relying on library fitting. You have reached the final module. Use the [course overview](index.html) to revisit gaps or follow the complementary CS route.
