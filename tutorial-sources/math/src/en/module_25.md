## An estimate is a decision under a statistical model {#start}

Suppose eight of ten trials succeed. Should you report the observed proportion, the rate with the highest posterior density, or the probability of success on the next trial? These questions can give three different answers for the same sample. We must say how the model generates observations, which quantities are unknown, and what loss or uncertainty interpretation accompanies the reported result. This module derives maximum likelihood estimates (MLEs) for Bernoulli and Gaussian models, separates bias from variance, performs a fully normalised beta–Bernoulli update, and traces regularisation coefficients back to noise and prior assumptions. A likelihood, a sampling distribution and a posterior are three different mathematical objects.

**Retrieval check:** use [Module 16](module_16_EN.html#s1) for derivatives, [Module 17](module_17_EN.html#s1) for densities and integrals, [Module 23](module_23_EN.html#s1) for moments, and [Module 24](module_24_EN.html#s1) for sampling limits. All labs use only the Python standard library. The continuous parameter and Gaussian examples make calculus prerequisites explicit even when the observed data are discrete.

## Models, parameters, estimators and identifiability {#s1}

A statistical model is a collection of possible probability laws $P_\theta$ indexed by a parameter $\theta$ in a stated parameter space $\Theta$. The data are generated under one of these laws if the model is correctly specified. For Bernoulli observations, $\Theta=[0,1]$ and $\theta=p$ is a success rate. For a Gaussian location model with known positive variance, $\Theta$ is the real line and $\theta=\mu$. If the variance is also unknown, the parameter is a pair $(\mu,\sigma^2)$ with $\sigma^2>0$, and factors that were constant in $\mu$ may now depend on the parameter.

In a frequentist sampling analysis $\theta$ is fixed but unknown, while the sample and any statistic computed from it are random. An estimator $T(X_1,\ldots,X_n)$ is a specified rule before data are observed. Its realised numerical output $t$ is an estimate. The estimator has a sampling distribution indexed by $\theta$; the estimate is one outcome. Confusing these levels turns a calculation such as $\mathbb E_\theta[T]=\theta$ into a claim that every observed estimate equals the truth, which unbiasedness never says.

In Bayesian analysis a prior distribution is assigned to the unknown parameter and updated by observed data through a joint model. Conditional on the parameter, the observations may be independent; after integrating over a common uncertain parameter, they can become dependent. State which conditioning level an independence assertion concerns. A Bayesian posterior mean is still a data-dependent estimator and can be assessed by frequentist sampling risk at each fixed $\theta$, without equating that risk with a posterior probability statement.

Identifiability means different parameter values imply different observable laws. If $P_\theta=P_{\theta'}$ while $\theta\ne\theta'$, no number of observations from that law can identify which label was used without extra restrictions. Consider $X\sim\mathcal N(\theta^2,1)$ for $\theta\in\mathbb R$. Any nonzero $\theta$ and its negative $-\theta$ give identical laws, so the sign is unidentifiable. Restricting $\Theta$ to nonnegative values makes the parameter-to-mean map injective, though uncertainty near zero still requires care.

::: worked title="The model can identify a magnitude without a sign"
In the model $X\sim\mathcal N(\theta^2,1)$, data that favour a mean near 4 give equal likelihood at $\theta=2$ and $\theta=-2$. A numerical optimiser selecting one root does not create evidence for its sign. On $\Theta=[0,\infty)$, only the nonnegative root remains admissible. Model identifiability and optimiser uniqueness are related questions but neither follows merely from a program returning one number.
:::

The sampling scheme is part of the model. IID Bernoulli likelihood assumes a common rate and conditional independence of the recorded trials. Duplicated rows or changing rates do not obey that product likelihood merely because each row contains zero or one. Selection depending on unobserved outcomes can also alter the likelihood of the observed sample. If a model is an approximation to reality, its fitted parameter may describe the best fit within that approximation rather than a literal population mechanism. Later regression lessons assess residual and calibration evidence for such mismatches.

A useful estimation report specifies the observable variables, sample unit, parameter space, dependence assumptions, estimator rule and target. These statements decide whether a boundary is admissible, whether a derivative equation suffices, and which expectation defines bias. A parameter value outside its space is invalid even if an unconstrained optimisation formula returns it. Conversely a legal boundary optimum must not be discarded just because no interior derivative is zero there.

::: figure #fig-25-1
Parameter, data, estimator rule and realised estimate occupy different places in the model. A sampling distribution describes how the estimator varies across samples at a fixed parameter. The posterior describes uncertainty about the parameter given the observed data and the prior.
:::

::: check
What is the difference between an estimator and an estimate? Can an optimiser determine the sign of $\theta$ if the model depends only on $\theta^2$? At what level are observations independent in a Bayesian IID model?
:::
::: answer
An estimator is a rule applied to random data; an estimate is its realised output. Equal laws for $\pm\theta$ prevent sign identification. Bayesian IID observations are independent conditional on the common parameter, while marginal independence need not hold after averaging over it.
:::

## What stays fixed in a likelihood function? {#s2}

For observed data $x$, the likelihood is $L(\theta;x)=p_\theta(x)$, using a mass function for discrete observations or a density with respect to a common reference measure for continuous observations. The numerical expression may be the same as a probability-model expression, but likelihood fixes $x$ and varies $\theta$. A probability law fixes $\theta$ and sums or integrates over possible $x$. A likelihood need not integrate to one over $\Theta$, and normalising it over a parameter coordinate is itself an extra modelling choice.

For observations that are independent with common law $p_\theta$ given $\theta$, $L(\theta;x)=\prod_i p_\theta(x_i)$. The log-likelihood $\ell(\theta;x)=\sum_i\log p_\theta(x_i)$ has the same maximisers whenever the likelihood is positive because log is strictly increasing. If the observed mass or density is zero at some parameter value, then $L=0$ and $\ell=-\infty$ there. Logarithms transform products to sums and prevent many underflow failures, but do not repair a wrong independence assumption. Use the extended-value boundary convention explicitly rather than evaluate expressions such as zero times log zero as an accidental floating-point NaN.

For an ordered Bernoulli sample with $k$ successes and $n-k$ failures, $L(p)=p^k(1-p)^{n-k}$. Observing only the count $K=k$ gives the binomial likelihood $\binom nk p^k(1-p)^{n-k}$. The combinatorial factor is constant in $p$ for fixed $n$ and $k$, so both give the same maximising value of $p$ and posterior shape under the same prior. Their data probabilities can differ because the two observations describe different events. A factor can cancel in one parameter-fitting task and still matter when computing probabilities or comparing other models.

Dropping constants is legitimate only after naming the argument being optimised or normalised. In a Gaussian mean fit with known $\sigma$, the prefactor is constant in $\mu$. If $\sigma$ is unknown, the term $\sigma^{-n}$ is parameter-dependent and cannot be discarded. In a posterior update, a factor independent of $\theta$ cancels between numerator and evidence, but the posterior must still have a valid normalising integral. In model comparison, factors depending on the competing model can change the result even if each was irrelevant to its own within-model optimiser.

::: worked title="A common numerical scale preserves relative likelihood"
For $n=10{,}000$ and $k=8{,}000$, the ordered-sample likelihoods at $p=0.79$ and $p=0.8$ both underflow to zero in double precision. Their log-likelihoods are about $-5007.074$ and $-5004.024$. Subtract the larger log value before exponentiating. The ratio is $L(0.79)/L(0.8)\approx\exp(-3.04993)\approx0.047362$. The two stored zeros hide a substantial difference in the fits.
:::

For a finite candidate list, relative weights can be computed with log-sum-exp: $\log\sum_j\exp a_j=m+\log\sum_j\exp(a_j-m)$, where $m=\max_j a_j$ is finite. This stabilises arithmetic. Turning those weights into a posterior over candidates still requires prior masses and a specified candidate model; the numerical normalisation alone does not supply a prior interpretation. Continuous evidence is an integral, so a sum over an arbitrary grid additionally needs quadrature weights and a justified approximation.

Likelihood values for continuous data are densities, not probabilities of observing an exact real-valued point. Densities can exceed one and change numerical units under transformations of observations. A smooth invertible data transformation with a smooth inverse contributes its appropriate Jacobian; if that Jacobian is independent of $\theta$, relative fitting is preserved. Transforming a parameter is a different operation: a likelihood is composed with the coordinate map, whereas a prior or posterior density transforms with a Jacobian. Section 7 uses this distinction to explain why continuous MAP modes depend on coordinates.

::: check
What is held fixed in a likelihood? When may the binomial count factor be omitted? Why does log-domain computation not validate copied observations as IID?
:::
::: answer
Observed data are fixed and the parameter varies. The count factor can be omitted when fitting $p$ or finding its posterior shape for fixed $n$ and $k$, but not for the count probability itself. A numerical transformation preserves the supplied model; it does not remove dependence in the data.
:::

## Deriving maximum likelihood estimates, including boundary cases {#s3}

$$\ell(p)=k\log p+(n-k)\log(1-p),\qquad \widehat p_{\mathrm{MLE}}=\frac{k}{n}\quad(n>0,\ p\in[0,1]).$$

For $0<k<n$ the score is $\ell'(p)=k/p-(n-k)/(1-p)$ on $0<p<1$. Setting it to zero gives $k(1-p)=(n-k)p$, so $\hat p=k/n$. Since $\ell''(p)=-k/p^2-(n-k)/(1-p)^2<0$, the log-likelihood is strictly concave. This proves uniqueness in the interior. Both boundaries give zero likelihood when both outcomes occur. For the displayed log-likelihood at a boundary, use $0\log0=0$ for an absent outcome and $c\log0=-\infty$ for $c>0$.

When $k=0$ and $n>0$, $L(p)=(1-p)^n$ is maximised at $p=0$ on $[0,1]$. When $k=n>0$, the maximum is at $p=1$. On the open parameter space $(0,1)$, each likelihood approaches its supremum at a missing endpoint and has no maximiser. With no data, $n=0$, every parameter has likelihood one and the data supply no unique estimate. The parameter space determines whether a maximum exists even though the algebraic likelihood expression is unchanged.

::: worked title="A legal boundary optimum need not solve an interior score equation"
Ten failures give the Bernoulli MLE $\hat p=0$ on $[0,1]$. Under a $\operatorname{Beta}(2,2)$ prior, the posterior is $\operatorname{Beta}(2,12)$ with mean $1/7$ and density mode $1/12$. These summaries answer different questions. Seeing no successes does not prove that future success is impossible.
:::

For $n>0$ IID Gaussian observations with known variance $\sigma^2>0$, the full log-likelihood is $\ell(\mu)=-n\log(\sqrt{2\pi}\sigma)-\sum_i(x_i-\mu)^2/(2\sigma^2)$. Maximising over $\mu$ minimises the residual sum of squares. The residuals about the mean sum to zero, so
$$\sum_i(x_i-\mu)^2=\sum_i(x_i-\bar x)^2+n(\mu-\bar x)^2.$$
The second term is nonnegative and vanishes only at $\mu=\bar x$. This proves global optimality, with derivative $\ell'(\mu)=n(\bar x-\mu)/\sigma^2$ giving the same result.

If the variance $v=\sigma^2$ is also unknown and the residual sum of squares $R=\sum_i(x_i-\bar x)^2$ is positive, substitute $\mu=\bar x$ and maximise $-(n/2)\log v-R/(2v)$ plus constants. The derivative is $-n/(2v)+R/(2v^2)$, hence $\hat v=R/n$. The log-likelihood increases below $R/n$ and decreases above it, and tends to $-\infty$ at both variance extremes, so this is the global maximum. The MLE denominator is $n$. The next section shows why an unbiased variance estimator uses $n-1$.

::: figure #fig-25-2
An interior Bernoulli optimum, an all-failure boundary optimum, and Gaussian mean fitting show why parameter spaces, curvature and normalising factors belong in an MLE derivation.
:::

If all Gaussian observations are identical, $R=0$. Setting $\mu$ equal to that value and letting $v$ tend to zero makes the likelihood unbounded above on $v>0$. There is no finite positive-variance MLE, and substituting $\hat v=0$ would leave the stated parameter space. A numerical variance floor changes the optimisation problem; it can be a practical model restriction but must be disclosed. Likewise a unique MLE in these elementary models does not justify claiming uniqueness or existence for every mixture, nonlinear or high-dimensional model.

Least squares emerges here from a Gaussian observation model. Other noise models give other objectives. IID Laplace location noise with known scale $b>0$ has likelihood proportional to $\exp(-\sum_i|x_i-\mu|/b)$, so a sample median minimises absolute deviations. With an even number of observations an entire interval of medians may minimise that loss. Model choice, target and optimisation geometry therefore interact; selecting a loss is a statistical assumption as well as a computational choice.

::: check
Why does $k/n$ maximise the likelihood when $0<k<n$? What changes at $k=0$? When does the joint Gaussian mean/variance MLE fail to exist?
:::
::: answer
The score vanishes at $k/n$. Strict concavity of the log-likelihood and zero likelihood at both endpoints establish the maximum. At $k=0$ the maximum occurs at zero if that endpoint is admissible. Otherwise the likelihood approaches its supremum as $p$ tends to zero from above. Identical Gaussian observations give $R=0$ and unbounded likelihood as the positive variance tends to zero.
:::

## Bias, variance, mean squared error and consistency {#s4}

$$E_\theta[(T-\theta)^2]=\operatorname{Var}_\theta(T)+(E_\theta[T]-\theta)^2.$$

For a scalar estimator $T$ with finite second moment, the bias at $\theta$ is $\mathbb E_\theta[T]-\theta$. Write $T-\theta=(T-\mathbb E_\theta T)+(\mathbb E_\theta T-\theta)$, square and take expectations. The cross term vanishes since $\mathbb E_\theta[T-\mathbb E_\theta T]=0$. We obtain the identity above. Each term describes repeated sampling at a fixed true parameter. The comparison between two estimators can change with $\theta$.

For $n>0$ IID Bernoulli trials, $K/n$ is unbiased with variance and MSE $p(1-p)/n$. A fixed $\operatorname{Beta}(a,b)$ prior with $a,b>0$ gives the posterior mean rule $T_B=(K+a)/(n+a+b)$ derived below. Substitution of $\mathbb E_p K=np$ and $\operatorname{Var}_p K=np(1-p)$ gives
$$\operatorname{Bias}_p(T_B)=\frac{a-(a+b)p}{n+a+b},\qquad \operatorname{Var}_p(T_B)=\frac{np(1-p)}{(n+a+b)^2}.$$
For $0<p<1$, shrinkage reduces variance. The bias vanishes only at the prior mean $p=a/(a+b)$. Whether MSE improves depends on both terms.

::: worked title="Shrinkage improves risk at one rate and worsens it at another"
Let $n=10$ and use a $\operatorname{Beta}(2,2)$ prior. At $p=0.3$, the posterior mean has bias $0.8/14\approx0.057143$, variance $2.1/196\approx0.010714$ and MSE about $0.013980$. The unbiased proportion has a higher MSE of $0.021$. At $p=0.95$ the same posterior mean rule has bias $-1.8/14\approx-0.128571$ and MSE about $0.018954$, above the proportion's $0.004750$. Lab 2 checks both comparisons with repeated datasets and the exact formulas. A good fit to one sample would not establish a uniform risk improvement.
:::

For IID $X_i$ with mean $\mu$ and finite variance $\sigma^2$, let $R=\sum_i(X_i-\bar X)^2$. Expanding as in Section 4 gives
$$R=\sum_i(X_i-\mu)^2-n(\bar X-\mu)^2,\qquad \mathbb E[R]=n\sigma^2-n\frac{\sigma^2}{n}=(n-1)\sigma^2.$$
Thus $S^2=R/(n-1)$ is unbiased for $n>1$. A common mean and variance and zero pairwise covariances suffice. Correlated observations may invalidate the correction.

For $x=(1,2,4)$, $\bar x=7/3$ and $R=14/3$, giving a Gaussian variance MLE of $14/9$ and an unbiased sample variance of $7/3$. The latter is larger by a factor of $n/(n-1)$. “Unbiased” refers to estimating variance, not to its square root: taking a nonlinear square root generally changes bias. An $n-1$ correction also does not guarantee smaller MSE than every biased alternative. The criterion being optimised must be named before calling an estimator better.

Consistency means $T_n$ converges in probability to $\theta$ as sample size grows. The Bernoulli proportion is consistent by Module 24's weak law. With fixed positive $a,b$, $T_B-K/n=[a-(a+b)K/n]/(n+a+b)$ tends uniformly to zero because $K/n$ stays in $[0,1]$, so the posterior mean rule is also consistent. Finite-sample bias and consistency can coexist. A fixed prior loses relative weight here; a prior strength increasing proportionally with $n$ can preserve nonzero limiting shrinkage and need not give the same consistency result.

::: figure #fig-25-3
MSE splits into estimator variance and squared bias at a fixed target. An estimator with lower variance can still have higher MSE if shrinkage towards a poorly chosen centre introduces enough bias.
:::

Unbiasedness alone also does not imply consistency: an estimator that always returns the first Bernoulli observation is unbiased for $p$ but, for $0<p<1$, has probability one of missing $p$ by at least $\min(p,1-p)>0$ for every $n$. Conversely, if both variance and bias vanish, then the MSE tends to zero. Markov's inequality applied to the squared error gives $P_\theta(|T_n-\theta|\ge\varepsilon)\le\mathbb E_\theta[(T_n-\theta)^2]/\varepsilon^2$ for every $\varepsilon>0$. The right side tends to zero, proving consistency. Do not transfer consistency or unbiasedness from a sample mean to arbitrary maximum-likelihood algorithms without a proof and model conditions. General MLE asymptotics involve identifiability, regularity and possible boundary complications beyond the elementary examples established here.

::: check
Derive the MSE decomposition. Is unbiasedness enough for consistency? Why do Gaussian variance MLE and unbiased variance have different denominators?
:::
::: answer
Centre $T$ at its expectation. The cross term averages to zero. Returning the first observation stays unbiased but does not concentrate. Maximising the Gaussian likelihood gives $R/n$ when $R>0$. Since $\mathbb E[R]=(n-1)\sigma^2$, division by $n-1$ makes the estimator unbiased for $n>1$.
:::

Risk comparisons should also hold the data budget and estimator rule fixed. Selecting a rule after inspecting the same outcomes creates a new data-dependent estimator whose expectation is not automatically the formula for either original rule. Lab 2 specifies both rules and both synthetic rates before generating datasets; model selection protocols in the next lesson make that distinction operational.

## The beta–Bernoulli posterior and predictive distribution {#s5}

$$\pi(p\mid x)=\frac{p^{a+k-1}(1-p)^{b+n-k-1}}{B(a+k,b+n-k)},\qquad 0<p<1.$$

For $a,b>0$, the $\operatorname{Beta}(a,b)$ density on $0<p<1$ is $\pi(p)=p^{a-1}(1-p)^{b-1}/B(a,b)$, where
$$B(a,b)=\int_0^1 p^{a-1}(1-p)^{b-1}\,dp.$$
Both exponents exceed $-1$, so any endpoint singularities are integrable. For positive integers $a,b$, repeated integration by parts gives $B(a,b)=(a-1)!(b-1)!/(a+b-1)!$. The prior describes assumptions about the rate before the data update.

Multiplying the ordered-sample likelihood by the prior gives $p^{a+k-1}(1-p)^{b+n-k-1}/B(a,b)$. Its integral is the evidence $B(a+k,b+n-k)/B(a,b)$, positive and finite. Dividing by this quantity yields the normalised posterior above. If only the count is observed, both the numerator and the evidence acquire a factor $\binom nk$. It cancels from the posterior but remains in the probability of the count.

Write $A=a+k$ and $B=b+n-k$. To simplify the moment integrals, let $u,v>0$. Splitting $1=p+(1-p)$ inside the beta integral gives $B(u,v)=B(u+1,v)+B(u,v+1)$. Integrating the derivative of $p^u(1-p)^v$ gives $uB(u,v+1)=vB(u+1,v)$ since both endpoint values vanish. Thus $B(u+1,v)/B(u,v)=u/(u+v)$. Apply this ratio once for the mean and twice for the second moment.
$$\mathbb E[p\mid x]=\frac{B(A+1,B)}{B(A,B)}=\frac{A}{A+B},\qquad \mathbb E[p^2\mid x]=\frac{A(A+1)}{(A+B)(A+B+1)}.$$
Subtracting the squared mean gives $\operatorname{Var}(p\mid x)=AB/[(A+B)^2(A+B+1)]$. Here the data are fixed. The sampling variance of $T_B$ in Section 5 instead averages over new datasets at fixed $p$.

::: worked title="Eight successes and two failures update a stated prior"
The $\operatorname{Beta}(2,2)$ prior becomes a $\operatorname{Beta}(10,4)$ posterior. Its mean is $10/14=5/7\approx0.714286$ and its variance is $40/(196\cdot15)=2/147\approx0.013605$. The interior density mode is $9/12=0.75$, while the Bernoulli MLE is $0.8$. A numerical equal-tail 95% credible interval is approximately $[0.461868,0.909080]$. The three point summaries and the interval answer different questions under the assumed IID common-rate model.
:::

For a future Bernoulli trial conditionally independent of the recorded trials given $p$, the posterior predictive success probability is $\int_0^1 p\,\pi(p\mid x)\,dp=\mathbb E[p\mid x]=A/(A+B)$. This prediction integrates parameter uncertainty rather than plugging in a density mode. Future trials are conditionally independent given $p$ but generally dependent under the posterior predictive mixture: their shared uncertain rate gives covariance $\operatorname{Var}(p\mid x)>0$. Thus the number of successes across future trials is not automatically binomial at the posterior mean; a beta-binomial mixture captures that additional variation.

An equal-tail 95% credible interval uses posterior CDF quantiles $0.025$ and $0.975$. It contains posterior probability $0.95$ under the chosen prior and likelihood; endpoints in Lab 1 come from numerical inversion checked by CDF mass. This does not automatically guarantee 95% frequentist coverage at every fixed $p$. Module 26 distinguishes repeated-sampling confidence intervals. A uniform prior is uniform in a specific coordinate, and credible conclusions can be sensitive to prior or likelihood misspecification, especially with limited data.

The predictive distinction can be quantified for $r$ future trials. Let $S$ be their success count and $m=A/(A+B)$. Conditional on $p$, its mean is $rp$ and its variance is $rp(1-p)$. Total variance therefore gives $\operatorname{Var}(S\mid x)=r\mathbb E[p(1-p)\mid x]+r^2\operatorname{Var}(p\mid x)$. Since $\mathbb E[p(1-p)\mid x]=m(1-m)-\operatorname{Var}(p\mid x)$, this becomes $rm(1-m)+r(r-1)\operatorname{Var}(p\mid x)$. The first term is the plug-in binomial variance; the second is nonnegative additional uncertainty from sharing an unknown rate. It vanishes for one future trial, explaining why the single predictive probability is simple even though the joint future law differs. Under $\operatorname{Beta}(10,4)$, the success count for ten future trials has mean $50/7$ and variance $10(5/7)(2/7)+90(2/147)\approx3.265306$. The plug-in variance is only $2.040816$. This is a conditional prediction calculation, not variation of the posterior mean across newly sampled training datasets.

::: widget name=estimation
:::

The explorer uses integer prior parameters so its beta density and CDF can be computed transparently without an external statistical library. It plots relative likelihood in one panel and a normalised posterior density in the other, with separate labelled vertical scales. A relative-likelihood height of one is not a posterior probability. MLE, posterior mean, density mode and credible interval are labelled separately, including all-success, all-failure and uniform-posterior cases.

Sequential updating with new batches that are conditionally independent given $p$ gives the same posterior as one combined update because their counts add. Updating with the same batch twice is different: it squares the likelihood and invents repeated evidence. Counting the same eight successes and two failures twice turns $\operatorname{Beta}(10,4)$ into $\operatorname{Beta}(18,6)$ without any new information. A prior estimated from the same data also requires a disclosure and analysis appropriate to that construction; it cannot silently be presented as fixed independent prior information.

::: check
What normalises the beta posterior? Which variance is conditional parameter uncertainty? Can the predictive rate be substituted into an independent binomial law for all future trials?
:::
::: answer
The integral $B(A,B)$ normalises the kernel $p^{A-1}(1-p)^{B-1}$. Posterior variance is $AB/[(A+B)^2(A+B+1)]$, distinct from repeated-sample estimator variance. Future trials share an uncertain rate $p$, so their posterior predictive joint law generally has dependence and extra count variation.
:::

## MAP estimates, loss models and the scale of regularisation {#s6}

Maximum a posteriori (MAP) estimation chooses a mode of a posterior mass function or of a density in a stated continuous coordinate. For a density, maximising $L(\theta)\pi(\theta)$ is equivalent to minimising negative log-likelihood plus negative log-prior, up to constants independent of $\theta$. A density mode is a point of maximum density. Every individual point still has probability zero under a continuous density. With multimodal or flat densities, a MAP summary can be nonunique and need not resemble a posterior mean or a useful predictive summary.

For $\operatorname{Beta}(A,B)$ with $A,B>1$, differentiate $(A-1)\log p+(B-1)\log(1-p)$ to obtain the mode $(A-1)/(A+B-2)$. If $A=1$ and $B>1$, the continuous extension to $[0,1]$ attains its maximum at zero. If $B=1$ and $A>1$, the maximum is at one. For $A=B=1$ the density is uniform, so every point ties. If either shape parameter is below one, the density diverges at the corresponding endpoint and the mode needs a careful convention. The widget allows only positive integer shapes.

Given $\mu$, suppose $y_i$ are IID $\mathcal N(\mu,\sigma^2)$ observations with known $\sigma^2>0$. Let $\mu\sim\mathcal N(0,\tau^2)$ with $\tau^2>0$. Up to constants independent of $\mu$, the negative log posterior is
$$\frac{\sum_i(y_i-\mu)^2}{2\sigma^2}+\frac{\mu^2}{2\tau^2}.$$
Multiplying by $2\sigma^2$ gives $\sum_i(y_i-\mu)^2+\lambda\mu^2$ with $\lambda=\sigma^2/\tau^2$. Differentiation gives $\hat\mu_{\rm MAP}=n\bar y/(n+\lambda)$. Averaging the squared errors divides the matching penalty coefficient by $n$ too.

::: worked title="The penalty coefficient follows from both noise and prior scales"
With noise variance 1, prior variance 4, $n=4$ and observed mean 3, we get $\lambda=0.25$ and $\hat\mu_{\rm MAP}=12/4.25\approx2.823529$. The penalty coefficient is $0.25$ for the sum of squared errors (SSE) and $0.0625$ for the mean squared error. Missing the factor of $n$ changes the shrinkage. A nonzero prior mean $m_0$ replaces the penalty in the sum objective by $\lambda(\mu-m_0)^2$ and pulls the estimate towards that centre.
:::

For a vector coefficient with independent zero-mean Gaussian prior components of common variance, the negative log prior equals a constant plus a multiple of its squared Euclidean norm. Independent zero-centred Laplace components of common scale give an absolute-value penalty. Unequal variances or scales give different weights to the coordinates. This connection needs both the stated coefficient prior and observation model; a Gaussian noise likelihood supplies squared residuals, while Laplace noise supplies absolute residuals. Penalising an intercept, changing feature units or changing a noise scale also changes the probabilistic interpretation. Later regression and optimisation modules treat design matrices and constrained algorithms, but the scalar derivation already fixes the coefficient convention.

::: figure #fig-25-4
Gaussian observation noise supplies squared residuals; a Gaussian coefficient prior supplies a squared penalty. Their variances determine the coefficient, and changing a sum objective to an average changes its scale.
:::

Continuous MAP depends on parameter coordinates. If $p$ has a $\operatorname{Beta}(A,B)$ posterior and $\eta=\log[p/(1-p)]$, the density in $\eta$ includes the Jacobian $dp/d\eta=p(1-p)$. Its shape as a function of $p$ is therefore proportional to $p^A(1-p)^B$, with the mode in $\eta$ corresponding to $p=A/(A+B)$, whereas the mode in $p$ is $(A-1)/(A+B-2)$ for $A,B>1$. The posterior distribution and properly transformed event probabilities remain consistent; density heights and their mode are coordinate-dependent. A prior should not be called neutral solely because it is flat in one convenient coordinate.

MAP regularisation is a modelling interpretation, not a guarantee of calibrated uncertainty or generalisation. A point optimiser discards much of the posterior, and a penalty tuned from validation outcomes must be described with that selection protocol. If $\sigma$ is fitted too, its normalising term must return to the objective. If the prior for the parameter depends on an unknown hyperparameter, its normalisation can matter for fitting that hyperparameter. Keeping only familiar squared or absolute terms without checking which arguments vary can silently change the intended model.

::: check
Why does a Gaussian prior produce a squared penalty? What changes when residual SSE is averaged? Is a continuous MAP mode invariant under a nonlinear coordinate transformation?
:::
::: answer
The negative log density of the centred prior is a constant plus $\mu^2/(2\tau^2)$. Combining it with the Gaussian likelihood gives a squared penalty. Averaging the data term divides the matching coefficient by $n$. A transformed density has a Jacobian, so its mode can move even though event probabilities transform consistently.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| A likelihood is already a probability distribution over parameters. | A likelihood fixes the observed data and varies the parameter. A posterior also needs a prior and normalisation. |
| Every MLE solves an interior derivative equation. | Boundaries, missing endpoints and unbounded likelihoods need checking. |
| A density value is an exact-point probability. | Continuous point probabilities are zero. |
| Unbiased means every realised estimate is correct. | It is a repeated-sample expectation property. |
| Lower variance always means lower MSE. | Squared bias contributes too. |
| A prior is an extra observed dataset. | It is a stated parameter model, and reused data are not new evidence. |
| A credible interval automatically has its nominal fixed-parameter coverage. | Posterior probability and repeated-sampling coverage differ. |
| Penalty scale survives changing sums to averages. | The matching coefficient is divided by $n$. |

## Three reproducible labs {#labs}

### Lab 1 · Likelihood and a normalised beta update {#lab1}

{{LAB:lab1}}

Derive the three Bernoulli summaries before running. Check the interval's posterior mass, then explain the two Gaussian variance denominators and the all-failure boundary.

### Lab 2 · Bias, variance and mean squared error over repeated samples {#lab2}

{{LAB:lab2}}

Compute both exact risks at both rates. The finite simulation estimates those risks; it cannot establish a universal ordering. Explain why the posterior mean is also a frequentist estimator rule.

### Lab 3 · Numerical and modelling repairs {#lab3}

{{LAB:lab3}}

Repair raw-product underflow, the omitted scale normalisation, reused evidence and the sum/average penalty coefficient. Name which parameter-dependent factors each optimisation needs.

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 are required. Optional Exercises 13–14 add 35 minutes beyond the twelve-hour schedule.

::: exercise #e1 level=1 kind=calculation minutes=7
For eight successes in ten IID Bernoulli trials, find the MLE on $[0,1]$. Using a $\operatorname{Beta}(2,2)$ prior, find the posterior mean, mode and variance.
:::
::: solution
The MLE is $8/10=0.8$. The $\operatorname{Beta}(10,4)$ posterior has mean $5/7$, mode $3/4$ and variance $40/(14^2\cdot15)=2/147$. The MLE maximises likelihood, the posterior mean minimises posterior expected squared error, and the mode maximises posterior density.
:::

::: exercise #e2 level=1 kind=calculation minutes=7
For the data $(1,2,4)$, compute the Gaussian MLEs of the mean and variance and the unbiased sample variance.
:::
::: solution
The mean is $7/3$ and the residuals are $-4/3,-1/3,5/3$, so $R=42/9=14/3$. The variance MLE is $R/3=14/9$ and the unbiased estimate is $R/2=7/3$. Since $R>0$, the joint MLE exists.
:::

::: exercise #e3 level=1 kind=calculation minutes=7
Update a $\operatorname{Beta}(2,2)$ prior after ten failures. Give the MLE, posterior mean, mode and predictive probability of success on the next trial.
:::
::: solution
The MLE on $[0,1]$ is zero. The posterior is $\operatorname{Beta}(2,12)$ with mean and predictive success probability $1/7$ and mode $1/12$. Observing no successes does not establish that the true rate is zero.
:::

::: exercise #e4 level=1 kind=calculation minutes=7
Suppose four independent Gaussian observations have known noise variance 1 and $\bar y=3$. With a $\mathcal N(0,4)$ prior on the mean, find the MAP estimate and the matching penalty coefficients for the sum and the mean of squared residuals.
:::
::: solution
The coefficient for the sum is $\lambda=1/4$, so $\hat\mu_{\rm MAP}=12/(4+1/4)=48/17\approx2.823529$. For the mean the coefficient is $\lambda/4=0.0625$.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Derive the Bernoulli MLE, including $k=0$ and $k=n$. Compare the open and closed parameter spaces.
:::
::: solution
For $0<k<n$, setting the score $k/p-(n-k)/(1-p)$ to zero gives $\hat p=k/n$. The second derivative is negative and both boundaries have likelihood zero. For all failures or all successes the likelihood is monotone and maximised at 0 or 1 respectively on $[0,1]$. Neither maximum is attained on $(0,1)$. At $n=0$ all values tie.
:::

::: exercise #e6 level=2 kind=proof minutes=15
Prove that MSE equals variance plus squared bias. For IID observations with finite variance, show why dividing the sum of squared deviations from the sample mean by $n-1$ gives an unbiased variance estimator.
:::
::: solution
Expand $T-\theta=(T-\mathbb ET)+(\mathbb ET-\theta)$ and square it. Taking expectations eliminates the cross term. The other terms give $\operatorname{Var}(T)+(\mathbb ET-\theta)^2$. For IID data, $R=\sum_i(X_i-\mu)^2-n(\bar X-\mu)^2$, so $\mathbb ER=n\sigma^2-n\sigma^2/n=(n-1)\sigma^2$. Hence $R/(n-1)$ is unbiased when $n>1$. Independence gives the variance of the sample mean. Gaussianity is unnecessary.
:::

::: exercise #e7 level=2 kind=proof minutes=15
Derive the normalised beta posterior and one future-trial predictive probability.
:::
::: solution
For $A=a+k$ and $B=b+n-k$, the likelihood times the prior density is proportional to $p^{A-1}(1-p)^{B-1}$. Dividing this kernel by its integral $B(A,B)$ gives the $\operatorname{Beta}(A,B)$ density. Integrating the success probability $p$ against it gives $B(A+1,B)/B(A,B)=A/(A+B)$. Observing only the count adds a combinatorial factor that cancels from the posterior but remains in the count probability.
:::

::: exercise #e8 level=2 kind=application minutes=12
For $n=10$, compare the exact MSEs of $K/n$ and $(K+2)/14$ at $p=0.3$ and $p=0.95$.
:::
::: solution
The MLE has risks $0.021$ and $0.00475$ respectively. The shrinkage estimator has bias $(2-4p)/14$ and variance $10p(1-p)/196$, giving risks $0.013979592$ and $0.018954082$. Shrinkage helps at $p=0.3$ and hurts at $p=0.95$. Comparing variances alone misses this reversal.
:::

::: exercise #e9 level=2 kind=application minutes=12
Given a $\operatorname{Beta}(10,4)$ posterior, calculate the covariance of two future success indicators. Why does a fixed-rate binomial model miss it?
:::
::: solution
Given $p$, the indicators are independent, so $\mathbb E[Y_1Y_2\mid x]=\mathbb E[p^2\mid x]$. Subtracting the squared predictive mean gives $\operatorname{Var}(p\mid x)=2/147>0$. Their shared uncertain rate creates dependence; a binomial law at rate $5/7$ would set this covariance to zero.
:::

::: exercise #e10 level=2 kind=application minutes=12
For $X\sim\mathcal N(\theta^2,1)$, explain why the sign of $\theta$ is unidentifiable. Give a valid parameter restriction. Does selecting one root numerically resolve the original ambiguity?
:::
::: solution
Each nonzero $\theta$ and its negative $-\theta$ imply identical observable laws. Restricting $\Theta$ to $[0,\infty)$ makes the mean map injective. Choosing one numerical root supplies no evidence for its sign in the original unrestricted model.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=12
Two very long Bernoulli products are both stored as zero, and an unknown Gaussian scale's prefactor was omitted. Repair both comparisons.
:::
::: solution
Compute log-likelihoods and subtract a finite common maximum before exponentiating. Underflow to zero does not imply equal likelihoods. The Gaussian log-likelihood must retain $-n\log\sigma$ along with $-\sum_i(x_i-\mu)^2/(2\sigma^2)$ when fitting $\sigma$.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=12
Someone updates a $\operatorname{Beta}(2,2)$ prior twice with the same eight successes and two failures, then calls the resulting 95% credible interval a 95% confidence interval. Correct both errors.
:::
::: solution
One update yields $\operatorname{Beta}(10,4)$. Multiplying by the same likelihood twice gives an unjustified $\operatorname{Beta}(18,6)$ posterior. A 95% credible interval has posterior mass $0.95$ under the stated model and prior. Repeated-sampling coverage at a fixed parameter requires a separate argument.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Use consistency of the Bernoulli sample proportion to prove consistency of the posterior mean under a fixed $\operatorname{Beta}(a,b)$ prior. Compare this with returning only the first trial.
:::
::: solution
The difference from $K/n$ is $[a-(a+b)K/n]/(n+a+b)$. Its magnitude is bounded by $\max(a,b)/(n+a+b)$, which tends to zero. Since $K/n$ converges in probability to $p$, so does the posterior mean. For $0<p<1$, the first observation always differs from $p$ by at least $\min(p,1-p)>0$, so it is unbiased but inconsistent.
:::

::: exercise #e14 level=3 kind=extension minutes=20
Transform a $\operatorname{Beta}(A,B)$ posterior with $A,B>1$ to $\eta=\log[p/(1-p)]$. Express its mode back on the $p$ scale. When does it coincide with the original density mode?
:::
::: solution
Since $dp/d\eta=p(1-p)$, the density in $\eta$ is proportional to $p^A(1-p)^B$. Its log derivative in $\eta$ is $A-(A+B)p$, decreasing through zero at $p=A/(A+B)$. The original mode is $(A-1)/(A+B-2)$. Equating these expressions and cross-multiplying gives $A=B$, when both correspond to $p=1/2$. In general the modes differ even though transformed event probabilities agree.
:::

## Ten-question self-check {#quiz}

```quiz
? What do we call the value obtained by applying an estimator to a particular sample?
- [x] An estimate
- [ ] The entire sampling distribution
- [ ] The parameter space
> The estimator is the pre-data rule; its realised output is the estimate.

? Which argument varies in $L(\theta;x)$ after observing $x$?
- [ ] The sample $x$, with $\theta$ fixed
- [x] The parameter $\theta$
- [ ] Only the random seed
> A likelihood fixes data; a probability law fixes the parameter and ranges over data.

? What is the Bernoulli MLE on $[0,1]$ after ten failures and no successes?
- [ ] $0.5$
- [ ] No maximiser exists
- [x] 0
> A monotone likelihood reaches its maximum at the permitted endpoint.

? With the mean fitted from the same Gaussian sample and a positive residual sum of squares, what denominator gives the variance MLE?
- [x] $n$
- [ ] $n-1$
- [ ] $n+1$
> Dividing by $n-1$ corrects bias. Maximising the likelihood gives $n$.

? What does a lower estimator variance alone establish about MSE?
- [ ] It always establishes lower MSE
- [x] Nothing conclusive without squared bias
- [ ] That every realised estimate is exact
> MSE equals variance plus squared bias at the specified true parameter.

? Which posterior follows from a $\operatorname{Beta}(2,2)$ prior and eight successes in ten trials?
- [ ] $\operatorname{Beta}(8,2)$
- [ ] $\operatorname{Beta}(18,6)$
- [x] $\operatorname{Beta}(10,4)$
> Add each observed count once to its corresponding shape.

? Given a $\operatorname{Beta}(A,B)$ posterior, what is the probability of success on the next trial?
- [x] $A/(A+B)$
- [ ] The density height at its mode
- [ ] Always the MLE
> Integrate the conditional success rate over the posterior.

? When may we discard $-n\log\sigma$ from a Gaussian log-likelihood?
- [ ] Whenever residuals are small
- [x] When $\sigma$ is fixed for the optimisation in question
- [ ] While fitting $\sigma$
> Its parameter dependence matters when scale varies.

? Which statement about continuous MAP is correct?
- [ ] It is invariant under every parameter transformation
- [ ] A density mode always has positive posterior probability
- [x] Density modes can move because a transformed density has a Jacobian
> Event probabilities transform consistently; density heights depend on coordinates.
```

<div class="free-response" data-free-response data-key="math-series:m25:q10">
<label for="q10-response">10. Derive the Bernoulli MLE and update a Beta(2,2) prior for eight successes and two failures. Report mean, mode, predictive probability and interval interpretation; explain the all-failure boundary, reused-evidence error and the difference between sampling risk and posterior variance.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State the parameter space, likelihood, prior, normalisation and each summary's meaning."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I separated likelihood optimisation, repeated-sample properties and conditional posterior summaries.</label>
</div>

::: answer
On $[0,1]$, $L(p)=p^8(1-p)^2$ has score $8/p-2/(1-p)$ in the interior. Its sign changes from positive to negative at $0.8$, and both endpoints give zero likelihood. Ten failures give $(1-p)^{10}$, maximised at zero. For eight successes and two failures, the prior contributes a factor proportional to $p(1-p)$. Dividing $p^9(1-p)^3$ by $B(10,4)$ gives a $\operatorname{Beta}(10,4)$ posterior with mean and predictive success probability $5/7$, mode $3/4$ and variance $2/147$. A 95% credible interval has posterior mass $0.95$ under this model. Repeated coverage at each fixed $p$ needs separate justification. Reusing the outcomes would square their likelihood. Sampling risk averages loss across fresh datasets at fixed $p$, whereas posterior variance conditions on this dataset and the prior.
:::

## Guided reading {#reading}

Use [MIT's classical estimation lesson](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/pages/unit-iv/lecture-23/) and [Bayesian inference lesson](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/pages/unit-iv/lecture-21/). [Mathematics for Machine Learning](https://mml-book.com/), Chapter 8, supplies the model-to-objective connection. The elementary estimators and beta update above are derived here.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Classical estimation: which argument defines a likelihood, and which parameter space admits the maximum? |
| Session 4 · 20 minutes | Bayesian models and objectives: what is conditioned on, and which factors depend on the optimised parameter? |

## Review and next steps {#summary}

Derive both MLEs, the variance denominator identity, MSE decomposition, beta normalisation/prediction and Gaussian-prior penalty scale. Explain identifiability, boundary existence and the three uncertainty objects without relying on a plot.

**Exit task:** compare the MLE $0.8$, posterior mean $5/7$ and posterior mode $0.75$ for eight successes in ten trials under a $\operatorname{Beta}(2,2)$ prior. Explain their different objectives, then repair a duplicated update and a penalty whose coefficient was unchanged after averaging the residual loss.

**Ready to move on:** you can derive and interpret a point estimate under an explicit model. Inference next adds confidence coverage, hypothesis tests and experimental protocols. [Control Theory, Module 10](../control/module_10_EN.html#bayes) applies Bayes' rule to a Gaussian prior and a Gaussian measurement: precisions add, and the posterior mean moves towards the measurement by the fraction $P/(P+R)$, where $P$ is the prior variance and $R$ is the measurement noise variance. An autoscaler that predicts 60 requests per second with variance 16 and reads 70 with noise variance 9 updates its estimate to 66.4 with variance 5.76, smaller than either input variance. The Kalman filter alternates this update with a model prediction. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $\theta$ / $\Theta$ | Parameter / parameter space | 参数、参数空间 |
| $T$ / $t$ | Estimator rule / realised estimate | 估计量、估计值 |
| $L$ / $\ell$ | Likelihood / log-likelihood | 似然、对数似然 |
| Bias / MSE | Sampling bias / mean squared error | 偏差、均方误差 |
| $\pi$ / posterior | Prior / conditional parameter law | 先验、后验 |
| Credible / confidence | Posterior mass / repeated-sampling coverage | 可信、置信 |
| MAP / MLE | Posterior density mode / likelihood maximiser | 最大后验、最大似然 |
| $\lambda$ / $\sigma^2$ / $\tau^2$ | Penalty coefficient / noise variance / prior variance | 惩罚系数、噪声方差、先验方差 |
