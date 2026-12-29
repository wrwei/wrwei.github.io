## Learning targets, hypothesis classes, and splits {#s1}

A learning algorithm receives observations and produces a predictor. To evaluate it mathematically, specify an input space, an output space, a loss and a distribution $P$ over examples $Z=(X,Y)$. A hypothesis class $H$ is a set of allowed prediction rules. Population risk $R_P(h)=\mathbb E_P[\ell(h,Z)]$ measures expected loss on a new draw from $P$. Empirical risk $\hat R_S(h)=n^{-1}\sum_{i=1}^n\ell(h,Z_i)$ averages loss on the observed sample $S$ of size $n$. These are different quantities even when the same loss formula appears in both.

The sample model matters as much as the algorithm. In this chapter's finite-class concentration argument, the $n$ observations are independent draws from the same $P$, the candidate rules are fixed before those observations, and each loss lies in $[0,1]$. Zero-one classification error satisfies that range. Squared error and negative log-likelihood do not generally satisfy it. One cannot substitute an unbounded loss into the same Hoeffding formula without additional assumptions or a declared transformation of the evaluated quantity.

Different training samples or optimiser seeds can produce different predictors. Once it is fixed independently of a fresh test sample, condition on its training history and analyse test loss using the fixed-predictor law. The test estimate then describes its risk under the test-generating distribution. It does not automatically assess a future distribution with different labels, prevalence, inputs, or collection processes. Independence refers to the sampling units; copied images, shared patients, or repeated records can invalidate a row-count argument.

Training fits parameters and transformations. Validation selects such choices as penalties, widths, component counts and stopping times. Final test data estimate the risk of the frozen result. Calling a repeatedly inspected dataset "test" does not preserve its independence from model choice. Choosing a threshold, feature transformation or reporting rule using test outcomes is also selection. Establish a complete evaluation protocol, including the metric and threshold, before inspecting the final labels. A new test claim requires a fresh evaluation or a justified procedure accounting for adaptation.

Empirical risk minimisation (ERM) chooses an element whose sample risk is smallest in $H$. It does not say that training risk equals population risk or that the class contains the best possible predictor. A finite class can impose useful inductive structure, while an excessively flexible class can match accidental training patterns. Distinguish approximation limitations of the class, sample variation of its estimates, and optimisation error when the algorithm does not find the empirical minimum. These limitations require different mathematical and experimental evidence.

::: worked title="A selected validation winner at chance"
Let $X$ have $M$ independent fair-bit coordinates and let $Y$ be an independent fair bit. Set $h_j(X)=X_j$. Every rule has population accuracy $0.5$. Conditional on the validation labels, each rule's number of correct predictions has the same $\operatorname{Binomial}(n,1/2)$ distribution. The counts are conditionally independent because the feature columns are independent. Their joint law does not depend on the labels, so they are independent unconditionally too. This explains why Lab A can draw the counts directly without constructing the data matrix. The expected validation maximum grows as we add candidates. With $n=100$ validation examples and $M=200$ rules, the simulated mean selected validation accuracy is about $0.637$, while an independent test average stays near $0.5$.
:::

In this example the candidate rules are fixed in advance. Only the sample used to score them changes from run to run. If a collection of trained candidates was produced using separate training data, condition on that training data and apply validation bounds to its fixed candidate set. If candidates were constructed after seeing the very sample being bounded, merely counting the final shortlist is not enough. One must control the larger search or its data dependence; the reported value of $M$ alone does not describe the search.

Conditioning on a training history is useful because it makes a precise independence claim. The pool can depend arbitrarily on training labels while the fresh validation rows retain their IID distribution. The conditional failure probability is then bounded for every eligible training history; averaging over those histories preserves the bound. Conversely, if a candidate uses validation labels in preprocessing or target encoding, the pool is no longer fixed under this conditioning. A technical split name cannot override the information actually used by the algorithm. Trace dependencies in the full fitting procedure, including transformations and human selection decisions.

::: check
Can the finite-class $[0,1]$ bound below be applied unchanged to unrestricted log-loss? Does selecting a rule from a fixed finite list create a second obstacle to a uniform bound?
:::
::: answer
Unrestricted log-loss is unbounded, so the stated range assumption fails. A simultaneous bound does allow selection within a predeclared list. Constructing new candidates from the same evaluation data requires a separate argument.
:::

::: figure #fig-30-1
Selection and estimation have different roles; the final frozen predictor needs independent evaluation.
:::

## From a fixed-model bound to uniform convergence {#s2}

For a fixed $h$ with IID losses in $[0,1]$, the two-sided Hoeffding bound gives $\Pr(|\hat R_S(h)-R_P(h)|\ge\epsilon)\le 2e^{-2n\epsilon^2}$ for every $\epsilon>0$. Module 24 introduced this concentration result with its assumptions. It controls one predeclared predictor. Choosing the winner after examining the sample requires a further step. A union bound turns this result into a simultaneous statement over a finite predeclared class without assuming different models' loss estimates are independent of one another.

Let $H$ contain $M\ge1$ rules. For each rule define the bad event that its empirical risk differs from population risk by at least $\epsilon$. If any rule is bad, the union of these $M$ events occurs. Subadditivity bounds its probability by the sum of their probabilities, at most $2M e^{-2n\epsilon^2}$. Set this expression to $\delta\in(0,1)$ and solve for $\epsilon$. With probability at least $1-\delta$, every rule then satisfies $|\hat R_S(h)-R_P(h)|\le\epsilon_\delta$. Natural logarithms appear because the exponential bound uses base $e$.

$$\Pr\!\left(\sup_{h\in H}|\hat R_S(h)-R_P(h)|\ge\epsilon\right)\le 2M e^{-2n\epsilon^2},\qquad \epsilon_\delta=\sqrt{\frac{\log(2M/\delta)}{2n}}.$$

Now let $\hat h$ minimise empirical risk and $h_*$ minimise population risk in the finite class. Suppress the subscripts $S,P$ and put $\epsilon=\epsilon_\delta$. On the simultaneous good event we have $R(\hat h)\le\hat R(\hat h)+\epsilon\le\hat R(h_*)+\epsilon\le R(h_*)+2\epsilon$. The middle step is exactly the ERM property. If optimisation is within $\tau$ of the empirical minimum, add $\tau$ to this upper bound. The comparison is with the best member of $H$. A bound on estimation error leaves approximation error unresolved.

The simultaneous bound applies to a rule $\hat h$ chosen using $S$ because it covers every member of $H$ at once. Changing $H$ after observing $S$ needs a separate argument. The sample size $n$ must count independent observations from the specified population, and $M$ must count the entire fixed class or independently constructed candidate pool. Scores for different models may be correlated. Correlation between sample rows, however, violates the independence assumption in the fixed-model Hoeffding bound.

::: worked title="A sufficient radius and sample count"
For $M=20$, $n=1000$ and $\delta=0.05$, we have $\log(2M/\delta)=\log 800$, giving a radius of approximately $0.057813$. For a radius of at most $0.05$ this formula requires $n\ge\lceil\log(800)/(2\cdot 0.05^2)\rceil=1337$. This is a sufficient worst-case bound. It does not claim that exactly 1337 rows are necessary or that actual error equals $0.05$. ERM's excess-risk conclusion uses twice the radius. To certify excess at most $0.05$ for an exact empirical minimiser, ask for radius $0.025$ and use $n\ge5348$.
:::

A radius exceeding one can be truncated to one for the difference between risks in $[0,1]$, but this supplies no useful discrimination between models. A large loose bound is neither proof that learning fails nor evidence of a precise required practical dataset size. Report the theorem's target event, loss range and confidence alongside its number. Confidence refers to repeated sample probability; it is not posterior probability assigned to a realised fixed unknown risk unless a Bayesian model is separately specified.

For loss in $[a,b]$ with $b>a$, apply the unit-range theorem to $(\ell-a)/(b-a)$, then multiply the radius by $b-a$. A constant loss has no sampling error. If the model ensures every candidate assigns probability at least $q_{\min}>0$ to the true label almost surely under $P$, its NLL lies between zero and $-\log q_{\min}$. This requires a population assumption. The smallest observed probability in one sample cannot establish it. Enforcing a floor or clipping changes the evaluated model or loss and must be disclosed. Without a bound, a confident wrong prediction can produce arbitrarily large NLL.

For a countable class, one can assign predeclared positive weights $\pi_h$ summing to one and give each rule failure budget $\delta\pi_h$. Union bounding yields rule-specific radii $\sqrt{\log(2/(\delta\pi_h))/(2n)}$. This illustrates how a declared complexity preference affects a simultaneous guarantee. We do not derive general infinite-class results here. Simply replacing $M$ by an informal number of parameters is unjustified, and discretising a continuous class requires an approximation argument connecting grid rules to off-grid risks.

::: check
Which step needs independent examples? Why may the $M$ model scores still be dependent?
:::
::: answer
Event subadditivity is valid for dependent model events. IID examples enter each model's Hoeffding bound; the union step cannot repair a false premise for those individual bounds.
:::

## Squared-loss bias, variance, and irreducible noise {#s3}

Bias–variance decomposition makes a different statement from a concentration bound. Fix an input $x$ and let $\hat f_D(x)$ vary over random training data $D$, including optimiser randomness if specified. Write a fresh label as $Y=f_*(x)+\varepsilon$ with $f_*(x)=\mathbb E[Y\mid X=x]$. At this $x$ suppose the noise has conditional mean zero, variance $\sigma^2(x)$ and is independent of the fitting history. Put $m(x)=\mathbb E_D\hat f_D(x)$. The bias is $m(x)-f_*(x)$ and the prediction variance is $\mathbb E_D[(\hat f_D(x)-m(x))^2]$. Assume finite second moments.

Expand $\hat f_D-Y=(\hat f_D-m)+(m-f_*)-\varepsilon$. Taking the expectation of its square leaves the three squared terms. The cross term between $\hat f_D-m$ and the fixed bias vanishes by centring. Noise cross terms vanish through conditional mean zero and independence from $D$. Therefore expected fresh squared error equals prediction variance plus squared bias plus $\sigma^2(x)$. Integrating over a specified input distribution gives a population decomposition if the required moments are integrable.

$$\mathbb E_{D,Y|x}(\hat f_D(x)-Y)^2=\operatorname{Var}_D(\hat f_D(x))+(\mathbb E_D\hat f_D(x)-f_*(x))^2+\sigma^2(x).$$

This is an exact identity under the stated model, not a theorem that model size monotonically increases variance or that a particular regulariser always improves total risk. A penalty changes the fitted prediction's distribution and can reduce variance while increasing bias. Different sample sizes, noise levels, algorithms and classes can change both. A flexible interpolating model can behave well or badly depending on structure. Training error alone does not identify these population components, and one split cannot directly measure a training-distribution expectation.

Optimiser seed variation conditional on a fixed training dataset measures only the variability due to that algorithmic randomness. Across new training datasets, additional sampling variation appears. Here $D$ denotes just the data, with the seed treated separately. The law of total variance separates $\mathbb E_D\operatorname{Var}_{\mathrm{seed}}(\hat f\mid D)$ from $\operatorname{Var}_D\mathbb E_{\mathrm{seed}}(\hat f\mid D)$. Repeating seeds on one dataset cannot establish the second term, and repeating dependent splits does not create independent future observations. Distinguish uncertainty about the evaluation sample from variability of the fitting procedure.

::: worked title="A scalar shrinkage trade-off"
Suppose a training estimate $T$ has mean $\theta$ and variance $v$. Use $aT$ as the predictor for a fixed $a$. Its bias is $(a-1)\theta$ and variance $a^2v$. For an independent fresh label with mean $\theta$ and variance $\sigma^2$, the risk is $(a-1)^2\theta^2+a^2v+\sigma^2$. At $\theta=1$ and $v=0.25$, shrinkage with $a=0.8$ gives $0.04+0.16=0.20$ before fresh noise, compared with $0.25$ at $a=1$. At $\theta=4$ the same shrinkage gives $0.64+0.16=0.80$ and is worse. The benefit depends on the target and the variance.
:::

The identity is specific to squared error and a squared-distance target. Classification error and log-loss have different geometry; do not relabel their observed errors as the same bias and variance components. For Bernoulli log-loss, Module 27 instead relates expected NLL to entropy plus a KL mismatch, where support and the conditional prediction distribution matter. Distinguish an identity of risk from a confidence statement about estimating it and from an optimisation statement about reducing training loss.

A polynomial interpolation example is a useful diagnostic. Nine equally spaced observations can determine a degree-eight polynomial with essentially zero training residual, while between those points the fit oscillates. Lab C compares it with degree two against a known smooth function on a dense deterministic grid. The higher degree has lower training error but larger grid error in this example. The grid calculation is approximation evidence for that function and domain, rather than an IID confidence estimate or a universal verdict on high-degree models.

The target conditional mean $f_*$ minimises expected squared error pointwise: for any fixed prediction $a$, $\mathbb E[(a-Y)^2\mid X=x]=(a-f_*(x))^2+\sigma^2(x)$. This follows by the same centred-noise expansion without training randomness. A hypothesis class may be unable to represent that mean, creating approximation error even with infinite data and perfect optimisation. Choosing a model is therefore not solely a contest between empirical fit and an estimation radius. State which target the class approximates and whether the loss expresses the application's cost before interpreting a capacity trade-off.

::: check
Does running ten optimiser seeds on one dataset measure the full training-data variance in the decomposition?
:::
::: answer
No. It probes conditional algorithmic variation. Random training datasets contribute another variance term, and fresh-label noise is separate again.
:::

## Capacity, VC intuition, and distribution shift {#s4}

Cardinality is a convenient capacity measure for finite $H$, but many useful classes have infinitely many parameter values. For binary predictions, a class shatters a finite input set if it can realise every possible binary labelling of those points. Its VC dimension is the largest size of a shattered set, or infinite if no finite maximum exists. This definition concerns representable patterns, not successful optimisation, observed training accuracy, or the raw number of numerical parameters.

Consider thresholds $h_t(x)=\mathbf 1\{x\ge t\}$, with fixed orientation. Any single real point can receive either label by placing $t$ below or above it, so one point is shattered. For any two ordered points $x_1<x_2$, the labels $(1,0)$ are impossible: assigning one to $x_1$ requires $t\le x_1$, which also assigns one to $x_2$. Thus no two-point set is shattered and this class has VC dimension one, despite its infinitely many possible thresholds. This complete example explains why infinite cardinality need not prevent learnability.

VC-based uniform convergence results require more machinery and are named here rather than proved. Their statements include a sample model, a loss setting, and confidence/complexity terms. For modern large networks, a crude parameter-count bound can be extremely loose; useful analysis may involve norm constraints, margins, stability, compression or data-dependent complexity. This introductory module does not establish a universal explanation for neural-network generalisation. Do not convert a suggestive capacity narrative into a theorem outside the conditions actually proved.

Distribution shift changes the population being evaluated. Under source $P$ and target $Q$, risks $R_P(h)$ and $R_Q(h)$ can differ even for a perfectly measured fixed predictor. **Covariate shift** changes the input distribution and preserves the conditional law of $Y$ given $X$. **Label shift** changes class proportions while preserving the conditional law of $X$ given $Y$. A change in the conditional law of $Y$ given $X$ is often called **concept shift**. These descriptions can overlap. Source confidence intervals quantify sampling variability under $P$. They do not constrain every future $Q$.

If $Q$ is absolutely continuous with respect to $P$, importance weighting can express target risk as $\mathbb E_P[w(Z)\ell(h,Z)]$ with density ratio $w=dQ/dP$. Missing source support prevents this direct representation. Even where it is possible, weights may be large, unknown or estimated; their range and variance change the concentration problem. Under covariate shift with a preserved conditional law, an input-density ratio suffices, but an incorrect shift assumption invalidates the correction. A formula is not evidence that weights can be estimated accurately from limited data.

::: worked title="Perfect source performance, failed target performance"
Let $X$ take the values $-1$ and $1$ with equal probability. In the source population $Y$ is a binary label equal to one exactly when $X=1$, so $h(X)=\mathbf 1\{X>0\}$ has accuracy one. In the target population keep the distribution of $X$ but reverse the labels. The same predictor now has accuracy zero. No matter how many independent source observations we collect, the source Hoeffding bound concerns the original label mechanism.
:::

Class prevalence can change the meaning of accuracy even without a dramatic feature example. An always-zero predictor has accuracy $0.95$ when class one has prevalence $0.05$, but accuracy $0.05$ when that prevalence rises to $0.95$. Conditional sensitivity and specificity, probability calibration, log-loss, and the chosen decision cost answer different questions. Report the population and metric needed by the application. A metric can be calculated exactly on a finite dataset while still being a misleading summary of the intended deployment task.

::: check
Why does the infinite class of real thresholds have finite VC dimension? In the example with reversed labels, which distribution changes, and why does the source guarantee fail to transfer?
:::
::: answer
The fixed orientation rules out the labelling $(1,0)$ on any ordered pair. In the reversal example both marginal distributions are unchanged, but the conditional law of $Y$ given $X$ is reversed. This is concept shift. The source guarantee concerns risk under the original joint law.
:::

## Feature maps, PSD kernels, and kernel ridge {#s5}

A feature map $\phi$ sends an input to a vector in a real inner-product space. Define $k(x,z)=\langle\phi(x),\phi(z)\rangle$. For finite inputs $x_i$, their Gram matrix $K_{ij}=k(x_i,x_j)$ is symmetric. For any coefficient vector $c$, $c^\top Kc=\|\sum_i c_i\phi(x_i)\|^2\ge0$, so it is positive semidefinite (PSD). A valid real inner-product kernel must have this property for every finite input set. A numerical PSD check on one dataset gives evidence about that set alone.

Take the two-dimensional map $\phi(t)=(1,t)$. Its kernel is $k(s,t)=1+st$. For inputs $0,1,-1$ the Gram matrix has rows $(1,1,1)$, $(1,2,0)$ and $(1,0,2)$, with eigenvalues $0,2,3$. Zero eigenvalues are allowed for a PSD matrix. Symmetry and positive diagonal entries alone are insufficient. The $2\times2$ matrix with diagonal entries one and off-diagonal entries two has eigenvalues three and minus one. Taking $c=(1,-1)$ gives $c^\top Kc=-2$, an exact certificate of failure.

The one-dimensional RBF kernel $k(s,t)=e^{-(s-t)^2/(2\ell^2)}$ is PSD for $\ell>0$. Factor it as $e^{-s^2/(2\ell^2)}e^{-t^2/(2\ell^2)}e^{st/\ell^2}$. Expand the final exponential. Its term of degree $r$ in $st$ yields the feature $\phi_r(t)=e^{-t^2/(2\ell^2)}(t/\ell)^r/\sqrt{r!}$. Thus $k(s,t)=\sum_{r\ge0}\phi_r(s)\phi_r(t)$. For finitely many inputs we can exchange the absolutely convergent exponential series with finite sums, obtaining $c^\top Kc=\sum_{r\ge0}(\sum_i c_i\phi_r(x_i))^2\ge0$. This proves validity of the scalar kernel in Lab B. Its length parameter declares an input scale and must be selected without test leakage.

Consider ridge regression in feature space, minimising mean half-squared error plus $\lambda\|w\|^2/2$ with $\lambda>0$. Decompose $w$ into the span of training feature vectors and its orthogonal complement. The complement cannot change training predictions and only adds squared penalty. Every optimum lies in the span, so write $w=\sum_i\alpha_i\phi(x_i)$. Substitution gives $\|K\alpha-y\|^2/(2n)+\lambda\alpha^\top K\alpha/2$. The same projection argument works in a Hilbert space because a finite-dimensional span is closed.

Set the gradient to zero to get $K(K\alpha-y)/n+\lambda K\alpha=0$. Since the objective is convex, one minimiser is given by solving $(K+n\lambda I)\alpha=y$. We have not cancelled $K$, which could be singular. Rather, the shifted matrix is positive definite because $K$ is PSD and $\lambda>0$. Other minimisers can differ by vectors in the nullspace of $K$, but their represented feature vector and predictions coincide. Use a linear solve. New predictions are $k_x^\top\alpha$, where $k_x$ contains similarities to the training inputs.

$$\alpha=(K+n\lambda I)^{-1}y,\qquad \hat f(x)=k_x^\top\alpha,\qquad K\succeq0,\ \lambda>0.$$

::: worked title="Two kernel-ridge observations"
Use $\phi(t)=(1,t)$ at $t=-1$ and $t=1$, giving $K=2I$ and $n=2$. Take $y=(-1,1)$ and $\lambda=0.5$. Then $K+n\lambda I=3I$, so $\alpha=(-1/3,1/3)$. At $x=2$, $k_x=(-1,3)$ and the prediction is $4/3$. The unregularised linear fit predicts two. The penalty on the feature weights shrinks the prediction. Here the constant feature is penalised too.
:::

The displayed inverse is a mathematical formula, not an instruction to form it in code. Dense kernel methods store $n^2$ entries and a generic dense solve costs $O(n^3)$ operations. A small explicit feature map can be cheaper. Kernel centring and an unpenalised intercept require their own training-fitted transformation. Lab B instead declares a fixed training-mean offset and fits centred residual targets, without claiming this is joint optimisation of a free intercept. A kernel's validity, numerical conditioning and population performance are three separate questions.

Kernel scaling also interacts with the penalty convention. Replace $k$ by $ck$ for $c>0$ and $\lambda$ by $c\lambda$. The shifted system gives new coefficients $\alpha/c$ and predictions remain unchanged, since the new similarity vector is $ck_x$. Changing kernel amplitude without changing $\lambda$ generally changes the fit. Likewise, changing input units without the corresponding RBF length changes similarities. Record amplitude, length, preprocessing and mean-versus-sum reduction as parts of the model. Comparing only a printed penalty number across different kernel scales does not compare equal regularisation strength.

::: figure #fig-30-2
A feature-map Gram matrix is PSD by a sum-of-squares identity; symmetry alone is weaker.
:::

::: widget name=learning
Compare a finite-class risk radius with a small valid or indefinite Gram matrix. Change independent sample count, candidate count and confidence, then inspect exact quadratic witnesses. The sample theorem and kernel validity are separate checks; passing either does not certify deployment performance.
:::

::: check
For $n>0$ and $\lambda>0$, why is $K+n\lambda I$ invertible even when a valid Gram matrix $K$ has a zero eigenvalue?
:::
::: answer
Its eigenvalues are those of $K$ shifted upwards by $n\lambda$. All are strictly positive because $K$ is positive semidefinite, $n>0$ and $\lambda>0$.
:::

## Margins and a qualified SVM introduction {#s6}

For labels $y_i\in\{-1,1\}$, a linear score $f(x)=w^\top\phi(x)+b$ predicts by its sign with a declared tie convention. For $w\ne0$ the signed distance to the hyperplane in feature space is $f(x_i)/\|w\|$, and the **labelled geometric margin** is $y_i f(x_i)/\|w\|$. A positive margin indicates a correct classification. Scaling $w,b$ by the same positive constant leaves the decision rule and geometric margin unchanged. The hard-margin problem requires $y_i f(x_i)\ge1$ for all $i$ and minimises $\|w\|^2/2$. Assume both classes occur and the data are separable in feature space.

To justify the distance, displace a feature vector by $d$ until its score becomes zero. Then $w^\top d=-f(x)$. Cauchy–Schwarz requires $\|d\|\ge|f(x)|/\|w\|$, with equality for $d=-f(x)w/\|w\|^2$. The shortest displacement lies in feature space and need not correspond to a possible displacement in the raw input domain after a nonlinear feature map. At $w=0$ the distance formula is undefined. Feasibility and slack can still be discussed through scores.

Nonseparable data, including opposite labels at the same feature vector, make hard-margin constraints infeasible. Soft margin introduces $\xi_i\ge0$ and requires $y_i f(x_i)\ge1-\xi_i$, minimising $\|w\|^2/2+C\sum_i\xi_i$ for $C>0$. Fix $w,b$ and minimise over the slacks. Each equals $\max(0,1-y_i f(x_i))$, the hinge loss. This gives an unconstrained convex objective. Multiplying by $1/(nC)$ connects it to mean hinge loss plus $\lambda\|w\|^2/2$ with $\lambda=1/(nC)$.

This introduction to the primal problem is self-contained for the AI route. The dual extension uses Module 20. Use Lagrange multipliers $\alpha_i\ge0$ for the margin constraints and $\mu_i\ge0$ for slack nonnegativity. Stationarity gives $w=\sum_i\alpha_i y_i\phi(x_i)$, $\sum_i\alpha_i y_i=0$ from the free intercept, and $C-\alpha_i-\mu_i=0$, hence $0\le\alpha_i\le C$. Subject to that box constraint and intercept equality, maximise $\sum_i\alpha_i-\tfrac12\sum_{i,j}\alpha_i\alpha_j y_i y_j K_{ij}$.

Convexity and a strictly feasible soft-margin point, such as $w=0$, $b=0$ and $\xi_i=2$, support strong duality under the standard Slater result from Module 20. The PSD kernel makes the dual quadratic concave. Complementary slackness says $\alpha_i(1-\xi_i-y_i f(x_i))=0$ and $\mu_i\xi_i=0$. A point strictly outside the margin on the correct side has $\alpha_i=0$. A support vector with $0<\alpha_i<C$ has $\mu_i>0$, hence zero slack and $y_i f(x_i)=1$. Lab B implements kernel ridge. Kernelising the SVM dual changes the feature representation, while its training margin still does not by itself prove a finite-class guarantee for an unrestricted infinite model class.

A useful final report connects the predictor's mathematical class, objective, optimisation, numerical implementation and evaluation. State whether a theorem is proved here, a named result used under assumptions, an exact finite calculation, or a diagnostic experiment. When a bound is loose, explain its sufficient nature. When a model overfits, identify the selection or approximation mechanism rather than infer a universal rule from one plot. The capstones next ask you to defend these distinctions in complete executable projects.

Comparative evaluation should preserve paired observations: two frozen predictors scored on the same independent test examples produce a per-example loss difference, whose variance depends on their covariance. Reporting two separate standard errors and assuming independence can misdescribe their difference. For bounded differences, rescale the actual difference range before concentration; for a bootstrap, resample independent example pairs together. This uses Module 26's experimental-unit discipline. The same principle applies when comparing a kernel model with a baseline: the shared test inputs support a paired comparison, while repeated tuning on those outcomes would turn the comparison into another selection stage.

::: worked title="Soft margin on two separable points"
Take features $-1,1$ with labels $-1,1$ respectively. Hard-margin constraints give $w-b\ge1$ and $w+b\ge1$, hence $w\ge1+|b|$. The minimum norm occurs at $w=1,b=0$. For the soft problem a minimiser has $b=0$ because replacing $b$ by $-b$ swaps the two hinge losses, and averaging cannot increase a convex objective. Now minimise $w^2/2+2C\max(0,1-w)$. On $w<1$ the derivative is $w-2C$, and on $w>1$ it is $w$. Thus $w=\min(1,2C)$. At $C=0.1$ this gives $w=0.2$. With $b=0$ both slacks are $0.8$, and the objective is $0.18$. The functional margins change while distances to the zero boundary stay one for this symmetric solution.
:::

::: figure #fig-30-3
Margin scale, slack and norm penalty are explicit parts of the soft-margin model.
:::
::: figure #fig-30-4
The risk report joins sample assumptions, class control, numerical validity and a frozen target evaluation.
:::

::: check
Is a positive-diagonal symmetric similarity sufficient for a kernel SVM, and does a large training margin alone supply the finite-class bound?
:::
::: answer
No to both. Kernel validity needs PSD quadratic forms on every finite set. The finite-class theorem also requires its bounded-loss, IID and controlled-class assumptions; an unrestricted margin model needs other justified capacity arguments.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| A fixed-model confidence bound covers any selected winner. | Control selection through a valid uniform or independent evaluation argument. |
| The union bound needs independent candidate scores. | It needs valid individual event bounds, not independent events. |
| Log-loss always lies in $[0,1]$. | It can be arbitrarily large; state a different guarantee. |
| The radius is the actual error or a necessary sample size. | It is a sufficient worst-case bound. |
| Bias–variance always has the same formula for every loss. | Specify squared loss, target and randomness. |
| Symmetric similarity with positive diagonal is a kernel. | Prove PSD quadratic forms. |
| A source guarantee still holds after the label mechanism changes. | Specify and evaluate the target law. |

## Labs on selection, kernels and model assumptions {#labs}

### Lab A · Selected optimism with known population risk {#lab1}

Use the pinned NumPy environment. Predict how the validation maximum changes with the predeclared candidate count. The exact binomial count simulation corresponds to independent fair-bit features and labels, so every rule still has population accuracy $0.5$. Report repeat averages separately from the one-sample uniform radius.

{{LAB:lab1}}

### Lab B · A kernel-ridge solve and frozen comparison {#lab2}

Generate independent synthetic observations for training (40), validation (25) and testing (25). Specify the units of $x$ and the training-only fixed offset. Select the RBF length and mean-objective penalty on validation, then evaluate the selected model and constant baseline on test once. PSD numerical tolerances are diagnostics supporting an analytically valid kernel.

{{LAB:lab2}}

### Lab C · Similarity, shift, and interpolation {#lab3}

Provide an exact indefinite quadratic witness, inspect a feature Gram matrix's tiny rounded eigenvalue, reverse a label mechanism, and compare polynomial interpolation on a dense deterministic grid. Explain why each result challenges a different assumption.

{{LAB:lab3}}

## Exercises with complete solutions {#exercises}

::: exercise #e1 level=1 kind=calculation minutes=7
Calculate the finite-class radius for $M=20$, $n=1000$ and $\delta=0.05$. How large a sample suffices for a radius of $0.05$?
:::
::: solution
The radius is $\sqrt{\log(800)/2000}\approx0.057813$. To certify radius $0.05$, take $n\ge\lceil\log(800)/(2\cdot0.05^2)\rceil=1337$. This is sufficient for simultaneous deviation control. Actual deviations can be much smaller.
:::
::: exercise #e2 level=1 kind=calculation minutes=7
For an unbiased estimator $T$ of $\theta=1$ with variance $0.25$, compare the squared-error risks of $aT$ at $a=1$ and $a=0.8$ before adding fresh noise.
:::
::: solution
At $a=1$ the variance is $0.25$ and the bias is zero. At $a=0.8$ the squared bias is $0.04$ and the variance is $0.64\times0.25=0.16$, giving a risk of $0.20$ before adding the same fresh noise variance to both. Changing $\theta$ changes the shrinkage bias.
:::
::: exercise #e3 level=1 kind=calculation minutes=7
Compute the Gram matrix for $\phi(t)=(1,t)$ at $t=-1$ and $t=1$. Find the ridge prediction at $x=2$ for $y=(-1,1)$ and $\lambda=0.5$.
:::
::: solution
With $K=2I$ and $n\lambda=1$, the coefficients are $\alpha=(-1/3,1/3)$. Since $k_x=(-1,3)$, the prediction is $k_x^\top\alpha=4/3$. The penalty includes the weight on the constant feature.
:::
::: exercise #e4 level=1 kind=calculation minutes=7
For $K$ with rows $(1,2)$ and $(2,1)$, compute $c^\top Kc$ for $c=(1,-1)$.
:::
::: solution
$Kc=(-1,1)$. Taking the dot product with $c$ gives $-2$. The matrix $K$ is symmetric with positive diagonal but indefinite, so it cannot be a Gram matrix of real inner-product features.
:::
::: exercise #e5 level=2 kind=proof minutes=15
Derive the uniform finite-class risk bound and the ERM excess bound, including an empirical optimisation error $\tau$.
:::
::: solution
With IID losses in $[0,1]$, a fixed rule fails with probability at most $2e^{-2n\epsilon^2}$. The union over $M$ predeclared rules has probability at most $2Me^{-2n\epsilon^2}$. Set this equal to $\delta$ to obtain $\epsilon=\sqrt{\log(2M/\delta)/(2n)}$. On the good event, $R(\hat h)\le\hat R(\hat h)+\epsilon\le\hat R(h_*)+\tau+\epsilon\le R(h_*)+\tau+2\epsilon$.
:::
::: exercise #e6 level=2 kind=proof minutes=15
Prove the feature-map PSD identity and invertibility of $K+n\lambda I$ for $\lambda>0$.
:::
::: solution
By bilinearity $c^\top Kc=\sum_{i,j} c_i c_j\langle\phi_i,\phi_j\rangle=\|\sum_i c_i\phi_i\|^2\ge0$. For nonzero $c$, $c^\top(K+n\lambda I)c\ge n\lambda\|c\|^2>0$. Thus the shifted matrix is positive definite and invertible.
:::
::: exercise #e7 level=2 kind=proof minutes=15
Prove fixed-orientation thresholds on the real line have VC dimension one.
:::
::: solution
Moving $t$ above or below a single point can give either label. For any $x_1<x_2$ the labelling $(1,0)$ is impossible because $t\le x_1$ implies $t\le x_2$. Thus a one-point set can be shattered, but no two-point set can. The VC dimension is one.
:::
::: exercise #e8 level=2 kind=application minutes=12
Twenty models are trained on training data and compared on an independent validation sample. Explain which class the validation bound controls and what final testing must preserve.
:::
::: solution
Condition on the training history; the twenty fitted predictors form a fixed validation-independent pool. For bounded losses and IID validation rows, the finite union bound controls that pool. It does not control later models adapted to validation without accounting for them. Freeze transformations, threshold, hyperparameters and reporting rules before independent final labels.
:::
::: exercise #e9 level=2 kind=application minutes=12
State a squared-loss bias–variance decomposition with both dataset and optimiser randomness and explain a seed-only study.
:::
::: solution
Fix $x$ and write $F=\hat f_{D,U}(x)$ for dataset $D$ and random seed $U$. If fresh $Y$ is independent of fitting at $x$ with mean $f_*(x)$, finite second moments give $\mathbb E(F-Y)^2=(\mathbb EF-f_*(x))^2+\operatorname{Var}(F)+\sigma^2(x)$. Total variance is $\operatorname{Var}(F)=\mathbb E_D\operatorname{Var}(F\mid D)+\operatorname{Var}_D\mathbb E(F\mid D)$. Repeating seeds at one $D$ estimates only a single conditional variance, before averaging over datasets.
:::
::: exercise #e10 level=2 kind=application minutes=12
Explain kernel-ridge normalisation, storage and prediction for $n$ training rows.
:::
::: solution
For half the mean squared error plus $\lambda\|w\|^2/2$, solve $(K+n\lambda I)\alpha=y$ and predict $k_x^\top\alpha$. The matrix $K$ stores $n^2$ entries, a generic dense factorisation takes $O(n^3)$ operations, and new kernel evaluation uses all training inputs. An explicit small feature representation can be cheaper; transformations and offset conventions are training-fitted.
:::
::: exercise #e11 level=2 kind=diagnosis minutes=12
A report uses $M=5$ after trying 500 candidates on the same sample, applies Hoeffding to unbounded NLL, and calls its radius exact error. Repair it.
:::
::: solution
The final shortlist does not represent the controlled search; account for all predeclared candidates or use independent evaluation/another valid adaptive argument. NLL need not lie in $[0,1]$, so this bound is unavailable without different assumptions or a declared changed metric. The radius is a sufficient probabilistic upper bound, not the realised error.
:::
::: exercise #e12 level=2 kind=diagnosis minutes=12
A source classifier is perfect, but target labels reverse and the report retains its source guarantee. Its similarity matrix is symmetric with a negative quadratic witness. Identify both faults.
:::
::: solution
The source risk statement concerns $P$. Evaluate the changed target law $Q$ or justify an appropriate shift model. A vector $c$ with $c^\top Kc<0$ rules out a PSD feature Gram. To call the matrix indefinite we would also need a positive quadratic value. Even a valid kernel cannot restore the source guarantee after this label reversal.
:::
::: exercise #e13 level=3 kind=extension minutes=15
Show why nullspace differences between coefficient minimisers in kernel ridge do not change represented predictions.
:::
::: solution
If $Kv=0$, then $v^\top Kv=\|\sum_i v_i\phi_i\|^2=0$, so $\sum_i v_i\phi_i=0$. Its inner product with every $\phi(x)$ vanishes, hence $k_x^\top v=0$. Therefore $\alpha$ and $\alpha+v$ represent the same function. This uses a valid feature representation.
:::
::: exercise #e14 level=3 kind=extension minutes=20
After Module 20, derive the soft-margin SVM dual with an unpenalised intercept and state a strong-duality condition.
:::
::: solution
For $\alpha,\mu\ge0$ the Lagrangian is $L=\|w\|^2/2+C\sum_i\xi_i+\sum_i\alpha_i(1-\xi_i-y_i(w^\top\phi_i+b))-\sum_i\mu_i\xi_i$. Stationarity gives $w=\sum_i\alpha_i y_i\phi_i$, $\sum_i\alpha_i y_i=0$ and $C-\alpha_i-\mu_i=0$. Thus $0\le\alpha_i\le C$. Eliminate $w,b,\xi$ and maximise $\sum_i\alpha_i-(\alpha\odot y)^\top K(\alpha\odot y)/2$ subject to the box and equality constraints. The primal problem is convex, and $w=0,b=0,\xi_i=2$ gives strict feasibility for Slater's condition. The free intercept creates the equality constraint.
:::

## Ten-question self-check {#quiz}

```quiz
? Population risk is:
- [x] Expected loss under a declared new-example law.
- [ ] Necessarily the observed training mean.
- [ ] Independent of the evaluated population.
> Define distribution and loss before estimating risk.
? The finite-class uniform argument uses:
- [x] Valid fixed-model bounds and an event union bound.
- [ ] Independence between all candidate scores.
- [ ] A final shortlist count after arbitrary search.
> Simultaneity controls a predeclared or independently constructed pool.
? The $[0,1]$ Hoeffding radius directly applies to:
- [x] IID zero-one classification losses under its stated class assumptions.
- [ ] Arbitrarily large NLL without restrictions.
- [ ] Copied rows counted as independent.
> Loss range and sampling are essential.
? When the uniform error bound holds for every candidate, what bounds the excess risk of an approximate empirical risk minimiser?
- [x] Twice the uniform radius plus empirical optimisation error.
- [ ] Always exactly the radius.
- [ ] Zero whenever training loss is zero.
> Compare with the best member of the controlled class.
? Squared-loss prediction bias–variance requires:
- [x] A specified target, finite second moments and vanishing cross terms.
- [ ] Only one observed training score.
- [ ] The same formula for every possible loss.
> Conditional centring and noise independence remove cross terms.
? Fixed-orientation real thresholds have:
- [x] Infinite cardinality but VC dimension one.
- [ ] Infinite VC dimension because $t$ is real.
- [ ] Capacity equal to the sample row count.
> Shattering counts representable label patterns.
? A real feature Gram matrix must satisfy:
- [x] $c^\top Kc\ge0$ for every $c$ on every finite input set.
- [ ] Only symmetry and positive diagonal.
- [ ] Strictly positive eigenvalues in all datasets.
> Zero modes are allowed; negative witnesses disprove PSD.
? Which system always gives a minimising coefficient vector for mean-loss kernel ridge with $\lambda>0$, even for singular $K$?
- [x] $(K+n\lambda I)\alpha=y$.
- [ ] $(K+\lambda I)\alpha=y$ irrespective of normalisation.
- [ ] $K\alpha=y$ with no penalty.
> The factor $n$ follows the declared objective.
? A perfect source test guarantees:
- [x] Neither unchanged risk under arbitrary target shift nor valid kernel construction.
- [ ] Every future label mechanism is identical.
- [ ] All symmetric similarities are kernels.
> Numerical validity, sample uncertainty and target laws are separate.
```

<div class="free-response" data-free-response data-key="math-series:m30:q10">
<label for="q10-response">10. Derive a finite-class selection guarantee and a feature-kernel PSD proof. State the sample, loss, candidate and target assumptions, the ridge convention, and what your claims omit about modern neural networks and shifted populations.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Write the union event, ERM comparison, quadratic identity and evaluation contract."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I stated assumptions and separated proved identities from diagnostic experiments.</label>
</div>

::: answer
For each of $M$ fixed rules apply Hoeffding to IID $[0,1]$ losses and add the failure probabilities to get at most $2Me^{-2n\epsilon^2}$. Compare the selected rule's risk to the class optimum via their empirical risks to obtain excess at most $2\epsilon+\tau$. The identity $c^\top Kc=\|\sum_i c_i\phi_i\|^2$ gives PSD, so $K+n\lambda I$ is positive definite for mean-loss ridge with $\lambda>0$. This risk bound leaves unbounded losses, arbitrary adaptive searches, unrestricted networks and changed target labels unresolved. Freeze selection before independent evaluation and state the population.
:::

## Guided reading {#reading}

Read the authors' [Understanding Machine Learning](https://www.cs.huji.ac.il/~shais/UnderstandingMachineLearning/) catalogue for Chapters 4, 6, 15 and 16, then compare the official [Cornell ERM notes](https://www.cs.cornell.edu/courses/cs4780/2022sp/notes/LectureNotes14.html) and [SVM notes](https://www.cs.cornell.edu/courses/cs4780/2022sp/notes/LectureNotes13.html). The finite-class, threshold, feature-PSD and ridge arguments above are worked here; broader capacity results are identified as named extensions.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Uniform convergence: which event covers a selected rule? |
| Session 4 · 20 minutes | Capacity and kernels: which class, PSD and duality assumptions enter? |

## Review and next steps {#summary}

**Exit task:** derive the risk radius and ERM comparison, prove a PSD Gram and a threshold capacity claim, diagnose a selection and shift failure, and state a kernel-ridge/SVM objective convention.

**Ready to move on:** build Module 31's CS capstone or Module 32's AI capstone after its prerequisites. Return to the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term | Meaning | 中文 |
|---|---|---|
| $R$ / $\hat R$ | Population / empirical risk | 总体、经验风险 |
| $H$ / $M$ | Hypothesis class / finite size | 假设类、大小 |
| Uniform convergence | Simultaneous risk-error control | 一致收敛 |
| Bias / variance | Mean prediction offset / fitting variability | 偏差、方差 |
| VC dimension | Largest shattered finite-set size | VC 维 |
| Kernel / Gram | Feature inner product / sample matrix | 核、Gram 矩阵 |
| Margin / slack | Scaled separation / allowed constraint violation | 间隔、松弛 |
| Distribution shift | Changed evaluated law | 分布偏移 |
