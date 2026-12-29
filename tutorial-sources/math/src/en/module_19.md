## An optimisation claim needs an objective and assumptions {#start}

A gradient tells us which way a function increases locally. How far can we step in the opposite direction? We will derive a safe step size, find its exact limit for quadratics and test what a stopping rule actually tells us about the answer.

**Prerequisites.** Review symmetric eigenmodes and positive-definite quadratic forms in [Module 13](module_13_EN.html#s1) and column gradients, Hessians and loss reductions in [Module 18](module_18_EN.html#s2). The descent proof uses the mean value theorem from Module 16. The final argument about Newton's method also uses integration along a segment from Module 17. The labs use NumPy.

## Objectives, domains and attainment {#s1}

We want to minimise an objective $f(x)$ over a nonempty domain $D$. In an unconstrained problem the domain is often $\mathbb R^n$ or a natural open domain such as the positive inputs of a logarithm. A **global minimiser** $x_*\in D$ satisfies $f(x_*)\le f(x)$ for every $x\in D$. The **infimum** is the greatest lower bound of the objective values, possibly $-\infty$ in the extended real numbers. Even a finite infimum may be unattainable.

On the open interval $(0,1)$, the function $f(x)=x$ has infimum 0. We can approach the value at will by choosing $x=1/n$ with $n>1$, yet no feasible input attains it. Similarly $e^x$ on $\mathbb R$ approaches zero as $x\to-\infty$ without ever reaching it. A continuous function on a nonempty compact domain does attain its minimum by the extreme value theorem.

A local minimiser compares feasible points within some neighbourhood; its objective value may be higher than at a feasible point farther away. Strict local minimality uses strict inequality for nearby distinct feasible points. A stationary point is an interior differentiable point with zero gradient and is only a candidate. A boundary minimiser may instead have a nonzero gradient, and a kink minimiser may lack a classical gradient. Section 4 separates these cases, while the next module develops constraints and their boundary conditions systematically.

::: worked title="A well-defined quadratic problem with a unique answer"
Consider $f(x)=\tfrac12 x^\top Ax-b^\top x$ on $\mathbb R^2$ with

$$
A=\begin{pmatrix}3&1\\1&3\end{pmatrix},\qquad b=\begin{pmatrix}2\\-1\end{pmatrix}.
$$

The eigenvalues of the symmetric matrix $A$ are 2 and 4, so it is positive definite. Solving $Ax_*=b$ gives $x_*=(7/8,-5/8)^\top$. Expanding $f(x_*+h)$ cancels the term linear in $h$, leaving $f(x_*+h)-f(x_*)=\tfrac12 h^\top Ah>0$ for $h\ne0$. Thus $x_*$ uniquely minimises $f$ and $f(x_*)=-19/16$. This argument certifies the solution independently of any algorithm used to find it.
:::

Objective scale matters. Multiplying $f$ by a positive constant preserves its minimisers but scales its gradient and Hessian, so a fixed step size or gradient tolerance changes meaning. Adding a constant preserves every derivative and minimiser while altering reported objective values. Two training logs cannot be compared without their reductions and scales; a low numerical objective does not alone imply accurate parameters or good predictions. Mathematical optimisation error is also different from model generalisation, which later statistical modules address.

Coordinate changes have related but distinct effects. If $z=Sx$ for invertible $S$ and the objective is re-expressed as $g(z)=f(S^{-1}z)$, feasible points and minimisers correspond exactly. Euclidean gradient steps in $z$ generally map back to a matrix-scaled update in $x$, not the original scalar-step gradient method. If only some terms are transformed, such as features without adjusting a penalty, the objective itself may change. Specify whether a scaling is a reparameterisation of one problem or a new modelling choice.

An implementation should state its initial point, step selection, accepted objective and termination quantity. A maximum iteration count terminates an attempt; a small update, gradient norm or objective change can certify solution accuracy only if we can bound the error in terms of that quantity. The labs provide counterexamples before any broad claim about practical neural-network training. Numerical success on a handful of starts does not establish an unconditional global guarantee for arbitrary nonconvex objectives.

::: check
Does a finite infimum guarantee an attained minimiser? Does positive objective scaling preserve a fixed gradient-tolerance interpretation? Why state the natural domain in an unconstrained problem?
:::
::: answer
The function $x$ on $(0,1)$ and the exponential on $\mathbb R$ both have unattained infimum zero. Scaling changes the meaning of a derivative threshold. A step outside the positive half-line can make the next logarithm undefined.
:::

## Convexity and Jensen's inequality {#s2}

A set $D$ is **convex** if it contains $(1-t)x+ty$ for every $x,y\in D$ and $t\in[0,1]$. A real function $f$ on a convex domain is **convex** when

$$
f((1-t)x+ty)\le(1-t)f(x)+tf(y).
$$

The graph along each segment lies on or below the chord connecting the endpoint values. Strict convexity requires a strict inequality whenever $x\ne y$ and $0<t<1$.

::: worked title="Squared norms are convex by an exact identity"
Expand both sides to verify

$$
\|(1-t)x+ty\|^2=(1-t)\|x\|^2+t\|y\|^2-t(1-t)\|x-y\|^2.
$$

For $0<t<1$ and $x\ne y$ the last quantity subtracted is positive. Hence the squared Euclidean norm is strictly convex. The calculation also tells us the exact distance in objective value below the chord.
:::

The finite form of **Jensen’s inequality** extends the two-point definition. For nonnegative weights $\alpha_i$ summing to one and points $x_i$ in the convex domain, $f(\sum_i\alpha_i x_i)\le\sum_i\alpha_i f(x_i)$. To prove this by induction for $k$ points, remove zero weights and group the first $k-1$ points into their weighted average. Apply the two-point inequality to this average and the last point, then use the induction hypothesis with the earlier weights divided by their sum. If the earlier sum is zero, only the last point contributes and equality holds. The probabilistic version for expectations needs further assumptions about the distribution and integrability.

For differentiable $f$ on an open convex domain, convexity is equivalent to the supporting inequality

$$
f(y)\ge f(x)+\nabla f(x)^\top(y-x).
$$

Indeed, convexity gives $[f(x+t(y-x))-f(x)]/t\le f(y)-f(x)$ for $0<t<1$. Let $t\downarrow0$. Conversely, suppose the supporting inequality holds for all pairs. Use it at $z=(1-t)x+ty$ to bound both $f(x)$ and $f(y)$ below. Weight those bounds by $1-t$ and $t$. The gradient terms sum to zero since $(1-t)(x-z)+t(y-z)=0$, leaving the convexity inequality.

A twice continuously differentiable function $f$ on an open convex domain is convex exactly when its Hessian $H$ is positive semidefinite everywhere. To see sufficiency, put $d=y-x$ and restrict $f$ to the segment $x+td$. Its second derivative is $d^\top H(x+td)d\ge0$. The mean value theorem shows that the first derivative is nondecreasing and hence that the slope of the whole chord is at least the derivative at $t=0$. This gives the supporting inequality. Conversely, convexity makes the symmetric second difference $f(x+td)-2f(x)+f(x-td)$ nonnegative for sufficiently small $t$. Divide by $t^2$ and take the limit to obtain $d^\top H(x)d\ge0$ in every direction. A positive semidefinite Hessian at one point alone gives only local curvature information.

For $\mu>0$, call $f$ **strongly convex** with parameter $\mu$ if $x\mapsto f(x)-\tfrac{\mu}{2}\|x\|^2$ is convex. For differentiable $f$ on an open convex domain, the supporting inequality for this modified function rearranges to

$$
f(y)\ge f(x)+\nabla f(x)^\top(y-x)+\tfrac{\mu}{2}\|y-x\|^2.
$$

For a $C^2$ function on an open convex domain the condition is equivalent to $H(x)\succeq\mu I$ everywhere. Strict convexity alone provides no such uniform margin. For instance $x^4$ has a strictly increasing derivative on $\mathbb R$, yet its second derivative is zero at the origin.

Nonnegative sums of convex functions and affine composition preserve convexity by applying the defining inequalities. A negative multiple can reverse the inequality, so weights need their sign condition. The maximum of finitely many convex functions is convex: each function's segment value is bounded by a weighted endpoint value, and then by the weighted maxima. This explains why useful convex objectives can have nonsmooth boundaries; first-order smooth methods need the additional differentiability conditions stated in their own guarantees.

::: figure #fig-19-1
Convex chord inequalities, supporting tangents and a uniform strong-convexity margin are distinct assertions with different hypotheses.
:::

::: check
Is every convex function smooth? Is a positive-definite Hessian at one point a global convexity proof? What extra condition makes the squared loss $\|Xw-y\|^2$ strictly convex in $w$?
:::
::: answer
Absolute value is a nonsmooth convex counterexample. The $C^2$ criterion requires a positive semidefinite Hessian throughout the open convex domain. For squared loss, the Hessian $2X^\top X$ is positive definite if $X$ has full column rank. Otherwise a nonzero vector in its kernel gives a flat line, ruling out strict convexity.
:::

## From stationarity to global optimality {#s3}

At an interior differentiable local minimiser, every directional first-order rate is zero, so the gradient vanishes. For $C^2$ objectives, a positive-definite Hessian at a stationary point gives a strict local minimum; a negative-definite Hessian gives a maximum; an indefinite Hessian gives a saddle. These follow from the second-order model and its uniform remainder control. A semidefinite Hessian with zero directions is inconclusive: higher-order terms may decide either way. These tests classify neighbourhood behaviour, not arbitrary distant points.

::: worked title="A stationary saddle and a whole line of minimisers"
At the origin, $f(x,y)=x^2-y^2$ has zero gradient and an indefinite Hessian $\operatorname{diag}(2,-2)$. Moving away along the $x$ axis increases the value, whereas moving along the $y$ axis decreases it. The origin is a saddle. For $g(x,y)=x^2-2x=(x-1)^2-1$, the Hessian $\operatorname{diag}(2,0)$ is singular and every point $(1,y)$ minimises globally with value $-1$. Here one direction is flat. By contrast, $x^4-y^4$ has zero Hessian at its saddle. The gradient alone cannot distinguish these outcomes.
:::

Convexity changes the certificate. If a differentiable convex objective on an open convex domain has $\nabla f(x_*)=0$, its supporting inequality gives $f(y)\ge f(x_*)$ for every feasible $y$, so the point is globally optimal. Every local minimiser of a convex function is also global even without differentiability: a lower distant value would force lower values on arbitrarily short segments leaving the alleged local minimum. Strict convexity makes an attained minimiser unique, since two distinct equal minima would have a strictly lower midpoint. None of these properties by itself guarantees that a minimiser exists on an open or unbounded domain.

Suppose $f$ is differentiable and $\mu$-strongly convex with an unconstrained minimiser $x_*$. Add the supporting inequalities from $x$ to $x_*$ and back. Using $\nabla f(x_*)=0$ gives $\nabla f(x)^\top(x-x_*)\ge\mu\|x-x_*\|^2$. Cauchy–Schwarz yields the first bound below, with equality at $x=x_*$. For the second, put $g=\nabla f(x)$ and complete the square. The lower model $g^\top h+\mu\|h\|^2/2$ is bounded below by $-\|g\|^2/(2\mu)$, including at $h=x_*-x$.

$$
\|x-x_*\|\le\frac{\|g\|}{\mu},\qquad 0\le f(x)-f(x_*)\le\frac{\|g\|^2}{2\mu}.
$$

Try $f(x)=10^{-12}(x-100)^2$. At $x=0$ the gradient magnitude is $2\times10^{-10}$, far below a tolerance of $10^{-6}$, yet the minimiser is 100 units away. With $\mu=2\times10^{-12}$ the distance bound gives exactly 100. The objective gap is only $10^{-8}$. Decide whether an application needs a small objective gap or an accurate parameter before choosing a stopping rule.

For a differentiable convex function, we need additional information about scale to turn a small gradient into a bound on the objective gap. The supporting inequality gives $f(x)-f(x_*)\le\nabla f(x)^\top(x-x_*)\le\|\nabla f(x)\|\|x-x_*\|$. A known distance bound $R$ therefore gives $f(x)-f(x_*)\le R\|\nabla f(x)\|$. Without $R$ or stronger structure, the gradient norm alone gives no useful uniform bound. For nonconvex problems, we need to classify stationary points and seek separate evidence for global optimality.

Constraints further change necessary conditions. On $[0,\infty)$, $f(x)=x$ is minimised at zero with gradient one; feasible directions cannot point left, so the unconstrained zero-gradient condition is irrelevant. This lesson's global stationary certificate presumes an interior unconstrained minimiser and a convex domain where its supporting inequality applies. Next module will replace those assumptions with explicit constraint and multiplier conditions, rather than force a boundary optimum to have zero ordinary gradient.

::: check
When does zero gradient certify a global minimiser? Does strong convexity eliminate the need to check attainment? What converts a gradient tolerance into a distance certificate?
:::
::: answer
For a differentiable convex function on an open convex domain, a zero gradient certifies a global minimum. Strong convexity gives uniqueness if a minimum exists. We still need to check attainment, especially on open domains. With a uniform strong-convexity constant $\mu>0$ and an unconstrained minimiser $x_*$, the bound $\|x-x_*\|\le\|\nabla f(x)\|/\mu$ converts a gradient tolerance into a distance bound. Include an allowance for numerical error if the gradient is approximate.
:::

## Gradient steps, descent bounds and backtracking {#s4}

Gradient descent sets $x_{\rm new}=x-\eta\nabla f(x)$ with $\eta>0$. Even a direction of steepest local decrease can overshoot the minimum. To control finite steps, suppose $\nabla f$ is $L$-Lipschitz for some $L>0$ on a convex region containing the step. This means $\|\nabla f(v)-\nabla f(u)\|\le L\|v-u\|$ for **all** points $u,v$ in the region. The **descent lemma** then gives

$$
f(y)\le f(x)+\nabla f(x)^\top(y-x)+\tfrac L2\|y-x\|^2.
$$

To prove the lemma put $d=y-x$ and define $\phi(t)=f(x+td)-f(x)-t\nabla f(x)^\top d-\tfrac L2 t^2\|d\|^2$ for $0\le t\le1$. Its derivative is

$$
\phi'(t)=[\nabla f(x+td)-\nabla f(x)]^\top d-Lt\|d\|^2\le0
$$

by Cauchy–Schwarz and the Lipschitz bound. The mean value theorem gives $\phi(1)\le\phi(0)=0$, as required. The proof uses the bound along the entire segment.

::: worked title="A sufficient step interval from a finite-change bound"
Take $g=\nabla f(x)$ and $y=x-\eta g$. The lemma gives

$$
f(y)\le f(x)-\eta(1-L\eta/2)\|g\|^2.
$$

For $g\ne0$, any $0<\eta<2/L$ gives strict descent if the bound holds along the step. With $L=4$ and $\eta=0.2$, the coefficient is $0.2(1-0.4)=0.12$. Thus the decrease is at least $0.12\|g\|^2$. At $\eta=0.5$ the coefficient vanishes. Beyond that point even a quadratic can diverge.
:::

Suppose $f$ is bounded below by $m$, the same $L>0$ works on every step and the step size $\eta$ is fixed in this interval. Write $f_k=f(x_k)$ and $g_k=\nabla f(x_k)$. Summing the decreases gives

$$
\sum_{k=0}^{K-1}\|g_k\|^2\le \frac{f_0-m}{\eta(1-L\eta/2)}=:C.
$$

The smallest squared gradient norm among those $K$ iterates is at most $C/K$. If we continue indefinitely, the nonnegative series converges and $\|g_k\|\to0$. The iterates themselves need not converge, and a stationary point can be a saddle.

Now suppose $f$ is convex with a minimiser $x_*$ and set $\eta=1/L$. Write $e_k=x_k-x_*$ and $f_*=f(x_*)$. Expand the squared distance and use $g_k^\top e_k\ge f_k-f_*$ to get

$$
\|e_{k+1}\|^2\le\|e_k\|^2-\frac{2}{L}(f_k-f_*)+\frac{\|g_k\|^2}{L^2}.
$$

Descent bounds the last term by $2(f_k-f_{k+1})/L$. Rearranging gives $f_{k+1}-f_*\le (L/2)(\|e_k\|^2-\|e_{k+1}\|^2)$. Sum the first $K$ steps. The last gap is at most the average gap because the values decrease. Hence $f_K-f_*\le L\|e_0\|^2/(2K)$ for $K\ge1$.

Under $\mu$-strong convexity, Section 4 gives $\|g_k\|^2\ge2\mu(f_k-f_*)$. Substitution into the descent estimate at $\eta=1/L$ gives

$$
f_{k+1}-f_*\le(1-\mu/L)(f_k-f_*).
$$

Each step retains at most this fraction of the preceding gap. A curvature measurement at one point cannot establish the uniform bounds used here. For a positive-definite quadratic we can also track parameter error directly.

**Backtracking** can choose a step without a known global $L$. Choose a direction $p$ with $g^\top p<0$, an initial $\alpha>0$ and constants $0<\beta,c<1$. Repeatedly replace $\alpha$ by $\beta\alpha$ until the trial is in the domain and satisfies the **Armijo condition**

$$
f(x+\alpha p)\le f(x)+c\alpha g^\top p.
$$

At an interior point, differentiability gives $[f(x+\alpha p)-f(x)]/\alpha\to g^\top p<c g^\top p$ as $\alpha\downarrow0$. All sufficiently small positive trials therefore succeed in exact arithmetic. This proves termination of the line search. Global convergence of the outer iteration is a separate question.

::: figure #fig-19-2
A tangent direction and a finite-step upper model distinguish local descent from overshooting. Backtracking tests actual sufficient decrease.
:::

Practical line searches use a finite attempt limit and numerical tolerances. If no trial succeeds, report failure rather than mark the last rejected point accepted. A tiny accepted step may reflect steep curvature, domain restrictions or inaccurate direction information; movement alone does not certify a small gradient or solution error. State the accepted inequality and termination reason, especially when objective evaluations have rounding or simulation noise.

::: check
What hypotheses justify the descent lemma? Does vanishing gradient under a nonconvex descent theorem imply global optimality? Why must backtracking begin with a descent direction?
:::
::: answer
A Lipschitz gradient on the whole valid step segment supplies the bound. Iterates with vanishing gradients may approach saddles or other points that are not global minimisers. The strict negative directional rate is what makes sufficiently small Armijo trials succeed; an arbitrary direction lacks that argument.
:::

## Quadratic eigenmodes, conditioning and coordinate scaling {#s5}

Consider $f(x)=\tfrac12 x^\top Ax-b^\top x$ with $A$ symmetric positive definite. Its unique minimiser solves $Ax_*=b$, so $\nabla f(x)=A(x-x_*)$. Gradient descent sends $e_k=x_k-x_*$ to $e_{k+1}=(I-\eta A)e_k$. In an orthonormal eigenbasis each coefficient obeys

$$
c_{i,k+1}=(1-\eta\lambda_i)c_{i,k}.
$$

The iterates converge to the minimiser from **every** starting point exactly when each multiplier has magnitude below one. Since all $\lambda_i>0$, the exact interval for a constant step is $0<\eta<2/\lambda_{\max}$.

At $\eta=2/\lambda_{\max}$ a nonzero top component alternates in sign without shrinking. Above the boundary it grows. An initial error with no component in any unstable or neutral mode may still decay. At $\eta=0$ all errors persist. Compare the Euler factors in Module 17 with the matrix dynamics in Module 13.

::: worked title="Choosing the step that minimises the worst error multiplier"
For $A=\begin{pmatrix}3&1\\1&3\end{pmatrix}$ the extreme eigenvalues are $\mu=2$ and $L=4$. The interval is $0<\eta<0.5$. At $\eta=0.2$ the two factors are $0.6,0.2$. At $\eta=1/3$ they are $1/3,-1/3$. At $\eta=0.5$ they are $0,-1$, and at $\eta=0.55$ they are $-0.1,-1.2$. Lab 1 starts with a nonzero top component, exposing both failures. The step $1/3$ balances the endpoint magnitudes.
:::

Put $\rho=\max_i|1-\eta\lambda_i|$. Orthogonality gives $\|e_k\|\le\rho^k\|e_0\|$. Since $f_k-f_*=\tfrac12\sum_i\lambda_i c_{i,k}^2$, the gap is at most $\rho^{2k}(f_0-f_*)$. The absolute value of an affine function is convex, so its maximum on $[\mu,L]$ occurs at an endpoint. For $\eta\ge0$ we minimise $\max(1-\eta\mu,\eta L-1)$ where the decreasing and increasing lines meet. Thus

$$
\eta_*=\frac{2}{L+\mu},\qquad \rho_*=\frac{L-\mu}{L+\mu}=\frac{\kappa-1}{\kappa+1},\qquad \kappa=L/\mu.
$$

If $\mu=L$, one step of size $1/L$ solves the problem exactly.

For $A=\operatorname{diag}(1,100)$, a step of $1/L=0.01$ eliminates the stiff mode but leaves a multiplier of $0.99$ in the slow direction. After 200 steps a unit slow component is still $0.99^{200}\approx0.13398$. The balanced step $2/101$ reduces the worst factor to $99/101$, with sign changes in the stiff mode. A step of $0.1$ gives the stiff mode a multiplier of $-9$. Any nonzero component there grows despite progress in the other direction.

::: figure #fig-19-3
Separate eigenmodes reveal slow, oscillating and growing components. Conditioning determines how well one scalar step serves every direction.
:::

Let $z=Sx$ for invertible $S$ and define $h(z)=f(S^{-1}z)$. The transformed Hessian is $S^{-\top}AS^{-1}$. With $A=\operatorname{diag}(1,100)$, take $S=\operatorname{diag}(1,10)$ to make that Hessian the identity. A unit gradient step in $z$ solves the quadratic. Mapped back, the step is $x_{\rm new}=x-S^{-1}S^{-\top}\nabla f(x)$. The objective is unchanged under the substitution, but the matrix multiplying the original gradient changes how the algorithm moves. This is **preconditioning**.

For a singular symmetric positive-semidefinite $A$ there are two cases. If $b$ is in the column space of $A$, minimisers form $x_*+\ker A$. A suitable step damps the positive modes while preserving the initial null component. Otherwise some $n\in\ker A$ satisfies $b^\top n\ne0$. Then $f(tn)=-t b^\top n$ is unbounded below. Adding a diagonal term to the objective would change this problem.

::: widget name=descent
Choose a quadratic curvature preset and step size, then inspect its contour path, spectral multipliers and error after a fixed number of updates. Boundary or unstable factors remain visible.
:::

::: check
Why is the strict interval necessary for convergence of gradient descent on this quadratic from every starting point? Can an unstable eigenmode be hidden in one trace? Does rescaling coordinates preserve the original scalar-step gradient method?
:::
::: answer
An initial error along one eigenvector isolates its multiplier. A magnitude of at least one prevents convergence to the optimum from that start. A zero initial component can hide an unstable mode. Rescaling generally gives a preconditioned update in the original coordinates.
:::

## Newton steps, coordinate descent and stopping criteria {#s6}

Newton's method models $f$ by a quadratic near $x$. To find its stationary point solve $H(x)p=-g$ with $g=\nabla f(x)$ and $H=\nabla^2 f$. There is no need to form $H^{-1}$. If $H$ is positive definite and $g\ne0$, then $g^\top p=-p^\top Hp<0$. This justifies a sufficiently small step along $p$. Away from a solution the full step $x+p$ can leave the domain or increase the objective.

::: worked title="An exact quadratic step and a step towards a maximum"
For a positive-definite quadratic, $H=A$ and $g=A(x-x_*)$. Solving $Ap=-g$ gives $p=x_*-x$, so $x+p=x_*$ exactly. Now take $f(t)=t^4-3t^2$ at $t=0.1$. Here $g=-0.596$, $H=-5.88$ and $p\approx-0.101361$. The product $gp$ is positive. A full step approaches the local maximum at zero and increases the objective. Lab 3 switches to $-g$ and applies the Armijo test.
:::

For $f(x)=(x_1-1)^2$ at $(0,5)$, we have $H=\operatorname{diag}(2,0)$ and $g=(-2,0)^\top$. The Newton equation admits all steps $(1,s)$, of which $(1,0)$ has least norm. It reaches $(1,5)$, while the minimum-norm minimiser is $(1,0)$. With a singular Hessian the equation can also be inconsistent if $g$ lies outside its image. A least-squares step then needs an independent descent check.

One safeguard replaces $H$ by $H+\delta I$ with $\delta$ large enough to make it positive definite. This changes the local model for the step. Adding a penalty $\delta\|x\|^2/2$ to the objective would also add $\delta x$ to the gradient. These operations generally give different updates.

**Coordinate descent** holds all but one coordinate fixed. For a positive-definite quadratic, $f(x+t e_i)=f(x)+tg_i+t^2A_{ii}/2$ with $e_i$ the $i$th coordinate vector. Minimising gives $t=-g_i/A_{ii}$ and a decrease $g_i^2/(2A_{ii})$. In a cyclic sweep each coordinate uses the latest values. Updating all coordinates simultaneously from the old gradient produces a different method.

For $A=\begin{pmatrix}3&1\\1&3\end{pmatrix}$ and $b=(2,-1)^\top$, start at zero. First solve $3x_1=2$, giving $x_1=2/3$. The next coordinate solves $2/3+3x_2=-1$, giving $x_2=-5/9$. The optimum is $(7/8,-5/8)$. Newton reaches it in one coupled solve. A comparison of costs must account for what each iteration does.

::: figure #fig-19-4
Gradient, coordinate and Newton methods act on the same objective with different local models and costs; a Newton step also requires checks on curvature and descent.
:::

Why can the full Newton step converge **quadratically** near an interior minimiser $x_*$? Suppose in a ball around it that $H$ is $M$-Lipschitz in operator norm and $\|H(x)^{-1}\|\le B$. Write $e=x-x_*$. Integrating the derivative of the gradient along the segment and using $\nabla f(x_*)=0$ gives

$$
x+p-x_*=H(x)^{-1}\int_0^1 [H(x)-H(x_*+te)]e\,dt.
$$

The bracket has norm at most $M(1-t)\|e\|$. Thus $\|x+p-x_*\|\le BM\|e\|^2/2$. Start close enough that $BM\|e\|/2\le1/2$. The bound then shows that the error at least halves, keeping all later iterates inside the ball. This argument gives no guarantee of reaching that ball from a distant starting point.

Termination should name the accepted accuracy quantity. Objective change can be tiny because of rounding, flat directions or step damping. A small gradient can reflect objective scaling, as Lab 3 demonstrates. A small update can be manufactured by a tiny step. If strong convexity, a curvature interval or another error bound is proved, translate the computed residual into the requested distance or gap and include numerical error allowances. Otherwise report the actual residual, step and reason for stopping as evidence with its stated scope.

Optimising a training objective also does not settle predictive usefulness. The objective may be misspecified, data may differ at evaluation, and a mathematically global training minimiser can generalise poorly. Those are later modelling and statistical questions. Here the complete outcome is the ability to derive a method's update, check its domain and curvature assumptions, and distinguish a proved convergence statement from a finite numerical trace or useful heuristic.

::: worked title="A descending sequence with no finite destination"
Can exact gradient descent with a fixed, safe step drive the gradient to zero while the iterates escape to infinity? Consider the loss for a single positive observation in logistic regression. If its raw prediction score (logit) is $x$, then the loss is $f(x)=\log(1+e^{-x})$. This function is positive at every finite point. The smallest possible loss in the limit is zero, approached by sending $x$ to positive infinity.

Differentiate twice and put $r=e^x$. The first derivative is negative everywhere. The second derivative is positive and uniformly bounded because $(1+r)^2-4r=(1-r)^2\ge0$. Thus the function is strictly convex and a global smoothness constant is $1/4$.

$$
f'(x)=-\frac1{1+e^x},\qquad f''(x)=\frac{e^x}{(1+e^x)^2}\le\frac14.
$$

Start at zero and take a unit step on every iteration. This step is well inside the sufficient descent interval. The update adds $1/(1+e^{x_k})$ to $x_k$. The first update therefore gives $x_1=1/2$ and the second gives approximately $0.878$. Every increment is positive, and the increments shrink. Neither fact tells us whether their infinite sum is finite.

Suppose all the iterates were bounded above by some number $M$. Then each increment would be at least $1/(1+e^M)$, a fixed positive number. Adding this lower bound over $k$ steps would give $x_k\ge k/(1+e^M)$, eventually larger than $M$. This contradiction proves the sequence is unbounded. Since it increases, it tends to positive infinity. Consequently both the loss and the gradient magnitude tend to zero, exactly as the formulas predict.

A stopping rule based on a small gradient will eventually accept a finite logit. It can report that logit and the achieved loss. There is no finite best logit whose distance the rule could bound. If we add $\lambda x^2/2$ with $\lambda>0$, the new function tends to infinity in both directions and has second derivative at least $\lambda$. Now it has a unique minimiser, and a gradient residual for this revised objective really does control distance. The penalty changes the question being answered.
:::

::: check
Why check $g^\top p$ before using a Newton step? Does a minimum-norm step select a minimum-norm minimiser? What costs would you measure to compare Newton and gradient methods?
:::
::: answer
Negative curvature can give $g^\top p>0$, making the proposed direction uphill. A minimum-norm step can leave an arbitrary flat coordinate unchanged. Compare the costs of derivative evaluations, linear solves and any extra line-search evaluations.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| Finite infimum means an attained solution. | Open and unbounded domains can approach a bound without attaining it. |
| Convex means smooth. | Absolute value is convex with a kink. |
| Zero gradient is always a global certificate. | Convexity or other global evidence is required. |
| A descent direction permits every finite step. | Control the whole step and domain. |
| The boundary step $2/L$ always converges for the quadratic. | A top component can oscillate without decay. |
| One successful start proves stability. | Unexcited unstable modes can be hidden. |
| Newton always moves towards a minimum. | Indefinite curvature can produce an uphill direction. |
| Small movement or gradient always means accurate parameters. | Scaling, damping and flatness can defeat that interpretation. |

## Three reproducible labs {#labs}

### Lab 1 · Exact quadratic modes and a Newton solve {#lab1}

{{LAB:lab1}}

Derive the optimum, eigenvalues and each multiplier before running. Explain the boundary's persistent top mode, the oversized step's growth and the exact quadratic Newton result. The finite trace illustrates the interval just proved valid for all starts; it does not substitute for that proof.

### Lab 2 · Curvature, conditioning and coordinates {#lab2}

{{LAB:lab2}}

Predict the slow factor for a step of $0.01$, the balanced factors for $2/101$ and the unstable factor for $0.1$. Verify that the transformed Hessian is the identity and map the update back. Which matrix multiplies the original gradient?

### Lab 3 · Singular Hessians, non-descent directions and stopping errors {#lab3}

{{LAB:lab3}}

Compare the minimum-norm step with the minimiser it reaches. For the nonconvex example, check the sign of $g^\top p$ and verify that the replacement step passes the Armijo test. Derive the distance bound for the scaled objective. Explain which error criterion a small objective gap could satisfy even while parameters remain far from their target.

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 form the core. Exercises 13 and 14 add 35 minutes to the twelve-hour plan.

::: exercise #e1 level=1 kind=calculation minutes=7
For $f(x)=x^2$ on $(0,\infty)$ find the infimum, decide whether it is attained and give the largest strong-convexity constant. Explain how these facts fit together.
:::
::: solution
As $x\downarrow0$, $x^2\to0$, yet $x^2>0$ throughout the domain. Since $f''=2$, the largest constant is $\mu=2$. Strong convexity gives at most one minimiser. The missing endpoint prevents attainment here.
:::

::: exercise #e2 level=1 kind=calculation minutes=7
For $f(x)=x^2$, $x=0$, $y=2$ and $t=1/4$, compute the chord bound and the gap to the graph.
:::
::: solution
The mixture $(1-t)x+ty=1/2$ gives a function value of $1/4$. The chord height is $(3/4)0+(1/4)4=1$. Their difference $3/4$ agrees with $t(1-t)(x-y)^2$.
:::

::: exercise #e3 level=1 kind=calculation minutes=7
For a quadratic with Hessian eigenvalues $2,4$, find the constant gradient descent steps that converge to the minimiser from every start. Which step minimises the worst error multiplier in magnitude?
:::
::: solution
The interval is $0<\eta<2/4=0.5$. The balanced step $2/(2+4)=1/3$ gives factors $1/3,-1/3$ and worst magnitude $1/3$. At the upper boundary the top factor is $-1$. Beyond it a nonzero top component grows.
:::

::: exercise #e4 level=1 kind=calculation minutes=7
An unconstrained differentiable objective on $\mathbb R^n$ is strongly convex with $\mu=0.2$ and has a minimiser. If $\|\nabla f(x)\|=0.006$ exactly, bound the distance and the gap.
:::
::: solution
The distance is at most $0.006/0.2=0.03$. The gap is at most $0.006^2/(2\cdot0.2)=0.00009$. If the gradient is approximate, first add an upper bound on the norm of its error to the measured norm.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Prove a local minimiser of a convex function on a convex domain is global, without requiring differentiability.
:::
::: solution
If some feasible $y$ had $f(y)<f(x_*)$, convexity would give $f((1-t)x_*+ty)\le(1-t)f(x_*)+tf(y)<f(x_*)$ for every $0<t<1$. As $t\downarrow0$ these feasible points approach $x_*$, contradicting local minimality.
:::

::: exercise #e6 level=2 kind=proof minutes=15
Derive the descent lemma using the scalar comparison function, then give the gradient-step coefficient.
:::
::: solution
Set $d=y-x$ and $\phi(t)=f(x+td)-f(x)-t\nabla f(x)^\top d-Lt^2\|d\|^2/2$. Cauchy–Schwarz and the Lipschitz bound on the whole segment give $\phi'(t)\le Lt\|d\|^2-Lt\|d\|^2=0$. Hence $\phi(1)\le\phi(0)=0$. Substituting $d=-\eta g$ gives $f(x+d)\le f(x)-\eta(1-L\eta/2)\|g\|^2$. The decrease coefficient is positive for $0<\eta<2/L$.
:::

::: exercise #e7 level=2 kind=proof minutes=15
Prove the error recurrence for gradient descent on a quadratic with a symmetric positive-definite Hessian. Derive the exact interval of step sizes giving convergence from every starting point.
:::
::: solution
Since $Ax_*=b$, the gradient is $Ae$ and $e_{\rm new}=(I-\eta A)e$. In an orthonormal eigenbasis each coefficient is multiplied by $1-\eta\lambda_i$. Each magnitude must be below one, since we can start along any single eigenvector. This condition is also sufficient, by $\|e_k\|\le\rho^k\|e_0\|$ with $\rho=\max_i|1-\eta\lambda_i|$. Intersecting all the intervals gives $0<\eta<2/\lambda_{\max}$.
:::

::: exercise #e8 level=2 kind=application minutes=12
For $A=\begin{pmatrix}3&1\\1&3\end{pmatrix}$ and $b=(2,-1)^\top$, start at zero and minimise in the first coordinate, then the second. Compare with a full Newton step.
:::
::: solution
First solve $3x_1+x_2=2$ with $x_2=0$, giving $x_1=2/3$. Then solve $2/3+3x_2=-1$ to get $x_2=-5/9$. At this point the first equation no longer holds. Newton solves both equations simultaneously and gives $(7/8,-5/8)$ in one step.
:::

::: exercise #e9 level=2 kind=application minutes=12
For $f(x)=x^\top Ax/2$ with $A=\operatorname{diag}(1,100)$, choose $S$ so that $z=Sx$ makes the Hessian the identity. Map a unit step back to the original coordinates.
:::
::: solution
Take $S=\operatorname{diag}(1,10)$. Then $S^{-\top}AS^{-1}=I$. A unit gradient step in $z$ gives $x_{\rm new}=x-S^{-1}S^{-\top}Ax=x-\operatorname{diag}(1,0.01)Ax=0$. The matrix multiplying the gradient is $A^{-1}$.
:::

::: exercise #e10 level=2 kind=application minutes=12
For $f(t)=t^4-3t^2$ at $t=0.1$, determine whether the Newton direction descends. How could you safeguard the step?
:::
::: solution
We get $g=-0.596$, $H=-5.88$, $p=-g/H\approx-0.101360544$ and $gp\approx0.060410884>0$. The direction is uphill. Replace it by $p=-g=0.596$, then shrink $\alpha>0$ until $f(t+\alpha p)\le f(t)+c\alpha gp$ with $0<c<1$. Now $gp<0$ ensures that sufficiently small trials succeed.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=12
Gradient descent on a quadratic with Hessian eigenvalues $1,100$ converges at $\eta=0.1$ when the starting error contains only the first mode. Can we conclude that every start works?
:::
::: solution
The first factor is $0.9$, but the second is $-9$. The experiment never excites the second mode. Any nonzero second component grows. The interval valid for every start is $0<\eta<0.02$.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=12
For $10^{-12}(x-100)^2$ at $x=0$, a solver accepts a gradient norm below $10^{-6}$ and promises parameter error at most $0.01$. Check the promise and give a sufficient threshold. What else can go wrong with a flat quadratic?
:::
::: solution
The gradient norm $2\cdot10^{-10}$ passes the test. Dividing by $\mu=2\cdot10^{-12}$ gives the actual distance of $100$. A sufficient exact-gradient threshold is $\mu(0.01)=2\cdot10^{-14}$. In a flat direction even a zero gradient cannot identify a particular minimiser. A minimum-norm Newton step may preserve an arbitrary starting coordinate.
:::

::: exercise #e13 level=3 kind=extension minutes=15
For gradient descent on a quadratic whose Hessian eigenvalues lie in $[\mu,L]$ with $\mu>0$, derive the best constant step for the worst case over this interval and express its factor using $\kappa=L/\mu$.
:::
::: solution
For $\eta\ge0$ the maximum of $|1-\eta\lambda|$ on the interval is $\max(1-\eta\mu,\eta L-1)$. The first line decreases and the second increases, so their intersection gives the minimum. Solving yields $\eta=2/(\mu+L)$ and $\rho=(L-\mu)/(L+\mu)=(\kappa-1)/(\kappa+1)$. For $\mu=L$ this gives $\eta=1/L$ and $\rho=0$.
:::

::: exercise #e14 level=3 kind=extension minutes=20
For symmetric positive-semidefinite $A$, prove that the quadratic has a minimiser exactly when $b$ lies in the column space of $A$. Explain the behaviour of the null modes.
:::
::: solution
By symmetry the column space is $(\ker A)^\perp$. If $b$ lies outside it, choose $n\in\ker A$ with $b^\top n\ne0$. Then $f(tn)=-t b^\top n$ is unbounded below. Otherwise solve $Ax_*=b$. Expanding gives $f(x)-f(x_*)=(x-x_*)^\top A(x-x_*)/2\ge0$, with equality exactly on $x_*+\ker A$. Each gradient $Ax-b$ is orthogonal to $\ker A$, so gradient descent preserves the starting null component. With a suitable step the positive modes of the error decay.
:::

## Ten-question self-check {#quiz}

```quiz
? A function has a finite infimum on an open domain. What follows?
- [x] The lower bound need not be attained
- [ ] A minimiser necessarily exists
- [ ] Every stationary point is global
> Domain and attainment are separate. $x^2$ on positive inputs approaches zero without a feasible minimiser.

? Does convexity imply smoothness?
- [ ] Always
- [x] No; absolute value is convex with a kink
- [ ] Yes, on any bounded interval
> Convexity is a segment inequality, while differentiability is a local regularity property.

? When does an interior zero gradient certify global optimality here?
- [ ] For every differentiable function
- [ ] Whenever one finite difference is zero
- [x] For a differentiable convex objective on its convex domain
> The supporting inequality supplies the global comparison. Nonconvex zero gradients can be saddles or maxima.

? The gradient is $L$-Lipschitz along the whole step, with $L>0$. Which interval guarantees strict descent when $g\ne0$?
- [x] $0<\eta<2/L$
- [ ] Every positive step
- [ ] Only $\eta=2/L$
> The coefficient $\eta(1-L\eta/2)$ is positive on this interval. The bound is sharp for a positive-definite quadratic when $L$ is the largest Hessian eigenvalue.

? An unstable mode is absent from one initial error. What can happen?
- [ ] That absence proves stability from every starting point
- [x] The trace can converge while the universal guarantee fails
- [ ] The eigenvalue disappears from the objective
> Initial excitation and method stability are different properties.

? What changes when you multiply the objective by a positive constant?
- [ ] The set of minimisers necessarily changes
- [ ] Every suitable step and derivative tolerance stays the same
- [x] The gradient and Hessian scale, changing how step sizes and stopping tolerances should be interpreted
> Positive scaling preserves minimisers but rescales derivative information used by an algorithm.

? A Newton direction has $g^\top p>0$. What follows locally?
- [x] It is an uphill direction and needs a safeguard
- [ ] Every full step is globally optimal
- [ ] An indefinite Hessian is automatically convex
> Newton solves a local stationary quadratic model; it need not point towards a minimum when curvature is indefinite.

? What can you conclude from a minimum-norm Newton step on a flat quadratic?
- [ ] The resulting minimiser must have minimum norm
- [x] Only the selected step has that norm property; flat starting coordinates may remain
- [ ] The Hessian is invertible
> In Lab 3 the step $(1,0)$ takes $(0,5)$ to $(1,5)$. There are infinitely many minimisers.

? What additional information lets us use a small gradient to certify parameter accuracy?
- [ ] No other information
- [ ] A very small applied update alone
- [x] A valid error bound with its scale and problem assumptions
> With strong convexity the distance to an unconstrained minimiser is at most $\|g\|/\mu$. A tiny $\mu$ can leave a large error despite a tiny gradient.
```

<div class="free-response" data-free-response data-key="math-series:m19:q10">
<label for="q10-response">10. For a quadratic with a symmetric positive-definite Hessian, derive the gradient descent error recurrence, the step interval for convergence from every start and a norm bound. Then explain why a nonconvex zero-gradient report or a small scaled gradient does not supply the same global accuracy certificate.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State curvature, eigenmodes, strict bounds, excitation and the requested error quantity."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I separated objective assumptions, finite traces and termination certificates.</label>
</div>

::: answer
For symmetric positive-definite $A$ with $Ax_*=b$, the error satisfies $e_{k+1}=(I-\eta A)e_k$. The factors $1-\eta\lambda_i$ all have magnitude less than one exactly for $0<\eta<2/\lambda_{\max}$. With $\rho=\max_i|1-\eta\lambda_i|$, we have $\|e_k\|\le\rho^k\|e_0\|$. At the upper boundary a top mode can persist. A trace missing this mode cannot test it. Nonconvex stationary points may be saddles. For a strongly convex objective, the bound $\|g\|/\mu$ depends on the scale of the gradient and the strong-convexity constant together.
:::

## Guided reading {#reading}

Use convex-function and unconstrained-minimisation selections in the authors' [Convex Optimization companion](https://web.stanford.edu/~boyd/cvxbook/). The proofs above derive the particular supporting, descent and spectral bounds used by this lesson, and its labs make each numerical convention explicit.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Convexity and supporting inequalities: what is global, what is local, and which regularity is required? |
| Session 4 · 20 minutes | Unconstrained methods and line search: what makes a direction descend, a step acceptable and a stopping quantity interpretable? |

## Review and next steps {#summary}

Prove that a chosen function is convex and that every local minimum of a convex function is global, derive the Lipschitz-gradient decrease bound, and analyse each quadratic eigenmode. Contrast gradient, cyclic coordinate and Newton updates with their costs and safeguards.

**Exit task:** For $A=\operatorname{diag}(1,100)$ derive the interval $0<\eta<0.02$, the balanced step $2/101$ and its norm factor $99/101$. Why can $\eta=0.1$ work for an initial error along the first eigenvector? How does coordinate scaling change the update?

**Ready to move on:** you can connect optimisation behaviour to stated objective, domain and curvature assumptions. Constrained optimisation next adds feasible directions, multipliers, KKT conditions and dual bounds. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| Infimum / minimiser | Greatest lower bound / feasible point attaining the minimum | 下确界、极小点 |
| Convex / strict / strong | Chord inequality / strict chords / uniform quadratic margin | 凸、严格凸、强凸 |
| $L$ / $\mu$ | Gradient smoothness bound / strong-convexity margin | 光滑常数、强凸常数 |
| $\eta$ / Armijo | Step scale / sufficient-decrease acceptance | 步长、充分下降 |
| $\rho$ / $\kappa$ | Worst mode magnitude / curvature ratio | 收缩因子、条件数 |
| Preconditioning | Matrix-scaled update under a chosen coordinate metric | 预条件 |
| Newton / coordinate step | Coupled curvature solve / one-coordinate minimisation | 牛顿、坐标下降 |
| $g^\top p$ / termination | Directional rate / stated finite stopping decision | 方向变化率、终止 |
