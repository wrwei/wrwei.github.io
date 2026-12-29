## Inference requires a repeatable experimental question {#start}

A fitted coefficient or benchmark score does not by itself establish uncertainty, significance or cause. Inference asks what conclusions an experimental procedure supports under its sampling and assignment assumptions. This lesson shows how to construct confidence intervals, check their coverage and calculate tail probabilities under the null. It then develops paired comparisons, resampling procedures and regression objectives before explaining how to keep model selection separate from final evaluation. Write the target and protocol before inspecting the result; later interpretation depends on those choices.

**Retrieval check:** [Module 12](module_12_EN.html#s1) supplies least-squares geometry, [Module 19](module_19_EN.html#s1) supplies optimisation, and [Module 25](module_25_EN.html#s1) supplies likelihood and estimation. Module 24's sampling guarantees are used throughout. Labs 1 and 3 use the standard library; Lab 2 uses the [pinned NumPy environment](numpy_primer_EN.html#setup). All experiments run on a CPU with fixed local seeds.

## What confidence intervals cover {#s1}

$$P_\theta\{\theta\in C(X)\}\geq1-\alpha.$$

A confidence interval is a data-dependent set $C(X)$ for a fixed parameter $\theta$. A confidence level of $1-\alpha$ means $P_\theta\{\theta\in C(X)\}\ge1-\alpha$ for every $\theta$ covered by the claimed model, or an explicitly qualified asymptotic version. The interval is random before sampling. After data are observed its endpoints are fixed, and the statement does not assign posterior probability to $\theta$ without a prior. A realised interval either contains the fixed truth or does not; the probability guarantee belongs to repeated use of the construction.

For $n\ge1$ IID Gaussian observations with known variance $\sigma^2>0$, $\bar X\sim\mathcal N(\mu,\sigma^2/n)$. Choose $z$ so that $P(|Z|\le z)=1-\alpha$ for a standard Gaussian $Z$ and $0<\alpha<1$. Inverting the event $|\bar X-\mu|\le z\sigma/\sqrt n$ gives the interval
$$C(X)=[\bar X-z\sigma/\sqrt n,\ \bar X+z\sigma/\sqrt n].$$
Its coverage is exactly $1-\alpha$. For $\alpha=0.05$ use $z\approx1.959964$. Substituting an estimated standard deviation while keeping this quantile generally gives an approximate interval.

::: worked title="An exact known-noise interval is a sampling construction"
For $n=100$, known $\sigma=2$ and observed mean 5, the half-width is approximately $1.959964\cdot2/10=0.3919928$. The Gaussian 95% interval is therefore about $[4.608007,5.391993]$. If we repeated the experiment many times under the model, the procedure would cover the true mean in about 95% of runs. This says nothing about the posterior probability that $\mu$ lies in this particular interval. That question needs the assumptions of a Bayesian analysis, as in Module 25.
:::

For IID observations in $[0,1]$ with mean $\mu$, Hoeffding's inequality from Module 24 gives $P(|\bar X-\mu|\ge r)\le\alpha$ for $r=\sqrt{\log(2/\alpha)/(2n)}$. The closed interval $[\bar X-r,\bar X+r]\cap[0,1]$ has coverage at least $1-\alpha$. It misses only when the absolute deviation strictly exceeds $r$, because intersecting with $[0,1]$ cannot remove a possible true mean. This argument relies on independence and bounded observations.

The usual Bernoulli Wald interval instead uses $\hat p\pm z\sqrt{\hat p(1-\hat p)/n}$. It can have poor coverage in finite samples, especially near zero or one; clipping cannot repair missed coverage caused by a zero radius. If no success is observed, this interval collapses to zero although a positive rare rate can produce that sample with high probability. For example, with $p=0.01$ and $n=20$, the probability of no successes is $0.99^{20}\approx0.818$. The interval misses the true rate on every one of those samples. Its coverage can therefore be at most about $0.182$, even before checking the other counts. Lab 3 computes the exact coverage and compares it with the conservative Hoeffding interval.

::: widget name=inference
:::

The coverage explorer enumerates every possible success count for a synthetic Bernoulli model, constructs the chosen interval for each count, and adds the probabilities of intervals containing the specified true $p$. This probability-weighted coverage is different from counting equally spaced counts as equally likely. A vertical line marks the synthetic truth; coloured horizontal intervals indicate inclusion. The true rate is known only because this is a model experiment. An application with unknown $p$ cannot compute its actual coverage from the realised data alone.

For $n\ge2$ IID Gaussian observations with unknown positive variance, the sample standard deviation $S$ with denominator $n-1$ gives the pivot $\sqrt n(\bar X-\mu)/S\sim t_{n-1}$. This distributional result uses independence of the Gaussian sample mean and sample variance. Replacing $z$ above by the $1-\alpha/2$ quantile of $t_{n-1}$ and $\sigma$ by $S$ yields exact coverage. For general IID observations with positive finite variance, intervals based on the central limit theorem are asymptotic and may fail at small $n$. Report the sampling unit, standard error and width in meaningful units.

::: figure #fig-26-1
Repeated intervals may or may not cover one fixed truth. Coverage weights each possible dataset by its sampling probability; it is not a posterior distribution over the truth.
:::

::: check
What is random in a confidence construction? Why does clipping a zero-width Wald interval fail to fix rare-event coverage? What assumptions support the Hoeffding interval here?
:::
::: answer
The data and resulting endpoints are random before observation. Clipping preserves the point zero and cannot include a positive truth it already missed. The Hoeffding interval needs independent bounded observations and the appropriate target mean.
:::

## Null hypotheses, tail probabilities, effect size and power {#s2}

A null hypothesis $H_0$ specifies a set of data laws or parameter values. A test statistic $T$ summarises evidence according to a direction chosen in advance. A rejection rule has size at most $\alpha$ if its probability of rejection under every null law is at most $\alpha$. Type I error is rejection when the null is true; Type II error is failure to reject under a specified alternative. Power is rejection probability under that alternative. These probabilities describe a procedure, not an observed outcome's probability of being an error.

Under a fully specified simple null, a p-value is a null-tail probability for results at least as extreme as the observed statistic, with the extremeness rule stated. A valid p-value satisfies $P_0(p_{\rm value}\le u)\le u$ for $0\le u\le1$. For a statistic with a continuous null distribution and its corresponding tail probability it is uniform; discrete tests are often conservative because atoms cannot be divided without randomisation. A composite null needs a construction that is valid over its whole set, such as an appropriate worst-case tail, not an arbitrary convenient parameter value.

For IID Bernoulli trials testing $p_0=0.5$ with fixed $n$, choose $T=|K-n/2|$. The exact two-sided p-value sums binomial masses for all counts whose $T$ is at least its observed value, including ties. This definition avoids ambiguity about two-sided conventions: other conventions can produce different discrete values and should be named. If the alternative direction is prespecified, a one-sided tail may be appropriate. Choosing the direction of a one-sided test only after seeing which way the effect points changes the rejection procedure and its error control.

::: worked title="A small p-value can accompany a small practical effect"
In a test of a Gaussian mean with IID observations, let $\sigma=1$ be known and take $n=1{,}000{,}000$. An observed difference of $0.01$ from the null mean gives $z=0.01\sqrt n=10$. The two-sided tail probability under the null is $\operatorname{erfc}(10/\sqrt2)\approx1.524\times10^{-23}$. The effect is still $0.01$ in its original units. A tiny p-value cannot tell us whether this difference matters in practice, how probable $H_0$ is, or whether the relationship is causal.
:::

A p-value describes how often the specified procedure would produce a statistic at least as extreme under the null. It does not give $P(H_0\mid\text{data})$, the probability that the results were “due to chance”, or the probability of the exact observed dataset. Computing posterior odds needs a prior and alternative likelihood as in Module 25. Rejecting an oversimplified null also does not identify which modelling assumption failed. Dependence, confounding, selection or a wrong variance model can invalidate the quoted tail even when the arithmetic is correct. State the tested null and the scientific target separately.

Failure to reject is not proof of equality. A noisy or small experiment may have low power to detect a material effect. Equivalence questions require a prespecified meaningful tolerance and a procedure designed to establish that effects fall inside it. Report an estimate, uncertainty interval and practical scale alongside the test result. Do not replace an effect-size comparison with whether one p-value falls just below $0.05$ and another just above it; the difference between those labels is not itself a tested difference.

For a one-sided Gaussian mean test with known $\sigma>0$, write $\Phi$ for the standard normal CDF and $z_{1-\alpha}=\Phi^{-1}(1-\alpha)$. Reject $H_0:\mu\le\mu_0$ when $\bar X>\mu_0+z_{1-\alpha}\sigma/\sqrt n$. At $\mu=\mu_0+\Delta$, the rejection probability is
$$1-\Phi\!\left(z_{1-\alpha}-\frac{\Delta\sqrt n}{\sigma}\right).$$
At $\Delta=0$ this gives the size $\alpha$. For positive $\Delta$ it gives power. Quadrupling $n$ doubles the signal-to-standard-error ratio. Choose the effect of interest before inspecting the results.

::: check
What tail defines the stated binomial p-value? Is a p-value a posterior probability of $H_0$? Does nonrejection establish no practically relevant effect?
:::
::: answer
Sum null count masses with absolute deviation at least as large as observed, including ties. It is a sampling tail, not posterior null probability. Nonrejection may reflect low power; equivalence needs its own tolerance and analysis.
:::

We can prove the validity of this p-value directly for a simple null with finitely many possible statistic values. Order the distinct possible statistic values from most extreme to least extreme, and accumulate their null masses in that order. Each statistic's p-value is its accumulated mass, including all ties at its value. For any $u\in[0,1]$, the event that this p-value is at most $u$ consists of an initial collection of these ordered values, whose total null mass is at most $u$ by construction. If no accumulated mass is small enough the event is empty. This proves $P_0(p_{\rm value}\le u)\le u$ and explains conservative discrete sizes: a tied mass can jump across the chosen threshold. Selecting the extremeness order after observing the data would change this construction and needs a new validity argument.

The outcome's measurement scale belongs in the question too. The same numerical difference of $0.01$ has different practical meanings when measured in seconds, probability units or standard deviations. Prespecify a material effect or tolerance using the application's scale, then plan uncertainty and power around it. A statistical test can detect a tiny departure from an idealised null while leaving the application decision almost unchanged.

## Assignment, pairing, confounding and independent units {#s3}

$$\operatorname{Var}(\overline D)=\frac{\operatorname{Var}(A)+\operatorname{Var}(B)-2\operatorname{Cov}(A,B)}{n}\quad\text{for IID pairs}. $$

Specify the unit that is sampled or assigned. A person with ten copied records is one independent subject in the copy model, not ten independent subjects. A model evaluated on several variants of the same prompt may share difficulty effects across variants. Splitting or bootstrapping such rows individually can put nearly identical information in multiple groups and underestimate uncertainty. Groups, time blocks or subjects must remain intact when that structure defines the inference target and independence model.

In a completely randomised design, assignment is independent of preassignment characteristics. In a stratified design, compare assignments under the actual randomisation rule within each stratum. It differs from random sampling, which supports representation of a population. A randomised experiment can be internally informative yet poorly representative; a representative observational sample can still have confounding. Randomisation does not automatically fix attrition, interference between units, noncompliance or measurement errors. The estimand might be an assignment effect, a treatment effect under further assumptions, or a prediction difference; say which one is intended.

For causal language, a simple potential-outcome notation uses $Y_i(1),Y_i(0)$ for a unit's outcomes under two assignments. Only the assigned outcome is observed, so the individual difference is unavailable directly. Randomisation can justify average comparisons when assignment probabilities and the assumptions of no interference and well-defined treatments are appropriate. An observational regression coefficient does not acquire that interpretation solely because its p-value is small. Adjustment for measured variables needs its own causal assumptions and cannot guarantee removal of unmeasured confounding.

Pairing compares two results on the same sampled unit. For IID pairs with finite second moments, let $D_i=A_i-B_i$. The estimate $\bar D$ has variance $\operatorname{Var}(D_i)/n$. Expanding the square gives the covariance formula above. Shared difficulty can induce positive covariance and improve precision. Negative covariance has the opposite effect. Pairing should reflect the design, such as testing both models on the same person.

::: worked title="Shared difficulty cancels in a paired model comparison"
Suppose $A_i=\mu_A+S_i+\varepsilon_{Ai}$ and $B_i=\mu_B+S_i+\varepsilon_{Bi}$. Subjects are independent. Within a subject, assume $S_i$, $\varepsilon_{Ai}$ and $\varepsilon_{Bi}$ are mutually independent, with mean zero, $\operatorname{Var}(S_i)=9$ and both error variances equal to 1. Each score has variance 10. Their covariance is 9, so the variance of the difference is $10+10-2\cdot9=2$. Using independent groups would give 20. With 100 pairs the standard error of the mean difference is $\sqrt{0.02}\approx0.141421$, compared with $\sqrt{0.2}\approx0.447214$ for two independent groups of 100. The gain comes from cancelling the shared difficulty term $S_i$.
:::

Report experimental assignment, exclusions, missing-data handling, primary outcomes, effect direction, sample count and planned analysis before viewing outcomes. Multiple random seeds can describe optimiser variation conditional on a fixed dataset; they do not replace independently sampled subjects for population evaluation. Conversely many held-out examples under one training seed do not measure training variability across seeds. A benchmark may need both levels, with claims and units separated rather than treating every seed–example pair as jointly independent.

::: figure #fig-26-2
Rows can share a subject or input, while pairing intentionally shares one unit across methods. Keep groups intact and analyse differences at the independent-unit level.
:::

::: check
How do random assignment and random sampling differ? What variance belongs to a paired comparison? Do many copied rows or many training seeds automatically supply new population subjects?
:::
::: answer
Assignment governs comparison validity within the design; sampling governs population representation. Paired inference uses the distribution of within-unit differences and cross-unit independence. Copied rows add no subjects, and seeds measure a different variation source from population sampling.
:::

## Assumptions behind bootstrap and permutation methods {#s4}

The nonparametric bootstrap approximates an estimator's sampling variation by resampling observations with replacement from their empirical distribution and recomputing the entire estimator. For an IID mean, a resample has the original size $n$ and draws row indices independently. Bootstrap replications are conditionally generated numerical experiments, not new population data. Increasing their count reduces simulation noise in the approximation but cannot supply missing rare events, repair a biased original sample or make an invalid independent-unit assumption correct.

A percentile interval takes empirical bootstrap quantiles, for example the $0.025$ and $0.975$ quantiles. It can be useful under suitable regularity and adequate data, but is not an automatic exact confidence interval. Bias, boundaries, discreteness and nonsmooth estimators can give poor coverage. A one-observation empirical distribution generates identical bootstrap means, even though the population may be variable. For independent paired data resample whole pairs or differences; for clusters resample appropriate independent clusters, with careful treatment of unequal sizes and the intended estimand. Time series need dependence-aware methods beyond an IID row bootstrap.

Permutation testing instead builds a null reference distribution by transformations that leave the data law invariant under the null or by assignments allowed by a randomised design. In the two-group IID setting, equal full distributions give label exchangeability conditional on pooled observations. Equal means alone do not guarantee this when the groups have different variances or shapes. In a randomised experiment, a sharp null of no unit-level effect permits testing using the known assignment design. Preserve group sizes, pairing and any assignment restrictions during transformations.

::: worked title="Exact small-group enumeration needs exchangeability"
The groups $A=(2,3,4,5)$ and $B=(0,1,2,3)$ differ in sample means by 2. There are $\binom84=70$ labelled-index allocations of four observations to $A$. Ten have absolute difference at least 2, so the exact inclusive two-sided permutation p-value is $10/70=1/7$. Repeated equal numerical values remain distinct sampled indices. The result needs label exchangeability or a sharp no-effect null under uniform random assignment to two groups of four; a mere equal-means assertion is insufficient.
:::

Lab 1 also bootstraps these groups independently and reports a finite percentile interval. It uses the same observed data for a different purpose: approximate estimator variation rather than the exchangeable null tail. A bootstrap distribution centred near the observed effect is not interchangeable with the permutation null distribution. Explain which distribution answers the intended question before reading a histogram, and do not decide which method to quote solely because it yields a preferred significance label.

With Monte Carlo permutations, a common valid construction includes the original statistic and uses $(b+1)/(B+1)$. Here $B$ is the number of sampled transformations and $b$ counts those producing a statistic at least as extreme as the observed one. The plus-one construction avoids an unsupported zero p-value from finite sampling. Its exact validity depends on how transformations are sampled and whether the observed assignment joins the exchangeable set. With equally likely assignments, as here, full enumeration divides the extreme count by the total number of assignments. Unequal assignment probabilities require summing the corresponding probability weights.

All preprocessing that forms the estimator should be rerun within each bootstrap replicate when it is part of the resampled procedure. If a fitted transformation is held fixed instead, the interval targets a conditional procedure and omits its fitting variation. For a final trained model evaluated on independent subjects, resampling those subjects can quantify evaluation sampling uncertainty conditional on that model; it does not automatically include variability from retraining or hyperparameter selection. State what is held fixed, mirroring the estimator/posterior distinctions in Module 25.

::: check
Do more bootstrap replicates supply new information about the population? When is unrestricted two-group permutation valid? Why are paired data resampled as pairs rather than separately?
:::
::: answer
Replication improves numerical approximation only. Labels need a null-invariant exchangeable distribution or the permitted sharp-null assignment design. Resampling whole pairs preserves their within-unit relationship and the intended difference estimator.
:::

## Regression likelihoods, residuals and prediction {#s5}

$$\mathcal L(\beta)=\sum_{i=1}^n\left[\log(1+e^{x_i^\top\beta})-y_i x_i^\top\beta\right],\qquad \nabla\mathcal L=X^\top\left(s(X\beta)-y\right).$$

Take a fixed $n\times d$ design matrix $X$ and write $y=X\beta+\varepsilon$. For independent errors distributed as $\mathcal N(0,\sigma^2)$ with known $\sigma^2>0$, the negative log-likelihood is a constant plus $\lVert y-X\beta\rVert^2/(2\sigma^2)$. Differentiating gives the normal equations $X^\top X\hat\beta=X^\top y$. Any least-squares solution is an MLE. Full column rank makes it unique. Use a suitable linear solver, such as one based on QR factorisation or singular value decomposition. Module 12 explains the projection interpretation.

Suppose $X$ has full column rank and the errors have mean zero and covariance $\sigma^2I$. Substituting $y=X\beta+\varepsilon$ gives $\hat\beta=\beta+(X^\top X)^{-1}X^\top\varepsilon$. Applying the linear covariance rule gives
$$\mathbb E[\hat\beta\mid X]=\beta,\qquad \operatorname{Cov}(\hat\beta\mid X)=\sigma^2(X^\top X)^{-1}.$$
For $n>d$, let $P$ project orthogonally onto the columns of $X$. The residual $r=(I-P)\varepsilon$ has covariance $\sigma^2(I-P)$ and mean zero. Hence $\mathbb E[\lVert r\rVert^2\mid X]=\sigma^2\operatorname{tr}(I-P)=(n-d)\sigma^2$, proving that $\lVert r\rVert^2/(n-d)$ is unbiased. For orthogonal vectors $u,v$ in the residual subspace $\ker X^\top$, the projections $u^\top r$ and $v^\top r$ are uncorrelated because $\sigma^2u^\top(I-P)v=\sigma^2u^\top v=0$. Independence requires additional assumptions such as joint Gaussianity, which also gives exact $t$ intervals.

An intercept column ensures residuals sum to zero in an exact unconstrained least-squares fit, and $X^\top r=0$ checks the normal equations. Residuals themselves are generally correlated after fitting, so the observation-error independence assumption should not be incorrectly imposed on every fitted residual. Inspect residuals against fitted values, features, groups and time. Look for systematic trends, changing spread or dependence. Small training residuals alone do not establish correct noise assumptions, calibrated intervals or future prediction accuracy.

For a new fixed feature vector $x_0$, the fitted conditional mean has variance $\sigma^2x_0^\top(X^\top X)^{-1}x_0$. A new independent error adds $\sigma^2$, giving prediction-error variance $\sigma^2[1+x_0^\top(X^\top X)^{-1}x_0]$. A mean-response interval and an outcome-prediction interval therefore differ even at the same input. Extrapolation outside the observed feature range can magnify uncertainty and model misspecification; a linear formula is not evidence that the true response stays linear there. An association coefficient remains a prediction-model quantity unless causal assumptions separately justify intervention language.

For binary responses, logistic regression specifies $P(Y_i=1\mid x_i)=s(z_i)$, where $z_i=x_i^\top\beta$ and $s(z)=1/(1+e^{-z})$. Conditionally independent Bernoulli labels give the displayed loss and gradient at the start of this section. Its Hessian is $X^\top WX$, with $W$ diagonal and $W_{ii}=s(z_i)(1-s(z_i))\ge0$. Thus the objective is convex. Perfect separation can prevent a finite unpenalised maximum of the likelihood. Use stable softplus arithmetic for large logits.

::: worked title="A probability fit uses Bernoulli log loss rather than squared residual assumptions"
For a positive label at $z=\log 3$, the fitted probability is $s(z)=3/4$. The negative log-likelihood is $-\log(3/4)=\log(4/3)$ and its derivative with respect to $z$ is $-1/4$. A negative label at the same logit has loss $\log4$ and derivative $3/4$. For a general binary label, the derivative is $s(z)-y$. Multiplying by the feature vector and summing over observations gives the gradient at the start of this section.
:::

Lab 2 fits fixed synthetic linear and logistic models on training data and reports held-out squared error, log loss, Brier score and coarse calibration bins. Calibration asks whether observed frequencies match predictions across an appropriate population, not merely whether classification accuracy is high. Small bins are noisy; a finite reliability table cannot prove exact calibration. No coefficient uncertainty formula should be transferred from homoscedastic linear Gaussian regression to logistic regression without its own derivation and conditions.

::: figure #fig-26-3
Gaussian response likelihood yields squared residuals; Bernoulli response likelihood yields logistic log loss. Fitted mean uncertainty and future-outcome uncertainty are different targets.
:::

::: check
What model gives least squares as MLE? Why is a prediction interval wider than a mean interval under independent noise? Does convex logistic loss ensure a finite unpenalised optimum?
:::
::: answer
Independent common-variance Gaussian errors conditional on the design. A new outcome adds its own noise variance. Separation can send coefficients towards infinity, so a convex objective need not attain its infimum at finite coefficients.
:::

## Data splits, model selection and simultaneous inference {#s6}

Training data fit parameters. Validation data guide model, penalty and stopping choices. A final test estimates performance of the selected procedure on an independent target sample, with all choices frozen before inspection. Reusing test outcomes to tune converts that sample into selection data. Renaming a file or computing a standard error afterwards does not undo dependence between selected choices and its outcomes. A clean final evaluation requires an untouched sample or a justified selection-aware procedure.

Preprocessing belongs inside this separation. Estimate standardisation, imputation, feature selection and learned transformations from the training portion of each split, then apply them unchanged to the validation and test sets. Using test outcomes in feature selection leaks the answer directly; using its features in fitted preprocessing can also change the claimed inductive protocol. Some transductive settings intentionally use unlabelled target inputs, but that is a different specified task. Cross-validation must keep group or temporal structure intact and refit preprocessing in each training fold.

Cross-validation averages held-out fold results to support a model-selection estimate, but folds share training data, so fold scores are generally dependent. Their empirical standard deviation divided by the square root of the number of folds is not automatically a valid independent-replicate standard error. Nested cross-validation separates inner tuning from outer evaluation when that whole selected pipeline is the target. Its interpretation still depends on the population, unit and split mechanism; more folds do not remove distribution shift or leaked subject identity.

::: worked title="Choosing the best noisy validation score creates optimism"
Fifty synthetic candidates each have true accuracy $0.5$. With 100 independent validation outcomes per candidate, Lab 3 selects one with observed validation accuracy $0.63$. Its accuracy on 2,000 fresh test outcomes is $0.4935$. The selected high value partly reflects selection noise. This particular trace is illustrative, while the mathematical issue is that maximising noisy estimates changes the sampling distribution of the reported score.
:::

For $m$ prespecified valid tests, each at level $\alpha/m$, the union bound limits the probability of at least one false rejection to $\alpha$. This Bonferroni guarantee does not require independent test outcomes. It does require each p-value or test to be valid for its own null, and an appropriately covered family. With $m=20$ and overall $\alpha=0.05$, each threshold is $0.0025$. Unrecorded adaptive searches, outcome switching or repeated optional stopping are not automatically covered by a fixed-family statement. Other multiplicity goals such as false discovery rate are different quantities and require different procedures.

The same argument applies to confidence intervals. If each of $m$ intervals has a probability of missing its target of at most $\alpha/m$, all cover simultaneously with probability at least $1-\alpha$. For means of independent observations in $[0,1]$ the corresponding radius uses $\log(2m/\alpha)$, as derived in Module 24. A wide conservative bound is a valid sufficient statement rather than an exact practical requirement. Preserve the distinction between a fixed model's held-out accuracy, a selected model's validation result and a simultaneous statement over a declared family. Module 30 develops the finite-class learning bound from this same logic.

::: figure #fig-26-4
Training, validation and final test serve different decisions. Fit transformations within training folds, freeze the selected pipeline, and report the final effect and uncertainty on an untouched target sample.
:::

An experimental report should include the question, estimand, independent units, sampling/assignment design, fixed primary analysis, exclusions, multiplicity plan, effect estimate, interval/test interpretation and limitations. Include numerical reproducibility without implying a seed guarantees population validity. Observational association, statistical significance, calibrated prediction and causal effect are distinct conclusions. A clear report states exactly which was established and which assumptions its evidence actually supports.

::: check
Why does test-based tuning invalidate an untouched-test claim? Is fold independence guaranteed? What does Bonferroni need beyond its arithmetic threshold?
:::
::: answer
The selected pipeline becomes dependent on the test outcomes. Shared training data generally make fold scores dependent. Bonferroni needs individually valid tests and a covered family; it cannot fix wrong sampling units or an unlisted adaptive search.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| A 95% confidence interval assigns probability $0.95$ to this fixed parameter. | Coverage describes repeated interval construction. |
| Every nominal Wald interval has exact coverage. | Rare-event plug-in intervals can fail badly. |
| A p-value is the chance $H_0$ is true. | It measures how extreme the statistic would be under the stated null model. |
| Nonrejection proves equality. | Power and equivalence targets require separate reasoning. |
| More bootstrap samples create more subjects. | They reduce simulation noise only. |
| Equal means justify all label permutations. | Full exchangeability or an assignment null is needed. |
| A regression coefficient automatically shows a cause. | Causal interpretation requires design and assumptions. |
| Cross-validation fold scores are independent observations. | Training sets typically overlap. Scores can be dependent. |
| A final test can guide stopping and remain untouched. | Using outcomes for selection changes its role. |

## Three reproducible labs {#labs}

### Lab 1 · Bootstrap and exact permutation {#lab1}

{{LAB:lab1}}

Enumerate the 70 assignments, including repeated-valued but distinct indices. Compare the null distribution with the bootstrap estimator distribution and state each method's assumptions.

### Lab 2 · Regression residuals and probability calibration {#lab2}

{{LAB:lab2}}

Derive both objectives and gradients first. Check how closely the fitted coefficients satisfy the normal equations, state the assumptions behind their standard errors and interpret the held-out calibration bins without claiming exact calibration.

### Lab 3 · Coverage, selection and independent units {#lab3}

{{LAB:lab3}}

Explain the poor coverage for rare events, the optimism of the selected score and the understated standard error from treating copied rows as independent. A printed coverage rounded to 1.000000 is a numerical display, not a claim that the procedure never misses.

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 are required; optional Exercises 13–14 add 35 minutes beyond the twelve-hour schedule.

::: exercise #e1 level=1 kind=calculation minutes=7
Given $n=100$ IID Gaussian observations with known $\sigma=2$ and observed mean 5, construct and interpret the exact 95% confidence interval for the mean.
:::
::: solution
The half-width is $1.959964\cdot2/10\approx0.391993$, so the interval is about $[4.608007,5.391993]$. Under the stated model the procedure covers the true mean $\mu$ with probability $0.95$ over repeated samples. This is a statement about the procedure's coverage.
:::

::: exercise #e2 level=1 kind=calculation minutes=7
Give a Hoeffding 95% interval for 100 IID Bernoulli trials with no success. Contrast the plug-in Wald interval.
:::
::: solution
The radius is $r=\sqrt{\log(40)/200}\approx0.135810$. Intersecting $[-r,r]$ with $[0,1]$ gives approximately $[0,0.135810]$. The Wald interval collapses to $\{0\}$, which misses every positive rate.
:::

::: exercise #e3 level=1 kind=calculation minutes=7
Twenty prespecified tests must control the familywise error rate at $0.05$. Give the Bonferroni threshold. Do the tests need to be independent?
:::
::: solution
Use $0.05/20=0.0025$ for each test. Each true null then has rejection probability at most $0.0025$. By the union bound, the probability of at least one false rejection is at most $0.05$, regardless of dependence between tests.
:::

::: exercise #e4 level=1 kind=calculation minutes=7
For positive and negative labels at $z=\log 3$, calculate logistic losses and derivatives.
:::
::: solution
The fitted probability is $s(z)=3/4$. Differentiating $\log(1+e^z)-yz$ gives $s(z)-y$. For $y=1$ the loss is $\log(4/3)$ and the derivative is $-1/4$. For $y=0$ the loss is $\log4$ and the derivative is $3/4$.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Derive an exact confidence interval for a Gaussian mean by inverting the sampling event for known $\sigma$. Derive the Hoeffding interval for independent observations in $[0,1]$ with a common mean.
:::
::: solution
For an IID Gaussian sample the pivot $Z=\sqrt n(\bar X-\mu)/\sigma$ is standard normal. Choose $z$ with $P(|Z|\le z)=1-\alpha$. The event is equivalent to $\bar X-z\sigma/\sqrt n\le\mu\le\bar X+z\sigma/\sqrt n$, proving exact coverage. For the bounded sample, Hoeffding gives $P(|\bar X-\mu|\ge r)\le2e^{-2nr^2}$. Equating the bound to $\alpha$ gives $r=\sqrt{\log(2/\alpha)/(2n)}$. Intersecting the interval with $[0,1]$ preserves coverage of at least $1-\alpha$.
:::

::: exercise #e6 level=2 kind=proof minutes=15
Derive the variance of a paired difference. Apply it to the shared-difficulty example with common variance 9 and independent noise terms of variance 1 each.
:::
::: solution
Expanding the square of the centred difference gives $\operatorname{Var}(A-B)=\operatorname{Var}(A)+\operatorname{Var}(B)-2\operatorname{Cov}(A,B)$. The marginal variances are both 10 and the covariance is 9, so the difference has variance 2. For $n$ independent pairs, the mean difference has variance $2/n$ and standard error $\sqrt{2/n}$. With separate independent groups of size $n$, the variance would be $20/n$.
:::

::: exercise #e7 level=2 kind=proof minutes=15
Assuming conditionally independent labels, derive the logistic negative log-likelihood and gradient. Show that the Hessian is positive semidefinite.
:::
::: solution
Write $s_i=s(z_i)$. The negative log-likelihood is $-\sum_i[y_i\log s_i+(1-y_i)\log(1-s_i)]=\sum_i[\log(1+e^{z_i})-y_i z_i]$. Its derivative in $z_i$ is $s_i-y_i$, so the gradient is $X^\top(s-y)$. Since $s'(z_i)=s_i(1-s_i)=w_i\ge0$, the Hessian $H=X^\top\operatorname{diag}(w_i)X$ satisfies $v^\top Hv=\sum_i w_i(x_i^\top v)^2\ge0$. Under separation the infimum need not be attained.
:::

::: exercise #e8 level=2 kind=application minutes=12
Compute the exact permutation p-value for the example with four observations per group. State the null hypothesis and how ties are counted.
:::
::: solution
Of the $\binom84=70$ index splits, let $S$ be the sum of the four values assigned to group $A$. The difference is $(2S-20)/4$, so include $S\le6$ or $S\ge14$. The low sets are $(0,1,2,2)$ once and $(0,1,2,3)$ four times, since both 2 and 3 occur twice. Their complements give five high sets. Thus $p=10/70=1/7$ under exchangeable labels or uniform balanced assignment with a sharp no-effect null. Equal means alone do not suffice.
:::

::: exercise #e9 level=2 kind=application minutes=12
Write a paired model-evaluation protocol for 100 independently sampled subjects, each with ten correlated variants.
:::
::: solution
Fix the two models and primary subject-level aggregate before evaluation, keep each subject's variants together, compare model aggregates within subjects, and analyse the 100 independent differences. Resample subjects/pairs rather than individual variants. State the target population and whether uncertainty is conditional on fixed trained models; separate retraining-seed variation if claimed.
:::

::: exercise #e10 level=2 kind=application minutes=12
Derive fitted-mean versus prediction-error variance for an independent new outcome at fixed $x_0$ under the full-rank homoscedastic linear model.
:::
::: solution
From $\operatorname{Cov}(\hat\beta\mid X)=\sigma^2(X^\top X)^{-1}$ the variance of $x_0^\top\hat\beta$ is $\sigma^2x_0^\top(X^\top X)^{-1}x_0$. The prediction error is $x_0^\top(\beta-\hat\beta)+\varepsilon_0$. Independence adds $\sigma^2$ to the variance, giving $\sigma^2[1+x_0^\top(X^\top X)^{-1}x_0]$.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=12
A pipeline standardises all data before cross-validation and uses the final test score to decide when to stop training. Repair it.
:::
::: solution
Fit standardisation within each training fold and apply it unchanged to its held-out portion. Choose the stopping rule and other settings using validation data or inner folds. Freeze the pipeline before an independent final test; outcomes already used for selection cannot be called untouched evaluation.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=12
An analyst bootstraps copied rows separately, interprets a p-value as $P(H_0\mid\text{data})$ and treats failure to reject as proof of equality. Correct all three errors.
:::
::: solution
Resample independent subjects or clusters and recompute the estimator. A p-value gives a tail probability under the null. Posterior odds require prior odds and models under both hypotheses. Failure to reject may reflect low power. Demonstrating practical equivalence requires a prespecified tolerance and a test designed for that purpose.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Derive the one-sided Gaussian power function for known $\sigma$ and explain how quadrupling $n$ changes its signal term.
:::
::: solution
Reject when $\bar X>\mu_0+z_{1-\alpha}\sigma/\sqrt n$. Under $\mu=\mu_0+\Delta$, subtract this alternative mean and divide by $\sigma/\sqrt n$ to obtain power $1-\Phi(z_{1-\alpha}-\Delta\sqrt n/\sigma)$. Quadrupling $n$ doubles the signal term. Planning requires choosing $\Delta$ and the sampling model before observing the effect.
:::

::: exercise #e14 level=3 kind=extension minutes=20
Construct simultaneous confidence intervals for $m$ prespecified means, each based on $n$ IID observations in $[0,1]$, using the union bound, and explain why unrecorded adaptive model searches need more analysis.
:::
::: solution
With $r=\sqrt{\log(2m/\alpha)/(2n)}$, use $[\bar X_j-r,\bar X_j+r]\cap[0,1]$ for each mean. Hoeffding bounds each failure by $\alpha/m$, so the union bound gives simultaneous coverage at least $1-\alpha$. Cross-interval independence is unnecessary. The family must be specified or otherwise validly covered; unlimited data-dependent searches introduce additional events outside this fixed-list guarantee.
:::

## Ten-question self-check {#quiz}

```quiz
? What does confidence coverage refer to?
- [x] The probability that the interval contains the fixed parameter over repeated samples
- [ ] Posterior probability without a prior
- [ ] The fraction of observations inside one realised interval
> The random endpoints are the sampling object; the parameter is fixed in this interpretation.

? A zero-success Wald interval collapses. What follows?
- [ ] The true rate must be zero
- [x] The approximation can have poor rare-event coverage
- [ ] Clipping automatically gives exact coverage
> Positive rare rates can produce zero successes with high probability.

? In the simple-null test, what is the p-value?
- [ ] $P(H_0\mid\text{data})$
- [ ] The probability of the exact observed dataset
- [x] The probability under the null of a result at least as extreme as the observed one
> The statistic, extremeness, null and sampling design must be stated.

? Does failure to reject establish equality?
- [x] No, a low-powered test can miss a real difference
- [ ] Exact equality always
- [ ] That every effect is practically irrelevant
> A low-powered experiment can fail to detect a meaningful difference.

? What is resampled in an IID paired comparison?
- [ ] Separate rows from each method with pairing discarded
- [x] Whole independent pairs or their differences
- [ ] Individual measurements sampled from the pooled methods
> Preserve the within-unit dependence while representing cross-unit sampling.

? Do equal means alone justify unrestricted label permutations when the group distributions differ?
- [ ] Always
- [ ] If the histogram is smooth
- [x] No, the stated test needs exchangeability or a valid randomisation design under the null
> Equal means alone do not imply null-invariant relabelling.

? Which regression quantity adds new observation noise?
- [x] Variance of the prediction error for a new outcome
- [ ] Fitted-mean variance alone
- [ ] The optimiser's iteration count
> Predicting an independent outcome adds its noise variance $\sigma^2$ to the uncertainty in the fitted mean.

? Can the same test outcomes guide early stopping and count as an untouched evaluation?
- [ ] Yes if the seed is fixed
- [x] No, that makes them selection data
- [ ] Yes if enough decimals are reported
> Selection creates dependence between the pipeline and those outcomes.

? What does Bonferroni control of the familywise error rate require?
- [ ] Independent test outcomes in every case
- [ ] Only dividing $\alpha$ by $m$
- [x] Individually valid tests covering the prespecified family
> The union bound needs no cross-test independence, but cannot repair invalid individual models.
```

<div class="free-response" data-free-response data-key="math-series:m26:q10">
<label for="q10-response">10. Write a protocol comparing two fixed models on independent subjects with repeated variants. Specify the estimand, pairing, split/resampling units, effect and uncertainty analysis, null-tail interpretation and multiplicity plan. Explain why a small p-value, nonrejection or observational regression alone does not establish a causal or practical conclusion.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State the target, design, independent units, primary analysis and interpretation before results."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I separated coverage, null tails, effect size, selection and causal assumptions.</label>
</div>

::: answer
Use training and validation data to freeze the two models. Let the estimand be the population mean difference in accuracy across subjects. Sample subjects independently from that population and keep each subject in one split. Average accuracy across variants within each subject, then form the paired differences. Report the mean difference in percentage points and a confidence interval from resampling whole subjects, stating that bootstrap coverage is approximate. Prespecify a two-sided test of zero mean difference and use Bonferroni thresholds if testing several primary outcomes. The p-value measures extremeness under the null. Compare the interval with a meaningful effect threshold, since significance alone says little about practical size and a low-powered test can miss a real difference. A causal interpretation would require further design assumptions.
:::

## Guided reading {#reading}

Use [MIT's classical inference lesson](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/pages/unit-iv/lecture-24/) and the authors' [Introduction to Statistical Learning](https://www.statlearning.com/), chapters on regression, resampling and multiple testing. The exact elementary coverage, paired variance and logistic derivatives are derived in this lesson.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Inference: which repeated experiment defines coverage or a null tail? |
| Session 4 · 20 minutes | Resampling and model selection: what units and fitting decisions must remain inside each split? |

## Review and next steps {#summary}

Invert a sampling event into a confidence interval, define a valid null tail, derive paired variance and regression objectives, and write a protocol that keeps model selection separate from evaluation. Explain the assumptions of each resampling method and which causal conclusions it cannot supply.

**Exit task:** explain why a zero-width Wald interval can be misleading, repair a benchmark that treats copied rows as independent and replace a stopping rule tuned on test data. Report an effect estimate, the number of independent units and how you quantified uncertainty.

**Ready to move on:** you can defend a statistical evaluation procedure and its limits. Information theory next connects probability models, coding and log-loss objectives. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $C(X)$ / coverage | Random confidence set / sampling inclusion probability | 置信集、覆盖率 |
| $H_0$ / $\alpha$ / power | Null / Type I bound / alternative rejection probability | 原假设、显著性水平、功效 |
| Estimand / effect | Target quantity / difference in meaningful units | 目标量、效应 |
| Pair / cluster | Matched unit / dependent group | 配对、簇 |
| Bootstrap / permutation | Empirical resampling / null-invariant transformation | 自助法、置换 |
| $\beta$ / residual | Regression coefficient / fitted error | 回归系数、残差 |
| Calibration / prediction | Frequency agreement / future outcome modelling | 校准、预测 |
| Validation / final test | Selection sample / frozen-pipeline evaluation | 验证、最终测试 |
