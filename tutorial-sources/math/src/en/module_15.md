## Infinite claims need more than a finite trace {#start}

A table of decreasing values can suggest a limit, but it cannot specify every future term. A plot can miss a narrow feature. An iteration can stop changing because its step is deliberately tiny or because floating-point arithmetic cannot represent the intended change. Mathematical convergence is a quantified statement about an entire tail of a process, and numerical stopping is a finite decision under a stated error criterion.

This lesson introduces both claims carefully. You will prove basic sequence and function limits, construct epsilon–delta witnesses, use continuity theorems with their domain hypotheses, and analyse selected infinite series. The final section connects exact iteration arguments with residual-based stopping and the limits of finite evidence.

**Retrieval check:** use absolute-value inequalities, finite sums and real function domains from [Module 01](module_01_EN.html#s2). Explain quantifier order and a counterexample from [Module 04](module_04_EN.html#s1). No earlier calculus is assumed. The numerical labs use the Python standard library, including exact rational arithmetic with `fractions.Fraction` where that distinction matters.

## Sequences, convergence and completeness of the real line {#s1}

A real **sequence** is a function from positive integer indices to real numbers, written $a_1,a_2,\ldots$. It converges to $L$ when for every $\varepsilon >0$ there exists an integer $N$ such that every $n\ge N$ satisfies $|a_n-L|<\varepsilon$. The order matters: first an arbitrary requested accuracy, then a tail threshold that may depend on it, then every later index. We write $a_n\to L$. The definition does not require monotonicity, reaching $L$ exactly, or one common $N$ working for all accuracies.

::: worked title="An inequality proves the reciprocal sequence limit"
For $a_n=1/n$, given $\varepsilon >0$ choose $N=\lfloor 1/\varepsilon \rfloor +1$. Then $N>1/\varepsilon$, so every $n\ge N$ gives $0<1/n\le 1/N<\varepsilon$. Thus $a_n\to 0$. The sequence never equals its limit, and seeing a small value at one index is not the proof; the inequality covers every later term.
:::

Limits are unique. If $L$ and $M$ differed by $D=|L-M|>0$ and both were limits, use $\varepsilon =D/3$ and go beyond both thresholds. The triangle inequality would give $D\le |L-a_n|+|a_n-M|<2D/3$, impossible. A convergent sequence is also bounded: its tail lies within distance one of its limit $L$, so $|a_n|\le |L|+1$ there. Enlarge this bound if necessary to include each of the finitely many earlier terms. The converse fails: $(-1)^n$ is bounded between minus one and one but cannot approach a single $L$, because its even subsequence is constantly one and its odd subsequence constantly minus one.

Boundedness means some finite $B$ bounds $|a_n|$ for every $n$. Being unbounded is not the same as tending to positive infinity. The latter means every real threshold $M$ is eventually exceeded by all later terms. A sequence equal to $n$ at even indices and zero at odd indices is unbounded but does not tend to positive infinity or any finite limit. Negative infinity has the analogous reversed inequality. A sequence diverges if it has no finite limit. It may oscillate between separated values or grow without bound, and neither behaviour requires monotonicity.

A nondecreasing real sequence that is bounded above converges. The underlying **completeness** property of the real line says every nonempty bounded-above set has a least upper bound, its supremum. Let $L$ be the supremum of the sequence's values. For any $\varepsilon >0$, $L-\varepsilon$ is not an upper bound, so some $a_N>L-\varepsilon$. Monotonicity gives $L-\varepsilon <a_N\le a_n\le L$ for every $n\ge N$, proving convergence. Decreasing bounded-below sequences follow by negating them. Without boundedness a monotone sequence can grow forever; without monotonicity boundedness can leave oscillation.

Completeness distinguishes real-number limits from limitations of a chosen exact representation. A rational sequence can converge to an irrational real number, so staying within rational entries does not require its real limit to be rational. Finite-precision machine numbers form a different set again. Rounding a process to one of those numbers is a computational convention; it does not change the definition of a real limit.

In a **Cauchy sequence**, all pairs of sufficiently late terms are arbitrarily close: for every $\varepsilon >0$ there is $N$ such that $|a_i-a_j|<\varepsilon$ whenever $i,j\ge N$. Convergence implies this by bounding each distance to $L$ by $\varepsilon /2$. Every real Cauchy sequence also converges. One proof first notes that it is bounded, by choosing a tail whose terms all lie within one of its first term, then including the finite prefix in the bound. Define $\ell_n$ as the greatest lower bound (infimum) of $\{a_j:j\ge n\}$ and $u_n$ as its supremum. These exist by real completeness; $\ell_n$ increases and $u_n$ decreases, both bounded, so each converges by the monotone argument. The Cauchy condition makes $u_n-\ell_n$ at most any requested $\varepsilon$ eventually, so their limits agree. Since $\ell_n\le a_n\le u_n$, inequalities then force $a_n$ to the same limit. This supplies the existence fact used in the iteration proof later.

::: figure #fig-15-1
An epsilon band eventually contains every reciprocal-sequence term. A bounded alternating sequence keeps returning to two separated values instead.
:::

::: check
Does $a_n\to 0$ require that $a_n$ ever equal zero? Does a finite prefix of one hundred terms determine whether the sequence converges? What extra hypotheses make monotonicity useful?
:::
::: answer
No exact equality is required. One finite prefix can be followed by a zero-limit tail, a constant-two tail, or an alternating tail, giving different infinite claims. A nondecreasing sequence needs an upper bound, or a nonincreasing one a lower bound, to use the monotone convergence theorem.
:::

## Function limits, one-sided behaviour and the limit laws {#s2}

A function limit $f(x)\to L$ as $x\to a$ concerns values near $a$ in its domain with $x\ne a$. The domain must contain such points arbitrarily close to $a$; otherwise the intended limit statement could become vacuous. Formally, for every $\varepsilon >0$ there is $\delta >0$ such that every domain point satisfying $0<|x-a|<\delta$ has $|f(x)-L|<\varepsilon$. The puncture means $f(a)$ can be undefined or have another value. Continuity will add the requirement that the actual value agrees with the limit.

Left and right limits restrict $x<a$ and $x>a$ respectively, using available domain points on those sides. For a domain with points arbitrarily close to $a$ on both sides, a finite two-sided limit exists exactly when both one-sided limits exist and agree. A boundary point can have a meaningful domain-relative limit from its available side without inventing values outside the domain. The language should identify whether a two-sided real-line claim or a relative-domain claim is intended.

::: worked title="Removing a singularity changes the domain"
The quotient $f(x)=(x^2-1)/(x-1)$ is defined for $x\ne 1$. Factoring gives $f(x)=x+1$ on that punctured domain, so its limit at one is two. The original $f(1)$ remains undefined. Defining a new function $g$ equal to $f$ away from one, with $g(1)=2$ makes the extension continuous; assigning $g(1)=7$ instead preserves the punctured limit but fails continuity. Algebraic cancellation did not retroactively add a point to the original domain.
:::

The step function $H(x)=0$ for $x<0$ and one for $x\ge 0$ has left limit zero and right limit one at zero, so it has no two-sided limit. Its chosen value at zero cannot fix that jump. For $1/x$ at zero, left values tend to negative infinity and right values to positive infinity; there is no common finite or signed-infinite two-sided limit. An infinite limit means every magnitude threshold is eventually crossed in the stated direction, rather than that infinity is an ordinary real value returned at the point.

Limits at infinity describe large inputs instead of small distances to a finite point: assuming the domain is unbounded above, $f(x)\to L$ as $x\to +\infty$ means for every $\varepsilon >0$ there is $M$ such that every $x>M$ in the domain satisfies $|f(x)-L|<\varepsilon$. For $1/x$, choosing $M>1/\varepsilon$ proves the zero limit. This resembles the sequence argument but covers all sufficiently large domain inputs, not only positive integers. A sampled integer trend need not determine the behaviour between those inputs.

Algebraic limit laws require that the constituent limits exist in a shared nearby domain. If $f\to L,g\to M$, then $f+g\to L+M$, and products tend to $LM$. The sum follows by assigning each error $\varepsilon /2$. For the product, write $fg-LM=f(g-M)+M(f-L)$. First restrict $|f-L|<1$ so $|f|\le |L|+1$, then require $|g-M|<\varepsilon/(2(|L|+1))$ and $|f-L|<\varepsilon/(2(|M|+1))$. Taking the smallest of the three neighbourhood radii ensures both product terms have magnitude below $\varepsilon/2$. This local bound is why the argument works even though $f$ varies with $x$. Differences and fixed scalar multiples follow similarly.

Quotients require $M\ne 0$ and a sufficiently small neighbourhood where $g$ stays nonzero. From $|g-M|<|M|/2$, we obtain $|g|>|M|/2$. The reciprocal error $|1/g-1/M|=|g-M|/(|g||M|)$ can then be bounded, establishing the quotient law through multiplication. A zero denominator limit is not permission to divide limits; the indeterminate form $0/0$ requires further analysis and can produce different results for different functions.

The squeeze principle follows from inequalities: if lower and upper functions both approach $L$ and eventually enclose $f$, their epsilon bounds enclose $f$ too. The same argument applies to sequences. It supplies a useful proof when exact values oscillate but their amplitude shrinks, such as $|\sin x_n|/n\le1/n$ for any real sequence $x_n$. The shrinking bound, not the oscillation's detailed phase, establishes the limit.

Function limits can be disproved by two sequences in the domain tending to $a$ without ever equalling $a$ and giving different value limits. A valid function limit would force every such sequence's values into the same epsilon bands. The converse criterion also holds: if the epsilon–delta definition failed, one could choose a violating domain point at positive distance less than $1/n$ from $a$ for each $n$ and obtain a counterexample sequence. This gives a precise bridge between sequence reasoning and function limits; a few selected approach paths are still insufficient to prove the universal claim.

::: check
If $f(a)=L$, has the limit been proved? Can one cancel a factor and declare the original quotient defined at its removed point? Why does the quotient law exclude denominator limit zero?
:::
::: answer
A value at one point says nothing about all nearby values. Cancellation is valid where the divisor is nonzero; extending the domain is a separate definition. A nonzero denominator limit supplies a uniform nearby lower bound, while a zero limit does not and permits many incompatible behaviours.
:::

## Epsilon–delta proofs and the order of the quantifiers {#s3}

Epsilon is the requested output accuracy, and delta is the radius of a sufficient input neighbourhood. To prove a limit, accept an arbitrary positive $\varepsilon$, choose $\delta$ possibly depending on it and fixed problem constants, then show the implication for every eligible $x$. Delta cannot depend on a favourable $x$ chosen afterwards. One delta for one requested accuracy establishes only that particular implication; a limit requires a rule or argument for every positive accuracy.

::: worked title="A linear epsilon–delta proof"
For $f(x)=3x+1$ at $a=2$, the proposed limit is seven. Given $\varepsilon >0$, choose $\delta =\varepsilon /3$. Any $x$ with $0<|x-2|<\delta$ gives $|f(x)-7|=3|x-2|<3\delta =\varepsilon$. This is the complete quantified proof. Smaller positive deltas work too; the task is to provide a sufficient neighbourhood, not necessarily the largest one.
:::

For a nonlinear example $x^2\to 4$ at $x\to 2$, factoring gives $|x^2-4|=|x-2||x+2|$. Control the second factor first by requiring $|x-2|<1$, which puts $x$ between one and three and gives $|x+2|<5$. Then choose $\delta =\min (1,\varepsilon /5)$. Every eligible $x$ has output error below $5\delta \le \varepsilon$. Using the minimum keeps both requirements true. Guessing $\delta=\varepsilon$ without bounding the extra factor would leave the proof incomplete, even if a few samples happened to fit the band.

Quantifier order explains why a discontinuity cannot be repaired by shrinking a window on just one side. For the threshold at zero, $\varepsilon =1/3$ defeats every proposed limit $L$ and neighbourhood when both sides are available. The outputs zero and one cannot both lie within $1/3$ of the same $L$, since that would imply their distance one is less than $2/3$. Every open interval $(-\delta,\delta)$ with $\delta>0$ contains both negative and positive points, so some eligible input violates the requested band. This is a direct negation argument: one output accuracy, then a bad input for every neighbourhood.

The puncture also makes an isolated bad value compatible with a limit. Altering only $f(a)$ leaves all conditions with $x\ne a$ unchanged. Changing values on arbitrarily close neighbouring inputs can instead change or destroy the limit. A proof should identify which points the universal implication covers, especially for domains such as positive reals or a discrete subset approaching a boundary.

For a reciprocal near a nonzero $a$, use a local input restriction to keep $|x|$ away from zero: $0<|x-a|<|a|/2$ implies $|x|>|a|/2$. Then $|1/x-1/a|<2|x-a|/|a|^2$. Choosing $\delta =\min (|a|/2,\varepsilon |a|^2/2)$ proves the reciprocal limit. This pattern—bound an awkward factor, then allocate an error budget—reappears in continuity, derivative and numerical-error arguments.

::: widget name=limits
Choose a linear or quadratic example, set an output epsilon and a proposed input delta, and compare it with an inequality-based sufficient bound. See the threshold jump fail every two-sided band used here.
:::

The explorer can visualise a band and inspect selected points, but its finite samples are not themselves the proof. The linear and quadratic cases display the algebraic bound governing the entire window. A sufficient bound can be conservative; exceeding it does not automatically disprove a limit or even the current window. A failure needs an actual witness or an argument that guarantees a violating input. Distinguish a theorem's sufficient condition from a necessary condition before interpreting a red or green numerical indicator.

::: check
Why is $\delta =\min (1,\varepsilon /5)$ legitimate for $x^2$ at two? Can a failed sufficient bound alone prove the actual epsilon implication false?
:::
::: answer
Both local-factor and accuracy constraints hold for every point in the chosen window. The proposed delta depends only on $\varepsilon$ and constants. A conservative bound failing to certify a larger window does not establish a counterexample; it means that particular argument has not certified it.
:::

## Continuity and theorems that require it {#s4}

A function is continuous at a domain point $a$ when arbitrarily small output errors can be guaranteed by sufficiently small input errors, including the point itself. In symbols, for every $\varepsilon >0$ there exists $\delta >0$ such that every domain point $x$ with $|x-a|<\delta$ satisfies $|f(x)-f(a)|<\varepsilon$. At an accumulation point this is equivalent to the punctured limit existing and equalling $f(a)$. At an isolated domain point continuity holds automatically by choosing a neighbourhood containing no other domain points. That does not create a meaningful punctured limit there. At an interval endpoint continuity is relative to the available one-sided domain.

Continuity of a composition needs compatible domains. Suppose $f$ is continuous at $a$, $f(a)=b$, and $g$ is continuous at $b$, with $f$ mapping the relevant neighbourhood into $g$'s domain. Given an output $\varepsilon$, continuity of $g$ supplies an intermediate tolerance $\eta>0$ around $b$. Continuity of $f$ then supplies $\delta$ so $|x-a|<\delta$ implies $|f(x)-b|<\eta$. Applying $g$'s condition yields $|g(f(x))-g(b)|<\varepsilon$. Notice that $f(x)=b$ is permitted. An argument using only a punctured limit for $g$ could fail when inner values hit $b$ and $g(b)$ is assigned a different value. For example, the constant inner function $f(x)=b$ would sample only the potentially exceptional value $g(b)$.

The algebraic limit rules establish continuity of sums and products of continuous functions, and of quotients wherever their denominators are nonzero. Polynomials are therefore continuous everywhere on the real line; rational functions are continuous on their domains. Piecewise definitions need a separate joining check. Equal-looking formulas on each open piece do not establish agreement at a boundary. A jump, a removable mismatch, an unbounded singularity and bounded oscillation are different failure mechanisms, even though all can defeat continuity at the joining point.

::: worked title="A removable hole and an actual jump"
For $x\ne 1$, define $g(x)=(x^2-1)/(x-1)$. Assigning $g(1)=2$ makes the function continuous, since the limit is two. Assigning $g(1)=7$ leaves the same punctured limit but breaks continuity. In contrast, $h(x)=0$ for $x<0$ and $h(x)=1$ for $x\ge 0$ has one-sided limits zero and one. No choice of $h(0)$ can make those sides agree. Repairing one isolated value repairs the first case; it cannot repair the second.
:::

::: figure #fig-15-2
A hole and a jump illustrate why a function value and two-sided neighbouring behaviour must be checked separately.
:::

The intermediate value theorem states: if $f$ is continuous on the closed real interval $[a,b]$, every value between $f(a)$ and $f(b)$ is attained at some point in that interval. To obtain an intermediate value $y$, apply the root argument to $g=f-y$. Endpoint values are already attained. For a strict intermediate value the endpoint differences have opposite signs. A concise existence proof uses bisection. If an endpoint or midpoint is a root, stop. Otherwise retain the half whose endpoints still have opposite signs. The nested closed intervals have lengths $(b-a)/2^n$ tending to zero. Their left endpoints increase and right endpoints decrease, so completeness gives a common limit $c$ in every interval. The values of $g$ at both endpoints tend to $g(c)$ by continuity. Since those values remain on opposite sides of zero, $g(c)=0$, so $f(c)=y$. This proves existence, not uniqueness; several crossings can occur.

Continuity cannot be omitted from that root certificate. The jump $h(x)-1/2$ changes sign across zero while taking only $-1/2$ and $1/2$. It has no root. Closed endpoints also matter for attainment questions: $f(x)=x$ on $(0,1)$ approaches both bounds but attains neither. The extreme value theorem states that a continuous real function on a nonempty closed bounded interval attains a maximum and minimum. This is stronger than merely being bounded. For example $1/x$ on $(0,1]$ is continuous on its domain but unbounded because the excluded endpoint can be approached.

Here is the mechanism behind the extreme value theorem. Every sequence in a closed bounded interval has a convergent subsequence whose limit remains in the interval: repeatedly bisect and retain a half containing infinitely many sequence terms, then select increasing indices from the nested halves. As in bisection, both endpoints approach one common point, so the selected terms between them approach that point too. If continuous $f$ were unbounded, choose $x_n$ with $|f(x_n)|>n$; a convergent subsequence and continuity would force these outputs to converge to the finite value at its limit, a contradiction. Once $f$ is bounded, let $M$ be its output supremum and choose inputs with $f(x_n)>M-1/n$. A convergent subsequence with limit $c$ then gives $f(c)=M$. Apply the same argument to $-f$ for the minimum. The selection step can allow finitely many early exceptions; the increasing selected indices still force the errors to vanish.

This compactness reasoning extends to closed bounded sets in finite-dimensional real space by selecting subsequences successively for each coordinate. Thus the continuous quadratic energy on the unit sphere used in Module 13 does attain its maximum. Closure ensures the limiting point remains on the sphere, boundedness permits subsequences, and continuity transfers output values. Infinite-dimensional spaces need additional care; this argument depends on finitely many coordinates.

A derivative, introduced in the next module, is a finite limit of difference quotients. If that quotient tends to $D$ as $h\to0$, it is bounded near zero. Consequently $f(a+h)-f(a)=h\cdot [f(a+h)-f(a)]/h$ tends to zero as $h\to0$. Hence differentiability implies continuity. The converse fails: $|x|$ is continuous at zero but its left and right difference quotients are $-1$ and one. This boundary matters for AI objectives using absolute errors, maxima or threshold decisions. First establish which regularity property the proposed argument actually needs.

::: check
Does a sign change prove a root without continuity? Does continuity on an open bounded interval guarantee an attained maximum? Why does the composition proof include inner values equal to $b$?
:::
::: answer
The jump minus one-half disproves the first claim; $f(x)=x$ on $(0,1)$ disproves the second. Continuity controls $g$ at $b$ itself, so it remains applicable when $f(x)=b$. A punctured outer-limit condition alone excludes precisely that case.
:::

## Infinite series as limits of partial sums {#s5}

A series $\sum a_k$ is defined through its finite partial sums, not through an instruction to add infinitely many terms in a computer loop. For indexing from $k=0$, set $S_N=\sum _{k=0}^{N-1}a_k$, so $N$ counts terms. The series converges to $S$ when $S_N\to S$. Terms and partial sums are different sequences. If partial sums converge, their differences $a_N=S_{N+1}-S_N$ tend to zero. Thus terms tending to zero are necessary. They are not sufficient, as the harmonic series shows. A convergence test must certify partial sums, rather than observe small recent terms.

For $a_k=Cq^k$ with $q\ne 1$, multiplying the finite sum by $q$ and subtracting gives $S_N=C(1-q^N)/(1-q)$. If $|q|<1$, $q^N\to 0$ and the sum is $C/(1-q)$. The omitted tail is $Cq^N/(1-q)$, and its magnitude is at most $|C||q|^N/(1-|q|)$. For negative $q$ the exact denominator $|1-q|$ can give a tighter bound; the displayed bound handles both signs uniformly. If $C\ne 0$ and $|q|\ge 1$, the terms fail to approach zero, so the series diverges. $C=0$ is an exception: every term and partial sum is zero regardless of $q$. Here $q^0=1$ denotes the initial factor even when $q=0$, so the first term is always $C$.

::: worked title="Counting terms before bounding a geometric tail"
For $1+1/2+1/4+\ldots$, taking $N=10$ terms means taking exponents zero through nine. The partial sum is $2(1-2^{-10})=1023/512$ and the exact tail is $2^{-9}=1/512$. To make the tail strictly below $1/1000$ requires $2^{1-N}<1/1000$, so $N=11$ suffices and $N=10$ does not. Writing “up to term ten” without stating whether indexing starts at zero can change the claimed tolerance.
:::

::: figure #fig-15-3
Finite geometric sums approach two from below; the missing tail follows an exact formula rather than a visual estimate.
:::

The harmonic terms $1/n$ tend to zero, but grouping terms from $n=2^{j-1}+1$ through $2^j$ gives $2^{j-1}$ terms, each at least $1/2^j$. Each block therefore contributes at least $1/2$. After any number of complete blocks the partial sum has increased by at least half that number, so the sums are unbounded. The infinite process cannot converge to a finite number. For instance, to make a partial sum exceed $100$, taking $200$ complete blocks after the first term gives a sum of at least $101$.

For nonnegative terms, partial sums are nondecreasing. The monotone convergence theorem from Section 2 says they converge precisely when bounded above. This yields the comparison test: if $0\le a_n\le b_n$ eventually and $\sum b_n$ converges, $\sum a_n$ converges; finitely many initial terms only change its value by a finite amount. Conversely, a nonnegative lower comparison to a divergent series proves divergence. For $n\ge 2$, $1/n^2\le 1/[n(n-1)]=1/(n-1)-1/n$. The comparison's finite sum telescopes to $1-1/N$ and is bounded by one. Including the first term bounds $\sum 1/n^2$ by two, proving convergence without calculating its exact value.

Absolute convergence means $\sum |a_n|$ converges. It implies convergence of $\sum a_n$: write $a_n=p_n-m_n$ with $p_n=\max (a_n,0)$, $m_n=\max (-a_n,0)$. Both nonnegative partial-sum sequences are bounded by the absolute-sum bound and therefore converge. Subtract their limits. This establishes the implication using completeness already taught. The converse can fail; Exercise 13 proves that the alternating harmonic series converges conditionally, meaning it converges but its series of absolute values diverges. Rearranging finitely many terms is harmless, while rearranging an infinite conditionally convergent series needs a separate theorem. Do not transfer finite commutativity into an unjustified interchange of infinite limits.

The ratio test is another comparison argument. Suppose terms are eventually nonzero and $|a_{n+1}/a_n|\to L$. If $L<1$, select $q$ with $L<q<1$; beyond some $N$ the ratios are at most $q$. Then $|a_{N+j}|\le |a_N|q^j$ by induction, so a geometric comparison gives absolute convergence. If $L>1$, select a factor above one but below $L$; eventually magnitudes increase and cannot tend to zero. When $L=1$ the test gives no conclusion: both $1/n$ and $1/n^2$ have ratios tending to one, yet their series behave differently. If infinitely many terms are zero, division-based ratios may be undefined; use another bound or analyse the nonzero pattern rather than ignore the domain issue.

For computation, a proven tail bound provides an error certificate for a finite approximation to a mathematically defined sum. Floating-point accumulation adds another source of error. The total discrepancy is bounded by truncation error plus arithmetic error, when both are bounded under an appropriate model. A tiny next term is a valid stopping certificate only when a theorem relates it to the remaining tail. For a geometric series with $0<q<1$, multiply the next term’s magnitude by $1/(1-q)$ to bound the remaining tail. The harmonic series has no finite tail bound. Algorithms must attach stopping rules to the structure of the actual series.

::: check
Why does $1/n\to 0$ fail to prove harmonic convergence? What does a ratio limit of one establish? If ten terms start at exponent zero, what is the geometric tail for $q=1/2$ and $C=1$?
:::
::: answer
Convergence concerns partial sums, and the harmonic block lower bounds make those sums unbounded. Ratio one is inconclusive. Ten terms omit exponent ten onward, giving tail $2^{-9}=1/512$.
:::

## Iteration, residuals and misleading stopping rules {#s6}

An iterative method generates $x_{k+1}=F(x_k)$. Convergence of this sequence is one question; correctness of its limit for the intended problem is another. If $x_k\to x_\ast$ and $F$ is defined and continuous at that limit, passing to the limit in the recurrence gives $x_\ast =F(x_\ast )$. Without continuity this passage needs justification, and without convergence the recurrence alone supplies no solution. A fixed point can also exist while a chosen starting point fails to approach it. The identity map has every point fixed, whereas $F(x)=2x$ has fixed point zero but drives any nonzero initial value away from it.

::: worked title="A contraction with a quantitative error certificate"
Let $F(x)=x/2+1$. Its fixed point is two, and $x_{k+1}-2=(x_k-2)/2$ gives $x_k-2=2^{-k}(x_0-2)$. From $x_0=10$, the error is $8\cdot 2^{-k}$. The first iteration with error strictly below $0.01$ is $k=10$, since $k=9$ gives 0.015625 and $k=10$ gives 0.0078125. At any current point $x$, the residual is $|F(x)-x|=|x-2|/2$, so twice the residual is exactly the error in this example. A stopping certificate names both its inequality and the quantity it bounds.
:::

A map is a contraction with factor $q\in [0,1)$ on a set when $|F(x)-F(y)|\le q|x-y|$ for every pair there. Suppose $F$ maps a nonempty closed interval into itself and is such a contraction. Start at any $x_0$ in that interval. Successive differences satisfy $|x_{k+1}-x_k|\le q^k|x_1-x_0|$. For $m>n$, the triangle inequality and finite geometric sum bound give $|x_m-x_n|\le q^n|x_1-x_0|/(1-q)$. The iterates are Cauchy, hence converge in the reals; closure keeps their limit in the interval. A contraction is continuous by its inequality, so the limit is a fixed point. If two fixed points existed, their distance would be at most $q$ times itself, forcing distance zero. This proves existence, convergence and uniqueness under the stated hypotheses. An unbounded closed interval also works, since the Cauchy bound supplies the needed boundedness.

Once existence of a fixed point $x_\ast$ and a valid contraction factor have been proved, the residual $r=|F(x)-x|$ at any point in the interval bounds the error without requiring the value of $x_\ast$. The triangle inequality gives $|x-x_\ast |\le |x-F(x)|+|F(x)-F(x_\ast )|\le r+q|x-x_\ast |$, hence $|x-x_\ast |\le r/(1-q)$. A computed rounded residual needs an arithmetic-error allowance before this becomes a rigorous numerical certificate. A contraction factor estimated from a few samples is also not a uniform theorem. State where the bound holds, whether all iterates stay there, and how the numerical residual was obtained.

::: figure #fig-15-4
Artificially shrinking an update can satisfy an update tolerance while leaving the original fixed-point residual and solution error large.
:::

Consider $F(x)=x+0.1(100-x)$, a contraction with factor $q=0.9$ and fixed point $100$. Use the relaxed update $x_{\rm new}=x+\alpha(F(x)-x)$ with $\alpha=10^{-10}$. At $x=0$ the original residual is exactly $10$ and the solution error exactly $100$. Yet the applied step is only $10^{-9}$, below a tolerance of $10^{-6}$. The new iterate still has error $100-10^{-9}$. Relaxation scales the step. The relaxed map has contraction factor $1-0.1\alpha$, so its residual-to-error multiplier is $1/(0.1\alpha)=10^{11}$. Multiplying the tiny step by that factor recovers the error at the starting point.

Absolute and relative tolerances can be useful engineering choices: compare a discrepancy with $\mathrm{atol}+\mathrm{rtol}\cdot s$, where $\mathrm{atol}$ is an absolute tolerance, $\mathrm{rtol}$ a relative tolerance and $s$ a specified finite nonnegative scale. They encode an accepted approximation, not exact equality. Near zero the absolute term dominates; changing units changes the necessary absolute scale. Check residuals of the original equation, iterate movement, feasibility and any available error bounds according to the problem. A maximum iteration count can terminate an attempt but cannot certify convergence. Report which condition triggered termination so a downstream user can interpret the result.

Finite samples also cannot establish an infinite tail property. Lab 1 constructs three sequences with the same first 100 entries and different limiting behaviour. Lab 3 samples a continuous narrow bump at 10,001 regular grid points; every sampled height is zero, yet the height at its centre is one. This defeats a claim about that sampling grid, not continuity itself. Without a regularity bound controlling unsampled regions, a plot cannot certify a uniform error. A **Lipschitz bound** $|f(x)-f(y)|\le K|x-y|$ for every pair of points in the interval would supply such control when combined with a bound on the largest gap between samples. Exercise 14 derives the resulting estimate.

Finally, arithmetic can cause apparent stagnation: near $10^{16}$ a binary64 computation may satisfy `x+1 == x` because the intended increment rounds away. The real-number recurrence $x_{k+1}=x_k+1$ diverges, despite the stored value becoming unchanged. Inspect actual representable inputs as well as printed digits. Near a removable singularity, a nominal increment can round to zero and invoke a different domain case. Exact transformations, error bounds and finite observations play complementary roles; none should silently replace another in an AI training or numerical algorithm claim.

::: check
For a contraction on a nonempty closed interval mapped into itself, with $q=0.9$ and residual 0.02, what error is certified in exact arithmetic? Why is a tiny relaxed update insufficient by itself? What does a repeated floating-point value show?
:::
::: answer
Error is at most $0.02/(1-0.9)=0.2$. Relaxation can shrink movement without shrinking the original residual or solution error. A repeated stored value shows stagnation in that arithmetic; it does not prove the intended real sequence converges or solves the original equation.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| Bounded means convergent. | Alternating $\pm1$ is bounded and fails to converge. |
| A punctured limit is the function value. | An isolated assignment can differ or be absent. |
| Every small delta certifies every epsilon. | Give a delta depending on the requested epsilon and prove the implication. |
| Sign change always proves a root. | Continuity across the whole interval is required. |
| Terms tending to zero prove a series converges. | Harmonic partial sums are unbounded. |
| A ratio limit of one proves divergence. | It is inconclusive; compare $1/n$ with $1/n^2$. |
| No change in stored digits proves mathematical convergence. | Rounding or relaxation can hide a large residual. |

## Three reproducible labs {#labs}

### Lab 1 · Samples, exact sums and different tails {#lab1}

{{LAB:lab1}}

Run with standard-library Python. Explain why the exact geometric fractions support a finite computation while the formula proves the infinite limit. Locate the first differing entries of the three prefix-matched sequences. Predict their limiting behaviour from their definitions, then run the script; do not infer it from the shared prefix.

### Lab 2 · One-sided limits and stored floating-point inputs {#lab2}

{{LAB:lab2}}

Record the nominal offset and the actual stored offset. Explain why factorisation agrees on the punctured domain but evaluating the extension at one changes the domain contract. Compare left and right samples of the threshold and reciprocal, and relate each pattern to a one-sided proof. Sampling is an illustration, not the universal argument.

### Lab 3 · A missed bump and a false stop {#lab3}

{{LAB:lab3}}

Find the unsampled peak directly from its formula. Compare the relaxed step, original residual, known error and contraction-based certificate. For a second run, change the relaxation parameter to $10^{-8}$. Predict whether the script’s stopping test and assertions will still hold. Interpret the final stagnation equality using the distinction between real and represented numbers.

## Fourteen exercises with full solutions {#exercises}

The first twelve exercises are required; Exercises 13–14 are optional extensions. Their 35 minutes supplement the eight-hour core schedule.

::: exercise #e1 level=1 kind=calculation minutes=5
For $a_n=3/n$, give an explicit integer $N$ making $|a_n|<0.02$ for every $n\ge N$. Give a formula valid for any $\varepsilon >0$.
:::
::: solution
We require $n>150$, so $N=151$. In general $N=\lfloor 3/\varepsilon \rfloor +1$ is an integer strictly above $3/\varepsilon$; for every $n\ge N$, $3/n\le 3/N<\varepsilon$. Strictness is preserved when $3/\varepsilon$ is an integer.
:::

::: exercise #e2 level=1 kind=calculation minutes=5
Define $f(x)=(x^2-4)/(x-2)$ for $x\ne2$ and $f(2)=9$. Find both one-sided limits at two and decide continuity.
:::
::: solution
On its punctured domain $f(x)=x+2$, so both sides tend to four and the two-sided limit is four. Since $f(2)=9$ differs, continuity fails. Assigning four instead would make a continuous extension; cancelling alone does not change the original assignment.
:::

::: exercise #e3 level=1 kind=calculation minutes=5
Compute the sum and exact tail after $N$ terms of $\sum _{k=0}^\infty 3(1/4)^k$. Find the smallest positive $N$ with a tail strictly below $0.01$.
:::
::: solution
The sum is $3/(1-1/4)=4$ and the tail after $N$ terms is $4\cdot 4^{-N}$. $N=4$ leaves $1/64=0.015625$; $N=5$ leaves $1/256=0.00390625$. Thus five is smallest, with exponents zero through four retained.
:::

::: exercise #e4 level=1 kind=calculation minutes=5
A map takes a nonempty closed interval into itself, with contraction factor $0.8$ and current exact residual $0.006$. Compute the certified error bound; distinguish it from the residual itself.
:::
::: solution
The error is at most $0.006/(1-0.8)=0.03$. The residual measures the difference from one map application; the distance to the unknown fixed point can be larger. This is an upper bound under the contraction hypotheses, not an assertion of exact error. Rounded residuals require additional arithmetic allowance.
:::

::: exercise #e5 level=2 kind=proof minutes=14
Prove a convergent real sequence is bounded and has a unique limit.
:::
::: solution
For $\varepsilon=1$ the tail lies within one of its limit $L$, hence $|a_n|\le |L|+1$ there. Enlarge this bound to include any earlier terms. If distinct limits $L$ and $M$ existed, let $D=|L-M|>0$ and choose a common tail where both errors are less than $D/3$. The triangle inequality would give $D<2D/3$, impossible. Boundedness alone does not imply convergence.
:::

::: exercise #e6 level=2 kind=proof minutes=14
Give an epsilon–delta proof of $x^2\to 9$ as $x\to 3$ using a local factor bound. State the quantifier order.
:::
::: solution
Given any $\varepsilon >0$, choose $\delta =\min (1,\varepsilon /7)$. If $0<|x-3|<\delta$, then $2<x<4$ and $|x+3|<7$. Thus $|x^2-9|=|x-3||x+3|<7\delta \le \varepsilon$. The order is every $\varepsilon$, a chosen positive $\delta$, then every eligible $x$. The delta may depend on $\varepsilon$ and the fixed centre, not on the later input $x$.
:::

::: exercise #e7 level=2 kind=proof minutes=14
Prove absolute convergence implies convergence using positive and negative parts. Explain why this does not establish every rearrangement theorem.
:::
::: solution
Set $p_n=\max (a_n,0)$, $m_n=\max (-a_n,0)$; $a_n=p_n-m_n$ and $|a_n|=p_n+m_n$. Each sequence of partial sums is nondecreasing and bounded above by the sum of the absolute values, so each has a finite limit by monotone convergence. Their difference converges. This proves the original indexed series converges; claims about arbitrary reordering or exchanging multiple infinite limits require their own justification.
:::

::: exercise #e8 level=2 kind=application minutes=10
Certify existence of a root of $f(x)=x^2-2$ on $[1,2]$. Can the intermediate value theorem alone certify uniqueness? Supply an additional argument here.
:::
::: solution
The polynomial is continuous on $[1,2]$, $f(1)=-1$ and $f(2)=2$, so the intermediate value theorem gives a root. It does not alone give uniqueness. For $1\le x<y\le 2$, $y^2-x^2=(y-x)(y+x)>0$; $f$ is strictly increasing on that interval, so two distinct roots are impossible.
:::

::: exercise #e9 level=2 kind=application minutes=10
For $F(x)=0.75x+2$ and $x_0=0$, find its fixed point, the exact error after $k$ steps and first $k$ with error strictly below $0.1$. Give a residual certificate.
:::
::: solution
The fixed point solves $0.25x=2$, giving eight. Error is $8(0.75)^k$. Since $k=15$ gives about 0.106908 and $k=16$ about 0.080181, the first is 16. The contraction factor is 0.75 everywhere, so $|x-8|\le 4|F(x)-x|$; for this affine map the bound is equality. A geometric formula supplies a tail proof beyond any plotted iterates.
:::

::: exercise #e10 level=2 kind=application minutes=10
Suppose $|a_{N+j}|\le 0.03(0.6)^j$ for $j\ge 0$. Bound the omitted absolute tail from index $N$, then decide whether a desired 0.05 error is certified.
:::
::: solution
The entire omitted absolute sum is at most $0.03/(1-0.6)=0.075$, so 0.05 is not certified by this bound. Omitting instead from $N+1$ gives at most $0.018/0.4=0.045$, which certifies a tail strictly below 0.05. Arithmetic error must also be included if the partial sum is rounded. A failed upper-bound certificate alone does not prove the actual error exceeds 0.05.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=10
A program observes 100 bounded sequence entries and declares convergence. Give two definitions agreeing on those entries with different outcomes, and repair the claim.
:::
::: solution
Choose $a_n=1/n$ for $n\le 100$ in both. Continue one by $1/n$ for all $n$, so its limit is zero; continue the other by $(-1)^n$ for $n>100$, so it has no limit. A third constant-two tail would converge to two. The finite observation certifies only those stored entries and their sampled range. A convergence claim needs a definition and a quantified tail argument or theorem whose hypotheses are checked.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=10
A solver uses relaxation $10^{-10}$, sees step $10^{-9}$ and stops at tolerance $10^{-6}$ for $F(x)=x+0.1(100-x)$, starting at zero. Diagnose its error and repair the termination report.
:::
::: solution
The new iterate is $10^{-9}$, so its solution error is 99.999999999. The original residual is approximately ten; dividing by $1-0.9$ gives the same large error certificate. The applied step was made tiny by relaxation, not closeness to 100. Report that the update threshold triggered, include the original residual and any proved error bound, and continue or return an uncertified approximation according to the requested accuracy.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Prove $\sum _{n=1}^\infty (-1)^{n+1}/n$ converges but not absolutely, using odd and even partial sums and their shrinking gap.
:::
::: solution
Even sums $S_{2m}$ increase since $S_{2m+2}-S_{2m}=1/(2m+1)-1/(2m+2)>0$. Odd sums $S_{2m+1}$ decrease since their two-term increment is $-1/(2m+2)+1/(2m+3)<0$. Each even sum is less than the next odd sum. Thus the even sums are bounded above by $S_1=1$, and the odd sums are bounded below by $S_2=1/2$. The gap $S_{2m+1}-S_{2m}=1/(2m+1)\to 0$. Both monotone bounded subsequences converge to the same limit, hence the whole sequence converges. The absolute series is harmonic and diverges by the block proof. No value for the conditional sum is needed to establish these properties.
:::

::: exercise #e14 level=3 kind=extension minutes=20
Suppose $f$ satisfies the Lipschitz bound $|f(x)-f(y)|\le K|x-y|$ on $[a,b]$. Samples including endpoints have adjacent spacing at most $h$ and sampled $|f|\le M$. Prove a uniform bound and explain what fails without $K$.
:::
::: solution
Every $x$ is within $h/2$ of a nearest sample $s$ because both endpoints are present and adjacent gaps are at most $h$. Thus $|f(x)|\le|f(s)|+K|x-s|\le M+Kh/2$. The constant and mesh hypotheses convert samples into a whole-domain certificate. Without a known regularity bound, a narrow continuous peak between samples can be arbitrarily high while all sampled heights remain small; continuity alone supplies no specified global $K$ or computed mesh error.
:::

## Ten-question self-check {#quiz}

```quiz
? Which order defines $a_n\to L$?
- [x] For every positive epsilon, some $N$ works for every $n\ge N$
- [ ] Some epsilon works for one late entry
- [ ] Every $n$ chooses its own epsilon after seeing the error
> The convergence claim controls an entire tail for each requested accuracy; an isolated sample or reversed choice order does not.

? A real sequence is bounded. What follows?
- [ ] It necessarily converges
- [x] Its values stay within a finite range, but it may alternate
- [ ] It necessarily tends to positive infinity
> Alternating $\pm1$ is bounded with no limit. Boundedness and convergence are distinct properties.

? A punctured limit exists at $a$, but $f(a)$ differs. What follows?
- [ ] The limit disappears automatically
- [ ] Continuity still holds
- [x] The limit exists and continuity at $a$ fails
> The punctured limit excludes $a$. Continuity at this accumulation point requires $f(a)$ to match that limit.

? A conservative sufficient delta bound does not cover your proposed window. What follows?
- [x] That bound has not certified the window; a failure needs more evidence
- [ ] Every limit is disproved
- [ ] A counterexample has automatically been found
> A sufficient condition need not be necessary. Distinguish an uncertified claim from a witnessed violation.

? Which condition guarantees a root between endpoints with opposite signs?
- [ ] Merely printing both signs
- [x] Continuity on the closed interval together with the sign change
- [ ] A jump of any size
> The intermediate value theorem requires continuity. A threshold jump can skip zero entirely.

? Terms $1/n$ tend to zero. Does their series converge?
- [ ] Yes, by the term limit alone
- [ ] Yes, because every term is bounded
- [x] No, the harmonic partial sums are unbounded
> Vanishing terms are necessary but insufficient. Partial sums define series convergence.

? The limit in the ratio test equals one. What can you conclude?
- [x] Inconclusive
- [ ] Absolute convergence
- [ ] Divergence
> Both $1/n$ and $1/n^2$ have ratio limit one, with different series outcomes.

? A contraction maps a nonempty closed interval into itself. With factor $0.9$ and exact residual $0.01$, what error is certified?
- [ ] At most 0.01 regardless of factor
- [x] At most 0.1
- [ ] Exactly zero
> Divide the residual by $1-q$. This bounds distance to the fixed point under the stated hypotheses.

? A relaxed floating-point iterate stops changing. What does that establish alone?
- [ ] Convergence of the intended real recurrence
- [ ] Exact satisfaction of the original equation
- [x] Stagnation of the stored iteration
> Rounding or a tiny relaxation can suppress movement. Check the original residual and mathematical hypotheses separately.
```

<div class="free-response" data-free-response data-key="math-series:m15:q10">
<label for="q10-response">10. Give an epsilon–delta proof that x² tends to 4 as x tends to 2, then specify an iteration stopping certificate that distinguishes residual, solution error and a small relaxed update.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State quantifier order, a sufficient delta, contraction hypotheses and the error inequality."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I proved a whole-neighbourhood statement and kept numerical termination distinct from a mathematical limit.</label>
</div>

::: answer
For each $\varepsilon >0$ choose $\delta =\min (1,\varepsilon /5)$; every $x$ satisfying $0<|x-2|<\delta$ also satisfies $|x+2|<5$ and $|x^2-4|<5\delta \le \varepsilon$. For an iteration with a proved invariant domain, fixed point and contraction factor $q<1$, exact original residual $r=|F(x)-x|$ gives an error of at most $r/(1-q)$. Include arithmetic allowances for a numerical certificate. A relaxed step $\alpha r$ can be tiny because $\alpha$ is tiny, so it does not alone certify small original residual or error. Report which termination condition and bound were satisfied.
:::

## Guided reading {#reading}

Use limits, continuity and infinite-process materials in the primary [MIT OpenCourseWare single-variable calculus course](https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/). The official [Python 3.11 floating-point tutorial](https://docs.python.org/3.11/tutorial/floatingpoint.html) explains representation and rounding observations used in the labs. The quantified proofs, counterexamples and stopping-rule analyses above are the lesson's own derivations.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Limits and continuity: which inputs are quantified, and is the point itself included? |
| Session 4 · 20 minutes | Infinite processes and numerical representation: which claim has a theorem, and which merely has a finite trace? |

## Review and next steps {#summary}

Without notes, state the definitions of sequence and function limits in the correct quantifier order. Prove one nonlinear limit. Give a bounded sequence that diverges and a divergent series whose terms tend to zero. State the hypotheses of the intermediate and extreme value theorems. Derive a geometric tail and the contraction residual bound.

**Exit task:** For $F(x)=0.8x+1$, the fixed point is five. Starting at zero gives error $5(0.8)^k$; the original residual at $x$ equals $0.2|x-5|$. State a strict error tolerance and choose enough iterations, then explain why multiplying the update by $10^{-10}$ changes the relationship between step size and solution error.

**Ready to move on:** you can distinguish existence, quantified convergence, approximation tolerance and stored stagnation. The next module builds derivatives from limits and uses continuity boundaries when differentiating objectives. Check the [course overview](index.html) for availability.

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $a_n\to L$ / $\varepsilon,N$ | Every requested accuracy controls a whole tail | 数列极限、尾项阈值 |
| $\varepsilon,\delta$ | Output accuracy and input-neighbourhood guarantee | 输出精度、输入邻域 |
| One-sided / punctured | Domain approaches from one side / excludes the point | 单侧、去心 |
| Continuity | Nearby outputs approach the assigned value | 连续性 |
| Completeness / Cauchy | Every real Cauchy sequence has a real limit | 完备性、柯西 |
| Partial sum / tail | Finite approximation / omitted remainder | 部分和、尾项 |
| Absolute convergence | Sum of magnitudes converges | 绝对收敛 |
| Contraction / residual | Uniform shrink factor / fixed-point equation discrepancy | 压缩映射、残差 |
| Stagnation / tolerance | Stored movement disappears / accepted error policy | 停滞、容差 |
