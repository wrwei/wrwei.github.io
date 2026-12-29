## A random variable is a function {#start}

You toss two coins and get one head and one tail. You record only the number of heads. Someone who sees your record can recover whether there was a head, but cannot recover which coin showed it. What probabilities survive this loss of information? We will follow the outcomes through the recording rule, then run the process backwards to sample from a desired distribution. The same reasoning explains what happens when a sensor rounds a reading, a program squares an error, or a queue records the wait for its first arrival.

**Before you start**

Recall events, conditioning and independence from [Module 21](module_21_EN.html#s1). The CS route develops probability mass functions, distribution functions, quantiles and discrete transformations without calculus. On that route use the discrete exercise alternatives. The AI route also uses differentiation from Module 16 and integration from [Module 17](module_17_EN.html#s1) for densities and changes of variable. Both routes use the same endpoint conventions.

## Outcomes, observations and cumulative probabilities {#s1}

A real **random variable** is a function $X:\Omega\to\mathbb R$. It is defined before the experiment runs. Once an outcome $\omega$ occurs, we observe the number $x=X(\omega)$. Several outcomes may share that number. For two coin flips, the words $\mathrm{HT}$ and $\mathrm{TH}$ give the same head count. To assign probabilities, we need $\{\omega:X(\omega)\le t\}$ to be an event for every real $t$. This condition is called **measurability**. It holds automatically in a finite model **when every subset is an event**.

To find the **distribution** of $X$, ask which original outcomes give values in a specified set $S$. These outcomes form the **preimage**. We use Borel sets, the sets in the smallest sigma-algebra containing all real intervals. For any such set $S$,

$$P(X\in S)=P(\{\omega:X(\omega)\in S\}).$$

For discrete $X$, the **probability mass function** (PMF) is $p_X(x)=P(X=x)$. Each mass is nonnegative and their sum over the countably many possible values is one. Here we call the positive-mass values the discrete support. Later, for continuous variables, we describe where the density is positive and include boundary points when we discuss the closed support.

Every real random variable has a **cumulative distribution function** (CDF), $F_X(t)=P(X\le t)$. Raising the threshold can only add outcomes, so the function is nondecreasing. The events $\{X\le n\}$ expand to $\Omega$ and $\{X\le -n\}$ shrink to the empty set. By continuity of probability on nested events, the limits of the CDF at $+\infty$ and $-\infty$ are one and zero respectively.

If $t_k\downarrow t$, the events $\{X\le t_k\}$ decrease to $\{X\le t\}$. Thus $F_X(t_k)\to F_X(t)$, proving right continuity. Approaching strictly from below instead gives $F_X(t^-)=P(X<t)$. The jump is precisely the mass at the threshold.

::: worked title="Two coin flips give three counts with unequal masses"
Flip two fair coins independently. The four ordered outcomes each have mass $1/4$. Let $X$ count heads. No heads corresponds only to TT, one head to HT or TH, and two heads only to HH. Thus the three masses are $1/4,1/2,1/4$. Adding them in increasing order of the count gives

$$F_X(t)=\begin{cases}0&t<0,\\1/4&0\le t<1,\\3/4&1\le t<2,\\1&t\ge2.\end{cases}$$

In particular $F_X(1)=3/4$ includes the mass at one and $F_X(1^-)=1/4$ excludes it. A count of one is twice as likely as a count of zero because its preimage contains twice as many equally likely outcomes.
:::

For $a<b$, split $\{X\le b\}$ into the disjoint parts $\{X\le a\}$ and $\{a<X\le b\}$. Subtracting the mass of the first part gives the interval formula below. If the interval should include the left endpoint, subtract only the outcomes strictly below it, giving $P(a\le X\le b)=F_X(b)-F_X(a^-)$. For upper tails the corresponding choices are $P(X>b)=1-F_X(b)$ and $P(X\ge b)=1-F_X(b^-)$. These identities also apply to mixed distributions.

$$P(a<X\leq b)=F_X(b)-F_X(a),\qquad P(X=t)=F_X(t)-F_X(t^-).$$

When drawing a CDF for finitely many discrete values, sort the possible values and add the masses in that order. Draw horizontal segments between consecutive values, with a filled point at each step's left edge and an open point at its right edge. A sloping line would put probability between neighbouring counts, where no outcomes exist. To read a PMF from a CDF, measure each vertical jump, rather than the height of its top. To read the CDF from a PMF, add the bars up to and including the threshold.

The marginal distribution of one variable tells you little about how it moves with another. For example, let $X$ be a fair bit. Setting $Y=X$, setting $Y=1-X$ or drawing $Y$ independently as another fair bit all give the same distribution for $Y$. Yet the three probabilities of $X=Y$ are respectively $1,0,1/2$. To answer such a question we need a joint distribution. Module 23 will build one explicitly.

A rounding rule is also a random variable when its input is random. Suppose a sensor reports the nearest tenth, rounding halfway cases upwards. A reported $0.3$ means the underlying value lies in $[0.25,0.35)$. The appropriate probability is $F_X(0.35^-)-F_X(0.25^-)$. Repeated readings of exactly the same displayed value can therefore be common even when an exact repeat at full precision has probability zero. Ask whether the data record the quantity itself or the result of a measurement rule.

::: figure #fig-22-1
Four outcomes give three head counts. Two outcomes map to the middle value, so its CDF jump is twice as high as the other two.
:::

::: check
Is a realised number the whole random variable? Why do the three coin counts have unequal probabilities? What is the CDF jump at $t$?
:::
::: answer
The variable is a function. The observation is its realised value. Only the middle count collects two outcomes. The jump $F_X(t)-F_X(t^-)$ equals $P(X=t)$.
:::

## Discrete families and their generating experiments {#s2}

A **Bernoulli** variable records a single event. It takes value $1$ on success and $0$ otherwise, with probabilities $p$ and $1-p$ for $0\le p\le1$. Both endpoints give valid constant variables. A **categorical** variable picks one of $k$ labels with probabilities $p_i\ge0$ summing to one. Labelling classes 1, 2 and 3 does not imply that the third class is twice as far from the first as the second. A predicted vector of class probabilities describes the distribution from which a class can be sampled.

A **binomial** variable counts successes in a fixed number $n$ of independent Bernoulli trials with the same probability $0<p<1$. To obtain exactly $k$ successes we must choose their positions, with $\binom nk$ possibilities. Each pattern has probability $p^k(1-p)^{n-k}$ by independence. Different patterns are disjoint, so

$$P(X=k)=\binom nk p^k(1-p)^{n-k},\qquad k=0,\ldots,n.$$

All possible patterns occur in exactly one group. Their total probability is $(p+(1-p))^n=1$. For $p=0$ or $p=1$ all mass is at zero or $n$ respectively. Treating these cases directly avoids an ambiguous power of zero.

::: worked title="A binomial upper tail, one count at a time"
Take $n=5$ and $p=2/5$. In order to get at least three successes, there must be three, four or five. Put all three terms over $5^5=3125$.

$$\begin{aligned}P(X\ge3)&=\frac{10\cdot2^3\cdot3^2+5\cdot2^4\cdot3+2^5}{3125}\\&=\frac{720+240+32}{3125}=\frac{992}{3125}=0.31744.\end{aligned}$$

The complement is $X\le2$, so the same result follows from $1-F_X(2)$. Using $1-F_X(3)$ would lose the largest of the three terms. Lab 1 checks the exact fractions against the cumulative sums.
:::

In a **geometric** experiment we fix the stopping rule instead of fixing the number of trials. Repeat independent trials with constant success probability $0<p<1$ and let $T$ be the trial on which the first success occurs. To have $T=k$ we need $k-1$ failures followed by a success. Thus $P(T=k)=(1-p)^{k-1}p$ for $k=1,2,\ldots$. The number of failures $G=T-1$ instead has $P(G=k)=(1-p)^kp$ for $k=0,1,\ldots$. With $p=1$ the first trial succeeds surely. With $p=0$ there is no finite first success.

For $0<p<1$ and integers $m\ge0$, the event $T>m$ means the first $m$ trials failed. Its probability is $(1-p)^m$. This tends to zero, so the finite trial masses sum to one. For any integer $n\ge0$ the tail ratio gives **memorylessness**.

$$P(T>m+n\mid T>m)=\frac{(1-p)^{m+n}}{(1-p)^m}=(1-p)^n.$$

Knowing that the first attempts all failed leaves the future success mechanism unchanged. If retries become easier or harder after a failure, the calculation no longer follows.

A **Poisson** variable with parameter $\lambda>0$ has mass

$$P(X=k)=e^{-\lambda}\frac{\lambda^k}{k!},\qquad k=0,1,\ldots.$$

The exponential series $\sum_{k=0}^\infty\lambda^k/k!=e^\lambda$ gives a total of one. The CS route may take this identity as given. At $\lambda=0$, set $X=0$ with probability one. In a homogeneous Poisson process the count in an interval follows this law with parameter equal to the rate times the interval length. The model requires more than a constant average rate. Counts in disjoint intervals must be independent. For a short interval of length $h$ at rate $r$, the chance of one arrival is approximately $rh$, and the probability of two or more arrivals divided by $h$ must tend to zero as $h\downarrow0$.

At $\lambda=2$, the first two masses are $e^{-2}\approx0.135335$ and $2e^{-2}\approx0.270671$. For positive $\lambda$, dividing one term by its predecessor gives the recursion $p(k+1)=\lambda p(k)/(k+1)$. This lets you build a short table without calculating factorials. Any finite prefix through $K$ misses a positive tail when $\lambda>0$. Dividing every entry by the partial sum changes the model to the conditional distribution given $X\le K$. At very large rates even the initial mass may underflow in floating point, so a stable implementation may need log probabilities.

**Sampling without replacement.** Choose $n$ objects uniformly without replacement from $N$ objects of which $M$ are marked. A sample containing $k$ marked objects must also contain $n-k$ unmarked objects. Counting the two choices separately gives the **hypergeometric** law

$$P(X=k)=\frac{\binom Mk\binom{N-M}{n-k}}{\binom Nn}.$$

The count must satisfy $0\le k\le M$ and $0\le n-k\le N-M$. In a box with three red and two blue tokens, the chance of two reds is $\binom32/\binom52=3/10$. A binomial model with $p=3/5$ gives $9/25$ instead because it keeps the second success probability unchanged.

::: check
Which assumptions define a binomial count? Where does a geometric trial count start? When does a finite Poisson table omit positive mass?
:::
::: answer
The number of trials must be fixed, with independent outcomes and a common success probability. Trials start at one and failures at zero. For positive Poisson rates every finite prefix omits some mass. At rate zero, the single entry for zero already carries all the mass.
:::

## Probability density and interval probability {#s3}

**Discrete route.** Return to the head-count distribution and compare $P(1<X\le2)$ with $P(1\le X\le2)$. The first interval contains only the count two, so its probability is $1/4$. The second contains both one and two, so its probability is $3/4$. The difference is exactly the jump at one. Practise drawing the steps by hand, then continue to the discrete quantiles in Section 5. The rest of this section uses the integration rules in Module 17.

**Continuous route.** A distribution is **absolutely continuous** when it can be described by a nonnegative probability density function (PDF) $f_X$ satisfying

$$\int_{-\infty}^{\infty} f_X(x)\,dx=1,\qquad P(a<X\le b)=\int_a^b f_X(x)\,dx.$$

A density is probability per unit of the variable. Its height can exceed one. Even where the density is positive, $P(X=x)=0$ because a point has zero length. Changing the value of a density at a single point leaves every interval probability unchanged. The unit of a density for a duration measured in seconds is inverse seconds. Integrating over seconds cancels that unit.

For $X$ uniform on $(a,b)$ with $a<b$, the constant density is $1/(b-a)$ inside and zero outside. Its CDF increases linearly from zero to one. For an **exponential** waiting time of rate $\lambda>0$, the density is $\lambda e^{-\lambda x}$ on $x\ge0$ and zero below. Integrating from zero to $t\ge0$ gives $F_X(t)=1-e^{-\lambda t}$. The limit at infinity is one.

The survival probability is $P(X>t)=e^{-\lambda t}$. For $s,t\ge0$, dividing the probability of surviving $s+t$ by that of surviving $s$ yields $e^{-\lambda t}$ again. This is the continuous analogue of geometric memorylessness. The rate has units of inverse time, while the scale parameter $1/\lambda$ has units of time.

::: worked title="A height of two and a point probability of zero"
With exponential rate 2 per second, the chosen density gives $f_X(0)=2$ per second and $P(X=0)=0$. Over the first tenth of a second the probability is

$$P(0<X\le0.1)=\int_0^{0.1}2e^{-2x}\,dx=1-e^{-0.2}\approx0.181269.$$

Multiplying the starting height by the width gives $2(0.1)=0.2$. This rectangle overestimates the area because the density decreases throughout the interval. That rectangle would be exact for a constant density of two on the same interval.
:::

The **Gaussian** or normal law $N(\mu,\sigma^2)$ with $\sigma>0$ has density

$$f_X(x)=\frac{1}{\sigma\sqrt{2\pi}}\exp\left(-\frac{(x-\mu)^2}{2\sigma^2}\right),\qquad x\in\mathbb R.$$

Set $z=(x-\mu)/\sigma$. Then $dx=\sigma\,dz$ cancels the reciprocal scale and the standard integral $\int_{\mathbb R}e^{-z^2/2}\,dz=\sqrt{2\pi}$ supplies the rest of the normalisation. We use this integral without proof here. There is no elementary antiderivative for the Gaussian density. Lab 2 evaluates the standard normal CDF as $\Phi(t)=(1+\operatorname{erf}(t/\sqrt2))/2$, using the error function $\operatorname{erf}(v)=(2/\sqrt\pi)\int_0^v e^{-s^2}\,ds$. To see the connection, split the normal integral at zero and substitute $s=z/\sqrt2$ in the remaining integral. At zero scale the limiting distribution is a point mass at $\mu$.

A **Laplace** distribution with location $\mu$ and scale $b>0$ has density $e^{-\lvert x-\mu\rvert/b}/(2b)$. Splitting the integral at $\mu$ gives two exponential halves of area $1/2$ each. For $t<\mu$, its CDF is $\tfrac12 e^{(t-\mu)/b}$. For $t\ge\mu$ it is $1-\tfrac12 e^{-(t-\mu)/b}$. Both pieces meet at one half. The density has a sharp peak and decays more slowly in the far tails than a Gaussian of fixed scale. A symmetric histogram alone cannot decide between these models.

Some sensors return exactly zero when no signal arrives and otherwise return a positive reading. Imagine a probability $0.3$ of zero and a uniform reading in $(0,1)$ on the remaining occasions. Its **mixed distribution** has CDF

$$F_X(t)=\begin{cases}0&t<0,\\0.3+0.7t&0\le t<1,\\1&t\ge1.\end{cases}$$

The point mass, or **atom**, at zero accounts for $0.3$ of the mass. The density of the continuous part is $0.7$ on $(0,1)$ and integrates to only $0.7$. Dropping the jump would leave three tenths of the probability unaccounted for.

For an absolutely continuous law, $F_X$ is the integral of a density and $F_X'=f_X$ wherever that density is continuous. More generally equality holds almost everywhere. A continuous CDF alone does not guarantee the existence of a density. A jump, on the other hand, immediately proves there is a point mass. When in doubt, calculate interval probabilities from the CDF, which works for all these cases.

::: figure #fig-22-2
A discrete CDF jumps where a value has positive mass. A mixed CDF can have both jumps and sloping segments.
:::

::: check
Can a density exceed one? Does a positive density at a point imply a positive point mass? What fraction of the sensor distribution comes from its continuous part?
:::
::: answer
A density can exceed one because an integral, not a height, gives probability. Absolutely continuous laws have zero point masses. The sensor's continuous part integrates to $0.7$. The atom at zero supplies the remaining $0.3$.
:::

## Quantiles, inverse sampling and empirical distributions {#s4}

Suppose you want the smallest threshold that covers a specified fraction of the population. For $0<u<1$ define the **generalised quantile**

$$Q(u)=\inf\{x:F_X(x)\ge u\}.$$

Since $F_X(t)\to1$ as $t\to\infty$, the set is nonempty. Since $F_X(t)\to0$ as $t\to-\infty$, it is bounded below. Its infimum $q$ is finite. For each positive integer $n$ there is a qualifying value below $q+1/n$, so monotonicity gives $F_X(q+1/n)\ge u$. Right continuity yields $F_X(q)\ge u$. Thus $Q(u)\le t$ exactly when $u\le F_X(t)$. The input is a probability level and the output has the units of $X$.

This equivalence proves **inverse sampling**. If $U$ is uniform on $(0,1)$, then for every threshold $t$,

$$P(Q(U)\le t)=P(U\le F_X(t))=F_X(t).$$

The last equality is the probability that a uniform number falls in an interval of length $F_X(t)$. Consequently $Q(U)$ has the distribution we wanted. Where the CDF is continuous and strictly increasing over an interval covering the full range of probability levels, this is ordinary inversion. With jumps, the generalised inverse works even for a level that the CDF skips.

For sorted discrete values $x_1<\cdots<x_m$, put $c_0=0$ and $c_j=\sum_{i=1}^jp_X(x_i)$. Return the first $x_j$ for which $c_j\ge u$. The interval $(c_{j-1},c_j]$ has length $p_X(x_j)$. Zero masses give empty intervals and may be removed. The head-count model therefore gives $Q(0.2)=0$, $Q(0.5)=1$ and $Q(0.9)=2$. At the exact boundary $Q(0.25)=0$. This convention matters if the random generator can hit a boundary exactly.

::: worked title="The median number of trials until success"
Take $p=1/4$. Since $F_T(k)=1-(3/4)^k$, we have $F_T(2)=7/16<0.5$ and $F_T(3)=37/64>0.5$. Three trials are enough to achieve a success probability of at least one half, while two fall short. Thus $Q(0.5)=3$.

For $0<p<1$, solving $(1-p)^k\le1-u$ reverses the inequality when we divide by the negative logarithm $\log(1-p)$. Taking the least integer gives

$$Q(u)=\left\lceil\frac{\log(1-u)}{\log(1-p)}\right\rceil.$$

If $p=1$, return one directly. Lab 2 treats the possible generator value zero separately by clipping the trial count to at least one. The mathematical definition above uses only interior probability levels.
:::

**Continuous route.** Solve $u=1-e^{-\lambda x}$ for the exponential quantile to get $x=-\log(1-u)/\lambda$. Use `log1p(-u)` to evaluate the logarithm accurately for small $u$. Exclude $u=1$, since the quantile would be infinite. For a uniform draw on $(a,b)$ the corresponding transformation is $a+(b-a)u$. A pseudorandom generator chooses from a finite grid. The calculations approximate the ideal continuous mechanism and can be reproduced with a suitable local seed.

Given observations $x_1,\ldots,x_N$, their **empirical CDF** (ECDF) is

$$F_N(t)=\frac1N\sum_{i=1}^N\mathbf1\{x_i\le t\}.$$

The indicator contributes one when the condition is true and zero otherwise. Each observation contributes mass $1/N$, so ties make a larger jump. For the sorted list $1,1,3,4$, a right insertion index at one counts two observations, giving $F_N(1)=2/4$. A left insertion index would count zero because it excludes both ties. An empirical CDF remains a step function even for a sample drawn from a continuous distribution.

The same list illustrates a subtle choice of median. Its generalised empirical quantile at one half is 1, the first value whose cumulative fraction reaches one half. A convention that averages the two central observations instead gives $(1+3)/2=2$. Both values have at least half the observations on each side when equality counts on both sides. A percentile used in a benchmark should state exactly how it handles ties and interpolation.

::: widget name=distributions
:::

The explorer compares a binomial PMF with its CDF. Move the threshold across an integer and predict the jump. On the continuous route, change to a uniform distribution on $(0,0.5)$. Its density is $2$ in the interval, while every point has probability zero. Check the three readings for mass at the threshold, cumulative probability and density separately.

::: check
Why do discrete distributions need a generalised inverse? Which observations does the ECDF count at a tied threshold? Can finite-precision draws reproduce every point of an ideal continuum?
:::
::: answer
Steps have jumps and flat stretches, so they lack ordinary inverses. The ECDF includes all observations tied at the threshold. A finite grid can only approximate a continuum.
:::

## Transforming a variable by following its preimages {#s5}

Suppose $Y=g(X)$. To find a probability for the output, trace the event backwards to the input. For a measurable function and a Borel set $S$, we have $P(Y\in S)=P(X\in g^{-1}(S))$. Here the preimage is the **set** of all inputs that produce outputs in $S$. A function need not have an inverse function to have such sets. For discrete $X$, group together all inputs producing the same value $y$. Their individual events are disjoint, so we can simply add their probabilities.

$$p_Y(y)=\sum_{x:g(x)=y}p_X(x).$$

::: worked title="Squaring combines the two signs"
Let $X$ take the values $-2,-1,1,2$ with probability $1/4$ each, and put $Y=X^2$. The values $-1$ and $1$ both contribute to $Y=1$. Similarly both signs of two contribute to $Y=4$. Thus $p_Y(1)=p_Y(4)=1/2$. Keeping only positive inputs would account for half the mass. The new CDF is zero below 1, one half on $[1,4)$ and one from 4 onwards.

To check dependence, knowing $X=2$ makes $Y=4$ certain even though its marginal probability is one half. A deterministic transformation of a real variable is independent of that variable only if the output is almost surely constant. To see why in this discrete example, any event determined by the output is also determined by the input. If the two were independent, such an event with probability $q$ would be independent of itself, forcing $q=q^2$. Therefore each output event must have probability zero or one. In this finite example that would put all mass on one output, contrary to the two masses of $1/2$.
:::

**Continuous route.** Suppose $X$ has a density continuous inside an interval carrying all its probability and $g$ is continuously differentiable there, strictly monotone and has nonzero derivative in the interior. Write $h=g^{-1}$. If $g$ increases, then $F_Y(y)=F_X(h(y))$ in the interior of the image. The chain rule gives $f_Y(y)=f_X(h(y))h'(y)$. If $g$ decreases, the event becomes $X\ge h(y)$. There is no point mass at the boundary, so $F_Y(y)=1-F_X(h(y))$ and differentiation introduces a minus sign. The two cases combine in the absolute inverse derivative, or **Jacobian**, below.

$$f_Y(y)=f_X\!\left(g^{-1}(y)\right)\left|\frac{d}{dy}g^{-1}(y)\right|.$$

For $Y=cX+d$ with $c\ne0$, the formula reads $f_Y(y)=f_X((y-d)/c)/\lvert c\rvert$. For instance, if $X$ is uniform on $(0,1)$ and $Y=2X$, the original interval doubles in length, so the density halves. Its new value $1/2$ on $(0,2)$ gives total probability one. Omitting the Jacobian would give a total of two. If $c=0$, the output is constant at $d$ and is represented by a point mass.

If the input interval splits into finitely many branches satisfying the monotonicity and derivative assumptions above, add the contributions of all relevant branches at interior output points. Check branch endpoints separately. For $X$ uniform on $(-1,1)$ and $Y=X^2$, start with the CDF. For $0\le y\le1$,

$$F_Y(y)=P(-\sqrt y\le X\le\sqrt y)=\frac{2\sqrt y}{2}=\sqrt y.$$

Differentiation gives $f_Y(y)=1/(2\sqrt y)$ for $0<y<1$. Each inverse branch $\pm\sqrt y$ gives $1/(4\sqrt y)$ because the input density is one half. The singularity at zero is integrable, since $\int_0^1(2\sqrt y)^{-1}\,dy=1$. Also $P(Y=0)=P(X=0)=0$.

A transformation that collapses an interval can produce a different sort of behaviour. With the same uniform input, take $Y=\max(X,0)$. All inputs at or below zero become exactly zero. The output has an atom of mass $1/2$ there and a density of $1/2$ on $(0,1)$. The CDF is zero below zero, $(1+y)/2$ on $[0,1]$, then one. Tracing the event $Y\le y$ back to $X$ finds the atom automatically, whereas applying an inverse derivative to only the rising branch loses it.

If $X$ measures seconds and $Y=1000X$ measures milliseconds, the numerical density height in milliseconds is divided by 1,000. A corresponding interval becomes 1,000 times wider, leaving its probability unchanged. Comparing density heights in different units can therefore be misleading. A likelihood ratio comparing two models for the same observation is invariant under this unit conversion because both densities pick up the same factor.

::: figure #fig-22-3
Stretching the interval lowers the density. Squaring gives two inverse branches, both contributing near zero. High density there can coexist with zero point mass.
:::

::: check
What combines in a discrete many-to-one transformation? Why is the inverse derivative taken in absolute value? Is every transformation of a continuous variable still continuously distributed?
:::
::: answer
Add the masses of all inputs producing the same output. A decreasing transformation reverses the sign in the CDF calculation, which the absolute value handles. Collapsing an interval with positive probability creates an atom.
:::

## Choosing and checking a distribution {#s6}

Consider a program that sends a job to a server and tries again after a failure. Recording whether the first attempt succeeds suggests a Bernoulli model. Counting successes in ten independent attempts at a common rate suggests a binomial law. Counting attempts up to the first success suggests a geometric law if the mechanism stays independent with the same rate. Counting arrivals in a fixed time window could suggest a Poisson model, but only after checking the arrival assumptions. These four recording rules can be applied to the same service while answering different questions.

Check possible values before adjusting parameters. A trial count cannot be zero under our first-success convention, while a failure count can. An exact Poisson count never takes a negative or noninteger value. A Gaussian approximation to a count can put probability in impossible regions. Before using one, decide how much error you can tolerate and check the boundary probabilities. On the continuous route, confirm that a uniform interval has positive length, a waiting rate is positive and a nondegenerate Gaussian has a positive standard deviation.

::: worked title="A normalising factor can depend on the unknown parameter"
Imagine choosing one integer uniformly from $1,\ldots,m$ and observing 3. A candidate $m=2$ cannot produce the observation. For $m=4$ the probability of seeing 3 is $1/4$, and for $m=8$ it is $1/8$. A rule that kept only the test $m\ge3$ would treat the last two possibilities identically. The factor $1/m$ is essential when we compare parameters.

**Continuous analogue.** For a uniform law on $(0,\theta)$ with $\theta>0$, take the density version $f_\theta(x)=\theta^{-1}\mathbf1\{0<x<\theta\}$. At the observation $x=3$, the same comparison between $\theta=4$ and $\theta=8$ gives density values $1/4$ and $1/8$. This time the numbers describe densities. The probability of one exact point is zero under both laws. At a moving endpoint, specify the density version before discussing maximisation over the parameter.
:::

A numerical implementation should name units and conventions. Does a parameter mean a rate or a scale? Does a normal routine accept variance or standard deviation? Do geometric counts include the final attempt? For a categorical model reject nonfinite or negative weights, an empty list and a total that is zero or nonfinite before normalising. For a finite table check the sum, using exact fractions when practical. For an infinite table also account for the tail. A missing inverse branch can halve the total, a problem that rounding the entries cannot repair.

Numerical cancellation can hide a positive tail. Suppose $T$ is geometric with $p=1/2$. Then $P(T>60)=2^{-60}$, about $8.7\times10^{-19}$. Rounding $1-2^{-60}$ to ordinary double precision gives 1. Subtracting this rounded CDF from 1 would report zero, even though the tail is representable directly. A dedicated survival function or an exact formula for the tail can avoid this loss. The same issue occurs in continuous models when subtracting two nearly equal CDF values.

The labs use exact fractions for finite masses and local random generators for samples. On the CS route follow the discrete calculations and use the preimage examples in place of the continuous integrals. On the AI route verify those integrals using Module 17. Compare the empirical CDF with the theoretical curve at each printed threshold. One run at a few thresholds cannot establish an error guarantee simultaneously over all thresholds. Module 24 will distinguish sampling error from the ideal probability calculation.

::: figure #fig-22-4
A recording rule determines what can be observed. Mechanism, possible values and units then narrow the choice of a distribution.
:::

A final distinction matters when we later fit a model. For a discrete observation, the likelihood uses the appropriate PMF value. With continuous observations, it can use density values relative to the same choice of units and reference measure. Products of individual likelihoods require the corresponding joint factorisation, often supplied by independent sampling. Module 25 uses these facts to derive estimators and loss functions.

::: check
Does a count automatically follow a Poisson law? Which parameters must be positive in the continuous models above? May we discard a factor constant in $x$ when the parameter changes?
:::
::: answer
Counts need a generating mechanism. Uniform width, exponential rate, Laplace scale and nondegenerate Gaussian standard deviation must be positive. A factor such as $1/\theta$ changes as we vary $\theta$, so it still matters when comparing parameter values.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| A random variable is the number already observed. | It is a map; the number is a realisation. |
| Possible numerical values are automatically uniform. | Combine the masses of their preimages. |
| A PDF value is a point probability. | Integrate the density over intervals. A single point has zero mass under an absolutely continuous law. |
| Every distribution has an ordinary PDF. | Discrete and mixed distributions retain atoms. |
| A CDF excludes its threshold. | $F_X(t)=P(X\le t)$ includes the full mass at $t$. |
| Geometric support always starts at zero. | Specify failures versus trials. |
| One inverse branch is enough for squaring. | Both signs can contribute. |
| Familiar shape proves a distributional mechanism. | State support, independence, rates and parameter conventions. |

## Three reproducible labs {#labs}

### Lab 1 · Discrete masses, distribution functions and infinite tails {#lab1}

{{LAB:lab1}}

Predict the binomial tail and the remaining geometric mass after ten trials. For the Poisson table, compare both the omitted tail and the change when the cutoff increases. Why can the last printed remainder lose significant digits?

### Lab 2 · Samples and empirical CDFs {#lab2}

{{LAB:lab2}}

Use `bisect_right` to include ties. On the CS route derive the geometric quantile and verify the four theoretical probabilities. On the AI route also derive the exponential CDF and use the error function from Section 4 to express the standard normal CDF. Repeat with a different seed and identify which quantities change.

### Lab 3 · Transformation and support faults {#lab3}

{{LAB:lab3}}

The discrete part sums over all preimages of the square map and checks the waiting-time convention. The continuous part uses Module 17 to restore the missing scale factor and the missing inverse branch. Explain why a density of $2$ can coexist with zero probability at each individual point.

## Fourteen exercises with full solutions {#exercises}

Complete Exercises 1–12, choosing the version for your route. Optional Exercises 13–14 add 35 minutes to the ten-hour core schedule.

::: exercise #e1 level=1 kind=calculation minutes=6
For the head count $X$ from two independent fair flips, find $p_X(1)$, $F_X(1)$, $F_X(1^-)$ and $P(0<X\le1)$.
:::
::: solution
HT and TH give $p_X(1)=1/2$. Adding the mass of TT gives $F_X(1)=3/4$. Only TT lies below one, so $F_X(1^-)=1/4$. The interval has probability $F_X(1)-F_X(0)=1/2$.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
For $X\sim\operatorname{Bin}(5,0.4)$, compute $P(X\ge3)$ and write it as a CDF complement.
:::
::: solution
The masses at 3, 4 and 5 have numerators $720,240,32$ over the common denominator $3125$. Thus $P(X\ge3)=992/3125=0.31744=1-F_X(2)$. Subtracting $F_X(3)$ would also remove the mass at 3.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
For geometric trial count $T$ with $p=1/4$, find $P(T=1)$, $P(T>3)$ and $P(T\le3)$. How do the thresholds change for the failure count $G$?
:::
::: solution
A success on the first trial has probability $1/4$. Three failures have probability $(3/4)^3=27/64$, so $P(T\le3)=37/64$. Since $G=T-1$, the same three events become $G=0$, $G>2$ and $G\le2$.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
**CS.** Square the four equally likely inputs $-2,-1,1,2$. Find the resulting PMF.

**AI.** For $X$ uniform on $(0,0.5)$, find the density and point probability at $0.25$.
:::
::: solution
**CS.** Both signs of one give output 1 and both signs of two give 4. Thus $p_Y(1)=p_Y(4)=2/4=1/2$.

**AI.** The interval has width $0.5$, so the constant height is $1/0.5=2$. A single point has zero length, hence $P(X=0.25)=0$.
:::

::: exercise #e5 level=2 kind=proof minutes=14
Prove that a CDF jump equals a point mass. Then derive the probability of $a<X\le b$ when $a<b$.
:::
::: solution
The events $\{X\le t-1/n\}$ increase to $\{X<t\}$, so $F_X(t^-)=P(X<t)$. The extra part of $\{X\le t\}$ is exactly $\{X=t\}$, of probability $F_X(t)-F_X(t^-)$. Similarly, removing $\{X\le a\}$ from $\{X\le b\}$ leaves $\{a<X\le b\}$ with probability $F_X(b)-F_X(a)$.
:::

::: exercise #e6 level=2 kind=proof minutes=14
Derive the binomial mass formula by counting trial patterns and prove normalisation.
:::
::: solution
For $0<p<1$, each pattern with $k$ successes has probability $p^k(1-p)^{n-k}$ by independence. Choose the successful positions in $\binom nk$ ways. The groups indexed by $k=0,\ldots,n$ partition the patterns, and the sum of their masses is $(p+1-p)^n=1$. At either endpoint all mass lies on one count.
:::

::: exercise #e7 level=2 kind=proof minutes=14
**CS.** Prove the discrete preimage formula and its normalisation.

**AI.** Suppose $X$ has a density continuous inside an interval carrying all its probability and $g$ has a continuous, strictly positive derivative there. Derive the density for $Y=g(X)$.
:::
::: solution
**CS.** The events $\{X=x\}$ for $g(x)=y$ are disjoint and cover the possible inputs producing $Y=y$. Thus $p_Y(y)=\sum_{x:g(x)=y}p_X(x)$. Summing over outputs counts each input mass once, giving one.

**AI.** With $h=g^{-1}$, we have $F_Y(y)=F_X(h(y))$ on the image. Differentiating gives $f_Y(y)=f_X(h(y))h'(y)$ in its interior. The inverse derivative $h'(y)=1/g'(h(y))$ is positive. Set the density to zero outside the image and at any finite endpoints.
:::

::: exercise #e8 level=2 kind=application minutes=10
For the head-count distribution compute $Q(0.2)$, $Q(0.25)$, $Q(0.5)$ and $Q(0.9)$ and give the inverse sampling intervals.
:::
::: solution
The cumulative levels are $1/4,3/4,1$. Uniform inputs in $(0,1/4]$ give 0, those in $(1/4,3/4]$ give 1, and those in $(3/4,1)$ give 2. The four quantiles are $0,0,1,2$. At a boundary we take the first value that reaches the level.
:::

::: exercise #e9 level=2 kind=application minutes=10
**CS.** Compute the empirical CDF of $1,1,3,4$ at 1 and 2.

**AI.** For $X$ uniform on $(0,1)$, find the support, density and CDF of $Y=2X$.
:::
::: solution
**CS.** Both thresholds include both ones and neither higher value. Thus $F_N(1)=F_N(2)=2/4$.

**AI.** The closed support is $[0,2]$. For $0<y<2$, $P(2X\le y)=P(X\le y/2)=y/2$. The CDF is zero up to 0 and one from 2 onwards. Its interior derivative is $1/2$, giving an integral of one across the interval.
:::

::: exercise #e10 level=2 kind=application minutes=10
Consider independent attempts with fixed $0<p<1$. Compare the number of successes in ten attempts with the number of attempts to the first success. Give both distributions and their supports.
:::
::: solution
In ten attempts, the count is $\operatorname{Bin}(10,p)$ on $\{0,\ldots,10\}$. When attempts continue until success, the first success occurs on trial $k$ with probability $(1-p)^{k-1}p$, a geometric law on $\{1,2,\ldots\}$. The first experiment fixes the length and the second fixes the stopping event.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=10
An implementation normalises a finite Poisson table with positive rate and permits zero as a first-success trial number. Repair both choices.
:::
::: solution
A table ending at $K$ omits $1-F_X(K)$. Report the remainder separately or explicitly label the renormalised law as conditional on $X\le K$. Start trial numbers at one. Use zero only for the count of failures before a first-trial success.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=10
**CS.** Revisit Exercise 4 keeping only positive preimages. How much mass is missing?

**AI.** Square a uniform draw on $(-1,1)$ using only the positive inverse branch. Check the total and correct the density.
:::
::: solution
**CS.** Keeping only 1 and 2 retains $1/4+1/4=1/2$. Restoring both negative inputs gives mass $1/2$ at each output.

**AI.** The positive branch contributes $(1/2)/(2\sqrt y)=1/(4\sqrt y)$ on $0<y<1$, integrating to $1/2$. The negative branch adds the same amount, giving $f_Y(y)=1/(2\sqrt y)$ and total mass one.
:::

::: exercise #e13 level=3 kind=extension minutes=15
**CS.** Derive geometric memorylessness for trial counts. State when the denominator is positive.

**AI.** Derive exponential memorylessness. State the condition on the denominator.
:::
::: solution
**CS.** For integers $m,n\ge0$ with $P(T>m)>0$, the conditional probability $P(T>m+n\mid T>m)$ equals $(1-p)^{m+n}/(1-p)^m=(1-p)^n$ when $0<p<1$. For certain success, only conditioning at time zero is available.

**AI.** For $s,t\ge0$ and $\lambda>0$, the tail $e^{-\lambda s}$ is positive. The ratio $e^{-\lambda(s+t)}/e^{-\lambda s}=e^{-\lambda t}$ is the original survival probability at $t$.
:::

::: exercise #e14 level=3 kind=extension minutes=20
Find the distribution of $Y=\max(X,0)$.

**CS.** Take $X=-1,0,1$ with probabilities $1/4,1/4,1/2$.

**AI.** Take $X$ uniform on $(-1,1)$.
:::
::: solution
**CS.** The two nonpositive inputs give $P(Y=0)=1/4+1/4=1/2$. The remaining mass is $P(Y=1)=1/2$.

**AI.** The negative half maps to zero, so $P(Y=0)=1/2$. For $0<y<1$ we have $F_Y(y)=P(X\le y)=(1+y)/2$. The CDF is zero below zero and one from 1 onwards. The continuous part has density $1/2$ on the positive interval and accounts for only half the total mass.
:::

## Ten-question self-check {#quiz}

```quiz
? What is a random variable before the experiment runs?
- [x] A measurable function from outcomes to values
- [ ] A single observation already recorded
- [ ] A uniform draw from the possible values
> The function specifies how every outcome will be recorded. An observation is one realised output.

? Which definition of the CDF also works at a point with positive mass?
- [ ] $F_X(t)=P(X<t)$
- [x] $F_X(t)=P(X\le t)$
- [ ] $F_X(t)=P(X=t)$
> Including the whole atom makes the CDF right-continuous. The strict inequality gives its left limit.

? Which experiment justifies the binomial count model?
- [ ] Any experiment whose result is a nonnegative integer
- [ ] Any sample drawn without replacement
- [x] A fixed number of independent Bernoulli trials with common success probability
> The pattern calculation uses independence, a common probability and a fixed trial count.

? What is the smallest possible geometric trial count when $p>0$?
- [x] One
- [ ] Zero
- [ ] Two
> First-trial success means one attempt and zero previous failures.

? For a discrete input, how do we calculate the mass at an output with several preimages?
- [ ] Keep the smallest preimage only.
- [x] Add the masses of all its preimages.
- [ ] Average the masses of its preimages.
> The contributing events are disjoint, so their probabilities add.

? Which object describes the entire law even when it contains both atoms and a continuous part?
- [ ] An ordinary density alone
- [ ] A finite PMF alone
- [x] The CDF
> The jumps record atoms while the continuous increase records the other part.

? For $X\sim\operatorname{Bin}(5,0.4)$, which expression gives $P(X\ge3)$?
- [x] $1-F_X(2)$
- [ ] $1-F_X(3)$
- [ ] $F_X(3)$
> The complementary counts end at 2. Using $1-F_X(3)$ would exclude 3.

? What does the empirical CDF count at a threshold shared by several observations?
- [ ] Only observations strictly below the threshold
- [x] All observations at or below it
- [ ] All smaller observations and one of the ties
> The ECDF divides that count by the sample size. Ties combine into a larger jump.

? What should justify using a named distribution for data?
- [ ] A similar-looking histogram alone
- [ ] The name of the software routine
- [x] A plausible mechanism, compatible support and explicit parameter assumptions
> State how the experiment relates to the proposed exact model or approximation.
```

<div class="free-response" data-free-response data-key="math-series:m22:q10">
<label for="q10-response">10. Square a random input. On the CS route choose equally among −2, −1, 1 and 2. Derive the resulting masses, CDF and inverse sampling intervals. On the AI route take a uniform input between −1 and 1. Derive the CDF and both inverse contributions. Check the mass at zero.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Explain the preimages, endpoints and total probability."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I accounted for all preimages and verified that the probabilities sum or integrate to one.</label>
</div>

::: answer
**CS.** Two inputs map to 1 and two map to 4, so both masses are $1/2$. The CDF is zero below 1, one half on $[1,4)$ and one from 4 onwards. The intervals $(0,1/2]$ and $(1/2,1)$ return 1 and 4 respectively. No input maps to zero, so $P(Y=0)=0$.

**AI.** For $0\le y\le1$, $F_Y(y)=P(-\sqrt y\le X\le\sqrt y)=\sqrt y$, with zero below and one above. Each branch contributes $1/(4\sqrt y)$ inside the interval. Together they integrate to $\int_0^1(2\sqrt y)^{-1}\,dy=1$. The singleton preimage of zero has mass zero.
:::

## Guided reading {#reading}

Use the random-variable material in [MIT 6.041SC](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/) and the probability selections in the [Mathematics for Machine Learning companion](https://mml-book.com/). The continuous route uses Module 17. CS readers can focus on discrete masses, distribution functions and transformations.

| When | Selection and question |
|---|---|
| Session 1 · 15 minutes | Which preimages and assumptions determine each mass? |
| Session 4 · 15 minutes | How do the endpoints and density factors change under transformation? |

## Review and next steps {#summary}

Distinguish an outcome, a random variable and a realised observation. Derive one PMF, compute interval probabilities, specify a quantile sampler and check a many-to-one transformation. On the AI route also verify the density integrals.

**Exit task**

Recover the binomial tail $992/3125$ for $n=5$, $p=0.4$ and at least three successes. Show that the median trial of the first success is $3$ for $p=1/4$. Derive the distribution of a squared variable, accounting for both signs, and explain what the height of each graph measures.

**Ready to move on:** you can choose and transform distributions with stated assumptions. Expectation and joint models next connect these probabilities to average costs, variation and dependence. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $X$, $x$, preimage | Recording rule, observed value, inputs giving an event | 随机变量、观测值、原像 |
| PMF / PDF / CDF | Point mass / continuous density / cumulative probability | 质量、密度、分布函数 |
| Closed support / atom | Values whose every neighbourhood has positive probability / positive point mass | 支持、原子 |
| Rate, scale, $\sigma^2$ | Inverse-time parameter, reciprocal rate, variance | 发生率、尺度、方差 |
| $Q(u)$, ECDF | Generalised quantile, empirical CDF | 广义分位数、经验分布函数 |
| Jacobian / branch | Coordinate volume factor / separate inverse piece | Jacobian、逆分支 |
| Mixed distribution | Point masses and a continuous component | 混合分布 |
