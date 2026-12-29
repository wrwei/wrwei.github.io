## Rates become accumulated quantities through a limit {#start}

A derivative describes a local rate. An integral accumulates a rate across an interval, with units, signs and limiting hypotheses that a finite sum alone does not provide. A differential equation then specifies how a state changes through time. Its numerical simulation is a separate approximation, and a stable mathematical solution can be simulated badly by an unsuitable step.

**Before you start**, recall the product and chain rules in [Module 16](module_16_EN.html#s3), the mean value theorem, Taylor error estimates and continuity on closed intervals. The labs use the Python standard library. We introduce density normalisation here and develop probability and expectation in Modules 21–23.

## Definite integrals from finite partitions {#s1}

Partition a closed interval $[a,b]$ with $a<b$ at points $a=x_0<x_1<\cdots<x_n=b$. In each subinterval choose a tag $\xi_i\in[x_{i-1},x_i]$. Multiply the sampled height by the width $\Delta x_i=x_i-x_{i-1}$ and add these products to obtain the **Riemann sum** $\sum_{i=1}^n f(\xi_i)\Delta x_i$. The **mesh** is $\max_i\Delta x_i$. If all such sums tend to the same finite value as the mesh tends to zero, that value is the definite integral. A single sequence of uniform grids tests only one way of approaching the limit.

For bounded $f$, replace each sampled value by the infimum on its subinterval to get a lower sum, or by the supremum to get an upper sum. Refining the partition can only increase or preserve the lower sum and decrease or preserve the upper sum. Indeed, on a smaller interval the infimum cannot decrease and the supremum cannot increase. Any two partitions have a common refinement obtained by combining their division points. Hence every lower sum is at most every upper sum. By completeness, the lower sums have a supremum and the upper sums have an infimum. Equality of these bounds is an equivalent criterion for Riemann integrability. See the [proof using partitions](../real-analysis/module_07_EN.html).

A continuous function on a closed bounded interval is uniformly continuous: one input tolerance controls output differences for every pair throughout the interval. To see why pointwise continuity suffices here, suppose uniform continuity failed. Then pairs at distances tending to zero could have output distances at least some fixed $\varepsilon>0$. Compactness supplies a convergent subsequence of the first inputs; the second inputs share its limit, and continuity makes their output difference vanish, a contradiction. Both closedness and boundedness matter here. Pointwise continuity on an open or unbounded domain need not provide the same uniform guarantee.

Given $\varepsilon>0$, uniform continuity lets us choose a mesh small enough that the oscillation of $f$ on each subinterval is at most $\varepsilon$. The gap between upper and lower sums is at most $\varepsilon\sum_i\Delta x_i=\varepsilon(b-a)$. Since this can be arbitrarily small, the bounds coincide and every sufficiently fine tagged sum lies close to their common value. Some discontinuous functions are integrable too, for instance bounded step functions with finitely many jumps. Boundedness alone is insufficient. The indicator of the rationals on $[a,b]$ takes both values 0 and 1 on every nontrivial subinterval, so every lower sum is zero and every upper sum is $b-a$.

::: worked title="Left and right sums agree only in the limit"
Take $f(x)=x$ on $[0,1]$ with $n$ equal widths $1/n$. At the left endpoints the sum is $\sum_{k=0}^{n-1}k/n^2=(n-1)/(2n)$. At the right endpoints it is $\sum_{k=1}^n k/n^2=(n+1)/(2n)$. Both tend to $1/2$, and the gap is $1/n$. Monotonicity puts every tagged sum on this partition between them. These are also the lower and upper sums, so the preceding criterion proves integrability.
:::

::: figure #fig-17-1
Left and right rectangles enclose the increasing function's integral; their widths and gap shrink together.
:::

The integral measures signed accumulation. For $f(x)=x$ on $[-1,1]$, the signed integral is zero, while the geometric area $\int_{-1}^1 |x|\,dx$ is one. Define $\int_a^a f=0$ and $\int_b^a f=-\int_a^b f$. Linearity, additivity over adjacent intervals and preservation of inequalities when $a<b$ follow from finite sums. In particular, if $m\le f\le M$ on $[a,b]$, then $m(b-a)\le \int_a^b f\le M(b-a)$ and $\lvert\int_a^b f\rvert\le\int_a^b |f|$. Multiply the units of the integrand by those of the variable. Integrating metres per second over seconds gives metres.

::: check
Does a zero signed integral imply that $f$ is zero everywhere? Does the mesh of every partition tend to zero as $n\to\infty$? Why does continuity on a closed bounded interval ensure integrability?
:::
::: answer
Positive and negative contributions can cancel. More subintervals can leave one large width unchanged, so inspect the mesh. Compactness gives uniform continuity, which bounds the difference between upper and lower sums by $\varepsilon(b-a)$ for any $\varepsilon>0$ once the mesh is small enough.
:::

## The fundamental theorem of calculus and families of antiderivatives {#s2}

Let $f$ be continuous on $[a,b]$ and let $A(x)=\int_a^x f(t)\,dt$. At an interior point $x$, choose $h\ne0$ small enough to stay in the interval. Then

$$
\frac{A(x+h)-A(x)}h-f(x)=\frac1h\int_x^{x+h}(f(t)-f(x))\,dt.
$$

For any $\varepsilon>0$, continuity gives a neighbourhood in which $|f(t)-f(x)|<\varepsilon$. Keep the whole segment between $x$ and $x+h$ inside it. The integral has magnitude at most $\varepsilon|h|$, so the quotient error is at most $\varepsilon$ for either sign of $h$. Thus $A'(x)=f(x)$. Here $t$ is a bound variable and $x$ controls the moving endpoint.

Now let $F$ be continuous on $[a,b]$ with $F'=f$ on $(a,b)$. The bound $|A(y)-A(x)|\le \max_{[a,b]}|f|\cdot|y-x|$ gives continuity of $A$ up to both endpoints. Since $(F-A)'=0$ on the interior, the mean value theorem makes $F-A$ constant throughout the closed interval. Evaluating at the endpoints gives $\int_a^b f(t)\,dt=F(b)-F(a)$. This fixed definite integral is a number. The indefinite integral describes the family $F+C$, where any constant $C$ gives the same derivative.

::: worked title="Accumulating a changing rate"
A particle moves at $r(t)=3t^2$ metres per second, with $t$ in seconds. Its velocity is nonnegative on $[0,2]$, so the distance travelled is $[t^3]_0^2=8$ metres. If the particle starts at position 5 metres, its position at time $t$ is $5+t^3$ metres. Differentiating removes the initial constant and recovers $3t^2$.
:::

An antiderivative of $x^p$ for $x>0$ and $p\ne-1$ is $x^{p+1}/(p+1)$. For nonnegative integer powers the polynomial formula works on all of $\mathbb R$. The excluded power $p=-1$ gives $\ln|x|$ on either side of zero. Reversing the derivative rules for $e^x$, $\sin x$ and $\cos x$ gives their antiderivatives $e^x$, $-\cos x$ and $\sin x$. Linearity extends these rules to sums.

On a disconnected domain, the integration constants may differ. An antiderivative of $1/x$ on $\mathbb R\setminus\{0\}$ has form $\ln|x|+C_-$ for $x<0$ and $\ln|x|+C_+$ for $x>0$. No derivative condition connects $C_-$ and $C_+$. Using $F(b)-F(a)$ across a singularity requires a separate study of the limits in Section 5.

If $f$ is continuous and $u,v$ are differentiable with values in its interval of continuity, write $B(x)=\int_{u(x)}^{v(x)} f(t)\,dt=A(v(x))-A(u(x))$. Apply the chain rule to both terms to get $B'(x)=f(v(x))v'(x)-f(u(x))u'(x)$. For instance, the derivative of $\int_0^{x^2}e^t\,dt$ is $2xe^{x^2}$. The factor $2x$ is the rate at which the upper endpoint moves.

The derivative formula above assumes that $f$ is continuous. For any bounded Riemann-integrable $f$, the same estimate with $\sup|f|$ in place of the maximum shows that $A$ is continuous. At a jump in $f$, however, the left and right slopes of $A$ disagree. At a point of continuity the local average argument remains valid. Do not assert $A'$ equals an arbitrarily assigned point value at every discontinuity. Changing a bounded integrand at finitely many points leaves its integral unchanged, because those points can be enclosed in intervals of arbitrarily small total width. The accumulation process therefore need not encode those isolated assignments in a derivative everywhere.

::: check
How does $\int_0^2 3t^2\,dt$ differ from a family of antiderivatives? Why do both moving endpoints contribute? Can the endpoint rule cross an unexamined singularity?
:::
::: answer
The definite integral is the number eight. The antiderivatives on an interval are $t^3+C$. Both moving bounds contribute because the chain rule applies to each term of $A(v(x))-A(u(x))$. At a singularity, split the interval and check the improper limits separately.
:::

## Substitution and integration by parts {#s3}

Suppose $g$ is continuously differentiable on $[a,b]$ and $f$ is continuous on an interval containing its range. Choose $F'=f$. Integrating the chain rule $(F\circ g)'(x)=f(g(x))g'(x)$ gives

$$
\int_a^b f(g(x))g'(x)\,dx=F(g(b))-F(g(a))=\int_{g(a)}^{g(b)} f(u)\,du.
$$

This equality holds even when $g$ reverses direction inside $[a,b]$. Contributions from retracing the same path cancel because $g'$ changes sign. Solving for $x$ in terms of $u$ instead can require separate inverse branches.

::: worked title="A substitution changes the bounds too"
In $\int_0^1 2xe^{x^2}\,dx$, set $u=x^2$ so $du=2x\,dx$. The transformed bounds happen to be 0 and 1 again. The result is $\int_0^1e^u\,du=e-1$. Change the original interval to $[1,2]$. Now $u$ runs from 1 to 4 and the result is $e^4-e$. The indefinite integral, expressed in $x$, is $e^{x^2}+C$.
:::

The integral $\int e^{x^2}\,dx$ lacks the factor $2x$. When $x>0$, substituting $u=x^2$ changes $dx$ to $du/(2\sqrt u)$. For $x<0$ the inverse is $x=-\sqrt u$ and the sign changes. A single positive square root would lose half the domain on an interval crossing zero.

For continuously differentiable $u,v$, integrate $(uv)'=u'v+uv'$ on $[a,b]$ and rearrange to obtain **integration by parts**.

$$
\int_a^b u(x)v'(x)\,dx=[u(x)v(x)]_a^b-\int_a^b u'(x)v(x)\,dx.
$$

Choose which factor to differentiate by inspecting the integral that remains. Remember the endpoint product even when the new integral is simple.

For $\int_0^1 xe^x\,dx$, take $u=x$ and $v'=e^x$, so $u'=1$ and $v=e^x$. The boundary term is $e$ and the remaining integral is $e-1$, giving 1. Repeating this choice for a polynomial times an exponential lowers the degree of the polynomial at each step.

For $\int_1^e \ln x\,dx$, choose $u=\ln x$ and $v'=1$. Then $v=x$, the boundary term is $[x\ln x]_1^e=e$ and the remaining integral is $\int_1^e x(1/x)\,dx=e-1$. Again the answer is 1. This interval lies entirely in the domain of $\ln x$. For an improper integral, work first on truncated intervals and check the boundary and integral limits before using the formula.

Check indefinite integrals by differentiation. For definite integrals also check the limits of integration and the boundary terms. Differentiating a proposed antiderivative is often simpler than finding it, but the check must happen on its claimed domain. Multiple antiderivative forms may differ by a constant on a connected interval. If their difference is not constant or a domain piece has been lost, the formulas do not describe the same family there. In applications, units also provide a useful check: substitution changes the input coordinate, while the derivative factor accounts for its rate of scaling.

::: check
Why does $\int e^{x^2}\,dx$ resist the substitution used for $\int 2xe^{x^2}\,dx$? What must be retained when integrating by parts? When might a change of variable require two inverse branches?
:::
::: answer
The required derivative factor is missing. Retain the endpoint product and the remaining integral with their signs. An inverse-variable change may need separate branches even though the direct chain-rule identity does not require monotonicity.
:::

## Improper integrals and density normalisation {#s4}

An improper integral assigns a value by taking a limit of proper integrals. At a singular left endpoint, $\int_a^b f=\lim_{\varepsilon\downarrow0}\int_{a+\varepsilon}^b f$ if the limit is finite. On an infinite interval, $\int_a^\infty f=\lim_{R\to\infty}\int_a^R f$ under the same condition. At an interior singularity split the integral there and require both one-sided limits to converge independently.

For example, $\int_\varepsilon^1 dx/x=-\ln\varepsilon$ grows without bound as $\varepsilon\downarrow0$. Every finite cutoff yields a finite answer, yet the improper integral diverges. In contrast, $\int_\varepsilon^1 x^{-1/2}\,dx=2(1-\sqrt\varepsilon)\to2$. A function that grows without bound near an endpoint can have a finite improper integral.

For $p\ne1$, $\int_\varepsilon^1 x^{-p}\,dx=(1-\varepsilon^{1-p})/(1-p)$ has a finite limit as $\varepsilon\downarrow0$ precisely when $p<1$. At the other end, $\int_1^R x^{-p}\,dx=(R^{1-p}-1)/(1-p)$ converges as $R\to\infty$ precisely when $p>1$. For $p=1$ both limits diverge logarithmically.

For $1/x$ on $[-1,1]$, the two one-sided integrals diverge. With matching cutoffs, $\int_{-1}^{-\varepsilon} dx/x+\int_\varepsilon^1 dx/x=0$ for every $0<\varepsilon<1$. The symmetric limit is called the **Cauchy principal value**. To see why the symmetry matters, replace the right cutoff by $2\varepsilon$. Now the sum tends to $-\ln 2$. There is no common answer as the two cutoffs approach zero independently.

::: worked title="Normalising a linear nonnegative candidate"
Let $p(x)=cx$ on $[0,1]$ and zero elsewhere. Nonnegativity requires $c\ge0$. The total mass is $c\int_0^1 x\,dx=c/2$, so unit mass requires $c=2$. The mass on $[1/4,3/4]$ is $[x^2]_{1/4}^{3/4}=1/2$. The height $p(1)=2$ is permissible because probabilities are areas under the density curve. The first moment $\int_0^1 xp(x)\,dx=2/3$ gives the mean.
:::

::: figure #fig-17-2
Density height, interval mass and total normalisation are different quantities. The linear candidate has a height above one and total mass one.
:::

A probability-density candidate must be nonnegative and have total integral one over its whole support. For an unnormalised nonnegative function $q$ with finite positive integral $Z$, define $p=q/Z$. If $Z$ is zero or infinite, that division does not produce a valid unit-mass density. A sign-changing function $q$ can have integral one while still failing nonnegativity. A grid's sampled nonnegative values do not certify that condition everywhere without structural evidence. For the linear family in Lab 2, $c\ge0$ implies $cx\ge0$ for every $x\in[0,1]$, including points omitted by the grid.

For $\lambda>0$, let $q(x)=e^{-\lambda x}$ on $x\ge0$ and zero elsewhere. Since the integral is $1/\lambda$, the normalised density on this half-line is $p(x)=\lambda e^{-\lambda x}$. The mass on $[0,t]$ is $1-e^{-\lambda t}$ for $t\ge0$. Integration by parts gives $\int_0^R xp(x)\,dx= -Re^{-\lambda R}+(1-e^{-\lambda R})/\lambda$. The exponential series gives $e^{\lambda R}\ge(\lambda R)^2/2$ for $R>0$, so $0\le Re^{-\lambda R}\le2/(\lambda^2R)\to0$. The mean is therefore $1/\lambda$.

Probability models will clarify event definitions and expectations later. Here the mathematical distinction already matters: probability assigned to an interval is an integral, while a single point has zero mass for these continuous density models. Changing a density at one isolated point does not change its integrals. Density units are reciprocal input units, so its numerical height can change under a unit conversion without changing event probabilities. Keep the support, scale and integration measure explicit.

::: check
Can a density exceed one? If every truncated integral is finite, must the improper integral converge? Can symmetric cancellation of $1/x$ supply a normalisation constant?
:::
::: answer
Yes, height is not mass. A cutoff sequence can diverge, as $-\ln\varepsilon$ does. The symmetric principal value is a different limit; the separately divergent $1/x$ sides do not define an ordinary convergent improper integral.
:::

## Numerical quadrature, mesh size and error bounds {#s5}

Numerical quadrature approximates a definite integral with a weighted sum. For $n$ equal subintervals, set $h=(b-a)/n$ and $x_i=a+ih$. Integrating the linear interpolant over each subinterval gives the composite trapezoidal rule

$$
T_n=h\left(\frac{f(a)}2+\sum_{i=1}^{n-1} f(x_i)+\frac{f(b)}2\right).
$$

Each interior height contributes to two neighbouring trapezoids. Only the endpoints occur once. This explains the half weights. The rule is exact for linear functions in real arithmetic.

Suppose $f$ has a continuous second derivative with $|f''|\le M_2$. On one panel $[u,v]$ let $L$ be the line interpolating the endpoints. For an interior $t$, choose $c$ so that $f(x)-L(x)-c(x-u)(x-v)$ vanishes at $t$. It also vanishes at $u,v$. Applying Rolle's theorem twice gives $2c=f''(\xi)$ at some interior $\xi$. Thus $|f(t)-L(t)|\le M_2(t-u)(v-t)/2$. Integrating gives an error bound $M_2h^3/12$ per panel and $(b-a)M_2h^2/12$ overall. For convex $f$, each chord lies above the graph or touches it, so $T_n$ is an upper bound.

For even $n\ge2$, group the subintervals in pairs. On each pair Simpson’s rule integrates the quadratic interpolant using the two endpoints and the midpoint. Adding the panels gives

$$
S_n=\frac{h}{3}\left[f(x_0)+4\sum_{j=1}^{n/2}f(x_{2j-1})+2\sum_{j=1}^{n/2-1}f(x_{2j})+f(x_n)\right].
$$

When $n=2$ the second sum is empty. The rule also integrates cubics exactly because the part odd about a panel midpoint cancels by symmetry. For a continuous fourth derivative with $|f^{(4)}|\le M_4$, the [quadrature remainder theorem](https://dlmf.nist.gov/3.5#ii) gives the truncation bound $(b-a)M_4h^4/180$.

::: worked title="A smooth polynomial makes both errors visible"
For $f(x)=x^4$ on $[0,1]$, the exact integral is $1/5$. We can take $M_2=12$ and $M_4=24$. The two bounds are $h^2$ and $24h^4/180$. With $n=10$, the absolute errors are $0.00333$ and approximately $0.000013333333$. Halving $h$ reduces the leading trapezoidal error by a factor of four and the Simpson error for this polynomial by a factor of sixteen. These predictions depend on smoothness and can fail when rounding dominates.
:::

The fourth-order result cannot be attached to an integrand with an unexamined kink or singularity. Splitting a known kink into separate smooth intervals can restore suitable bounds on each piece; a singular improper endpoint may require a substitution, explicit tail bound or specialised method. Applying an endpoint rule directly to $1/\sqrt{x}$ at zero would attempt to sample a point outside the function’s domain, even though its improper integral converges. Mathematical integrability and suitability for a particular sampling formula are different questions.

::: figure #fig-17-3
Trapezoids use linear interpolation; Simpson panels use quadratic interpolation and require an even number of equal subintervals.
:::

An error estimate from comparing estimates on grids with $n$ and $2n$ subintervals is empirical unless further assumptions link their difference to the true error. A narrow feature can be missed by both grids, just as in Module 15. A derivative bound and maximum mesh size can certify unsampled variation, while two matching sums alone cannot. Adaptive methods subdivide where a local estimate indicates difficulty, but they still require an error model and can miss a feature that every inspected sample avoids. Record what information underlies a claimed tolerance.

Arithmetic error adds to truncation. The trapezoidal weights are nonnegative and sum to $b-a$. If every sampled value has absolute error at most $E$, these errors contribute at most $(b-a)E$ to the total error. The weights in Simpson’s rule are also nonnegative and sum to $b-a$ for positive even $n$, giving the same bound. Summation and weight computation can add more error. Refining indefinitely eventually offers diminishing benefit if function evaluation or accumulation dominates, so a convergence table should inspect both trend and plateau.

For a signed integral near zero, relative error can be misleading or undefined because large positive and negative contributions cancel. Use a stated absolute tolerance and, where appropriate, a scale based on $\int|f|$ or other problem information. Numerical quadrature evaluates an approximation to the mathematical integral; it does not establish an event model, density nonnegativity or differential-equation stability by itself. Check each of these properties separately.

::: check
Why must the number of subintervals in Simpson’s rule be even? Can two agreeing grids rule out a narrow unsampled peak? Is an integrable singularity necessarily usable by an endpoint sampling rule?
:::
::: answer
Panels consume two equal subintervals. Two grids can miss the same feature without a regularity bound. An unbounded endpoint value can make the sampling formula undefined even when the improper integral has a finite limit.
:::

## Differential equations and the stability of Euler’s method {#s6}

A first-order ordinary differential equation (ODE) specifies $x'(t)=F(t,x(t))$. A solution is a differentiable function on a stated time interval satisfying the equation there; an initial condition $x(t_0)=x_0$ selects a candidate trajectory. An ODE is not simply a recurrence or a list of samples. Existence and uniqueness depend on conditions on $F$. This lesson solves selected examples explicitly rather than claiming every right-hand side and initial value has a unique global solution.

For $x'=-ax$ with constant $a$, direct differentiation verifies $x(t)=Ce^{-at}$. The initial condition $x(0)=x_0$ gives $C=x_0$. To prove uniqueness without dividing by $x$, observe that the product $e^{at}x(t)$ has derivative $e^{at}[ax+x']=0$, so it is constant on the interval. This includes the equilibrium solution $x\equiv0$. For $a>0$, magnitudes decay and a nonnegative initial state stays nonnegative. The case $a=0$ preserves the state, while $a<0$ gives exponential growth in magnitude whenever the initial state is nonzero.

When $x\ne0$, separating variables gives $x'/x=-a$, which integrates to $\ln|x|=-at+C$. Dividing by $x$ excludes the zero solution, so check it separately in the original equation. For a general separable equation $x'=g(x)r(t)$, dividing by $g(x)$ similarly excludes equilibria at roots of $g$. Check those roots directly. Choose a branch and specify the domain before inverting an implicit antiderivative. Otherwise a transformation can remove valid solutions or introduce expressions outside the original interval.

::: worked title="Exact decay and its finite-step approximation"
For $x'=-2x$ with $x(0)=1$, the exact solution is $e^{-2t}$. Forward Euler uses $x_{k+1}=x_k+h(-2x_k)=(1-2h)x_k$ at $t_k=kh$. With $h=0.1$ the factor is $0.8$, so $x_{20}=0.8^{20}\approx0.0115292$. The exact value at $t=2$ is $e^{-4}\approx0.0183156$. Both trajectories decay, but the numerical value is about 37% too small at this time.
:::

Euler uses the derivative at the start of each step to make a tangent prediction. For a sufficiently smooth exact solution, Taylor’s theorem gives a local error of order $h^2$ for one step from the exact state. Accumulating the errors over a fixed time interval gives a global error of order $h$ under appropriate Lipschitz and stability assumptions. For this scalar linear example the formula proves the limiting behaviour directly: with $T=nh$ and $h=T/n$, the endpoint satisfies $x_n=x_0(1-aT/n)^n\to x_0e^{-aT}$. This convergence holds for fixed $T$ as $n\to\infty$. The next question concerns $k\to\infty$ at a fixed and potentially unsuitable step size $h$.

For $a>0$ and $h>0$, the Euler step for $x'=-ax$ multiplies the current value by the fixed factor $q=1-ah$. After $k$ steps, $x_k=q^k x_0$. The iterates converge to zero for every initial value exactly when $|q|<1$, or $0<ah<2$. At $ah=2$ a nonzero state alternates signs at constant magnitude. For $ah>2$ its magnitude grows. The exact solution $x_0 e^{-at}$ decays in all three cases.

A nonnegative state must satisfy a second test. For every $x_0\ge0$, Euler preserves nonnegativity exactly when $q\ge0$, or $ah\le1$. At $ah=1$ a positive state becomes zero in one step even though the exact trajectory stays positive. For $1<ah<2$ a positive initial state generates alternating signs of decreasing magnitude. Compare the separate tests for stability and accuracy in [Numerical Analysis](../numerical-analysis/module_07_EN.html).

::: figure #fig-17-4
The Euler factor partitions steps into nonnegative decay, alternating decay, neutral oscillation and unstable growth, despite stable exact decay.
:::

::: widget name=accumulation
Explore area partitions and Euler's decay factor. Vary the number of rectangles, the decay step and the display mode; compare finite approximations with analytic quantities.
:::

A simulation should report the equation, parameters, initial state, time interval and step rule. If different steps imply different final times, compare each sample with the exact trajectory at its own time. To assess refinement, keep the final time fixed and increase step count. Lab 3 does both and explicitly separates long-time stability from finite-time endpoint error. A stable factor cannot make those different experimental questions identical.

These scalar dynamics also prepare for optimisation and AI models. A gradient flow is a continuous equation, while a gradient update is a discrete method with a step-size-dependent stability region. The eigenmode analysis in Module 19 extends the scalar factor to quadratic objectives; its assumptions will be stated there. Here the exact solution and explicit recurrence already demonstrate why numerical behaviour must be assessed against the underlying mathematical model.

::: worked title="Two ways of stepping through a cooling experiment"
A thermometer starts at 28 degrees in a room kept at 20 degrees. Suppose the temperature excess $u$ satisfies $u'=-3u$ with time measured in minutes. Then $u(0)=8$. What should we expect a minute later? Before computing anything, the exact solution tells us that the thermometer must still be warmer than the room. Its excess is $8e^{-3}\approx0.3983$. This gives us a sign check as well as a numerical target.

Take two forward Euler steps of half a minute. The multiplier is $1-3/2=-1/2$, so the excess runs from 8 to $-4$ to 2. Its magnitude shrinks on each step, yet the first step puts the thermometer below room temperature. If we inspect only the final reading, we can miss the wrong sign halfway through. With four quarter-minute steps the factor is $1/4$. All the readings now stay on the correct side of the room temperature, but the final excess is only $8/4^4=0.03125$. Preserving the sign still leaves a substantial error.

There is another way to approximate the change over one step. Use the rate at the new time, which depends on the unknown new value. This is **backward Euler**. For this linear equation we can solve for that value directly.

$$
u_{j+1}=u_j-3h u_{j+1},\qquad u_{j+1}=\frac{u_j}{1+3h}.
$$

Every positive step now gives a multiplier strictly between zero and one. Two half-minute steps give $8/(2.5)^2=1.28$. That is too high. In fact the two schemes bracket the true excess for any common step $0<h<1/3$. To prove this, use the tangent bound $e^s\ge1+s$ first with $s=-3h$, then with $s=3h$ and take reciprocals. It follows that

$$
0<1-3h\le e^{-3h}\le\frac{1}{1+3h}.
$$

Raise all three positive factors to the same integer power and multiply by 8. The resulting interval is a check on the entire trajectory at the grid times. Its width bounds the error of either endpoint. This argument uses the particular scalar decay law and the known sign of the initial value. A pair of numerical answers for an arbitrary differential equation need not enclose its exact solution.
:::

::: check
Why must we check $x\equiv0$ after separating variables? For $a=2$, which positive steps give stable Euler decay and which preserve nonnegativity? Does stability guarantee accuracy?
:::
::: answer
Division by $x$ removed a valid equilibrium. Stability requires $0<h<1$. Nonnegativity requires $0<h\le0.5$ for nonnegative starts. A stable but coarse method can have substantial finite-time error, and an alternating stable method can violate nonnegative-state requirements.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| A definite integral is an antiderivative. | A fixed definite integral is a number. An antiderivative is a function. |
| Signed integral equals total area. | Opposite signs cancel; integrate absolute value for area. |
| Substitution changes only the expression. | Retain derivative factors, domains and transformed bounds. |
| Finite cutoffs prove improper convergence. | Their limit can diverge. |
| Density height must stay below one. | Interval integrals are probabilities; height has reciprocal units. |
| Matching quadrature grids prove accuracy. | Both can miss an unsampled feature. |
| Stable continuous decay guarantees a stable simulation. | Euler stability depends on $ah$. |
| Stable Euler means nonnegative and accurate. | Check those properties separately. |

## Three reproducible labs {#labs}

### Lab 1 · Quadrature rates and analytic bounds {#lab1}

{{LAB:lab1}}

Derive both derivative bounds for $x^4$ before running. Compare refinement ratios, note the final rounding allowance, and explain why odd Simpson subinterval counts are rejected. Repeat the comparison with the sine function. Which derivative bounds change?

### Lab 2 · Density heights, normalisation and improper integrals {#lab2}

{{LAB:lab2}}

Explain the all-domain nonnegativity proof for the linear family, calculate its exact total and interval masses, and compare the weighted integral with $2/3$. The improper examples use exact antiderivative formulas at finite cutoffs; prove their limiting claims separately.

### Lab 3 · Decay stability and fixed-time refinement {#lab3}

{{LAB:lab3}}

Classify each factor before running, compare the exact value at each trace's own final time, and identify the stable sign-violating step. In the second table the final time stays one while the mesh shrinks. Explain what each experiment establishes and what it does not.

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 are required. Optional Exercises 13–14 add 35 minutes beyond the ten-hour core schedule.

::: exercise #e1 level=1 kind=calculation minutes=6
For $f(x)=x$ on $[0,1]$, compute the left and right sums with four equal subintervals, their gap and the limiting integral.
:::
::: solution
Each width is $1/4$. The left heights $0,1/4,1/2,3/4$ sum to $3/2$, giving $3/8$ after multiplication by the width. The right heights sum to $5/2$, giving $5/8$. The gap is $1/4$. In general $(n-1)/(2n)$ and $(n+1)/(2n)$ both converge to $1/2$.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
Accumulate the rate $3t^2$ from time 0 to time 2. Find the final position if the initial position is 5.
:::
::: solution
The increment is $[t^3]_0^2=8$. The position at time $t$ is $5+t^3$, giving a final position of 13. The constant records the initial position and contributes nothing to the velocity.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
Evaluate $\int_1^2 2xe^{x^2}\,dx$ with explicit transformed bounds.
:::
::: solution
Put $u=x^2$. Then $du=2x\,dx$ and the endpoints become 1 and 4. The result is $\int_1^4e^u\,du=e^4-e$. Differentiating $e^{x^2}$ verifies the antiderivative in the original variable.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
Compute the limits for the integrals of $x^{-3/2}$ on $(0,1]$ and $[1,\infty)$. Which integrals converge?
:::
::: solution
Near zero, $\int_\varepsilon^1 x^{-3/2}\,dx=2(\varepsilon^{-1/2}-1)\to\infty$, so the first integral diverges. At infinity, $\int_1^R x^{-3/2}\,dx=2(1-R^{-1/2})\to2$, so the second converges.
:::

::: exercise #e5 level=2 kind=proof minutes=14
For continuous $f$ and $A(x)=\int_a^x f(t)\,dt$, use an error inequality to prove $A'(x)=f(x)$ at an interior point.
:::
::: solution
The error is $\frac1h\int_x^{x+h}(f(t)-f(x))\,dt$. Given $\varepsilon>0$, continuity makes $|f(t)-f(x)|<\varepsilon$ throughout the segment for sufficiently small $|h|>0$. The error has magnitude at most $\varepsilon|h|/|h|=\varepsilon$ even for negative $h$. Therefore the difference quotient converges to $f(x)$.
:::

::: exercise #e6 level=2 kind=proof minutes=14
Derive definite integration by parts from the product rule and use it to evaluate $\int_0^1 xe^x\,dx$.
:::
::: solution
For continuously differentiable functions, integrate $(uv)'=u'v+uv'$ to obtain $\int_a^b uv'\,dx=[uv]_a^b-\int_a^b u'v\,dx$. Take $u=x$ and $v=e^x$. The answer is $[xe^x]_0^1-[e^x]_0^1=e-(e-1)=1$.
:::

::: exercise #e7 level=2 kind=proof minutes=14
For $a,h>0$, find when Euler applied to $x'=-ax$ gives decay to zero from every initial value. When does it preserve nonnegative states?
:::
::: solution
Euler gives $x_k=(1-ah)^k x_0$. Decay occurs for every initial value exactly when $|1-ah|<1$, equivalent to $0<ah<2$. At magnitude 1 nonzero states never decay, and above 1 their magnitudes grow. Nonnegative states remain nonnegative precisely when $1-ah\ge0$, hence $0<ah\le1$.
:::

::: exercise #e8 level=2 kind=application minutes=10
Normalise $q(x)=x$ on $[0,1]$, zero elsewhere. Compute the mass on $[1/4,3/4]$, the density at 1 and the first moment.
:::
::: solution
We have $q\ge0$ and $Z=\int_0^1 x\,dx=1/2$, giving $p(x)=2x$ on the interval. Its mass on the requested subinterval is $[x^2]_{1/4}^{3/4}=1/2$. The height $p(1)=2$ is a density value. The first moment is $\int_0^1 2x^2\,dx=2/3$.
:::

::: exercise #e9 level=2 kind=application minutes=10
Normalise $e^{-3x}$ on $x\ge0$. Compute the mass on $[0,1]$ and the first moment, checking the boundary at infinity.
:::
::: solution
The integral is $Z=1/3$, so $p(x)=3e^{-3x}$ for $x\ge0$. The interval mass is $1-e^{-3}$. Integration by parts gives $\int_0^R xp(x)\,dx=1/3-(R+1/3)e^{-3R}$. Since $e^{3R}\ge9R^2/2$ for $R>0$, the last term tends to zero and the moment tends to $1/3$.
:::

::: exercise #e10 level=2 kind=application minutes=10
For $x^4$ on $[0,1]$ with $n=20$ equal subintervals, compute $h$ and the trapezoidal and Simpson error bounds. Which errors do they cover?
:::
::: solution
With $h=0.05$, the derivative bounds $M_2=12$ and $M_4=24$ give $h^2=0.0025$ and $24(0.05)^4/180\approx8.33\times10^{-7}$ respectively. These are bounds for truncation in exact arithmetic. Function evaluation and rounding can add further error. Simpson's rule applies because 20 is even.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=10
A program cancels symmetric cutoffs of $1/x$ on $[-1,1]$ and declares the ordinary improper integral zero. Repair the claim and explain why the function cannot be a probability density on this interval.
:::
::: solution
Each side separately diverges, so the ordinary improper integral does not exist. Symmetric cutoffs define a distinct principal value of zero. The function also changes sign. Neither that principal value nor division by it yields a nonnegative unit-mass density. Check separate limits, nonnegativity and a finite positive normalising integral.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=10
A derivation divides $x'=-2x$ by $x$ and loses a solution. A simulation with $h=0.8$ claims that stable decay guarantees a nonnegative, accurate answer. Repair both arguments.
:::
::: solution
Substitution verifies the missing equilibrium $x\equiv0$. The Euler factor is $1-2(0.8)=-0.6$. Its magnitude is below one, but a positive initial value becomes negative at the first step. Starting at 1, the numerical value after one step is $-0.6$ while the exact value is $e^{-1.6}\approx0.202$.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Prove $(1-aT/n)^n\to e^{-aT}$ for fixed $a,T>0$. Explain the difference between this limit and fixed-step, long-time stability.
:::
::: solution
For sufficiently large $n$, let $z=aT/n<1/2$. Taylor's theorem gives $\ln(1-z)=-z+O(z^2)$ since the second derivative is bounded on $[0,1/2]$. Then $n\ln(1-aT/n)=-aT+O(1/n)\to-aT$. Exponentiating proves the limit. Here $h=T/n$ shrinks at fixed $T$. Holding $h$ fixed instead gives powers of a constant factor $1-ah$ as the final time grows.
:::

::: exercise #e14 level=3 kind=extension minutes=20
For $q(x)=x^{-p}$ on $(0,1)$ and zero elsewhere, determine when it can be normalised and derive the first moment.
:::
::: solution
The normalising integral is finite exactly for $p<1$, with $Z=1/(1-p)$. The density on $(0,1)$ is $(1-p)x^{-p}$. Its first moment is $(1-p)\int_0^1 x^{1-p}\,dx=(1-p)/(2-p)$, since $1-p>0$. The case $p=1$ diverges logarithmically, and larger $p$ give a divergent power at zero.
:::

## Ten-question self-check {#quiz}

```quiz
? What is a definite integral with fixed endpoints?
- [x] A number obtained as the limit of sums of signed contributions
- [ ] Always a function family with arbitrary constant
- [ ] Always the maximum integrand height
> Antiderivatives are functions; a definite integral is a signed accumulated quantity for stated bounds.

? What follows if the signed integral is zero?
- [ ] The function is zero everywhere
- [x] The net contribution is zero, even if the function takes nonzero values
- [ ] Total geometric area must be zero
> On $[-1,1]$, $f(x)=x$ has zero signed integral and positive absolute area.

? For continuous $f$, what is $\frac{d}{dx}\int_0^{x^2} f(t)\,dt$?
- [ ] $f(x^2)$
- [ ] $f(x)$
- [x] $2x f(x^2)$
> The fundamental theorem supplies the endpoint value and the chain rule supplies the endpoint derivative.

? What must you account for when substituting in a definite integral?
- [x] Integrand, derivative factor and bounds
- [ ] Only the name of the variable
- [ ] The answer's sign can be discarded
> Transformed bounds and orientation are part of the chain-rule identity.

? Every finite cutoff of an improper integral is finite. What follows?
- [ ] Its improper limit necessarily converges
- [x] Only those cutoff integrals are finite; examine the limit
- [ ] Its total mass is automatically one
> For $1/x$ on $(0,1]$, the finite cutoff integrals diverge as the cutoff approaches zero.

? A normalised density has height two at a point. Is that invalid?
- [ ] Yes, all densities must be at most 1
- [ ] Yes, the point has probability two
- [x] No; interval probabilities are integrals, while height has reciprocal units
> The density $2x$ on $[0,1]$ has total mass one and height two at 1.

? What do the composite Simpson rule and its stated error bound require?
- [x] A positive even number of equal subintervals and a bound on the continuous fourth derivative
- [ ] Any odd mesh with an unchanged weighting pattern
- [ ] Only bounded sampled heights for the fourth-order certificate
> Two-subinterval panels and smoothness support the stated method and error result.

? For $x'=-ax$ with $a,h>0$, when does forward Euler converge to zero from every initial value?
- [ ] Every positive $h$
- [x] $0<ah<2$
- [ ] Only when the exact model is unstable
> The recurrence factor $1-ah$ must have magnitude below one.

? For $1<ah<2$ and a positive initial state, what happens?
- [ ] Positive monotone decay at every step
- [ ] Guaranteed exact continuous values
- [x] Alternating signs with shrinking magnitude
> Stability and nonnegative-state preservation are distinct; finite-time accuracy needs a further comparison.
```

<div class="free-response" data-free-response data-key="math-series:m17:q10">
<label for="q10-response">10. State a density normalisation and interval-mass calculation for q(x)=x on [0,1]. Then derive the forward Euler factor for x′ = −ax with a > 0, its stability region and nonnegativity region, and distinguish fixed-time refinement from fixed-step long-time decay.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Include support, positivity, integral, recurrence and separate numerical checks."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I distinguished height from mass and stability from state constraints and accuracy.</label>
</div>

::: answer
On $[0,1]$, $q\ge0$ and $Z=1/2$, giving $p(x)=2x$. The mass on $[u,v]\subseteq[0,1]$ is $v^2-u^2$, while $p(1)=2$ is a height. For $x'=-ax$ with $a,h>0$, the Euler factor $1-ah$ gives decay for $0<ah<2$ and preserves nonnegative states for $0<ah\le1$. At fixed $T$, taking $h=T/n\to0$ gives endpoint convergence to $x_0e^{-aT}$. At fixed $h$ and increasing step count we study long-time stability.
:::

## Guided reading {#reading}

Read integration, improper limits and differential-equation selections in the primary [MIT OpenCourseWare calculus course](https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/). Consult [NIST's quadrature formulas](https://dlmf.nist.gov/3.5) for the stated trapezoidal and Simpson remainder conventions. The accumulation, substitution, normalisation and decay derivations above are original lesson arguments.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Definite integral and fundamental theorem: which limit and continuity hypotheses connect accumulation to a rate? |
| Session 4 · 20 minutes | Improper integrals and decay: which limit is taken, and which numerical step changes stability? |

## Review and next steps {#summary}

Construct a Riemann sum, explain why continuity on a closed bounded interval gives integrability and derive both parts of the fundamental theorem of calculus. Evaluate one integral by substitution and another by parts, checking the bounds and boundary terms. Analyse one convergent and one divergent improper integral, normalise a density and state the smoothness assumptions for each quadrature rule.

**Exit task:** For $x'=-3x$ and $x(0)=2$, the exact solution is $2e^{-3t}$. Euler gives decay for $0<h<2/3$ and preserves nonnegative states for $0<h\le1/3$. Choose a stable step that produces alternating signs. Then refine the mesh at a fixed final time and explain the difference between the two experiments.

**Ready to move on:** you can distinguish continuous mathematical models, accumulated quantities and finite numerical approximations. Multivariable derivatives next extend local sensitivity and chain dependencies to vectors, matrices and automatic differentiation. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| Partition / mesh / tag | Subintervals / maximum width / sampled point | 分割、网格尺度、标记点 |
| $\int_a^b f$ and $F+C$ | Definite integral and family of antiderivatives | 定积分、原函数族 |
| Fundamental theorem | Derivative–accumulation connection under hypotheses | 微积分基本定理 |
| Substitution / parts | Chain-rule / product-rule integration transformations | 换元、分部积分 |
| Improper / principal value | Separate endpoint limits / specified symmetric limit | 反常积分、主值 |
| $Z$ / $p=q/Z$ | Finite positive normalising integral / unit-mass density | 归一化常数、密度 |
| Quadrature / trapezoid / Simpson | Weighted finite approximation and mesh rules | 求积、梯形、辛普森 |
| ODE / equilibrium | Continuous state equation / constant solution | 常微分方程、平衡解 |
| Euler / stability / positivity | Tangent-step simulation / decay of modes / admissible signs | 欧拉、稳定性、非负性 |
