## Information measures connect prediction with coding {#start}

Why does probability fitting use logarithmic loss, and what does perplexity actually measure? This module builds entropy for finite alphabets, conditional entropy, cross-entropy, Kullback–Leibler (KL) divergence and mutual information from explicit probability models. It proves the relevant inequalities, connects expected loss to decodable codes and likelihood, and finishes with sequence factorisation and a short introduction to continuous densities. Every reported information quantity names its log base, alphabet and averaging unit.

**Retrieval check:** use [Module 16](module_16_EN.html#s1) for the logarithm inequality, [Module 23](module_23_EN.html#s1) for expectations and joint laws, and [Module 25](module_25_EN.html#s1) for likelihood. The optional density preview uses Module 17. All labs are standalone standard-library scripts on a CPU; no external corpus or model download is needed.

## Surprisal, logarithm bases and decodable codes {#s1}

For an outcome with probability $p(x)>0$, its surprisal is $-\log_b p(x)$, where $b>1$ is the declared log base. Smaller probability means larger surprisal; a certain outcome has zero surprisal. Base two measures bits and base $e$ measures nats. For independent outcomes, probabilities multiply and surprisals add. More generally a joint probability factors into conditional probabilities, so conditional surprisals add without assuming independent outcomes. For example, if a first event has probability $1/2$ and a second event has conditional probability $1/4$ given the first, their joint probability is $1/8$. The joint surprisal is three bits, the sum of one bit for the first event and two bits for the second given the first.

An impossible outcome has infinite surprisal under the model. In an expectation under $p$, outcomes with $p(x)=0$ have zero weight. Define $0\log0=0$ using the limit $t\log t\to0$ as $t$ approaches zero from above. This convention applies to zero source probability. When $p(x)>0$ but the prediction is $q(x)=0$, the contribution to expected log loss is infinite. Both mathematical definitions and numerical implementations need to distinguish these two cases.

Changing log base rescales information. Throughout this lesson $\log$ without a subscript denotes the natural logarithm unless the unit is specified. Divide nats by $\ln 2$ to get bits, since $\log_2u=\ln u/\ln 2$. A numerical loss of one has different meaning in those two units. Probability, code length and log loss should not share an unlabelled column. When exponentiating a loss later, the exponential base must match the logarithm base; Lab 3 shows why using $\exp(L)$ for a loss $L$ expressed in bits gives the wrong answer.

::: worked title="A three-symbol dyadic source has an exact prefix code"
For probabilities $(1/2,1/4,1/4)$ the surprisals in bits are $(1,2,2)$. The codewords `0`, `10` and `11` have those lengths, and no word is a prefix of another. Their expected length is $(1/2)\cdot1+(1/4)\cdot2+(1/4)\cdot2=1.5$ bits per symbol, equal to the expected surprisal. A fixed-length binary code needs two bits per symbol for this alphabet. Varying the lengths saves half a bit per symbol on average while preserving unique decoding.
:::

A prefix code has no codeword equal to the beginning of another. Reading to the next leaf of its binary tree gives an unambiguous next symbol, then restarts at the root. Assigning each symbol a very short word without preserving unique decoding is not a compression achievement. For example, the words `0`, `1` and `01` are ambiguous because the bit string `01` can mean the third symbol or the first followed by the second. To compare average lengths fairly, first specify how the receiver can recover the original message.

For a finite binary prefix code with lengths $\ell_i$, Kraft's inequality is $\sum_i2^{-\ell_i}\le1$. One proof associates each binary word with its dyadic subinterval of $[0,1)$. A word of length $\ell$ identifies an interval of length $2^{-\ell}$. Prefix-free words identify disjoint intervals, so their total length is at most one. This finite proof will give the expected-length entropy lower bound in Section 4. The converse is also useful. Given positive integer lengths satisfying the inequality, list them in increasing order, allowing ties. At depth $\ell$ of the binary tree there are $2^\ell$ nodes. Each previously chosen codeword of length $d\le\ell$ rules out $2^{\ell-d}$ nodes at that depth. These excluded sets are disjoint because earlier codewords were chosen to be prefix-free. Multiply Kraft's inequality by $2^\ell$. The earlier terms count the excluded nodes and the current term contributes one, so at least one node remains available. Choose it and continue until every symbol has a codeword.

An ideal surprisal such as $-\log_2(0.3)$ is generally not an integer codeword length. It is an information quantity; rounding and a code construction are separate steps. Block coding and arithmetic coding can approach ideal average rates under stated model and decoding conditions, but we do not infer an exact real-number-length code from a fractional logarithm. Likewise entropy does not count the entire storage cost of a file: model description, headers, finite-block effects and implementation overhead also matter.

::: figure #fig-27-1
The prefix code `0`, `10`, `11` uses one or two bits according to source probabilities. Its leaf structure preserves decoding; ideal logarithmic lengths are not arbitrary free code assignments.
:::

::: check
What log base gives bits? Which zero-probability term can be skipped in an expectation under $p$? Why does an average length need a decoding condition?
:::
::: answer
Base two. Skip outcomes with $p(x)=0$. If $p(x)>0$ and $q(x)=0$, the loss is infinite. Without unique decoding, a short bit string can represent several source sequences and does not identify the original data.
:::

For a nondegenerate finite source with at least two positive-probability symbols, restrict attention to symbols with $p_i>0$. The rounded lengths $\ell_i=\lceil-\log_2 p_i\rceil$ are positive integers and satisfy $\sum_i2^{-\ell_i}\le\sum_i p_i=1$. The converse of Kraft's inequality supplies a prefix code with those lengths. Each rounded length is less than the corresponding ideal length plus one. Averaging with the source probabilities gives an expected length below $H_2(p)+1$. The bound derived later places it at or above $H_2(p)$. This brackets average coding cost rather than assigning fractional codewords. Zero-probability symbols may be excluded from the declared source support for this construction, but a prediction system that must handle previously unseen symbols needs a separate support convention. Encoding the sequence length or a termination marker can also add cost if it is not already known to the decoder. For instance, if each message is known to contain exactly ten symbols, the decoder can stop after reaching a leaf ten times. If message length varies, unique decoding of symbols alone does not say where one message ends and another begins.

## Entropy, conditional entropy and chain rules {#s2}

For a finite alphabet with probability vector $p$, entropy $H_b(p)=-\sum_i p_i\log_b p_i$ is expected surprisal under that same law. It is a property of the distribution, not the surprise of one realised outcome. Each term in the sum is nonnegative because probabilities are at most one; entropy is zero exactly for a deterministic variable. For an alphabet of $m$ symbols the maximum is $\log_b m$ at the uniform law, proved through KL divergence in Section 5. The bound uses declared alphabet size, while a distribution with smaller support cannot attain the full uniform maximum.

For a joint law $p(x,y)$, joint entropy averages $-\log p(x,y)$. Conditional entropy is the weighted average $H(X\mid Y)=\sum_{y:p(y)>0}p(y)H(X\mid Y=y)$. On every positive joint cell, $p(x,y)=p(y)p(x\mid y)$. Take negative logs, weight by $p(x,y)$ and sum. Reversing the order gives the other form of the same chain rule.

$$H(X,Y)=H(Y)+H(X\mid Y)=H(X)+H(Y\mid X).$$

For independent finite variables the conditional law equals the marginal law whenever the conditioning event has positive probability, giving $H(X,Y)=H(X)+H(Y)$. Without independence, the difference between the sum and the joint entropy is mutual information, developed in Section 6. Since discrete conditional entropy is nonnegative, $H(X,Y)\ge H(Y)$. A deterministic function $Y=f(X)$ has $H(Y\mid X)=0$, so the chain rule gives $H(Y)\le H(X)$. A deterministic map of a discrete random variable cannot increase its entropy.

::: worked title="A noisy copy has conditional uncertainty but less than an independent bit"
Let $X$ be a fair bit and $Y=X\oplus E$, where $\oplus$ denotes exclusive OR and the independent bit $E$ has $P(E=1)=0.1$. The joint probabilities at $(0,0),(0,1),(1,0),(1,1)$ are $(0.45,0.05,0.05,0.45)$. Both marginals are fair, so each entropy is one bit. Write $h_2(t)=-t\log_2t-(1-t)\log_2(1-t)$. Given $X$, the uncertainty of $Y$ is $h_2(0.1)\approx0.468996$ bits. Thus $H_2(X,Y)=1+h_2(0.1)\approx1.468996$ bits, below the independent sum of two bits. The difference of about $0.531004$ bits is their mutual information.
:::

Conditioning reduces entropy on average in finite discrete models. We have $H(X\mid Y)\le H(X)$, with equality precisely under independence, as the mutual information identity below will show. The inequality need not hold for every individual group. Suppose $P(Y=0)=0.9$ and $P(Y=1)=0.1$. Given $Y=0$, the variable $X$ is always zero. Given $Y=1$, it is a fair bit. Marginally $P(X=1)=0.05$, so $H_2(X)\approx0.286397$ bits. The fair group's conditional entropy is one bit, above that marginal value. Yet the weighted average is only $0.9\cdot0+0.1\cdot1=0.1$ bits.

For a sequence, repeatedly apply the chain rule: $H(X_1,\ldots,X_T)=\sum_{t=1}^T H(X_t\mid X_{<t})$. No token independence is needed. Using context can reduce uncertainty by exploiting dependence; a unigram model instead uses marginal probabilities. A causal ordering of prediction contexts is a probability factorisation, not automatically a scientific causal claim about interventions. Every conditional term must be evaluated on contexts with positive relevant probability, just as in Module 21's conditional laws.

The finite-alphabet setting keeps all entropies finite and makes rearrangement of sums safe. Countably infinite alphabets can have infinite entropy, so subtraction expressions such as infinity minus infinity need extra care even when a relative-information quantity can be defined directly. The labs and proofs here use finite alphabets. State this scope before carrying chain differences into an infinite vocabulary or continuous density model; the same notation can conceal different existence requirements.

::: check
Prove the finite chain rule from joint factorisation. Must every selected conditional group have lower entropy? Does sequence entropy addition require independent tokens?
:::
::: answer
Take negative logarithms of $p(x,y)=p(y)p(x\mid y)$ on positive cells and average. Only the probability-weighted conditional entropy is guaranteed no larger than the marginal entropy; selected groups can be more uncertain. Conditional chain terms work for dependent sequences, while a sum of marginal entropies requires independence.
:::

## Cross-entropy, expected loss, likelihood and code length {#s3}

For a source $p$ and prediction $q$ on the same ordered finite alphabet, cross-entropy $H_b(p,q)=-\sum_i p_i\log_b q_i$ averages predicted surprisal under the actual source. If $q_i=0$ where $p_i>0$, it is infinite. A zero $p_i$ contributes zero even if $q_i$ is zero there. Checking matching alphabet semantics is essential: swapping labels in one vector can change the quantity even though each vector still sums to one. Normalisation, nonnegativity and finite numerical input are model checks, not optional formatting.

Cross-entropy $H(p,q)$ need not equal $H(q)$. The former weights predictions by $p$, whereas the latter uses $q$ as both source and prediction. A model can have very low entropy by confidently choosing one outcome and still have enormous cross-entropy under a different source. Confidence is therefore not predictive correctness. Similarly a uniform $q$ on $m$ symbols gives cross-entropy $\log_b m$ for every $p$, even though the source entropy changes with $p$. This provides a useful fixed baseline with an explicit alphabet size.

::: worked title="Predicting the wrong categorical frequencies adds log loss"
For $p=(0.5,0.3,0.2)$ and $q=(0.25,0.5,0.25)$, $H_2(p)\approx1.485475$ bits, while $H_2(p,q)=0.5\cdot2+0.3\cdot1+0.2\cdot2=1.7$ bits. The excess is about $0.214525$ bits. Using $q$'s own weights instead would calculate $H_2(q)=1.5$ bits, a different quantity. Lab 1 also evaluates the reverse mismatch and shows that its excess is generally different.
:::

For $n>0$ IID categorical observations, let $c_i$ count symbol $i$ and write $\hat p_i=c_i/n$. Group the negative log-likelihood under the candidate model $q$ by symbol.
$$-\frac1n\sum_{j=1}^n\ln q(x_j)=-\sum_i\hat p_i\ln q_i=H(\hat p,q).$$
Under a source $p$ the expected mean loss is $H(p,q)$ for fixed $q$ that is positive wherever $p$ is positive. A model fitted to these same observations is data-dependent, so training loss can underestimate future loss.

Over the full probability simplex, $q_i=\hat p_i$ maximises the multinomial likelihood, including zero counts as boundary values. Its apparent training optimum can assign zero probability to unseen categories and produce infinite held-out loss if those categories later occur. Additive smoothing such as $q_i=(c_i+a)/(n+ma)$ with $a>0$ gives positive support on a fixed alphabet. This can be interpreted through an appropriate Dirichlet model, beyond the two-category beta update, or simply stated as a specified smoothing rule. It changes the estimator and should be chosen without using held-out labels.

If a binary prefix code has lengths $\ell_i$ and $q_i=2^{-\ell_i}$ sums to one, its expected length under $p$ equals $H_2(p,q)$. A general positive $q$ on two or more symbols may require rounding. Conversely, take any finite binary prefix code. Set $Z=\sum_i2^{-\ell_i}\le1$ by Kraft's inequality and $r_i=2^{-\ell_i}/Z$. Then $\ell_i=-\log_2 r_i-\log_2 Z$, so
$$\sum_i p_i\ell_i=H_2(p,r)-\log_2 Z\ge H_2(p).$$
The last step uses $Z\le1$ and the KL bound proved next.

The coding bound applies to the average under the stated source, not a claim that every message uses at least its surprisal or that no individual message compresses exceptionally well. A mismatch between $p$ and $q$ increases average log loss. Model overhead and finite-block coding cost remain separate. In prediction, the empirical mean loss on a finite list of held-out tokens can estimate expected log loss. It does not establish the source's population entropy or the model's quality along every dimension. The tiny language-model lab intentionally reports a smoothed frequency model worse than uniform on its fixed test tokens, so fitted training frequencies do not acquire an automatic held-out advantage.

::: figure #fig-27-2
Cross-entropy uses source weights $p$ with ideal prediction lengths $-\log q$. It equals source entropy plus a directional mismatch cost, not the model's own entropy.
:::

::: check
Which weights define $H(p,q)$? How does it arise from categorical likelihood? Does an arbitrary real surprisal define an exact integer prefix-code length?
:::
::: answer
Use the source distribution $p$. Group the summed negative log-likelihood by category and divide by $n$. Real surprisals need a code construction and possible rounding/block overhead; exact equality holds only under the specified code/model conditions.
:::

## KL divergence, nonnegativity, equality and support {#s4}

For finite probability vectors $p,q$, define $D_b(p\Vert q)=\sum_{i:p_i>0}p_i\log_b(p_i/q_i)$, with value infinity if any required $q_i$ is zero. A zero $p_i$ contributes zero. When support is compatible, subtract and regroup finite sums to get $H_b(p,q)=H_b(p)+D_b(p\Vert q)$. The divergence measures the excess expected log loss. The source distribution $p$ supplies the weights. It is not a symmetric distance formula.

$$D(p\Vert q)=\sum_{i:p_i>0}p_i\log\frac{p_i}{q_i},\qquad H(p,q)=H(p)+D(p\Vert q).$$

For $u>0$, define $g(u)=-\ln u-1+u$. Its derivative $1-1/u$ is negative below 1 and positive above 1. Hence $g(u)\ge g(1)=0$, with equality only at 1. For $S=\{i:p_i>0\}$ and $q_i>0$ on $S$, apply this inequality to $u=q_i/p_i$, multiply by $p_i$ and sum.
$$D(p\Vert q)\ge\sum_{i\in S}(p_i-q_i)=1-\sum_{i\in S}q_i\ge0.$$
For base $b>1$, divide throughout by $\ln b>0$. A zero prediction on $S$ gives infinite divergence.

Equality requires $q_i/p_i=1$ for every positive $p_i$ and no mass of $q$ outside that support. Since $p$ sums to one, equality on its support already accounts for all the mass of $q$. Thus $p=q$ everywhere. This completes the zero-handling part often lost in a proof that silently assumes every probability is positive. Taking $q$ uniform on $m$ declared symbols gives $D_b(p\Vert q)=\log_b m-H_b(p)$, hence $H_b(p)\le\log_b m$ with equality only for that uniform $p$. This also proves cross-entropy is minimised at the true source among all finite-alphabet predictions.

::: worked title="Support mismatch can be finite in one direction and infinite in reverse"
Let $p=(1,0)$ and $q=(1/2,1/2)$. $D_2(p\Vert q)=\log_2 2=1$ bit because only the first source outcome has weight. $D_2(q\Vert p)=\infty$ because $q$ sometimes produces the second outcome, to which $p$ assigns probability zero. Even when all entries are positive, reversing the direction can change the result. The lab's distributions $(0.5,0.3,0.2)$ and $(0.25,0.5,0.25)$ give divergences of about $0.214525$ and $0.198965$ bits. Both facts disprove symmetry.
:::

KL also does not satisfy all metric axioms. It is nonnegative and vanishes at equal laws, but lacks symmetry and in general the triangle inequality. For example, writing each Bernoulli law by its success rate, the rates $0.1$, $0.5$ and $0.9$ give $D_2(0.1\Vert0.9)\approx2.53594$ bits, while $D_2(0.1\Vert0.5)+D_2(0.5\Vert0.9)\approx1.26797$ bits, so a triangle inequality fails. A square-root or symmetrised alternative requires its own definition and properties; calling an arbitrary symmetrisation a metric without proof is not justified.

The direction matters in fitting. Minimising $D(p\Vert q_\theta)$ over a model family is equivalent to minimising source cross-entropy because $H(p)$ is fixed. Reversing to $D(q_\theta\Vert p)$ changes both the weighting and objective, and may be impossible to evaluate when $p$ is an unknown data distribution. In a restricted family the minimum may be positive; KL nonnegativity does not guarantee that the family contains $p$ or that an optimiser finds its best member. Model fit, numerical optimisation and the loss's mathematical lower bound are separate claims.

Numerically near-equal distributions can produce a tiny negative calculated divergence from rounding even though the theorem says it is nonnegative. Validate probabilities and support first, compute stable logs and sum carefully, and interpret a scale-appropriate rounding discrepancy. Do not silently clamp a large negative value that reveals invalid inputs or a wrong formula. The lab uses finite vectors and exact zero conventions; a floating-point tolerance is disclosed in the normalisation check. All-zero weights cannot be normalised into a probability law.

::: widget name=information
:::

The explorer explicitly normalises nonnegative category weights into $p$ and $q$, then reports entropy, both cross-entropies and both KL directions in the selected log unit. A positive source weight against a zero prediction gives a visible infinity message. Matching $q$ to $p$ makes divergence zero; a zero-weight category in both is harmless. The bars depict probabilities, not codeword lengths, and the displayed ideal lengths remain informational quantities unless a decoding scheme is specified.

Replacing a zero prediction by a small $\varepsilon$ changes the model and its loss. It can be a disclosed smoothing rule followed by renormalisation, but it cannot be presented as the original distribution's exact divergence. Keep mathematical infinity and numerical log-domain stability separate.

::: check
Which inequality proves nonnegativity? What does equality require when zeros occur? Why does reversing KL change a fitting objective?
:::
::: answer
Use $-\ln u\ge1-u$ and account for any mass that $q$ assigns outside the support of $p$. Equality requires the complete laws to agree. Reversal changes which distribution weights the logs and can demand unknown source probabilities at model-generated outcomes.
:::

## Mutual information, dependence and data processing {#s5}

Mutual information is $I(X;Y)=D(p_{XY}\Vert p_Xp_Y)$ for a finite joint law. Any positive joint cell has positive marginals, so its denominator is positive. Expand the log ratio into joint and marginal pieces to obtain $I=H(X)+H(Y)-H(X,Y)=H(X)-H(X\mid Y)=H(Y)-H(Y\mid X)$. Nonnegativity follows from the proved KL inequality; equality holds precisely when the joint law equals the product of its marginals. Mutual information is symmetric even though general KL is directional, because exchanging $X$ and $Y$ merely changes the order of summation.

The entropy identities give $H(X\mid Y)\le H(X)$ on average and $I(X;Y)\le\min(H(X),H(Y))$ because discrete conditional entropies are nonnegative. A deterministic relation $Y=f(X)$ gives $I(X;Y)=H(Y)$. This can be smaller than $H(X)$ because a many-to-one function can discard information. Invertible relabelling preserves information. The quantities describe statistical dependence under a law; they do not identify causal direction. A common source can induce large mutual information without one measured variable causing the other.

::: worked title="An independent noisy channel loses information about its input"
For a fair input bit and independent flips with probability $0.1$, $I_2(X;Y)=1-h_2(0.1)\approx0.531004$ bits. Now replace $Y$ by an independent fair bit $Z$, ignoring $Y$ entirely. Then $X$ and $Z$ are independent and $I(X;Z)=0$. With flip probability zero the copy carries one bit of information. With flip probability $0.5$ it carries none, even though the output is still a fair bit. In other models, noise can even increase output entropy while decreasing information about the input.
:::

Conditional mutual information is the average of nonnegative KL divergences
$$I(X;Y\mid Z)=\sum_{z:p(z)>0}p(z)D\big(p_{XY\mid z}\Vert p_{X\mid z}p_{Y\mid z}\big).$$
Expanding the logarithms gives $I(X;Z\mid Y)=H(X\mid Y)-H(X\mid Y,Z)$. Adding $I(X;Y)=H(X)-H(X\mid Y)$ cancels the middle entropy. Thus $I(X;Y,Z)=I(X;Y)+I(X;Z\mid Y)$. For the Markov chain $X\to Y\to Z$, conditional independence gives $I(X;Z\mid Y)=0$. Expanding in the other order proves the data-processing inequality
$$I(X;Y)=I(X;Y,Z)=I(X;Z)+I(X;Y\mid Z)\ge I(X;Z).$$

The theorem covers a deterministic map $Z=f(Y)$ and any stochastic channel whose conditional law given $X,Y$ depends only on $Y$. A new sensor could help if it supplies information about $X$ beyond what $Y$ contains. That situation violates the stated Markov condition. The theorem also allows an increase in output entropy when the processor adds fresh noise. Distinguish information about $X$ from randomness in $Z$, and specify which input the information concerns.

Mutual information is also different from linear covariance. Zero covariance can coexist with nonlinear dependence as Module 23 showed. For a finite example, let $X$ be uniform on $\{-1,0,1\}$ and set $Y=X^2$. Then $\operatorname{Cov}(X,Y)=0$ by symmetry. Yet $Y$ is a nonconstant deterministic function of $X$, so $I(X;Y)=H(Y)>0$. Estimating information from sparse data involves its own statistical bias and support issues; empirical contingency tables are not automatically accurate population laws. Discretising continuous data changes the observable variables and the measured information.

::: figure #fig-27-3
A finite processing chain has conditional independence between input and final output given the intermediate state. Mutual information cannot increase along that chain, even when fresh noise increases output entropy.
:::

::: check
Why is mutual information zero exactly at independence? Does data processing assert that random output entropy always decreases? Can zero covariance establish zero mutual information?
:::
::: answer
Equality in the KL bound means the joint distribution equals the product of its marginals. Processing constrains information about the original input; added noise can increase output randomness. Nonlinear dependent variables can have zero covariance and positive information.
:::

## Sequence likelihood, perplexity and continuous densities {#s6}

For a sequence $x_1,\ldots,x_T$ with positive model probabilities on the conditioning prefixes, $q(x_{1:T})=\prod_{t=1}^T q(x_t\mid x_{<t})$. Conditional token losses therefore add without any independence assumption. An independent unigram model is a special case. For a normalised distribution on finite variable-length strings, specify the stopping mechanism and ensure termination has probability one. If termination uses an end token, include that factor for an exact string probability. Omitting it generally scores a prefix.

Let $S$ be the set of scored positions, with $N=|S|>0$. Mean nats per scored token and perplexity are
$$L=-\frac1N\sum_{t\in S}\ln q(x_t\mid x_{<t}),\qquad \operatorname{PPL}=e^L=2^{L_{\rm bits}}.$$
Perplexity is the reciprocal of the geometric mean of the probabilities assigned to the scored tokens. A uniform model over $m$ tokens gives perplexity $m$. In general perplexity can be nonintegral. It measures log loss on this scale, without counting model candidates.

::: worked title="Changing the token unit changes perplexity without changing string probability"
Suppose two artificial joint models each allow just one tokenisation of the same string, with full scored probability $1/16$ in both models. Scoring it as two tokens gives a mean loss of $(\ln16)/2=\ln4$ nats per token and perplexity 4. Scoring it as four tokens gives $(\ln16)/4=\ln2$ nats per token and perplexity 2. The lower per-token value is entirely a denominator change here, not better raw-string probability. Comparing model perplexities requires matching tokenisation, scoring convention, data, context and probability semantics.
:::

When aggregating unequal-length sequences, token-level corpus mean loss divides total scored loss by total scored tokens. Averaging sequence means instead weights every sequence equally and answers a different question. Include or exclude padding, prompt tokens, start/end tokens and masked positions according to a specified protocol. A model evaluation cannot quietly use a different token denominator from the advertised one. Sequence dependence also means token losses need not supply independent samples for a standard error; use suitable independent sequence or subject units if claiming statistical uncertainty.

Perplexity measures predictive log loss under the chosen evaluation distribution. It does not by itself measure truthfulness, usefulness, fairness, reasoning success or every compression overhead. Low average loss can coexist with rare serious failures, and changing the test distribution changes the target. Held-out evaluation and selection rules from Module 26 still apply. A value of infinity from an unsupported required token is a model-support problem, while numerical overflow from exponentiating a huge finite loss is a representation problem; reporting log loss remains meaningful in the latter case.

**Optional continuous preview.** For a density $f$, the differential entropy is $h(X)=-\int f(x)\ln f(x)\,dx$ whenever this integral is well defined. The logarithm acts on a density, which can exceed one even though individual points have probability zero. For $X$ uniform on $(0,a)$ with $a>0$, the density is $1/a$ on that interval, giving $h(X)=-\int_0^a(1/a)\ln(1/a)\,dx=\ln a$. At $a=0.25$ the density height is 4 and the differential entropy is negative. Rescaling by $Y=cX$ with $c\ne0$ gives $h(Y)=h(X)+\ln|c|$ whenever both integrals exist. Thus continuous entropy can change with the coordinate scale, even though relabelling a finite set of discrete outcomes preserves its entropy.

Let $X_\Delta$ record the index of the bin containing $X$ in a partition into bins of width $\Delta$. Under suitable regularity conditions and for small $\Delta$, $H(X_\Delta)\approx h(X)-\ln\Delta$ in nats. The second term records the cost of finer resolution. For example, dividing a uniform interval into twice as many equal bins adds $\ln 2$ nats of discrete entropy. This is a qualified approximation, not an identity for arbitrary mixed distributions or infinite-entropy densities. Continuous KL compares two densities with the same reference measure and has additional support/integrability conditions; a coordinate Jacobian cancels in its ratio when both laws transform consistently. Full continuous information theory is follow-on material rather than an assumption hidden in the finite proofs above.

::: figure #fig-27-4
Perplexity uses the declared log base and scored-token denominator. A continuous density's entropy additionally depends on coordinate scale and is allowed to be negative.
:::

::: check
Does sequence factorisation require independence? Which denominator defines corpus token perplexity? Why can differential entropy be negative?
:::
::: answer
Conditional chain probabilities represent dependent sequences. Use total scored-token count for the token-weighted corpus metric. Density height can exceed one and coordinate scaling changes differential entropy; it is not an exact-point probability entropy.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| One bit and one nat are interchangeable numbers. | One bit is $\ln2$ nats. Use the corresponding base when exponentiating. |
| Every zero probability is a harmless zero term. | Positive source weight against zero prediction gives infinite loss. |
| Cross-entropy uses $q$ as its averaging weights. | $H(p,q)$ averages under $p$. |
| KL is a symmetric metric. | Reversing the arguments can change the result. The triangle inequality can also fail. |
| Every selected conditional entropy must decrease. | The inequality concerns the probability-weighted average. |
| Mutual information establishes causal direction. | It describes joint dependence. |
| Random processing always decreases output entropy. | It cannot increase information about the input under the Markov condition. |
| Token perplexities compare across arbitrary tokenisations. | The scored units and probability conventions must agree. |
| Differential entropy is always nonnegative. | Density units and support width change it. |

## Three reproducible labs {#labs}

### Lab 1 · Entropy, the direction of KL divergence and information {#lab1}

{{LAB:lab1}}

Predict which direction of KL divergence is infinite when the supports differ in the example. Prove the entropy and cross-entropy identities. Explain the prefix-code equality and the noisy bit's conditional entropy.

### Lab 2 · A tiny held-out frequency model {#lab2}

{{LAB:lab2}}

Fix the alphabet and smoothing parameter before evaluating on test data. Derive the unigram probabilities and explain why training frequencies need not outperform a uniform model on this held-out sequence.

### Lab 3 · Correcting errors in units, support and scoring {#lab3}

{{LAB:lab3}}

Reject invalid probability lists, repair the bit/nat exponent mismatch and explain identical raw-string probability with different perplexities. The density preview requires Module 17.

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 are required. Optional Exercises 13–14 add 35 minutes beyond the ten-hour schedule; the continuous alternative requires Module 17.

::: exercise #e1 level=1 kind=calculation minutes=6
Compute the entropy of a fair bit and a $\operatorname{Bernoulli}(0.1)$ variable in bits. Convert the latter to nats.
:::
::: solution
A fair bit has entropy one bit. The binary entropy at $0.1$ is $-0.1\log_2(0.1)-0.9\log_2(0.9)\approx0.468996$ bits. Multiplying by $\ln 2$ gives about $0.325083$ nats.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
For $p=(0.5,0.3,0.2)$ and $q=(0.25,0.5,0.25)$, compute $H_2(p,q)$ and $D_2(p\Vert q)$.
:::
::: solution
The cross-entropy is $0.5\cdot2+0.3\cdot1+0.2\cdot2=1.7$ bits. Subtract the source entropy $H_2(p)\approx1.485475$ bits to obtain $D_2(p\Vert q)\approx0.214525$ bits. Using $q$ as the weights would give its own entropy instead.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
Compare both directions of KL divergence for $p=(1,0)$ and $q=(0.5,0.5)$.
:::
::: solution
$D_2(p\Vert q)=1$ bit, while $D_2(q\Vert p)=\infty$ because $q$ gives positive weight to the second outcome while $p$ predicts zero probability for it.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
Convert a mean loss of one bit per token to perplexity. For a string of probability $1/16$, give the two-token and four-token perplexities.
:::
::: solution
One bit gives $2^1=\exp(\ln2)=2$. The string has total loss $-\log_2(1/16)=4$ bits. The two token counts give $2^{4/2}=4$ and $2^{4/4}=2$ even though the string probability is unchanged. Using $\exp(1)$ would treat one bit as one nat.
:::

::: exercise #e5 level=2 kind=proof minutes=14
Prove that KL divergence on a finite alphabet is nonnegative and give the equality condition, including zero probabilities, then derive the maximum-entropy bound.
:::
::: solution
If $q_i=0$ for any $i$ in $S=\{i:p_i>0\}$, the divergence is infinite. Otherwise $-\ln(q_i/p_i)\ge1-q_i/p_i$. Weight by $p_i$ and sum to get $D(p\Vert q)\ge1-\sum_{i\in S}q_i\ge0$. Equality forces $q_i=p_i$ on $S$, leaving no extra mass outside $S$. For uniform $q$, $D_b(p\Vert q)=\log_b m-H_b(p)$ after division by $\ln b>0$. Thus $H_b(p)\le\log_b m$, with equality exactly for uniform $p$.
:::

::: exercise #e6 level=2 kind=proof minutes=14
Derive the entropy chain rule and express mutual information as the KL divergence between the joint law and the product of the marginals.
:::
::: solution
On positive cells, $\log p(x,y)=\log p(y)+\log p(x\mid y)$. Multiply by $-p(x,y)$ and sum to obtain $H(X,Y)=H(Y)+H(X\mid Y)$. Expanding $\log[p(x,y)/(p(x)p(y))]$ and averaging with weights $p(x,y)$ gives $D(p_{XY}\Vert p_Xp_Y)=H(X)+H(Y)-H(X,Y)=I(X;Y)$. KL nonnegativity and its equality condition show that mutual information is nonnegative and vanishes exactly under independence.
:::

::: exercise #e7 level=2 kind=proof minutes=14
Derive empirical categorical cross-entropy from IID likelihood, and prove the finite binary prefix-code expected-length lower bound.
:::
::: solution
Grouping by counts gives $-\sum_i(c_i/n)\ln q_i=H(\hat p,q)$. For binary prefix lengths, Kraft gives $Z=\sum_i2^{-\ell_i}\le1$. Put $r_i=2^{-\ell_i}/Z$. Then $\sum_i p_i\ell_i=H_2(p,r)-\log_2 Z\ge H_2(p)$ by KL nonnegativity and $Z\le1$.
:::

::: exercise #e8 level=2 kind=application minutes=10
For a fair input bit flipped independently with probability $0.1$, calculate both marginals, joint entropy, conditional entropy and mutual information.
:::
::: solution
The joint probabilities in the order $(0,0),(0,1),(1,0),(1,1)$ are $(0.45,0.05,0.05,0.45)$. Both marginals are fair. In bits, $H_2(Y\mid X)=h_2(0.1)\approx0.468996$, $H_2(X,Y)\approx1.468996$ and $I_2(X;Y)=1-h_2(0.1)\approx0.531004$.
:::

::: exercise #e9 level=2 kind=application minutes=10
For training counts $(6,3,1)$ on a fixed three-symbol alphabet, derive the unigram probabilities $q$ using add-one smoothing. Explain how to score the held-out sequence.
:::
::: solution
Adding one to each count gives $q=(7,4,2)/13$. Keep these probabilities fixed when scoring `abcac`. The mean loss is $-[2\ln(7/13)+\ln(4/13)+2\ln(2/13)]/5\approx1.232068$ nats per token. Perplexity is about $3.428310$, worse than the uniform baseline of 3. This result on five tokens cannot establish a population ordering.
:::

::: exercise #e10 level=2 kind=application minutes=10
Let $X$ be uniform on $\{-1,0,1\}$ and set $Y=X^2$. Compute covariance and mutual information. Why do they tell different stories?
:::
::: solution
By symmetry, $\mathbb E[X]=0$ and $\mathbb E[XY]=\mathbb E[X^3]=0$, so $\operatorname{Cov}(X,Y)=0$. The probabilities of $Y=0$ and $Y=1$ are $1/3$ and $2/3$. Since $X$ determines $Y$, $I_2(X;Y)=H_2(Y)\approx0.918296$ bits. Covariance misses this nonlinear dependence.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=10
A report uses $q$ as the weights for $H(p,q)$, replaces required zero predictions by zero loss, and calls KL symmetric. Repair it.
:::
::: solution
Average $-\log q_i$ with source weights $p_i$. If $p_i>0$ and $q_i=0$, the contribution is infinite. Only terms with $p_i=0$ may be skipped on support grounds. Reversing the distributions changes the weights and can turn a finite divergence into an infinite one. Check that labels match and both lists are normalised.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=10
A report gives each sentence's mean token loss equal weight, omits its token convention and compares perplexities from different tokenisers. Repair the claimed token metric.
:::
::: solution
Sum scored losses and divide by total scored tokens for token-weighted corpus loss. State inclusion of prompts, padding, start/end tokens, context and log base. Compare on matching token/probability conventions, or use a justified common raw-data unit; unequal token denominators can alter perplexity without improved string probability.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Prove the data-processing inequality for finite variables in a Markov chain $X\to Y\to Z$ using conditional mutual information and the chain rule.
:::
::: solution
Conditional independence gives $I(X;Z\mid Y)=0$, so $I(X;Y,Z)=I(X;Y)$. Expanding in the other order gives $I(X;Y,Z)=I(X;Z)+I(X;Y\mid Z)$. Conditional mutual information is a weighted average of nonnegative KL divergences. It follows that $I(X;Z)\le I(X;Y)$. A processor with additional information about $X$ can violate the Markov assumption.
:::

::: exercise #e14 level=3 kind=extension minutes=20
CS: show that a selected conditional group can have entropy larger than marginal entropy while the average is smaller. AI alternative: derive uniform differential entropy and its scaling.
:::
::: solution
For the computer science option, let $P(Y=0)=0.9$ and $P(Y=1)=0.1$. Set $X=0$ when $Y=0$ and let $X$ be a fair bit when $Y=1$. Then $P(X=1)=0.05$ and $H_2(X)\approx0.286397$ bits. The fair group's entropy is one bit, but $H_2(X\mid Y)=0.1$ bits. For the AI option, a uniform law on $(0,a)$ has $h(X)=-\int_0^a(1/a)\ln(1/a)\,dx=\ln a$. For $Y=cX$ with $c\ne0$, the density is $f_Y(y)=f_X(y/c)/|c|$. Substitution in the entropy integral gives $h(Y)=h(X)+\ln|c|$. In particular $h(X)<0$ for $0<a<1$.
:::

## Ten-question self-check {#quiz}

```quiz
? Which logarithm gives information in bits?
- [x] Base two
- [ ] Natural log without conversion
- [ ] Every base gives the same numerical value
> Base choice changes units by a positive scale factor.

? What happens when $p_i>0$ but $q_i=0$ in cross-entropy?
- [ ] It is a zero contribution
- [x] It gives infinite expected log loss
- [ ] It establishes a valid short code
> A required outcome is assigned zero probability by the prediction model.

? Which distribution supplies the weights in $H(p,q)$?
- [ ] $q$
- [ ] Neither distribution
- [x] $p$
> Cross-entropy averages the predicted surprisal $-\log q$ under the source law $p$.

? Which result proves $H(p,q)\ge H(p)$ for finite distributions?
- [x] KL nonnegativity with support conventions
- [ ] Symmetry of KL
- [ ] Ignoring all zero predictions
> $H(p,q)=H(p)+D(p\Vert q)$, including infinite mismatch cases.

? Is KL a symmetric metric?
- [ ] Yes always
- [x] No, it can violate both symmetry and the triangle inequality
- [ ] Only changing log base makes it symmetric
> Positive rescaling does not repair missing metric properties.

? When is the mutual information between two finite discrete variables zero?
- [ ] Whenever covariance is zero
- [ ] Whenever marginals look similar
- [x] Exactly when the joint law equals the product of its marginals
> KL divergence vanishes exactly when the joint law equals the product of its marginals.

? What does the stated data-processing inequality constrain?
- [x] Information about the original input under a Markov processing chain
- [ ] All output entropies under arbitrary fresh randomness
- [ ] A causal effect automatically
> Added noise can increase output randomness while losing input information.

? A model has mean loss $L$ nats per token. What is its perplexity?
- [ ] $2^L$
- [x] $e^L$
- [ ] $L$ divided by the vocabulary size
> Exponent base must match the log-loss unit.

? Can differential entropy be negative?
- [ ] No, because density cannot exceed one
- [ ] Only if the probabilities are invalid
- [x] Yes, a density can exceed one on an interval
> A uniform density on an interval of width $a$ has differential entropy $\ln a$, which is negative for $0<a<1$.
```

<div class="free-response" data-free-response data-key="math-series:m27:q10">
<label for="q10-response">10. Derive categorical cross-entropy from likelihood and prove its KL excess is nonnegative, including support zeros. Explain the noisy-bit mutual information, conditional sequence factorisation and why a perplexity report needs a log base, token denominator and matched evaluation protocol.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State source and prediction laws, weights, support, proof and scoring units."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I separated entropy, prediction loss, directional mismatch, dependence and token units.</label>
</div>

::: answer
For IID categorical observations, $-\sum_i(c_i/n)\ln q_i=H(\hat p,q)$. Subtract $H(p)$ from $H(p,q)$ to get $D(p\Vert q)$. Weight $-\ln(q_i/p_i)\ge1-q_i/p_i$ by $p_i$ on its positive support and sum to obtain a nonnegative lower bound. Missing required support gives infinity. With fair input and independent flips at rate $0.1$, $H_2(Y)=1$ and $H_2(Y\mid X)=h_2(0.1)$, so the information is about $0.531$ bits. Since $q(x_{1:T})=\prod_t q(x_t\mid x_{<t})$, conditional log losses add without independence. Perplexity exponentiates the mean loss in the matching base. Match tokenisation, scored positions, context and weighting before comparison.
:::

## Guided reading {#reading}

Use Stanford's [information-measures notes](https://web.stanford.edu/class/ee376a/files/2017-18/lecture_3.pdf), [variable-length coding notes](https://web.stanford.edu/class/ee376a/files/2017-18/lecture_5.pdf) and [continuous-information lecture](https://web.stanford.edu/class/ee376a/files/2017-18/lecture_8.pdf). The finite proofs and original examples above state zero-support assumptions explicitly; continuous theory is an optional follow-on.

| When | Selection and question |
|---|---|
| Session 1 · 15 minutes | Information measures: which law weights each logarithm, and where does conditional factorisation enter? |
| Session 4 · 15 minutes | Coding and optional density preview: which decoding, support and unit assumptions support each bound? |

## Review and next steps {#summary}

Compute the finite measures, prove KL nonnegativity and the chain identities, derive likelihood loss and a prefix-code lower bound, and give a qualified perplexity report. Explain dependence without confusing information and causation.

**Exit task:** calculate the three-symbol mismatch, identify which direction of KL divergence is infinite in the support example, and repair a bit/nat or token-denominator comparison. Trace a dependent sequence's probability into additive conditional losses.

**Ready to move on:** you can connect probabilistic models to log-loss objectives. Stochastic optimisation next studies how sampled gradients fit such objectives and how regularisation changes training. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| Surprisal / bit / nat | Negative log probability / base-two units / natural-log units | 自信息、比特、纳特 |
| $H(p)$ / $H(p,q)$ | Source entropy / expected predicted surprisal | 熵、交叉熵 |
| $D(p\Vert q)$ / support | Directional relative entropy / positive-mass outcomes | KL 散度、支撑 |
| $I(X;Y)$ | Mutual information between $X$ and $Y$ | 互信息 |
| Prefix code / Kraft | Decodable leaf code / length constraint | 前缀码、Kraft 不等式 |
| Perplexity / scored token | Exponentiated mean loss / declared averaging unit | 困惑度、计分词元 |
| $h(X)$ / density | Differential entropy / continuous reference density | 微分熵、密度 |
