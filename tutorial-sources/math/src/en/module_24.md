## How accurate is a sample mean? {#start}

One run of a simulation produces a thousand observations. A colleague repeats the experiment for a total of thirty runs and reports a mean based on thirty thousand rows. The reported standard error looks impressively small. One detail changes the answer completely. Did the program restart the random generator with the same seed every time? This module derives the effect of those copies and shows how to choose a sample size for a stated tolerance and failure probability. We will also see why reusing randomness deliberately can improve a different experiment.

**Before you start**

Review the proof methods from [Module 04](module_04_EN.html#s1) and the expectation, variance and covariance rules from [Module 23](module_23_EN.html#s1). The CS route uses finite events for its Monte Carlo calculations. The optional integration example uses [Module 17](module_17_EN.html#s1). Each lab runs with the Python standard library and a local pseudorandom generator.

## Sampling assumptions and variation of an average {#s1}

For observations $X_1,\ldots,X_N$, the **sample mean** is $M_N=N^{-1}\sum_{i=1}^N X_i$. Before we collect the sample it is a random variable. Afterwards we have one realised value. To ask how much that value might change if we sampled again, first describe the repetition. Which quantities are redrawn? Which are held fixed? Are we sampling a new person, a new device, a new input or another measurement on the same one?

**Independent and identically distributed** (IID) sampling means that the observations share a distribution and that the joint law of every finite subcollection factors into its marginal laws. Identical marginal distributions alone allow all the rows to be copies. Independence alone permits distributions with different means.

A common finite mean $\mu$ gives $\E[M_N]=\mu$ by linearity alone. For the variance, assume all second moments are finite. Expanding the centred square gives

$$\operatorname{Var}(M_N)=\frac{1}{N^2}\left[\sum_{i=1}^N\operatorname{Var}(X_i)+2\sum_{i<j}\operatorname{Cov}(X_i,X_j)\right].$$

In the IID case every covariance between distinct observations vanishes and each variance is $\sigma^2$. There are $N$ variance terms. Dividing the sum of the observations by $N$ divides its variance by $N^2$. Thus

$$\operatorname{Var}(M_N)=\frac{\sigma^2}{N},\qquad \operatorname{SE}(M_N)=\frac{\sigma}{\sqrt N}.$$

The **standard error** (SE) is the standard deviation of the estimator across repeated samples. It has the units of the estimator, which for a sample mean are those of the original observations. The standard deviation of individual observations answers a different question.

::: worked title="What counts as a fresh observation?"
Draw one $Z\sim\operatorname{Bernoulli}(0.3)$ and set $X_i=Z$ for every row. Each row has variance $0.21$ and so does the average because $M_N=Z$. Where did the apparent gain from averaging go? There are $N(N-1)/2$ distinct pairs, each with covariance $0.21$. The full formula gives

$$\operatorname{Var}(M_N)=\frac{0.21}{N^2}\left[N+N(N-1)\right]=0.21.$$

The mean remains unbiased. Its variance fails to shrink because the records all share the same random outcome.
:::

**Equal clusters of copies.** Draw $m$ independent observations with common variance $\sigma^2$ and repeat each one $b$ times. The row count is $N=mb$, but the row mean simplifies to the mean of the original $m$ draws. Its variance is $\sigma^2/m=b\sigma^2/N$. With 30 copies of each of 1,000 draws, the correct standard error is $\sqrt{30}$ times the one obtained by treating every row as independent. Real clusters may have unequal sizes or only partial dependence. In those cases we need their actual weights and covariances.

**Independent but different.** If observation $i$ has mean $\mu_i$ and variance $\sigma_i^2$, linearity gives $\E[M_N]=\sum_i\mu_i/N$ and independence gives $\operatorname{Var}(M_N)=\sum_i\sigma_i^2/N^2$. The average of the means might be exactly the mixture we want. If our evaluation sample instead contains too many easy tasks, the average may concentrate very accurately around the wrong target. Standard error measures sampling variation about the estimator's own mean, leaving a possible systematic bias to assess separately.

The sign of the shared variation matters. Positive covariance increases the variance of a sum but reduces the variance of a difference. With negative covariance these effects reverse. In Section 7 we will give two systems the same input deliberately so that the comparison benefits from positive covariance. Each new pair must still be generated according to the sampling design. The unit to count in that comparison is a pair.

A local seed lets another reader reproduce one run. Resetting the generator to the same state before every replicate simply repeats that run. Using several different integers as seeds does not by itself prove independence either. Describe the ideal sampling model and document how your generator approximates it. In particular, record which streams are shared, at which points a stream is restarted, and which observations are reused. This makes the opening example easy to diagnose.

::: figure #fig-24-1
Under IID sampling the variance of the mean falls in proportion to $1/N$. With exact copies we must count the original draws.
:::

::: check
Does expectation require independence to distribute over a finite sum? Which calculation needs the covariance terms? How many new draws does copying a record provide?
:::
::: answer
Linearity only needs integrability. The variance of a sum includes all pair covariances. Copying one observed record contributes zero fresh draws.
:::

## Markov’s and Chebyshev’s inequalities {#s2}

Suppose $W\ge0$ has finite expectation and $t>0$. On outcomes where $W\ge t$ the variable contributes at least $t$. On the other outcomes it contributes at least zero. We therefore have the pointwise inequality $W\ge t\mathbf1\{W\ge t\}$. Taking expectations gives $\E[W]\ge tP(W\ge t)$. Division by the positive threshold proves **Markov's inequality**

$$P(W\ge t)\le\frac{\E[W]}{t}.$$

To see why nonnegativity matters, let a fair sign take values $-1$ and $1$. Its mean is zero but its chance of reaching one is one half. Negative values could cancel the positive contribution in the mean.

For a variable $X$ of finite variance, put $\mu=\E[X]$ and apply Markov’s inequality to the nonnegative variable $W=(X-\mu)^2$. A deviation of at least $\varepsilon>0$ in either direction is exactly the event $W\ge\varepsilon^2$. Its numerator in Markov's bound is the variance of $X$. This proves **Chebyshev's inequality**. Neither proof assumes a Gaussian distribution or independence. We needed independence earlier only to simplify a particular variance calculation.

$$P(\lvert X-\E[X]\rvert\ge\varepsilon)\le\frac{\operatorname{Var}(X)}{\varepsilon^2},\qquad\varepsilon>0.$$

::: worked title="Bounding the error of a sample proportion"
For IID Bernoulli trials with $p=0.5$, the individual variance is $0.25$. At $N=1000$ the sample proportion has variance $0.00025$. To control an absolute error of five percentage points, take $\varepsilon=0.05$. The probability of reaching or exceeding this error is at most

$$\frac{0.00025}{0.05^2}=0.1.$$

This bound still works when $p$ is unknown because $p(1-p)=1/4-(p-1/2)^2\le1/4$. Repeating the experiment many times could reveal a much smaller frequency of large errors. The inequality only supplies an upper bound.
:::

Let $\delta$ be the largest failure probability we will accept, with $0<\delta<1$. From $\sigma^2/(N\varepsilon^2)\le\delta$ we get the sufficient size $N\ge\sigma^2/(\delta\varepsilon^2)$. For a Bernoulli mean with unknown rate we can use $N\ge1/(4\delta\varepsilon^2)$. With $\varepsilon=0.05$ and $\delta=0.05$ this gives $N=2000$. The two inputs happen to have the same numerical value here, but they play different roles. An error of five percentage points or more counts as a failure. The probability of such a failure must be at most five per cent.

Can Chebyshev’s inequality ever hold with equality? Let $a>0$ and $0<q\le1$. Take $X=0$ with probability $1-q$ and give $-a$ and $a$ probability $q/2$ each. The mean is zero and the variance is $qa^2$. At threshold $a$, the actual tail probability is $q$, which equals the bound $qa^2/a^2$. A smaller universal coefficient would fail on this example. Stronger information about support or shape can still give a sharper bound for a different class of variables.

A probability statement allows exceptional samples. The claim $P(\lvert M_N-\mu\rvert\ge\varepsilon)\le\delta$ concerns the sampling procedure before we see its output. In contrast, a deterministic quadrature bound controls the numerical integration error for every function and mesh satisfying its hypotheses. In reporting a simulation, include the probability level alongside the tolerance. A bare claim that the error always stays within the tolerance would be stronger than the theorem we just proved.

To protect several calculations, let $A_j$ denote failure of estimate $j$ for $j=1,\ldots,m$. If each failure probability is at most $\delta/m$, the union bound gives $P(\bigcup_j A_j)\le\sum_jP(A_j)\le\delta$. The estimates can use overlapping records as long as each individual bound remains valid. We have paid for simultaneous protection by making the per-estimate requirements more stringent. Section 6 will calculate that cost for bounded data.

Always compare the expression with one. For $N=20$ and $\varepsilon=0.2$ the worst-case Bernoulli bound is $0.25/(20\cdot0.2^2)=0.3125$. Changing the tolerance to $0.05$ makes the raw expression equal to 5. A probability cannot exceed one, so we can report the smaller of the calculated bound and one. In this second case the theorem gives no useful improvement over that basic fact.

::: check
Which pointwise inequality proves Markov’s inequality? Does Chebyshev’s inequality require a Gaussian model? What does a sufficient sample size tell us?
:::
::: answer
Use $W\ge t\mathbf1\{W\ge t\}$ for $W\ge0,t>0$. Chebyshev’s inequality needs finite variance and a positive threshold. A sufficient size meets the stated probability bound under the assumptions, though smaller sizes may work too.
:::

## What the weak law of large numbers says {#s3}

Let $X_1,X_2,\ldots$ be IID with mean $\mu$ and finite variance $\sigma^2$. Fix any $\varepsilon>0$. Apply Chebyshev’s inequality to the sample mean, using the variance derived in Section 2.

$$P(\lvert M_N-\mu\rvert\ge\varepsilon)\le\frac{\sigma^2}{N\varepsilon^2}\longrightarrow0.$$

That is a complete proof of the **finite-variance weak law of large numbers**. We say $M_N$ converges to $\mu$ **in probability**. The tolerance is chosen first and stays fixed as the sample size increases.

For every fixed positive tolerance and every positive failure level there is a size beyond which the deviation probability stays below that level. The actual probabilities may fluctuate along the way. Almost-sure convergence asks whether an entire infinite sequence of sample means approaches its target with probability one. That stronger path statement does hold for IID integrable observations by a strong law, but the single-time probability bound above does not prove it. Neither statement requires a monotonically decreasing error along each path.

::: worked title="Four times the sample size, half the standard error"
At $N=100$ the IID mean has standard error $\sigma/10$. At $N=400$ it is $\sigma/20$. For fair bits, a particular first hundred trials might contain exactly fifty ones. The realised error is then zero. If the next three hundred contain 153 ones, the cumulative proportion becomes $203/400=0.5075$. The realised error has grown even though the standard error has halved. A calculation about the distribution across experiments cannot order individual outcomes within one experiment.
:::

The proof used less than full independence. Suppose observations have the same mean, zero pairwise covariances and variances bounded by $C$. Then $\operatorname{Var}(M_N)\le NC/N^2=C/N$. The same argument proves convergence in probability. In fact, for any unbiased estimator of a fixed target, a variance tending to zero suffices for this proof. Pairwise uncorrelatedness alone will not justify invoking the IID central limit theorem in the next section.

For copies of a single Bernoulli draw with $p=0.3$, the mean is always either zero or one. With $\varepsilon=0.1$, every possible value misses the target by more than the tolerance. The deviation probability stays at one for every sample size. This demonstrates failure of convergence directly. Merely observing that our upper bound failed to tend to zero would not, by itself, have disproved convergence.

Return to the distribution in Module 23 with masses proportional to $1/n^3$. Its mean exists but its variance is infinite. The law of large numbers for integrable IID variables still applies, although the Chebyshev proof cannot supply the rate above. For the random-sign example with both positive and negative parts of infinite mean there is no finite population mean to target. Knowing which moment exists tells us which argument is available.

A guarantee proved for one fixed $N$ need not hold when we stop after seeing a favourable estimate. A simple repair for a finite set of planned checkpoints is to give each checkpoint a share of the failure budget and use the union bound. If all checkpoint guarantees hold together, the checkpoint we eventually report is covered too. For an unbounded sequence of inspections we need a summable error allocation or a valid sequential method.

To inspect a simulation, distinguish many fresh samples from successive checkpoints of one sample. The first 100 observations of a cumulative estimate are still present at the 400-observation checkpoint. For IID observations with positive variance the two estimates are therefore dependent. In fact, the covariance of $M_{100}$ and $M_{400}$ is $100\sigma^2/(100\cdot400)=\sigma^2/400$. The shared terms survive in the product expansion, and the other cross covariances vanish.

::: check
Which convergence does the variance proof establish? Must the realised error decrease at every step? Is a bound $C/N$ on the variance useful without full independence?
:::
::: answer
The result is convergence in probability. Realised errors may increase. A vanishing variance bound gives the same weak-law proof for an unbiased mean, though the next theorem has stronger assumptions.
:::

## What the central limit theorem standardises {#s4}

::: figure #fig-24-2
The weak law controls fixed tolerances. The central limit theorem asks how the errors look when measured in units of the shrinking standard error.
:::

Let the observations be IID with mean $\mu$ and variance $0<\sigma^2<\infty$. The **central limit theorem** (CLT) states that the standardised sample mean converges in distribution to a standard normal variable. Writing $\Phi$ for its CDF, the following limit holds for every fixed real $z$. We use the [IID theorem](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/pages/unit-iv/lecture-20/) here without proof. The variance calculation alone cannot establish the limiting shape.

$$Z_N=\frac{\sqrt N(M_N-\mu)}{\sigma},\qquad P(Z_N\le z)\longrightarrow\Phi(z).$$

The central 95% of a standard normal distribution lies approximately between $-1.96$ and $1.96$. Undoing the standardisation suggests that $M_N$ falls within $1.96\sigma/\sqrt N$ of $\mu$ with probability about $0.95$ when the approximation is accurate. The theorem as stated gives no universal finite-sample error rate. Discreteness, skewness and rare events can make a particular approximation poor. Replacing the known standard deviation by a sample estimate is another step that requires justification.

::: worked title="An exact check for a rare event"
For $N=20$ IID Bernoulli trials with $p=0.01$, the success count $K$ has a binomial law. We have $P(K=0)=0.99^{20}\approx0.817907$. The sample mean can jump only in steps of $1/20=0.05$. The usual normal band about the true rate has half-width $1.96\sqrt{0.01(0.99)/20}\approx0.04361$. Which possible values fall inside? Only zero and $0.05$. Thus the exact probability inside the band is

$$P(K\le1)=0.99^{20}+20(0.01)(0.99)^{19}\approx0.983141.$$

The large atom at zero makes the difference visible. Lab 1 checks the fraction in the band by repeated sampling. Its result fluctuates about this discrete probability.
:::

The variable $Z_N$ has mean zero and variance one for **every** sample size under these assumptions. What changes with sample size is its distributional shape. If $\sigma^2=0$, then every observation equals the common mean almost surely and division by $\sigma$ is impossible. If the variance is infinite, the finite-variance CLT cannot be invoked. In neither case can a large data file repair the missing hypothesis.

When the observations themselves are IID Gaussian, the sample mean is exactly Gaussian for every sample size. General finite-variance populations need not have this property. There can be no universal rule that thirty observations suffice. For any fixed $N$, choosing a positive Bernoulli rate $p$ sufficiently close to zero makes $(1-p)^N$ arbitrarily close to one. That gives the standardised mean a jump close to one, which a smooth Gaussian curve cannot reproduce. The CLT instead fixes the distribution and lets the sample size grow.

When approximating an integer count $K$ by a continuous curve, the boundary between $k$ and $k+1$ naturally lies at $k+1/2$ if each integer is given a cell of width one. A **continuity correction** approximates $P(K\le k)$ by the normal area up to that half-integer. This can improve some calculations. It is still an approximation. Compare with the exact binomial sum when you can, and write down the discrete event before translating its boundary.

The band calculation describes repeated sampling. Equivalently, a rule that centres the corresponding interval at the sample mean will contain a fixed population mean with approximately the stated frequency when the approximation is good. Once we see a particular interval, the CLT has not assigned a posterior probability to the fixed mean. Module 25 introduces Bayesian updating, and Module 26 develops confidence coverage.

To illustrate the theorem, plot one standardised mean from each independent replicate. A histogram of the original Bernoulli observations will still have only two bars. The empirical spread of the replicated means should be compared with $\sigma/\sqrt N$ before standardisation and with one after standardisation. This comparison is a way to catch a missing square root or an accidental reuse of data. It cannot prove the limiting theorem.

::: check
Which variable converges to a standard normal law? Is any single sample size guaranteed to make the approximation accurate for every IID population of finite positive variance? Why exclude zero variance?
:::
::: answer
The standardised sample mean converges in distribution. No universal cutoff controls the approximation error for all such populations. A zero population standard deviation would make standardisation undefined.
:::

## Hoeffding bounds and simultaneous guarantees {#s5}

If the observations have known upper and lower bounds, we can sometimes obtain much tighter bounds. Suppose independent $X_i$ satisfy deterministic bounds $a_i\le X_i\le b_i$ almost surely. Put $D=\sum_i(b_i-a_i)^2$. For $D>0$ and $t>0$, **Hoeffding's inequality** states

$$P\left(\left\lvert\sum_i(X_i-\E[X_i])\right\rvert\ge t\right)\le2\exp\left(-\frac{2t^2}{D}\right).$$

This is the two-sided form. We use the theorem in [MIT's probability notes](https://ocw.mit.edu/courses/9-520-statistical-learning-theory-and-applications-spring-2006/f195bbc782726fc4580586a67d4fe69c_mathcamp02.pdf) without proof. If every range has width zero, the sum is deterministic and the probability of any positive deviation is zero.

For observations in $[0,1]$, choose the common bounds zero and one. Then $D=N$. A deviation of size $\varepsilon$ in the average corresponds to $t=N\varepsilon$ in the sum. Write $\mu=\E[M_N]$, which can be the average of distinct means. Substitution gives the following result for $\varepsilon>0$.

$$P(\lvert M_N-\mu\rvert\ge\varepsilon)\le2e^{-2N\varepsilon^2}.$$

::: worked title="Planning for five percentage points"
How many independent observations in $[0,1]$ are sufficient to make this failure probability at most $\delta$? Take natural logarithms of both sides of $2e^{-2N\varepsilon^2}\le\delta$, then divide by a negative number, reversing the inequality. We obtain

$$N\ge\frac{\log(2/\delta)}{2\varepsilon^2}.$$

At $\varepsilon=\delta=0.05$ the right side is $\log(40)/0.005\approx737.776$. Round upwards to 738. Compare with 2,000 from the worst-case Bernoulli variance in Chebyshev’s inequality. Each is a sufficient size from a particular bound. Neither claims to be the smallest workable number of observations.
:::

**Twenty estimates from the same test set.** Suppose each of $m$ specified estimates is the mean of $N$ independent observations in $[0,1]$. They may share the same records across estimates. Apply Hoeffding’s inequality to each estimate, then use the union bound across the list. The probability of at least one deviation reaching $\varepsilon$ is at most $2m e^{-2N\varepsilon^2}$. Thus it suffices to take

$$N\ge\frac{\log(2m/\delta)}{2\varepsilon^2}.$$

With $m=20$ and the previous tolerances we obtain $\log(800)/0.005\approx1336.922$. Taking 1,337 observations **per estimate** protects all twenty at once. If the same test records are used for every system, that can mean 1,337 records in total.

If we choose the best observed result from this fixed list, simultaneous coverage still protects it. If instead we keep inventing and testing new systems in response to the results, we have changed the family of events. The same fixed-list bound does not automatically cover every new choice. Module 30 revisits this difference when discussing learning and generalisation.

To adapt the single-mean bound to a known common range $[a,b]$ with $a<b$, apply the unit-interval result to $(X_i-a)/(b-a)$. A tolerance $\varepsilon$ in the original units becomes $\varepsilon/(b-a)$. This multiplies the sample-size expression by $(b-a)^2$ for the same numerical tolerance.

For a fixed number of independent observations in $[0,1]$, solve instead for the radius $\varepsilon_N=\sqrt{\log(2/\delta)/(2N)}$. At $N=100$ and $\delta=0.05$ this is about $0.135810$. Contrast this with the plug-in standard error $\sqrt{\widehat p(1-\widehat p)/N}$ for a sample proportion. If all observations are zero, then $\widehat p=0$ and the plug-in estimate vanishes. Yet with $p=0.001$, such a sample has probability $0.999^{100}\approx0.904792$. The observed zeros cannot establish a zero population rate.

::: widget name=sampling
:::

::: figure #fig-24-3
Chebyshev uses variance information. Hoeffding uses independence and bounds on each observation. The actual tail can be much smaller than either upper bound.
:::

The explorer compares independent Bernoulli draws with copies of one common draw. It calculates the deviation probability from the finite model, using the appropriate variance for Chebyshev. The independent-observation Hoeffding expression applies only in the independent mode. The shaded tail includes equality at the tolerance boundary. For example, with $p=1/2$, $N=20$ and $\varepsilon=0.1$, the tail includes counts 8 and 12 as well as the more extreme values.

Hoeffding need not always give the smaller bound. For $p=0.001$, $N=100$ and $\varepsilon=0.05$, using the known variance in Chebyshev’s inequality gives $0.001(0.999)/(100\cdot0.05^2)=0.003996$. The raw Hoeffding expression is $2e^{-0.5}>1$. A bound using the actual variance can win here because it knows how concentrated this rare-event distribution is. The generic bounded-data result must cover every independent distribution on the specified range.

::: check
Which hypotheses support Hoeffding's bound? Does the union step require independence across estimates? What can an all-zero sample tell us about a rare event?
:::
::: answer
Observations in each estimate must be independent with stated deterministic bounds. The union step requires no independence across estimates. An all-zero sample gives a zero sample proportion but is compatible with a positive event rate.
:::

## Monte Carlo estimates, reproducibility and pairing {#s6}

Monte Carlo estimation turns an expectation into a sampling problem. For an event $A$ on a finite sample space, generate independent outcomes from the specified model, set $X_i=\mathbf 1_A(\omega_i)$ for outcome $\omega_i$ and estimate $p=P(A)$ by their average. The estimator is unbiased, with variance $p(1-p)/N$. This formula tells us how results vary under repeated sampling. A synthetic experiment with known $p$ lets us compare this model standard error with the plug-in estimate. When the target is unknown, report which quantities were estimated.

**Continuous option after Module 17.** For $a<b$ and $U$ uniform on $[a,b]$, the density is $1/(b-a)$ throughout the interval. Integrating against that density gives

$$I=\int_a^b h(x)\,dx=(b-a)\E[h(U)].$$

For IID draws $U_i$ and finite $\operatorname{Var}(h(U))$, the estimator $\widehat I=(b-a)\sum_{i=1}^N h(U_i)/N$ has variance $(b-a)^2\operatorname{Var}(h(U))/N$. With $h(x)=x^2$ on $[0,1]$, the target is $1/3$ and the single-draw variance is $\E[U^4]-(\E[U^2])^2=1/5-1/9=4/45$. The finite-event version uses exactly the same variance calculation and requires no integration.

::: worked title="Sharing a random input when comparing two procedures"
Imagine two procedures that succeed below different thresholds on a uniform test input $U$ in $[0,1]$. On the CS route, take $U$ equally likely to be any of $0,0.01,\ldots,0.99$. This gives exactly the same probabilities at the thresholds used here. Test both procedures on the **same** input and record $A=\mathbf 1\{U<0.6\}$ and $B=\mathbf 1\{U<0.55\}$. Their expected difference is $0.05$. Only $0.55\le U<0.6$ produces a difference of one. Everywhere else the outcomes cancel. Hence $A-B$ is Bernoulli with variance $0.05(0.95)=0.0475$.

Now run the procedures on independent inputs from the same uniform law. The expected difference is unchanged, but the difference can now also be negative. Its variance becomes $0.6(0.4)+0.55(0.45)=0.4875$. For 10,000 independent pairs the standard errors of the mean difference under shared and separate inputs are about $0.002179$ and $0.006982$, respectively. The performance gap is much easier to measure when each test compares like with like.
:::

For fixed marginals, expand the variance

$$\operatorname{Var}(A-B)=\operatorname{Var}(A)+\operatorname{Var}(B)-2\operatorname{Cov}(A,B).$$

Positive covariance helps, negative covariance hurts, and zero covariance leaves the variance unchanged relative to independent inputs. Before reusing random numbers, check that each procedure still receives its intended input distribution. Then make the **pairs** independent across replications and compute uncertainty from the list of paired differences. In an empirical comparison, one test record evaluated by two methods gives one paired difference. Treating the two outputs as independent discards precisely the information that makes a paired comparison useful.

**What goes into the report?** Specify the target, estimator, number of independent units, seed protocol, variance assumptions and the meaning of every uncertainty measure. A useful reproducibility record gives the generator and version, initial seed, and how streams are allocated to runs. Draw successive independent replications in the model, and avoid resetting the generator between batches in the implementation. A fixed seed lets someone reproduce a trace. The probability theorem refers to the sampling model.

In a synthetic test we may know the realised error $\lvert\widehat I-I\rvert$ as well as a standard error or a concentration bound. In a simulation with a numerical solver inside, averaging more replications can reduce sampling variation while leaving a systematic discretisation error untouched. A separate approximation argument is needed for that error.

**Choose the error scale first.** For a Bernoulli rate $p>0$, dividing the model standard error by the rate gives the relative standard error $\sqrt{(1-p)/(Np)}$. An absolute error of $0.005$ is half a rate of $0.01$ and only one hundredth of a rate of $0.5$. The relative expression is undefined at $p=0$. Choosing an absolute tolerance without checking the likely scale of the signal can make a precise-looking bound useless. A theorem about absolute error gives a relative guarantee only after justifying the conversion.

When comparing costs, count simulator evaluations, storage and the work needed to couple inputs. In the threshold example, both plans evaluate two indicators per pair, so a comparison at equal pair counts is meaningful. A more expensive method may yield less variance per replication and still lose at fixed cost. If one replication costs $c$ units and has variance $v$, a large budget $B$ buys about $B/c$ independent replications and a mean with variance about $cv/B$. This comparison assumes equal targets, no difference in bias and a fixed cost per replication.

::: figure #fig-24-4
The covariance within each pair affects the variance of the difference. Copying the entire random stream adds no independent replications.
:::

Lab 1 examines repeated means, Lab 2 compares uncertainty measures for event probabilities and integrals, and Lab 3 contrasts repeated seeds, copied clusters and valid pairing. Compare the logic of the three experiments. Which quantities depend on the known model? Which could you still compute if the rate were hidden? Which claims survive a change in the dependence between observations?

::: check
What distinguishes sampling variation from quadrature error? When does pairing reduce the variance of a difference? How many observations should enter the error calculation when every original draw is copied equally often?
:::
::: answer
Sampling variation comes from random draws. Deterministic quadrature error needs an approximation bound. Positive within-pair covariance reduces the variance of a difference when the marginals are preserved. With equal numbers of copies, use the number of independent original draws.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| Every row adds an independent observation. | Copies repeat information. Check covariance within clusters. |
| Chebyshev requires Gaussian data. | Finite variance and a positive threshold suffice. |
| The weak law makes every error shrink monotonically. | It states convergence in probability. |
| The CLT changes raw observations into Gaussians. | It concerns standardised means or sums. |
| $N\ge30$ ensures a good normal approximation. | The shape of the distribution matters. A numerical error guarantee needs an additional result. |
| Hoeffding applies to dependent copies. | Check independence within each sample before using this version of the bound. |
| Zero estimated SE proves zero uncertainty. | Boundary samples can occur under a nonzero rate. |
| Pairing always reduces the variance of the difference. | Check the sign of the within-pair covariance. |

## Three reproducible labs {#labs}

### Lab 1 · Sampling distributions of repeated means {#lab1}

{{LAB:lab1}}

Predict each model standard error, the probability of no successes and the spacing between possible sample means. Compare the observed fraction within $1.96$ standard errors with the normal approximation of $95\%$. What explains a discrepancy?

### Lab 2 · Reporting uncertainty in Monte Carlo estimates {#lab2}

{{LAB:lab2}}

Use the event probability for the CS route. On the AI route also derive the integral and its variance. Distinguish model standard error, plug-in standard error, Hoeffding radius and realised error. Explain why quadrupling the sample size halves the standard error even if one run ends further from the target.

### Lab 3 · Repeated seeds, copied clusters and common random numbers {#lab3}

{{LAB:lab3}}

Identify the independent units behind each error bar. Explain why a zero plug-in standard error can be misleading. Derive the variance reduction from positive covariance in the paired example.

## Fourteen exercises with full solutions {#exercises}

Complete Exercises 1–12. Optional Exercises 13–14 add 35 minutes to the ten-hour plan. Each continuous option takes the same time as its discrete counterpart and requires Module 17.

::: exercise #e1 level=1 kind=calculation minutes=6
For 1,000 IID Bernoulli observations with $p=0.3$, find the expectation, variance and standard error of the sample mean. What changes if all rows copy one draw?
:::
::: solution
Both means have expectation $0.3$. For IID draws the variance is $0.21/1000=0.00021$, giving a standard error of about $0.014491$. The copied mean equals the original draw. Its variance is $0.21$ and its standard error is about $0.458258$ for any number of copies.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
Apply Chebyshev’s inequality to an IID Bernoulli sample with $p=0.5$, $N=1000$ and $\varepsilon=0.05$. Find a sufficient sample size to bound the failure probability by $0.05$.
:::
::: solution
Dividing the variance $0.25/1000$ by $0.05^2$ gives the bound $0.1$. For the requested guarantee take $N\ge0.25/(0.05\cdot0.05^2)=2000$. Chebyshev gives a sufficient size. A sharper bound may permit fewer observations.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
For IID observations in $[0,1]$ with $\varepsilon=\delta=0.05$, find the smallest integer sample size certified by the two-sided Hoeffding bound.
:::
::: solution
Solve $2e^{-2N(0.05)^2}\le0.05$ to get $N\ge\log(40)/0.005\approx737.776$. Round up to 738. The exponential in the bound calls for the natural logarithm.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
How does quadrupling the IID sample size change the standard error for a fixed finite-variance law? For $p=0.01$ and $N=20$ IID Bernoulli trials, find the probability of no successes.
:::
::: solution
Since $\sigma/\sqrt{4N}=\sigma/(2\sqrt N)$, the standard error halves. One realised error may increase. The probability of no successes is $0.99^{20}\approx0.817907$, a large concentration at zero that a smooth normal approximation misses.
:::

::: exercise #e5 level=2 kind=proof minutes=14
Prove Markov's and Chebyshev's inequalities. State the sign, moment and threshold conditions.
:::
::: solution
For a nonnegative random variable $W$ with finite expectation and $t>0$, take expectations in $W\ge t\mathbf 1\{W\ge t\}$ and divide by $t$ to obtain $P(W\ge t)\le \E[W]/t$. For $X$ with finite variance and $\varepsilon>0$, use $W=(X-\E[X])^2$ and $t=\varepsilon^2$. The result is $P(\lvert X-\E[X]\rvert\ge\varepsilon)\le\operatorname{Var}(X)/\varepsilon^2$. Neither proof requires independence.
:::

::: exercise #e6 level=2 kind=proof minutes=14
Derive the variance of the IID sample mean and use it to prove the finite-variance weak law.
:::
::: solution
By linearity, $\E[M_N]=\mu$. Independence sets every cross covariance to zero, so $\operatorname{Var}(M_N)=N\sigma^2/N^2=\sigma^2/N$. For each fixed $\varepsilon>0$, Chebyshev gives $P(\lvert M_N-\mu\rvert\ge\varepsilon)\le\sigma^2/(N\varepsilon^2)\to0$. This proves convergence in probability. A claim about almost every entire path would need a further argument.
:::

::: exercise #e7 level=2 kind=proof minutes=14
For $m$ fixed targets, each estimated from $N$ independent observations in $[0,1]$ with the corresponding mean, derive a simultaneous guarantee.
:::
::: solution
Apply Hoeffding’s inequality separately and sum the failure bounds. The probability of any failure is at most $2m e^{-2N\varepsilon^2}$. To make this at most $\delta$, take $N\ge\log(2m/\delta)/(2\varepsilon^2)$. The union step needs no independence between failure events.
:::

::: exercise #e8 level=2 kind=application minutes=10
Use the preceding result for $m=20$ and $\varepsilon=\delta=0.05$. Does it cover an adaptive search beyond the original list?
:::
::: solution
We need $N\ge\log(800)/0.005\approx1336.922$, so take 1,337 per estimate. The joint guarantee covers selection among the original twenty, even after looking at their results. New candidates chosen in response to those results require a bound covering the larger search or a fresh independent evaluation.
:::

::: exercise #e9 level=2 kind=application minutes=10
Use 10,000 independent draws. For the CS route, construct an estimator for a Bernoulli rate with model value $0.3$. For the AI route, estimate $\int_0^1 x^2\,dx$ by uniform sampling. In either case compute the model standard error.
:::
::: solution
**CS.** Average the indicators. The model standard error is $\sqrt{0.21/10000}\approx0.004583$. **AI.** Average $U_i^2$ for uniform draws on $[0,1]$. The target is $1/3$, the single-draw variance is $4/45$ and the estimator variance is $4/(45\cdot10000)$, giving a standard error near $0.002981$. Actual errors require the simulated values.
:::

::: exercise #e10 level=2 kind=application minutes=10
For uniform inputs on $[0,1]$ (or the hundred-point grid from Section 7) and success thresholds $0.6$ and $0.55$, compare the variance of the difference under common and independent inputs. When does common randomness help?
:::
::: solution
With a shared input, the difference is the indicator of $0.55\le U<0.6$ and has variance $0.0475$. Separate inputs give $0.24+0.2475=0.4875$. The shared-input covariance is $0.55-0.6(0.55)=0.22$, subtracting $0.44$ from the variance. Pairing helps when this covariance is positive and the marginals are unchanged. Use independent pairs across replications for the usual standard error.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=10
A simulation resets the same seed thirty times. Each run generates the same 1,000 IID Bernoulli observations with model rate $0.3$. A report treats the 30,000 rows as independent. Correct the calculation.
:::
::: solution
Each block repeats the first one. The aggregate mean equals the first block mean, so the model standard error is $\sqrt{0.21/1000}\approx0.014491$. Treating copies as fresh draws would give $\sqrt{0.21/30000}\approx0.002646$. The identical sample means reflect repeated streams.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=10
All 100 IID Bernoulli indicators are zero. Someone claims the zero plug-in standard error proves $p=0$ and guarantees exact $95\%$ CLT coverage. Repair both claims.
:::
::: solution
At $p=0.001$, this outcome has probability $0.999^{100}\approx0.904792$. The zero estimate is compatible with a positive rate. At $\delta=0.05$ the two-sided Hoeffding radius is $\sqrt{\log(40)/200}\approx0.135810$. The CLT is asymptotic. For this positive rate the zero-width plug-in interval misses the target every time the all-zero outcome occurs.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Prove a weak law for pairwise uncorrelated observations with common mean $\mu$ and variances bounded by a finite $C$. Does the stated IID CLT follow from these assumptions?
:::
::: solution
The mean has variance at most $NC/N^2=C/N$. For every fixed $\varepsilon>0$, Chebyshev bounds the deviation probability by $C/(N\varepsilon^2)\to0$. Pairwise uncorrelatedness ensures neither mutual independence nor identical distributions, so the stated IID CLT cannot be invoked. In fact the normal limit can fail. Take a single fair bit $B$ independent of IID fair signs $S_i$, and put $X_i=BS_i$. The observations have mean zero, variance $1/2$ and zero pairwise covariances since $\E[S_iS_j]=0$ for $i\ne j$. Whenever $B=0$ the standardised mean is zero. Thus it lies in $(-0.1,0.1]$ with probability at least $1/2$ for every $N$, whereas a standard normal assigns that interval less than $0.1$.
:::

::: exercise #e14 level=3 kind=extension minutes=20
**CS.** Copy each of $m$ IID draws with variance $\sigma^2$ into $b$ rows. Find the variance of the mean over all $mb$ rows. **AI.** Estimate $\int_0^1 x\,dx$ using an even number $N$ of function evaluations. Compare the variance of the estimate from $N$ independent uniform draws with that from antithetic sampling, which pairs each of $N/2$ independent uniform draws $U$ with $1-U$.
:::
::: solution
**CS.** The row mean equals the mean of the $m$ originals, with variance $\sigma^2/m=b\sigma^2/N$ for $N=mb$. **AI.** Averaging $N$ independent uniform draws on $[0,1]$ gives variance $1/(12N)$. Make $N/2$ pairs with one fresh uniform input per pair. Each pair average $(U+(1-U))/2=1/2$ is exact, so the antithetic estimator has variance zero. Negative covariance helps this **sum**. For other integrands the sign and size of the covariance need checking.
:::

## Ten-question self-check {#quiz}

```quiz
? Which condition makes all pairwise covariances between different observations vanish in the variance formula for the sample mean?
- [x] Independent finite-variance observations
- [ ] Matching marginal distributions alone
- [ ] Repeated copies of a single nonconstant observation
> Linearity gives the expectation without independence. To add variances we must justify dropping cross terms.

? What does Chebyshev’s inequality require?
- [ ] Gaussian shape
- [x] A finite relevant variance and a positive deviation threshold
- [ ] Bounded observations and independence in every case
> Applying Markov’s inequality to the squared centred variable proves the bound.

? What convergence does the elementary weak-law proof establish?
- [ ] Every finite realised error decreases
- [ ] An exact deterministic error bound
- [x] Convergence in probability for each fixed positive tolerance
> For each fixed tolerance the probability of a deviation tends to zero. Proving almost-sure convergence would require a different argument.

? Which quantity has a standard normal limit under the stated IID CLT?
- [x] The centred sample mean divided by its standard error
- [ ] Each individual Bernoulli observation after centring
- [ ] The unscaled sample mean
> Individual observations keep their original distributions. For a fixed law of finite positive variance, we standardise the average by its shrinking standard error.

? Does the CLT guarantee exact $95\%$ coverage of a normal approximation interval for every $N\ge30$?
- [ ] Yes, whenever the variance is known
- [x] No, it is a limit theorem
- [ ] Yes, whenever the variables are bounded
> Rare Bernoulli events can leave most sample means at zero despite a sample size above thirty.

? When combining valid individual bounds by a union bound, must the estimates be independent of each other?
- [ ] Always
- [ ] Only when they share records
- [x] No, the union bound also covers dependent events
> Each individual guarantee must still be valid and the family must be covered by the claim.

? What does quadrupling an IID sample size do to the standard error of the mean for a fixed law with finite positive variance?
- [x] Halves it
- [ ] Divides it by four
- [ ] Forces each realised error to halve
> Standard error scales as $1/\sqrt N$ and describes repeated-sample variation.

? A zero-success sample has zero plug-in SE. What follows?
- [ ] The true rate must be zero
- [x] The estimate is at a boundary and uncertainty needs further analysis
- [ ] Hoeffding becomes zero automatically
> Rare nonzero rates can produce all-zero samples with high probability.

? With fixed marginal distributions, when does pairing reduce the variance of a difference?
- [ ] For every possible covariance
- [ ] Only for negative covariance
- [x] When within-pair covariance is positive
> Use $\operatorname{Var}(A-B)=\operatorname{Var}(A)+\operatorname{Var}(B)-2\operatorname{Cov}(A,B)$. Dependence across pairs requires separate treatment.
```

<div class="free-response" data-free-response data-key="math-series:m24:q10">
<label for="q10-response">10. Report uncertainty for a Monte Carlo estimate of an event probability. Derive the variance of the mean and a sufficient sample size. Specify the independent unit and seed protocol. Explain why copied streams, all-zero samples and a normal approximation require care.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Give the target, estimator, assumptions, tolerance, failure probability and sample size."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I distinguished sampling variation, probability bounds, approximations and the number of independent draws.</label>
</div>

::: answer
Estimate $p=P(A)$ by the mean of $N$ IID indicators. Each has variance $p(1-p)$, so the sum of their variances divided by $N^2$ gives $p(1-p)/N$ for the mean. For tolerance $\varepsilon>0$ and failure bound $0<\delta<1$, round up $1/(4\delta\varepsilon^2)$ for worst-case Chebyshev or $\log(2/\delta)/(2\varepsilon^2)$ for Hoeffding. Count independent trials. Document the generator and initial seed and advance the stream across batches. Copies of a stream add no new trials. Positive rates can yield zero successes, and the CLT alone gives no exact finite-sample guarantee.
:::

## Guided reading {#reading}

Use [MIT's weak-law lesson](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/pages/unit-iv/lecture-19/) and [CLT lesson](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/pages/unit-iv/lecture-20/). The assumptions of Hoeffding’s inequality are given in [MIT's probability notes](https://ocw.mit.edu/courses/9-520-statistical-learning-theory-and-applications-spring-2006/f195bbc782726fc4580586a67d4fe69c_mathcamp02.pdf). The lesson derives the elementary bounds and applies them to means and covariances.

| When | Selection and question |
|---|---|
| Session 1 · 15 minutes | In the weak-law proof, which variance calculation makes the probability bound vanish? |
| Session 4 · 15 minutes | Compare the CLT and bounded concentration. Which statements apply at a given finite sample size? |

## Review and next steps {#summary}

Prove Markov's and Chebyshev's inequalities and the finite-variance weak law. State the CLT and Hoeffding's inequality with their assumptions. Calculate a sample size, write a Monte Carlo uncertainty report and derive how pairing or copying changes variation.

**Exit task:** At $\varepsilon=\delta=0.05$, compare the sufficient Bernoulli sample sizes 2,000 and 738. Explain why neither IID formula applies to $N$ copies of one draw. Distinguish standard error, realised error and a deterministic numerical bound.

**Ready to move on:** you can assess a sampling claim and justify the uncertainty reported with an estimate. Next we study likelihood, bias, variance and Bayesian updating for unknown parameters. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| IID / sampling unit | Independent and identically distributed / unit selected in one draw | 独立同分布、抽样单位 |
| $M_N$ / SE | Sample mean / standard deviation of an estimator | 样本均值、标准误 |
| $\varepsilon$ / $\delta$ | Error tolerance / failure probability bound | 容差、失败概率上界 |
| Weak law / CLT | Convergence in probability of the mean / normal limit of the standardised mean | 弱大数定律、中心极限定理 |
| Chebyshev / Hoeffding | Variance-based bound / concentration of bounded independent observations | 切比雪夫界、霍夫丁界 |
| Monte Carlo / quadrature | Random expectation estimate / numerical integral approximation | 蒙特卡洛、数值求积 |
| Pairing / copied stream | Deliberate within-pair coupling / repeated random sequence | 配对、复制流 |
