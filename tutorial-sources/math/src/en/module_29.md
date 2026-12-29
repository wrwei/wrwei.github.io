## Real arithmetic and a finite representation {#s1}

An equation specifies an operation over an ideal number system. A numerical program stores a finite approximation, performs a sequence of rounded operations, and returns an approximation to that equation's result. Distinguish input representation, algorithmic arithmetic, and the approximation inherent in the model. Increasing precision can reduce rounding while leaving an incorrect derivative, an ill-conditioned inverse problem, or a biased statistical estimate unchanged. Before debugging decimals, identify the mathematical quantity, its scale, and the error that matters to its use.

A normal binary floating-point number has a sign, a significand of $p$ binary digits, and an exponent from a finite range. Within a positive normal binade $[2^e,2^{e+1})$, consecutive values are spaced by $2^{e-p+1}$. The same absolute increment can change a small number and disappear when added to a large one. The exponent controls range while the significand controls local relative precision.

IEEE binary16, binary32 and binary64 have $p=11,24,53$ respectively, including the implicit leading digit for normal numbers. Their spacing immediately above one, called `eps` by NumPy, is $2^{1-p}$. Under rounding to nearest with ties to even, the unit roundoff is $u=2^{-p}$. Spacing depends on magnitude. Just below a positive normal power of two it is half the spacing above, except at the smallest normal value. Inspect the actual dtype after conversions and reductions.

Let $e_{\min}$ be the minimum normal exponent. With gradual underflow, the subnormal values have **constant** spacing $2^{e_{\min}-p+1}$ down to zero, so relative precision deteriorates. For a correctly rounded basic operation on stored inputs $a,b$ under rounding to nearest, with a nonzero exact result in the normal range, we can use the relative error model below. Its bound applies to one operation. It excludes earlier input errors and accumulated rounding. At a zero target, use absolute error.

$$\operatorname{fl}(a\mathbin{\circ}b)=(a\mathbin{\circ}b)(1+\delta),\qquad |\delta|\le u.$$

::: worked title="Spacing at the smallest normal value"
Imagine a binary system with $p=3$ and $e_{\min}=-2$. Its smallest normal positive value is $1.00_2\times2^{-2}=1/4$ and the next one is $1.01_2\times2^{-2}=5/16$. Both the gap above $1/4$ and the gap below it are $1/16$. Continue towards zero. The positive subnormal values are $3/16,2/16,1/16$. They use a leading zero in place of the leading one.

What happens if a calculation produces exactly $3/32$ before rounding? It is halfway between $1/16$ and $2/16$. Rounding to nearest with ties to even selects $2/16$. The absolute error is only $1/32$, yet the relative error is $(1/32)/(3/32)=1/3$. This exceeds $u=1/8$ because the exact result is below the normal range. The example shows precisely where a relative error proof using the model above would break down. An absolute bound of half a spacing still holds here.
:::

If rounding with unrestricted exponents would take a result beyond the largest finite magnitude, the operation overflows and may produce infinity. Subtracting two positive infinities or dividing one by another produces NaN. Underflow may produce a subnormal value or zero. Some sufficiently tiny probabilities are thus stored as zero even when the model assigns positive mass. NaN is not an ordinary missing number that can safely participate in comparisons: many comparisons with it return false. Check finiteness at defined boundaries, and decide whether an infinite mathematical result is legitimate, as for unsupported predictions in Module 27, or an implementation failure.

::: worked title="Why 0.1 + 0.2 is visibly different"
Neither decimal 0.1 nor 0.2 has a terminating binary expansion. Binary64 rounds each input, then rounds their sum. In the tested Python environment the printed sum is 0.30000000000000004, differing from the stored float 0.3 by about $5.55\times10^{-17}$. The mathematical decimal identity remains valid. Decimal arithmetic or exact rational arithmetic changes the representation contract; rounding the display merely changes presentation.
:::

Converting an already rounded binary32 array to binary64 preserves its rounded values; it does not restore the lost original bits. Conversely, computing a sensitive reduction in binary64 before storing its final output in binary32 may preserve information that a binary32 reduction discards. State input, accumulation, and output precision separately. Mixed precision is a design choice requiring an error argument for each sensitive stage, rather than a promise that a large dtype name anywhere makes the whole pipeline accurate.

::: check
In binary64 with ties to even, what happens on adding one to $2^{53}$? Can a later conversion to higher precision recover the increment?
:::
::: answer
The spacing above $2^{53}$ is two. The exact sum is a midpoint, and $2^{53}$ has an even last significand bit, so rounding returns $2^{53}$. Converting this result cannot reconstruct the discarded increment.
:::

::: figure #fig-29-1
Spacing increases across binades; range and significant-digit precision are different limits.
:::

## Error, cancellation, summation, and comparisons {#s2}

Given an ideal reference $q$ and approximation $\hat q$, absolute error is $|\hat q-q|$. Relative error divides this by $|q|$ when $q$ is nonzero. An absolute error of $10^{-8}$ is tiny relative to a million and large relative to $10^{-12}$. At a zero target, relative error is undefined; use an absolute scale derived from the application. For vectors choose a norm and report it. A componentwise error can reveal a badly computed small component hidden inside a small overall relative norm error.

Subtraction is not automatically inaccurate. The difference between two nearby stored floating-point values can even be exactly representable. The dangerous issue is that previously introduced errors in their operands can become large relative to a small desired difference. If $a$ and $b$ each carry perturbations, their difference carries the difference of those perturbations. When $|a-b|$ is tiny compared with $|a|+|b|$, many accurate digits in the inputs may be needed to determine accurate digits of the result. The leading digits cancel. When the remaining digits are dominated by the input errors, the loss of relative accuracy is called catastrophic cancellation.

For small positive $x$, evaluating $\sqrt{1+x}-1$ can give zero if $1+x$ rounds to one. Multiply by the conjugate to get $x/(\sqrt{1+x}+1)$. This still forms $1+x$ in the denominator, but even if that sum rounds to one the denominator is close to its true value of about two. The numerator retains the original stored $x$. The two expressions agree over the reals and can have very different relative errors on a computer.

For $S=\sum_{i=1}^n x_i\ne0$, the ratio $\sum_i|x_i|/|S|$ measures sensitivity to small componentwise relative perturbations. Consider sequential summation starting at $x_1$, with $n\ge1$. If the rounding model holds for every addition and $(n-1)u<1$, then $|\hat S-S|\le\gamma_{n-1}\sum_i|x_i|$, where $\gamma_k=ku/(1-ku)$. Each input accumulates at most $n-1$ rounding factors, whose product differs from one by at most $\gamma_{n-1}$. Divide the bound by $|S|$ to see why cancellation can produce large relative errors.

Balanced pairwise reduction brings the maximum addition depth from $n-1$ to $\lceil\log_2 n\rceil$, giving an improved bound under corresponding assumptions. Compensated schemes retain low-order parts otherwise discarded by additions. Python's `math.fsum` is useful for a high-quality sum of binary floating inputs; it does not infer their original decimal intention. Different reduction orders, including threaded library implementations, can change final low-order bits. Rearranging terms by magnitude is not a universal cure for cancellation, and a different reduction does not repair a badly conditioned data problem.

::: worked title="One unit lost and recovered"
For the exactly representable stored inputs $10^{16},1,-10^{16}$, left-to-right binary64 addition returns zero: adding one at the large scale loses it. A high-quality sum returns one. Use `Decimal.from_float` with sufficient precision as a reference for these stored binary values. A `Decimal` constructed from the text `"0.1"` would instead reference a decimal input contract, so the two experiments answer different questions.
:::

Numerical comparisons need an explicit reference and scale. A common rule is $|a-b|\le\mathrm{atol}+\mathrm{rtol}\,|b|$, with $b$ as the reference. NumPy's `allclose` uses this asymmetric test. Near zero, `atol` controls acceptance. For quantities with different units, choose tolerances per quantity rather than one dimensionless magic constant. A small `rtol` with a large `atol` may accept a completely wrong tiny probability. Equality of integer counts, task IDs, shapes, and exact Boolean contracts should remain exact when their mathematical contract is exact.

Bounds and branch decisions require particular care. An eigenvalue slightly below zero may reflect rounding of a PSD matrix or a genuinely indefinite input. Compare its magnitude with a scale-aware numerical tolerance, report that tolerance, and retain a clear distinction between a mathematical proof and a numerical check. An input outside a model's domain is not made valid by silently clipping it. Likewise, clipping probabilities before taking logs changes an infinite or very large loss into a different quantity; it should not be passed off as a stable evaluation of the original objective.

::: check
Why can subtraction be exact in the machine yet the answer be inaccurate relative to the original real inputs?
:::
::: answer
The stored operands already contain representation or upstream errors. Exact subtraction of those stored values preserves their error difference, which can dominate a very small true difference.
:::

## Conditioning, forward error and backward error {#s3}

Conditioning belongs to a mathematical problem with a declared input/output metric. For a differentiable scalar map $f$ at $x\ne0$ with $f(x)\ne0$, the local relative condition number is $|xf'(x)/f(x)|$. It estimates to first order how much relative input changes are amplified. For $f(x)=x^2$ away from zero it equals two. For $f(x)=x-1$ with $x$ near one it becomes $|x/(x-1)|$ and can be enormous. At zeros or nondifferentiable points, another absolute or local definition is needed.

The declared metric matters in practice. A parameter vector mixing metres, seconds and dimensionless coefficients does not have an intrinsically meaningful unweighted Euclidean error. Changing units can change a matrix condition estimate without changing the physical experiment. Choose nondimensional coordinates or an application-motivated weighting before interpreting the number. If predictions are the scientific target, inspect their sensitivity separately from coefficient sensitivity: nearly collinear predictors can allow unstable coefficient trade-offs while their combined fitted predictions remain similar on the observed design. New inputs outside that design can expose the unstable direction again. This is a reason to report the target quantity, rather than one condition number as a verdict on the whole model.

Algorithmic stability concerns how a particular computation responds to arithmetic errors. Forward error compares its output to the exact answer for the intended stored input. Backward error asks whether its output exactly solves a nearby problem and how nearby that input is. A backward-stable algorithm can deliver large forward error for an ill-conditioned problem: it faithfully solves a slightly changed input whose mathematical solution is very different. Accurate arithmetic and insensitive mathematics are separate properties, and reporting one does not establish the other.

For $Ax=b$ with $A$ square and nonsingular, the two-norm condition number is $\kappa_2(A)=\|A\|_2\|A^{-1}\|_2=\sigma_{\max}/\sigma_{\min}$. Multiplying $A,b$ by the same nonzero scalar leaves it unchanged. Unequal row or column scalings can alter the metric and the conditioning, so specify how to recover the original solution. For a singular square matrix take $\kappa_2(A)=\infty$. Numerical rank uses a declared threshold and depends on precision.

Assume $b\ne0$ and write $\|\cdot\|$ for the two-norm. Hold $A$ fixed and perturb $b$ by $\delta b$. Then $\delta x=A^{-1}\delta b$, so $\|\delta x\|\le\|A^{-1}\|\|\delta b\|$. Since $\|b\|\le\|A\|\|x\|$, the relative solution error is at most $\kappa_2(A)\|\delta b\|/\|b\|$. The absolute change for fixed $\|\delta b\|$ is largest along a left singular vector for $\sigma_{\min}$. A high condition number signals possible sensitivity. Actual errors also depend on direction.

If $A$ changes as well, write $(A+\Delta A)(x+\delta x)=b+\delta b$. Rearranging gives $\delta x=A^{-1}(\delta b-\Delta A\,x-\Delta A\,\delta x)$. Put $\epsilon_A=\|\Delta A\|/\|A\|$, $\epsilon_b=\|\delta b\|/\|b\|$ and $\kappa=\kappa_2(A)$. Take norms and move the last term left. If $\kappa\epsilon_A<1$, this gives $\|\delta x\|/\|x\|\le\kappa(\epsilon_A+\epsilon_b)/(1-\kappa\epsilon_A)$. Near singularity even tiny changes can violate the condition on the denominator.

Compute the residual $r=b-A\hat x$ without knowing the true $x$. As $A\hat x=b-r$, the relative backward error when only the right-hand side varies is $\|r\|/\|b\|$. Substituting $\delta b=-r$ gives the forward bound below. A small relative residual needs a condition estimate before it implies a small solution error. Evaluate the residual with sufficient precision, since reusing the same low precision as the solve can hide discrepancies.

$$\frac{\|\hat x-x\|_2}{\|x\|_2}\le\kappa_2(A)\frac{\|b-A\hat x\|_2}{\|b\|_2},\qquad \kappa_2(A)=\frac{\sigma_{\max}}{\sigma_{\min}}.$$

::: worked title="A tiny residual with a large error"
Let $A$ have rows $(1,1)$ and $(1,1+\varepsilon)$, with $\varepsilon=10^{-8}$. The true solution $x=(1,1)$ gives $b=(2,2+\varepsilon)$. The candidate $(0,2)$ has relative error one in the Euclidean norm, but its residual norm is only $\varepsilon$, about $3.54\times10^{-9}$ relative to $\|b\|_2$. Since $\det A=\varepsilon$ and the largest singular value is close to $2$, the smaller is close to $\varepsilon/2$. Thus $\kappa_2(A)\approx4/\varepsilon$. Changing just the second component of $b$ by $\varepsilon$ can change the solution by an amount of order one.
:::

::: figure #fig-29-2
Small residuals certify a nearby right-hand side; conditioning controls how far its solution can move.
:::

::: widget name=numerical
Vary the small diagonal mode, right-hand-side perturbation, and arithmetic precision. The explorer solves a diagonal example and separates residual, forward sensitivity, and rounded input loss. Its condition number is exact for the displayed ideal diagonal matrix; decimal input storage is still approximate.
:::

::: check
Does a backward-stable solve of a nearly singular matrix guarantee accurate coefficients?
:::
::: answer
No. It solves a nearby input accurately, but a high condition number can amplify that small backward error. Examine singular values, perturbation scale, residuals and the intended interpretation of coefficients.
:::

## Solvers, decompositions, and iterative methods {#s4}

For a square nonsingular system, solve using a suitable factorisation rather than explicitly forming an inverse and multiplying it by $b$. The inverse requires extra work and storage and adds another stage of rounding. A dense general solve typically uses pivoted elimination; a symmetric positive-definite system admits Cholesky. Structure must be established, not inferred from a variable name. A reported factorisation failure can mean an invalid mathematical assumption, a near-singular rounded input, or a threshold decision that should be examined.

Least squares minimises $\|Xw-y\|_2^2$ with $X\in\mathbb R^{n\times d}$. Its normal equations are $X^\top Xw=X^\top y$. Assume full column rank, with thin SVD $X=U\Sigma V^\top$. The eigenvalues of $X^\top X$ are $\sigma_i^2$, so $\kappa_2(X^\top X)=\kappa_2(X)^2$ in exact arithmetic. Forming the Gram matrix can lose a small mode before the solve begins. Its computed condition number need not equal the exact square once rounding has changed the matrix.

With a reduced QR decomposition $X=QR$ and orthonormal columns of $Q$, split $y$ into its projection $QQ^\top y$ and its orthogonal remainder. Pythagoras shows that minimising the residual is equivalent to minimising $\|Rw-Q^\top y\|_2^2$. For nonsingular $R$, solve $Rw=Q^\top y$ by triangular substitution. This avoids explicitly squaring the singular values through a Gram matrix. Backward stability is a property of suitable implementations and assumptions, rather than of every hand-written routine that merely calls itself QR.

SVD reveals rank and directions of sensitivity directly. For this full-column-rank thin SVD the least-squares coefficients are $V\Sigma^{-1}U^\top y$. Small $\sigma_i$ multiply projected noise by large reciprocals. At deficient rank, the Moore–Penrose pseudoinverse gives the least-squares solution of minimum Euclidean norm. Truncating a small singular value changes the target solution, which may be desirable as regularisation but must be stated. In the lab we call NumPy's `lstsq` with `rcond=None` and inspect the returned rank and singular values. The residual array can be empty, so compute the residual directly for a consistent diagnostic.

For large systems, iterative methods can avoid a dense factorisation. Gradient iteration for a quadratic with symmetric positive-definite (SPD) Hessian $H$ has error update $e_{t+1}=(I-\eta H)e_t$. Each eigenmode multiplies by $1-\eta h_i$; a fixed rate contracts all modes exactly when $0<\eta<2/h_{\max}$. If $h_{\min}$ is very small, the safe rate can still produce slow progress in that mode. The conjugate gradient method exploits SPD structure and in exact arithmetic terminates within the dimension; finite arithmetic, stopping tolerances, and preconditioning qualify that statement.

::: worked title="Curvature and an unstable iteration"
For $H=\operatorname{diag}(1,100)$, the step size $0.01$ gives factors $0.99$ and zero. The stiff mode disappears after one step while the other decays slowly. A step size of $0.03$ gives factors $0.97$ and $-2$, so the second component doubles in magnitude with alternating sign. After twenty steps from $(1,1)$, that component is $2^{20}$. A tiny residual in another coordinate does not justify stopping this divergent run.
:::

Preconditioning transforms a system so iterative progress is better balanced, while preserving how the original solution is recovered. For SPD problems, invertible congruence transformations maintain the structure needed by the solver. Feature standardisation in learning similarly changes coordinates and can reduce curvature imbalance, but penalties expressed in the new coordinates represent a different geometry unless transformed consistently. Measure condition and convergence in the declared coordinates. Do not confuse a changed estimator, such as ridge, with a purely algebraic solver repair.

Costs also depend on structure. For $n\ge d$, dense QR typically costs $O(nd^2)$ operations, with $O(nd)$ storage for the design matrix. A triangular solve costs $O(d^2)$ operations. A dense factorisation of a square matrix of order $d$ costs $O(d^3)$ operations, while reusing its factors for another right-hand side is cheaper. Sparse matrix-vector products can cost proportional to stored nonzeros, but sparse factorisation can introduce fill. Report the operation model and memory shape before comparing a theoretical count with wall time. Hardware and library choices affect constants and parallelism.

::: check
Why can QR preserve an informative small least-squares mode that normal equations lose?
:::
::: answer
The Gram matrix has eigenvalues equal to the squared singular values of $X$. Relative to the largest eigenvalue, the smallest may now be small enough to disappear in rounding. A stable QR factorisation works directly on $X$ and avoids this extra loss. Sensitivity to errors in the original data remains.
:::

## Stable probability objectives and derivative checks {#s5}

The sigmoid $\sigma(z)=1/(1+e^{-z})$ can overflow internally for a large negative $z$. Evaluate its nonnegative branch directly, and for negative $z$ use $e^z/(1+e^z)$. Both branches have exponent arguments at most zero. Finite arithmetic can still round extremely small values to zero and probabilities close to one to one. Returning a plausible endpoint does not mean its logarithm remains a faithful loss calculation. Compute log probabilities from logits when that is the quantity required by the objective.

For a nonempty vector of finite logits set $m=\max_j z_j$ and $S=\sum_k e^{z_k-m}$. The common factor $e^m$ cancels, giving $p_j=e^{z_j-m}/S$. Each exponential is at most one and at least one equals one. The log-sum-exp is $m+\log S$. For class $c$, compute $-\log p_c=\log S-(z_c-m)$ to avoid adding back a large common offset and then subtracting it. Nonfinite logits require a separate input policy.

For a binary outcome $y\in\{0,1\}$ and finite logit $z$, the negative log-likelihood is $\ell(z,y)=\log(1+e^z)-yz$. In the equivalent form below use `log1p` to evaluate $\log(1+t)$ accurately when $t=e^{-|z|}$ is tiny. Differentiating the original loss gives $\partial\ell/\partial z=\sigma(z)-y$. For the unpenalised mean loss $F$ with $X\in\mathbb R^{n\times d}$ and $w\in\mathbb R^d$, apply the chain rule. Add the gradient of any differentiable penalty separately.

$$\ell(z,y)=\max(z,0)-yz+\log(1+e^{-|z|}),\qquad \nabla_w F=\frac{X^\top(\sigma(Xw)-y)}{n}.$$

::: worked title="Large logits without overflow"
For logits $(1000,1001,1002)$, subtract $m=1002$ to obtain $(-2,-1,0)$. The probabilities are approximately $0.09003057$, $0.24472847$ and $0.66524096$. The negative log-likelihood for class zero is $\log(1+e^{-1}+e^{-2})+2\approx2.407605964$. Raw exponentials overflow in binary64. The shift avoids this overflow and preserves the probabilities of the original model.
:::

Gradient checking compares an analytic derivative with an independent numerical approximation of the same smooth scalar objective. A central difference in coordinate $j$ is $[F(w+he_j)-F(w-he_j)]/(2h)$. Taylor expansion with a bounded third derivative gives a truncation error of order $h^2$. Rounding in the two function evaluations is divided by $2h$ and typically contributes an error of order $u/h$ times a relevant function scale. Making $h$ extremely small can therefore make the check worse. Balancing the two estimates suggests $h$ of order $u^{1/3}$ in suitably scaled coordinates, not a universal fixed value.

Use a sweep of step sizes $h$, both absolute and scale-aware relative errors, and several coordinates or random directions. A directional check compares $g^\top v$ with a central difference along $v$ and can be cheap for high-dimensional models. Scale $v$ and $h$ explicitly. Verify input shapes, objective reduction, regularisation, and intercept treatment before blaming rounding. A missing factor $n$ produces a systematic discrepancy across a sensible range of $h$; increasing precision will not fix it. Two implementations sharing the same wrong formula can agree, so independence of the check matters.

Coordinate steps also carry units. Adding the same $h$ to a coefficient near a million and another near a billionth probes very different relative changes, and one perturbation may not alter its stored value at all. A practical check can start with $h_j=h_{\mathrm{base}}\max(1,|w_j|)$ in declared nondimensional coordinates, then sweep $h_{\mathrm{base}}$ and inspect each result. The maximum is a heuristic scale choice, not a theorem ensuring accuracy for every objective. Report the actual perturbations and a useful error plateau. A single pass/fail threshold hides whether a disagreement tracks truncation, rounding, or a persistent algebraic mistake.

At a kink, such as absolute value at zero, the symmetric finite difference can be zero while no ordinary derivative exists. At piecewise branches, check away from boundaries unless a subgradient contract is specifically intended. Freeze stochastic sampling, dropout masks, and data order during a smooth derivative test; otherwise different function evaluations represent different random objectives. A check on a small controlled example establishes local implementation evidence, rather than a proof of every branch, every input, or optimiser convergence.

::: figure #fig-29-3
Stable loss evaluation retains the logits' model; a derivative check balances truncation and rounding errors.
:::

::: check
If a finite-difference check at $h=10^{-16}$ returns zero, has a nonzero analytic derivative necessarily failed?
:::
::: answer
No. The perturbed input or function values may round to the same stored values. Sweep $h$ on a smooth, scaled example and inspect the objective and mean factor before drawing a conclusion.
:::

## Precision, budgets, and a reproducible numerical report {#s6}

A numerical report should identify the equation, stored inputs, dtype at each sensitive stage, solver or update rule, and diagnostic tolerances. Include conditioning or singular values when interpreting coefficients and distinguish exact identities from measured floating outputs. A rounded display with six digits is insufficient evidence for a claimed twelve-digit error bound. Retain a machine-readable result or reproducible script, and label values that are specific to the tested platform. The mathematical explanation should account for a failure before the repaired result is presented.

Lower precision can reduce memory and increase throughput, but its value depends on an operation's arithmetic intensity, bandwidth, supported hardware instructions, and accumulation precision. A contiguous $n\times d$ array with $s$ bytes per element uses $nds$ bytes before accounting for intermediates and factorisation workspaces. A conversion can temporarily keep two arrays alive. Computing a dense $d\times d$ Gram matrix may be a memory bottleneck even when storing the original data is feasible. Numerical quality and runtime should be compared under the same problem, stopping criteria, and budget.

Approximation error has several sources with different remedies. Discretisation or finite iteration error can decrease with refinement or more steps; rounding may increase as that extra work accumulates. Monte Carlo error decreases according to the sampling law from Module 24, whereas deterministic floating error depends on arithmetic and conditioning. Statistical estimation uncertainty comes from the observed data. Reporting all of these as a single "precision" number hides their meanings. State which error estimate is measured, bounded, or merely diagnosed, and which assumptions justify it.

Seeds identify a pseudorandom experiment only together with the generator, draw order, packages, and input generation. A fixed seed does not control every threaded numerical reduction or make samples independent. Different library builds can choose different algorithms and produce small final-bit changes; different generator interfaces can produce different datasets from the same integer seed. Use tolerance-based regression checks for floating quantities, exact checks for contracts, and structural mathematical checks such as probability sums, rank assumptions, and residuals. Record why each tolerance is reasonable.

::: worked title="An auditable solver comparison"
For the fixed nearly dependent design in Lab B, compare the coefficient errors of QR and `lstsq` against a known generating vector, then compute each residual and singular values. The normal-equations coefficient error is larger in the tested environment even though its residual is small. On real data the true coefficient vector is unavailable: report sensitivity and diagnostics instead of pretending a residual measures unknown forward error. An algebraic repair improves arithmetic without promising a scientifically identifiable coefficient.
:::

Record package and Python versions, shapes, split rules, random generator, solver thresholds, and whether measured time includes data generation or factorisation. Separate compilation or warm-up from repeated timing when relevant, and report a distribution of measured times rather than an unsupported speed claim from a single run. For teaching labs, deterministic small CPU examples make the derivation inspectable. They are not benchmark evidence for all devices, all precisions, or the fastest deployment design.

::: figure #fig-29-4
A reliable experiment connects the model, precision, conditioning, algorithm, and declared error evidence.
:::

::: check
Which repairs address a nearly singular design, an overflowing softmax, and an omitted mean-gradient factor?
:::
::: answer
Diagnose design sensitivity with singular values and consider stated regularisation or better data; use shifted logits for softmax; restore division by $n$ for the intended mean objective. More bits alone do not replace these distinct repairs.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| A float is the exact real input. | State representation and input uncertainty. |
| Every subtraction loses digits. | Analyse operand errors relative to the intended difference. |
| A tiny residual proves accurate coefficients. | Include conditioning and the available reference. |
| Normal equations preserve the condition number of $X$. | They square its two-norm condition for full column rank in exact arithmetic. |
| A smaller finite-difference step $h$ is always better. | Balance truncation, rounding and input scale. |
| Clipping is merely a stable logarithm. | It changes the probabilities and objective. |
| A seed guarantees identical results everywhere. | Record the generator, versions, arithmetic and tolerances. |

## Labs on prediction and numerical error {#labs}

### Lab A · Rounding, reduction, and rationalisation {#lab1}

Predict what happens when the gap between adjacent numbers first reaches 2 in each format. Then try the terms $10^{16},1,-10^{16}$ in binary64. At $10^{16}$ the gap is 2. The first addition lands midway between two representable numbers, and ties-to-even rounds it back to $10^{16}$. Subtracting $10^{16}$ now gives zero.

Use an explicit loop to force left-to-right addition. Python's built-in `sum` can use a more accurate algorithm, so it may give 1 instead. Compare the loop with `math.fsum` and a Decimal reference for the stored inputs. Finally, explain why rationalising the square-root difference changes the calculation even at the same display precision.

{{LAB:lab1}}

### Lab B · Sensitivity, residuals, and solvers {#lab2}

Calculate the small right-hand-side perturbation and its amplified solution change. Compare QR, `lstsq` and normal equations on exactly generated least-squares data. Numerical coefficient errors can vary by library; the full-rank conditioning identity and small-residual counterexample are the mathematical lessons.

{{LAB:lab2}}

### Lab C · Stable loss and a derivative sweep {#lab3}

Repair raw exponential overflow and compare three central-difference steps on the identical mean objective. The smallest step fails through rounding. Diagnose the missing mean factor separately and explain the nondifferentiable absolute-value example.

{{LAB:lab3}}

## Exercises with complete solutions {#exercises}

::: exercise #e1 level=1 kind=calculation minutes=7
For $p=24$, compute spacing above one and above $2^{24}$. Explain one lost addition.
:::
::: solution
Spacing above one is $2^{-23}$. Above $2^{24}$ it is two, so $2^{24}+1$ is a midpoint tie. Rounding to nearest with ties to even returns $2^{24}$. The unit roundoff is $2^{-24}$.
:::
::: exercise #e2 level=1 kind=calculation minutes=7
An approximation to $10^{-12}$ is $2\times10^{-12}$. Compute absolute and relative errors; what happens at a zero reference?
:::
::: solution
Absolute error is $10^{-12}$, relative error is one. At zero the relative denominator vanishes; choose a meaningful absolute tolerance, not a silently substituted relative number.
:::
::: exercise #e3 level=1 kind=calculation minutes=7
Rationalise $\sqrt{1+x}-1$ and evaluate its leading behaviour as $x\to0$.
:::
::: solution
Multiplying by $(\sqrt{1+x}+1)/(\sqrt{1+x}+1)$ gives $x/(\sqrt{1+x}+1)$ for $x\ge-1$. The denominator tends to two, so the expression is asymptotic to $x/2$. A rounding error in $1+x$ now enters the denominator without wiping out the numerator.
:::
::: exercise #e4 level=1 kind=calculation minutes=7
Compute the shifted softmax and the loss for class zero for logits $(1000,1001,1002)$.
:::
::: solution
Subtract $1002$. With $S=e^{-2}+e^{-1}+1$, the probabilities are $e^{-2}/S$, $e^{-1}/S$ and $1/S$, approximately $0.090031$, $0.244728$ and $0.665241$. The loss is $\log S+2\approx2.407606$.
:::
::: exercise #e5 level=2 kind=proof minutes=15
Prove the relative perturbation bound for a nonsingular linear system $Ax=b$ with $A$ fixed and $b\ne0$.
:::
::: solution
Subtract $Ax=b$ from $A(x+\delta x)=b+\delta b$ to get $\delta x=A^{-1}\delta b$. Thus $\|\delta x\|\le\|A^{-1}\|\|\delta b\|$. For $b\ne0$, use $\|b\|\le\|A\|\|x\|$ to get $\|\delta x\|/\|x\|\le\|A^{-1}\|\|A\|\|\delta b\|/\|b\|$. The bound depends on the choice of vector norm and its induced matrix norm.
:::
::: exercise #e6 level=2 kind=proof minutes=15
Prove $\kappa_2(X^\top X)=\kappa_2(X)^2$ for full-column-rank $X$ and derive the QR least-squares equation.
:::
::: solution
The thin SVD gives $X^\top X=V\Sigma^2V^\top$. Its condition number is the ratio of the extreme eigenvalues, $(\sigma_{\max}/\sigma_{\min})^2$. For reduced $X=QR$, decompose $y=QQ^\top y+(I-QQ^\top)y$. Orthogonality gives $\|Xw-y\|_2^2=\|Rw-Q^\top y\|_2^2+\|(I-QQ^\top)y\|_2^2$. Nonsingular $R$ makes the first term zero at the solution of $Rw=Q^\top y$.
:::
::: exercise #e7 level=2 kind=proof minutes=15
Derive central-difference truncation error and explain why rounding prevents $h\to0$ from being a general repair.
:::
::: solution
Expand $F(w\pm he_j)$ about $w$ through second order with a third-order remainder. Subtract the expansions and divide by $2h$. The quadratic terms cancel, so a bounded third derivative gives a truncation error of order $h^2$. Rounding errors of size $u$ times a typical function value are amplified by a factor of order $1/h$. At sufficiently small $h$ the stored inputs may even be unchanged. Test several step sizes to see where these errors balance.
:::
::: exercise #e8 level=2 kind=application minutes=12
For the $2\times2$ example with $\varepsilon=10^{-8}$, compute the relative error and relative residual of $\hat x=(0,2)$.
:::
::: solution
With $x=(1,1)$, $\|\hat x-x\|_2=\|x\|_2=\sqrt{2}$, so the relative error is one. As $b-A\hat x=(0,-\varepsilon)$, the relative residual is $\varepsilon/\sqrt{4+(2+\varepsilon)^2}\approx 3.5355\times10^{-9}$. Both are consistent with $\kappa_2(A)\approx4\times10^8$.
:::
::: exercise #e9 level=2 kind=application minutes=12
Design a smooth mean-logistic gradient check with a nonpenalised intercept and L2-penalised slopes.
:::
::: solution
Fix a small data set with an intercept column of ones, $w=(w_0,v)$ and $z=Xw$. Use $F=n^{-1}\sum_i\ell(z_i,y_i)+\lambda\|v\|_2^2/2$ with the stable loss from Section 5. Compare $g=X^\top(\sigma(z)-y)/n+\lambda(0,v)$ against central differences on each coordinate. Freeze all randomness, sweep $h$ and inspect absolute and relative errors. An omitted division by $n$ needs a correction in the formula.
:::
::: exercise #e10 level=2 kind=application minutes=12
Estimate storage for a million rows and 100 binary32 features, and explain an extra workspace risk.
:::
::: solution
The data occupy $10^8\times4=4\times10^8$ bytes, about 400 MB in decimal units, before metadata/workspaces. A binary64 conversion adds 800 MB if both arrays coexist. The dense Gram matrix has only $100^2$ entries here. For large $d$, storing $d^2$ entries may dominate the memory budget. Check the shapes before choosing a method.
:::
::: exercise #e11 level=2 kind=diagnosis minutes=12
A solver reports residual $10^{-12}$, an infinite condition estimate, and "twelve accurate digits." Repair the claim.
:::
::: solution
An absolute residual lacks a scale, and an infinite condition estimate suggests rank deficiency or numerical singularity. Establish rank threshold and solution contract, compute scaled residuals and singular values, and report coefficient sensitivity. A residual alone cannot establish forward digits; a deficient system may have many solutions.
:::
::: exercise #e12 level=2 kind=diagnosis minutes=12
A programmer clips probabilities below $10^{-6}$ to that value and claims the resulting negative log-likelihood always equals the original loss. They also claim a zero central difference for $|x|$ at $x=0$ proves differentiability. Explain both errors.
:::
::: solution
Clipping changes the probabilities and can change NLL substantially; use a stable logit loss for the original finite model. Absolute value at zero has left derivative $-1$ and right derivative $1$, despite symmetric difference zero. Check smooth points or state a subgradient rule explicitly.
:::
::: exercise #e13 level=3 kind=extension minutes=15
For $f(x)=x-1$, derive the local relative condition number and explain the zero-output limit.
:::
::: solution
Since $f'=1$, $\kappa_{\mathrm{rel}}=|x/(x-1)|$ for $x\ne0,1$. It diverges as $x\to1$. At one the relative output error is undefined. The absolute sensitivity remains one.
:::
::: exercise #e14 level=3 kind=extension minutes=20
Derive the simultaneous matrix/RHS perturbation bound and identify when it is informative.
:::
::: solution
Assume $A$ nonsingular and $b\ne0$. Take norms of $\delta x=A^{-1}(\delta b-\Delta A\,x-\Delta A\,\delta x)$, divide by $\|x\|$ and use $\|\delta b\|/\|x\|\le\epsilon_b\|A\|$. This gives $(1-\kappa\epsilon_A)\|\delta x\|/\|x\|\le\kappa(\epsilon_b+\epsilon_A)$. Divide to get an upper bound only when $\kappa\epsilon_A<1$. If the denominator is nonpositive this argument gives no finite upper bound. Divergence is still unproved.
:::

## Ten-question self-check {#quiz}

```quiz
? NumPy eps for binary64 means:
- [x] Spacing immediately above one, $2^{-52}$.
- [ ] The smallest positive binary64 number.
- [ ] A scale-independent minimum absolute error.
> Range, local spacing and unit roundoff are different quantities.
? Converting a rounded binary32 input to binary64:
- [x] Preserves the rounded value without restoring discarded bits.
- [ ] Reconstructs the original real value.
- [ ] Removes data uncertainty.
> Higher subsequent precision cannot infer missing information.
? Cancellation can harm relative accuracy because:
- [x] Operand errors can dominate the small intended difference.
- [ ] Every subtraction must itself be inexact.
- [ ] A small answer is mathematically invalid.
> Analyse upstream errors and scale.
? A small residual plus a large condition number implies:
- [x] Forward solution accuracy still needs analysis.
- [ ] Coefficients must have many accurate digits.
- [ ] The matrix is necessarily singular.
> Conditioning amplifies some small backward perturbations.
? If $X$ has full column rank, what is the two-norm condition number of the normal-equations matrix?
- [x] $\kappa_2(X)$ squared in exact arithmetic.
- [ ] Always $\kappa_2(X)$.
- [ ] Always one.
> The Gram matrix's positive eigenvalues square the singular values.
? A finite-logit softmax is stabilised by:
- [x] Subtracting the maximum before exponentiating.
- [ ] Clipping every logit to zero.
- [ ] Computing raw overflowing exponentials first.
> Common shifts preserve the mathematical probabilities.
? What is the gradient of mean logistic loss with a differentiable penalty?
- [x] $X^\top(\sigma(Xw)-y)/n$ plus the penalty gradient.
- [ ] $X^\top(\sigma(Xw)-y)$ irrespective of reduction.
- [ ] A vector with one entry per example.
> Check reduction, parameter dimensions and penalty convention.
? The central-difference step $h$ should:
- [x] Be swept to balance truncation and rounding on smooth inputs.
- [ ] Always be the smallest positive float.
- [ ] Prove a derivative exists at every kink.
> Input resolution and smoothness are part of the check.
? A fixed random seed alone:
- [x] Does not guarantee identical results across generators and numerical libraries.
- [ ] Guarantees independent data and identical hardware arithmetic.
- [ ] Replaces versions and tolerances.
> Reproducibility requires the full experimental contract.
```

<div class="free-response" data-free-response data-key="math-series:m29:q10">
<label for="q10-response">10. Diagnose a near-dependent least-squares fit and an overflowing probability loss. Distinguish representation, conditioning, stability, residual and derivative errors, then specify repairs and tolerances.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State the target, stored inputs, singular values, algorithm and evidence."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I separated inherent sensitivity from avoidable arithmetic and model-convention faults.</label>
</div>

::: answer
Inspect dtype and singular values, then use suitable QR/SVD with a declared rank threshold and scaled residuals. A large condition number can leave coefficients sensitive despite stable arithmetic. Evaluate original log probabilities with shifted logits/logaddexp and check mean-loss derivatives over a range of sensible step sizes $h$. Set scale-aware tolerances, record versions and generator, and avoid claiming unknown coefficient forward accuracy from residuals alone.
:::

## Guided reading {#reading}

Check the pinned official [NumPy 1.26 finfo](https://numpy.org/doc/1.26/reference/generated/numpy.finfo.html), [lstsq](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.lstsq.html), and [cond](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.cond.html) references for precision, rank thresholds and norm selection. The [SciPy 1.14 logsumexp reference](https://docs.scipy.org/doc/scipy-1.14.0/reference/generated/scipy.special.logsumexp.html) is an optional library comparison; the labs need NumPy alone. The conditioning and derivative arguments above are derived here.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | finfo: distinguish eps, normal minimum and subnormal minimum. |
| Session 4 · 20 minutes | lstsq/cond: inspect rank cutoff, residual shape and condition norm; compare stable logsumexp. |

## Review and next steps {#summary}

**Exit task:** produce a numerical audit containing a spacing example, a cancellation repair, a residual/sensitivity counterexample, a solver justification, a stable probability calculation and a smooth derivative sweep.

**Ready to move on:** explain what the computation establishes and what uncertainty remains. Generalisation next connects mathematical risk statements to finite data and kernel models. Return to the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term | Meaning | 中文 |
|---|---|---|
| `eps` / $u$ | Spacing above one / unit roundoff | 机器间距、单位舍入误差 |
| Cancellation | Sensitivity of a small difference to operand errors | 消去 |
| Condition number | Input-to-output perturbation sensitivity | 条件数 |
| Forward / backward error | Output error / nearby-input error | 前向、后向误差 |
| Residual | $b-A\hat x$ | 残差 |
| Rank cutoff | Threshold defining retained singular modes | 秩截断阈值 |
| Log-sum-exp | Stable logarithm of summed exponentials | 对数指数和 |
| Central difference | Symmetric numerical derivative approximation | 中心差分 |
