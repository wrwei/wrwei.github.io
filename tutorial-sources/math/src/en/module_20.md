## A solver must respect the problem's feasible set {#start}

A training loss, resource budget or scheduling objective becomes a different problem when constraints are added. A boundary optimum can have a nonzero ordinary gradient. A multiplier is useful only with the correct sign convention, feasibility conditions and theorem assumptions. This lesson develops explicit certificates, derives projections and dual bounds, and shows why a stationary report or finite penalty does not automatically solve a constrained problem.

**Prerequisites.** [Module 19](module_19_EN.html#s2) supplies supporting inequalities, curvature bounds and gradient descent. [Module 18](module_18_EN.html#s2) supplies gradients and Jacobians. The labs use NumPy. We write inequalities as $g_i(x)\le0$ and add $+\lambda_i g_i(x)$ to the Lagrangian, with $\lambda_i\ge0$.

## Feasible sets, active constraints and nearest points {#s1}

A constrained minimisation problem asks us to minimise $f(x)$ subject to $x\in D$, $g_i(x)\le0$ and $h_j(x)=0$. Here $D$ is the common domain on which the objective and all the constraints are defined. The **feasible set** $C$ contains exactly the points satisfying every restriction. An infeasible point cannot solve this original, or **primal**, problem, however attractive its objective value. A feasible set may be empty, disconnected, unbounded or a lower-dimensional surface; these properties affect both existence and methods. A continuous objective on a nonempty compact set $C$ attains a minimum, while closedness alone does not suffice on an unbounded set.

An inequality is active at a feasible point $x$ when $g_i(x)=0$ and inactive when $g_i(x)<0$. Equality constraints are always imposed, rather than being switched on by a solver. For the box $0\le x_i\le 1$, write the lower restriction as $-x_i\le 0$ and the upper as $x_i-1\le 0$. Their gradients are $-e_i$ and $+e_i$. Reversing one restriction without reversing its multiplier convention changes the stationarity equation. Redundant descriptions can give the same feasible set $C$ with different, even nonunique, multiplier representations.

Consider a feasible curve $\gamma(t)$ for $t\ge0$ with $\gamma(0)=x$ and right derivative $d$ at zero. For an active differentiable constraint, $g_i(\gamma(t))\le g_i(x)=0$ implies $\nabla g_i(x)^\top d\le0$. Equalities require $\nabla h_j(x)^\top d=0$. These are necessary tests. Passing them can still leave no feasible curve. For instance, $x^2=0$ has zero derivative at the origin and permits every linearised direction, although the only feasible velocity is zero.

For a nonempty closed convex set $C\subseteq\mathbb R^n$, the **Euclidean projection** $P_C(v)$ minimises $\|p-v\|^2/2$ over $p\in C$. Choose any $z\in C$ and restrict the search to the closed ball about $v$ of radius $\|z-v\|$. Its intersection with $C$ is compact and points outside cannot improve on $z$. This proves existence. Strict convexity gives uniqueness because the midpoint of two distinct minimisers would be closer. Without convexity several nearest points may tie.

A point $p\in C$ is $P_C(v)$ exactly when

$$
(v-p)^\top(z-p)\le0\quad\text{for every }z\in C.
$$

Necessity follows by taking the right derivative of the squared distance along $p+t(z-p)$ at $t=0$. For sufficiency expand $\|z-v\|^2=\|p-v\|^2+\|z-p\|^2-2(v-p)^\top(z-p)$. The final two terms are nonnegative. Now set $q=P_C(w)$. Apply the inequality first with $z=q$, then with $v,p,z$ replaced by $w,q,p$. Adding gives $\|p-q\|^2\le(v-w)^\top(p-q)$. By Cauchy–Schwarz, $\|p-q\|\le\|v-w\|$. Projection cannot increase distances.

::: worked title="Box projection and simplex projection are different operations"
Take $v=(1.2,0.4,-0.2)$. Projection onto $[0,1]^3$ clips each coordinate and gives $(1,0.4,0)$. On the probability simplex $C=\{x:x_i\ge0,\ \sum_i x_i=1\}$, a shared threshold $\theta=0.3$ gives $x_i=\max(v_i-\theta,0)$ and $x=(0.9,0.1,0)$. Its squared distance is $0.22$. Clipping then normalising gives $(5/7,2/7,0)$, whose squared distance is about $0.289$. Both simplex candidates are feasible. Only the first is nearest.
:::

How do we find the threshold? Sort the coordinates as $u_1\ge\cdots\ge u_n$ and compute

$$
\theta_j=\frac{\sum_{i=1}^j u_i-1}{j},\qquad \rho=\max\{j:u_j>\theta_j\}.
$$

The set is nonempty because $u_1>u_1-1$. Put $\theta=\theta_\rho$. The first $\rho$ entries exceed $\theta$. If $\rho<n$, maximality gives $u_{\rho+1}\le\theta_{\rho+1}=(\rho\theta+u_{\rho+1})/(\rho+1)$, so $u_{\rho+1}\le\theta$ as well. Thus $\sum_i\max(v_i-\theta,0)=\sum_{i=1}^{\rho}u_i-\rho\theta=1$. Section 4 proves optimality. Sorting takes $O(n\log n)$ comparisons, followed by a linear scan with a running sum.

::: figure #fig-20-1
The feasible set determines the nearest point: a box permits independent clipping, whereas a simplex couples coordinates through a shared threshold.
:::

::: check
Does a small objective repair infeasibility? Is an active inequality the same as a positive multiplier? Can passing a linearised direction test establish feasibility at a singular constraint?
:::
::: answer
Primal feasibility is a separate requirement. An active constraint can have zero multiplier, as later examples show. The equation $x^2=0$ has zero linearisation at its only feasible point, so linearisation alone admits spurious directions.
:::

## Equality multipliers and the regularity they require {#s2}

Let $h:\mathbb R^n\to\mathbb R^m$ be continuously differentiable near a feasible point $x$ of $h(x)=0$. The Jacobian $J_h(x)$ has the $m$ rows $\nabla h_j(x)^\top$. Assume these rows are independent. The tangent space is then $\ker J_h(x)$. At a local minimum a differentiable objective has zero derivative along every two-sided feasible curve through $x$. Thus $\nabla f(x)\in(\ker J_h)^\perp=\operatorname{im}(J_h^\top)$, so some $\nu\in\mathbb R^m$ satisfies

$$
\nabla f(x)+J_h(x)^\top\nu=0.
$$

This is stationarity in $x$ for the Lagrangian $L(x,\nu)=f(x)+\nu^\top h(x)$.

The step from tangent vectors to actual nearby feasible curves uses the regular level-set theorem, a consequence of the implicit function theorem. We state that regularity result here; linear algebra alone cannot prove that arbitrary null vectors describe the actual surface at a singular point. This is why full row rank is part of the necessity theorem. Equality multipliers may have either sign. For example, changing $h_j(x)=0$ to $-h_j(x)=0$ preserves the equation and simply reverses the corresponding multiplier. Multipliers are attached to the stated equations, so rescaling an equation rescales its multiplier inversely.

::: worked title="Minimum distance to a line with an equality multiplier"
Minimise $(x^2+y^2)/2$ subject to $x+y=b$. Using $L=f+\nu(x+y-b)$ gives $x+\nu=y+\nu=0$, so $x=y=b/2$ and $\nu=-b/2$. Along the line, $(x,y)=(b/2+s,b/2-s)$ gives $f=b^2/4+s^2$. This proves uniqueness and gives the optimal value $V(b)=b^2/4$. At $b=2$ the answer is $(1,1)$ with $\nu=-1$ and value 1.
:::

For $f(x)=x^\top Qx/2+c^\top x$ with symmetric $Q$ and $Ax=b$, the stationarity and feasibility equations for this equality-constrained quadratic programme (QP) form a **saddle-point system**

$$
\begin{pmatrix}Q&A^\top\\A&0\end{pmatrix}\begin{pmatrix}x\\\nu\end{pmatrix}=\begin{pmatrix}-c\\b\end{pmatrix}.
$$

If $Q$ is positive definite and $A$ has independent rows, the system is invertible. Indeed a homogeneous solution satisfies $Qd+A^\top w=0$ and $Ad=0$. Left multiplication by $d^\top$ gives $d^\top Qd=0$, hence $d=0$. Then $A^\top w=0$ implies $w=0$. Solve the system directly.

Positive definiteness on all of $\mathbb R^n$ is sufficient but stronger than necessary. Only directions preserving $Ax=b$ are relevant to primal uniqueness: if $d^{\top}Qd>0$ for every nonzero $d\in N(A)$, the objective is strictly convex along that affine feasible space. With independent rows this also makes the block system invertible by the same argument restricted to $N(A)$. Curvature normal to the feasible space can be negative without harming this particular constrained minimum. General nonlinear constraints add curvature through the Hessian of the Lagrangian, so checking $\nabla ^2f$ alone along a curved surface may be inadequate.

Under the rank assumption above, stationarity is necessary for a local minimum. It does not establish that the candidate is a minimum. Minimise $x^2+y^2$ on the unit circle $x^2+y^2=1$: every feasible point has the same value, and a suitable multiplier satisfies stationarity everywhere. For minimising $x$ on that circle, stationarity produces both $(-1,0)$ and $(1,0)$; one is the minimum and one the maximum. Compare values, use suitable second-order conditions, or use a convex global certificate when its assumptions hold. The circle equality is nonlinear and its feasible set is not convex.

::: worked title="A genuine optimum can have no equality multiplier"
Minimise $f(x)=x$ subject to $h(x)=x^2=0$. The only feasible point is zero, so zero is the global minimiser. But $h'(0)=0$ and $f'(0)=1$, making stationarity $1+\nu \cdot 0=0$ impossible for every finite $\nu$. The constraint Jacobian is singular. The rank assumption of the multiplier theorem fails here. Replacing the equation by $x=0$ preserves the feasible set and restores an ordinary multiplier.
:::

For the scalar equality $h(x)-b=0$ let $x_*(b)$ be a differentiable branch of optimal solutions. The chain rule gives $\nabla h(x_*)^\top x_*'(b)=1$. Using stationarity,

$$
V'(b)=\nabla f(x_*)^\top x_*'(b)=-\nu_*\nabla h(x_*)^\top x_*'(b)=-\nu_*.
$$

In the line example $V'(b)=b/2$. Reversing the sign of the equation reverses the multiplier. A change of optimal branch can also make $V$ nondifferentiable. The derivative describes the response to a small change. For a finite budget change the slope itself may vary.

::: check
Why are equality multipliers unrestricted? What breaks in the $x^2=0$ example? With a constraint written $h(x)-b=0$, which sign gives value sensitivity?
:::
::: answer
Equality multipliers may have either sign. For $x^2=0$ the constraint gradient vanishes at zero, violating the rank hypothesis. For a differentiable optimal branch with $h(x)-b=0$ the sensitivity is $-\nu_*$.
:::

## Inequality multipliers and all four KKT conditions {#s3}

For differentiable functions on a common open domain $D$, define

$$
L(x,\lambda,\nu)=f(x)+\sum_i\lambda_i g_i(x)+\sum_j\nu_j h_j(x).
$$

The **Karush–Kuhn–Tucker (KKT) conditions** check primal feasibility, dual feasibility, complementary slackness and stationarity. Equality multipliers $\nu_j$ are unrestricted. A positive $\lambda_i$ forces $g_i(x)=0$, while an active inequality may still have zero multiplier.

$$
\begin{aligned}
g_i(x)&\leq0, & h_j(x)&=0,\\
\lambda_i&\geq0, & \lambda_i g_i(x)&=0,\\
\nabla_x L(x,\lambda,\nu)&=0.
\end{aligned}
$$

For smooth problems, a local minimum has KKT multipliers under a suitable constraint qualification. One sufficient qualification is the **linear independence constraint qualification** (LICQ). This requires the equality gradients and the gradients of all active inequalities at the point to form one linearly independent list. It excludes redundant active gradients and singular descriptions. We state the qualified necessity theorem rather than derive it from an unproved direction argument. Other qualifications can be weaker, so failure of LICQ does not establish that no multipliers exist. Conversely an unqualified optimum need not possess them, as the singular equality example demonstrated.

::: worked title="A scalar lower bound requires the correct multiplier sign"
Minimise $(x-a)^2/2$ subject to $x\ge0$. Write $g(x)=-x\le0$, giving stationarity $x-a-\lambda=0$. If $a>0$ then $x=a$ and $\lambda=0$. If $a<0$ then $x=0$ and $\lambda=-a>0$. For $a=0$ the bound is active with $\lambda=0$. At $a=-2$ the raw gradient is 2 at the optimum and the multiplier balances it exactly.
:::

For **convex sufficiency**, assume $D$ is convex, $f$ and all $g_i$ are convex and $h$ is affine. Given a KKT triple $(x_*,\lambda_*,\nu_*)$, the Lagrangian with the multipliers fixed is convex because $\lambda_*\ge0$. Stationarity and the supporting inequality make $x_*$ a global minimiser of this Lagrangian. For any feasible $x$,

$$
f(x)\ge L(x,\lambda_*,\nu_*)\ge L(x_*,\lambda_*,\nu_*)=f(x_*).
$$

The last equality uses feasibility and complementarity. This proof starts with a supplied certificate. A constraint qualification is useful in the reverse direction, when we want to infer existence of multipliers at a minimum.

For projection onto the simplex, take $g_i(x)=-x_i$ and $h(x)=\sum_i x_i-1$. Denote the equality multiplier by $\theta$. For $x_i=\max(v_i-\theta,0)$ choose $\lambda_i=\max(\theta-v_i,0)$. In either case $v_i>\theta$ or $v_i\le\theta$ we have $x_i-v_i+\theta-\lambda_i=0$ and $\lambda_i x_i=0$. Section 2 ensured $\sum_i x_i=1$. For $v=(1.2,0.4,-0.2)$ the solution is $x_*=(0.9,0.1,0)$ with $\theta=0.3$ and $\lambda=(0,0,0.5)$. Strict convexity ensures uniqueness.

Now minimise $\|x-(3,1)\|^2/2$ with $x\ge0$ and $x_1+x_2\le B$. At $B=2$ the solution $(2,0)$ has budget multiplier 1 and lower-bound multipliers $(0,0)$. The second lower bound is active but has zero price. To see what happens when the budget changes, check stationarity and feasibility on both sides of 2.

$$
x_*(B)=\begin{cases}(B,0)&0\le B\le2,\\((B+2)/2,(B-2)/2)&2\le B\le4.\end{cases}
$$

On the first interval the budget multiplier is $3-B$ and the second lower multiplier is $2-B$. On the second interval the budget multiplier is $(4-B)/2$ and both lower multipliers are zero. The optimal values are $((3-B)^2+1)/2$ and $(4-B)^2/4$, respectively. Both one-sided derivatives at $B=2$ equal $-1$, even though the active set changes. For $B>4$ the unconstrained minimiser $(3,1)$ is feasible, so the objective value and the budget multiplier both stay at zero.

::: figure #fig-20-2
Primal feasibility, dual feasibility, stationarity and complementary slackness are separate checks. An active bound can still have a zero price.
:::

Outside convexity, KKT points can be maxima or saddles. For $f(x)=-x^2$ on $-1\le x\le1$, the point $x=0$ with both multipliers zero satisfies all four KKT conditions. Yet the global minimum value $-1$ occurs at the endpoints. LICQ holds at zero because there are no active inequalities. It justifies necessity at a minimum but cannot supply the convexity needed for sufficiency. When reporting numerical residuals, specify which theorem allows you to infer optimality from the exact conditions, and how any approximation affects the conclusion.

::: check
What are the four KKT conditions? Does an active inequality force a positive multiplier? Does the convex sufficiency proof require LICQ?
:::
::: answer
Check primal feasibility, dual feasibility, complementarity and stationarity. Active bounds may have zero multiplier. The convex proof uses a supplied feasible KKT certificate; it needs a convex domain, a convex objective, convex inequality functions and affine equalities, but no rank qualification for sufficiency. Qualification is a separate necessity issue.
:::

## Dual functions and the lower bound from weak duality {#s4}

Fix $\lambda\ge0$ and any $\nu$. The **dual function** $q(\lambda,\nu)=\inf_{x\in D}L(x,\lambda,\nu)$ takes the infimum over the common domain, without reimposing the constraints we have put into $L$. Its value may be $-\infty$. A single trial value of $L$ is an upper bound on this infimum. We need a lower bound to certify primal accuracy.

For every feasible $x$, $\lambda_i g_i(x)\le0$ and $\nu^\top h(x)=0$. Thus $q(\lambda,\nu)\le L(x,\lambda,\nu)\le f(x)$. Take the infimum over feasible $x$, then the supremum over allowed multipliers, to prove **weak duality**

$$
d_*=\sup_{\lambda\ge0,\nu}q(\lambda,\nu)\le p_*=\inf_{x\in C}f(x).
$$

No convexity was used. Equality of the two optimal values is called **strong duality**.

The dual function is concave in the multipliers even when the primal problem is nonconvex. Fix two multiplier vectors and a weight $0<t<1$. At fixed $x$ the Lagrangian is affine in the multipliers, so its value at the weighted average is at least $t$ times the first infimum plus $(1-t)$ times the second. Taking the infimum over $x$ preserves this lower bound. Thus $q$ at the weighted average is at least the weighted average of its values. At $t=0$ or $t=1$ the result is immediate, avoiding multiplication of $-\infty$ by zero. Concavity of $q$ alone cannot eliminate a duality gap.

::: worked title="An equality-constrained quadratic has an explicit dual"
For $f=(x^2+y^2)/2$ and $x+y=b$, completing squares gives

$$
L=\frac{(x+\nu)^2+(y+\nu)^2}{2}-\nu^2-\nu b.
$$

The infimum occurs at $x=y=-\nu$, so $q(\nu)=-\nu^2-\nu b$. Maximising gives $\nu=-b/2$ and $q=b^2/4$, matching the primal value. For $b=2$, the lower bounds at $\nu=0$ and $\nu=-1$ are 0 and 1 respectively. Only the latter is tight.
:::

For projection onto the simplex write $a=v=(1.2,0.4,-0.2)$ as in the labs. The Lagrangian adds $\theta(\mathbf1^\top x-1)-\lambda^\top x$ to $\|x-a\|^2/2$. Its unconstrained minimiser is $x=a-\theta\mathbf1+\lambda$. Substitution at $\theta=0.3$ and $\lambda=(0,0,0.5)$ gives $0.11$, the same as the primal value. At other multipliers the unconstrained minimiser can lie outside the simplex. The general formula is

$$q(\lambda,\theta)=\theta(\mathbf1^\top a-1)-\lambda^\top a-\frac12\|\theta\mathbf1-\lambda\|^2.$$

For a feasible $x$ and a finite valid dual bound $q$,

$$
0\le f(x)-p_*\le f(x)-q.
$$

The **primal–dual gap** bounds objective error without requiring the exact optimiser. For an infeasible point, $f(x)<q$ is possible. A negative inequality multiplier also removes the sign argument. Report feasibility and multiplier signs alongside the difference.

A numerical approximation that overestimates $q$ can invalidate a lower bound. Suppose an inner minimisation returns a trial value $L_{\rm trial}=L(x_{\rm trial},\lambda,\nu)$. We know that $L_{\rm trial}\ge q$, so using it in place of $q$ could underestimate the primal error. If we can prove $L_{\rm trial}-q\le\varepsilon$, then $L_{\rm trial}-\varepsilon$ is a valid lower bound. For small quadratics we can complete the square to quantify this error. The final worked example shows how to make a similar correction for a strongly convex inner problem.

::: check
Over which set do we take the infimum defining $q$? Does one trial Lagrangian value certify a lower bound? Can an infeasible primal candidate have an objective below a valid dual bound?
:::
::: answer
Over the common domain, without reimposing the primal restrictions. A trial value is an upper bound on the infimum, so it is insufficient without a downward error allowance. An infeasible candidate is outside the weak-duality comparison and can indeed fall below the dual bound.
:::

## Strong duality, Slater's condition and sensitivity {#s5}

We use the following finite-dimensional **Slater theorem**. Let $f$ and every $g_i$ be finite convex functions on $\mathbb R^n$, and let the equalities be $Ax=b$. Suppose there is a point $\bar x$ with $A\bar x=b$ and $g_i(\bar x)<0$ for all $i$. If $p_*$ is finite, then $d_*=p_*$ and a dual maximiser exists. We invoke this theorem without proof. The proof uses separating hyperplanes. Our proofs of weak duality and convex KKT sufficiency above are independent of this result.

For functions with restricted convex domains, a corresponding condition uses a point in the relative interior of the common domain that satisfies the equalities and strictly satisfies the inequalities, rather than demanding interior in the whole ambient space. Relative interior means interior within its affine hull. The domain and theorem version must be stated: a simplex has empty ambient interior yet nonempty relative interior within its sum-one hyperplane. Some affine inequalities admit weaker refined Slater versions, but the stricter finite-valued version above is sufficient for this lesson's examples. Do not transform a sufficient condition into an unconditional equivalence.

Strong duality concerns values. For example, minimising $e^x$ on $\mathbb R$ without constraints gives the same primal and dual value 0, yet no finite $x$ attains it. If both optima are attained and their finite values agree, $q\le L\le f$ must be an equality throughout at the optimal pair. This gives complementarity and global minimisation of the Lagrangian. At an interior point of the common domain, differentiability then gives stationarity. None of this requires the multipliers to be unique.

::: worked title="Slater’s condition for the simplex projection"
For the three-coordinate simplex, $\bar x=(1/3,1/3,1/3)$ satisfies the affine sum equality and all strict inequalities $-\bar x_i<0$. The squared-distance objective and inequalities are convex and finite on $\mathbb R^3$. Compactness supplies primal attainment, Slater supplies zero optimal gap and dual attainment, and strict convexity supplies a unique primal minimiser. None of these statements forces every active multiplier to be strictly positive or ensures every numerical iterate is already feasible.
:::

Slater's condition is sufficient. To see that it can fail while strong duality holds, minimise $x^2$ subject to $x=0$ and $x\le0$. The equality prevents strict feasibility, yet the feasible point zero and the zero multipliers both give value zero. The redundant inequality is enough to make the strict condition above fail.

Consider minimising $x$ subject to $x^2\le0$. The only feasible point is zero. For $\lambda>0$ completing the square gives $q(\lambda)=\inf_x(x+\lambda x^2)=-1/(4\lambda)$, while $q(0)=-\infty$. As $\lambda\to\infty$ the bound approaches $p_*=0$, so the optimal gap is zero. No finite multiplier attains the supremum. At $x=0$ the stationarity equation $1+2\lambda x=0$ is impossible.

Conversely, minimise $-x^2$ subject to $-1\le x\le1$. Zero is strictly feasible for the two affine inequalities, yet the objective is concave. For every $\lambda\ge0$ the Lagrangian on $\mathbb R$ remains a downward quadratic, with $q(\lambda)=-\infty$. Thus $d_*=-\infty$ while $p_*=-1$. Strict feasibility alone is insufficient.

Let $V(u,v)$ be the infimum when the constraints are $g_i(x)\le u_i$ and $h(x)=v$. Suppose the original problem has matching finite optimal values and an optimal dual pair $(\lambda_*,\nu_*)$. Use that same pair in the perturbed dual function. Weak duality gives

$$
V(u,v)\ge V(0,0)-\lambda_*^\top u-\nu_*^\top v.
$$

The right side supports the value function at the origin. If $V$ is differentiable there, its gradient is $(-\lambda_*,-\nu_*)$. At a kink, different optimal pairs may yield different supporting slopes. A budget multiplier gives a bound for finite changes and a derivative only under additional assumptions.

::: figure #fig-20-3
Weak duality is always a sign-based lower bound. Zero gap, attainment and convex multiplier theorems require separately stated facts.
:::

::: check
Does failure of Slater’s condition imply a positive gap? Does zero optimal gap imply a finite optimal multiplier? Can strict feasibility compensate for a nonconvex objective?
:::
::: answer
No. Redundant constraints can violate strict feasibility while retaining zero gap. The $x^2\le 0$ example has zero gap with no attained finite dual optimum. The downward quadratic on a box is strictly feasible but has dual value $-\infty$; the convex theorem's objective assumption is essential.
:::

## Projected gradients, penalties and a quadratic programme {#s6}

Let $C$ be nonempty, closed and convex. From $x\in C$ take $x^+=P_C(x-\alpha\nabla f(x))$ with $\alpha>0$ and write $d=x^+-x$. Exact projection restores feasibility. In the projection inequality use $z=x$ to obtain $\nabla f(x)^\top d\le-\|d\|^2/\alpha$. The descent lemma from Module 19 then gives

$$
f(x^+)\le f(x)-\left(\frac1\alpha-\frac L2\right)\|d\|^2.
$$

Here $L>0$ bounds the Lipschitz constant of the gradient on the feasible segment. For $0<\alpha<2/L$ any nonzero projected step strictly decreases the objective.

The **projected-gradient mapping** is $G_\alpha(x)=(x-x^+)/\alpha$. By the projection inequality it vanishes exactly when $\nabla f(x)^\top(z-x)\ge0$ for every $z\in C$. For convex $f$ the supporting inequality proves global minimality at such a point. The ordinary gradient can be nonzero there. To turn a small measured mapping into a distance guarantee we also need an error bound and control of projection and rounding errors.

Suppose $f$ is convex with a minimiser $x_*$ on $C$, the same gradient Lipschitz constant $L>0$ applies to every step and $0<\alpha\le1/L$ is fixed. Combine convex support at $x$ with the smooth upper bound at $x^+$. Apply the projection inequality with $z=x_*$ and expand the inner product to obtain

$$
\begin{aligned}
f(x^+)-f(x_*)&\le\nabla f(x)^\top(x^+-x_*)+\tfrac L2\|d\|^2\\
&\le \tfrac1\alpha (x-x^+)^\top(x^+-x_*)+\tfrac L2\|d\|^2\\
&=\frac{\|x-x_*\|^2-\|x^+-x_*\|^2}{2\alpha}-\tfrac12(1/\alpha-L)\|d\|^2.
\end{aligned}
$$

The last term is nonpositive. Drop it, sum over the first $k$ steps and use monotonicity to bound the last gap by the average gap. For $k\ge1$, $f(x_k)-f(x_*)\le\|x_0-x_*\|^2/(2\alpha k)$.

::: worked title="A simplex optimum with a nonzero gradient"
Minimise $\|x-a\|^2/2$ for $a=(1.2,0.4,-0.2)$ on the simplex. Here $L=1$. Starting at $(1/3,1/3,1/3)$ with $\alpha=1/2$, the first projected step gives $(0.7,0.3,0)$ and value $0.15$. At $x_*=(0.9,0.1,0)$ the raw gradient is $(-0.3,-0.3,0.2)$. The trial point $(1.05,0.25,-0.1)$ projects straight back to $x_*$. The matching dual and primal values of $0.11$ certify optimality independently of the iteration.
:::

A squared penalty for $h(x)=0$ replaces the objective by $f(x)+\rho\|h(x)\|^2/2$. Consider minimising $(x-2)^2/2$ subject to $x=0$. With $\rho>0$, the penalised minimum occurs at $x_\rho=2/(1+\rho)>0$. Every finite weight leaves a violation. The effective multiplier $\rho x_\rho$ approaches the required multiplier 2 as $\rho\to\infty$. In higher dimensions a large weight can also worsen conditioning.

The nonsmooth penalty $\rho|x|$ behaves differently. At zero the left and right derivatives of $(x-2)^2/2+\rho|x|$ are $-2-\rho$ and $-2+\rho$. For $\rho\ge2$ they bracket zero, so convexity makes zero the exact minimiser. Whether a penalty is exact depends on the problem, the type of penalty and its weight.

::: figure #fig-20-4
Projection enforces feasibility at each accepted iterate. A squared penalty generally trades objective decrease against a remaining violation at finite weight.
:::

For a quadratic programme, specify the matrix $Q$, linear coefficient $c$ and feasible set $C$. Check convexity and feasibility, and derive an analytic candidate where possible. State the step-size and projection rules before running the method, then check both primal and dual quantities. Lab 3 deliberately supplies an infeasible point that passes stationarity and a negative multiplier that invalidates a dual bound. Tolerances should be stated in the units of each equation; rescaling constraints alters raw residuals and multipliers. Solver termination, mathematical feasibility and certified objective accuracy remain separate conclusions.

::: widget name=projection
:::

The explorer uses the two-coordinate simplex $x+y=1$, $x,y\ge0$ and minimises half the squared distance to $a=(a_1,a_2)$. Its exact projection has $x=\operatorname{clip}((a_1-a_2+1)/2,0,1)$ and $y=1-x$. Here clipping sets any value below zero to zero and any value above one to one. Move $a$ so that the active set changes, then try an infeasible candidate or a negative multiplier. The explorer recomputes stationarity and the dual expression. Even a small difference between the displayed values is inconclusive until you have checked feasibility and multiplier signs.

The same foundations support allocation, constrained learning and support-vector formulations later. Applications can add nonsmooth losses, very large sparse systems or noisy gradients, which require their own method contracts. This lesson's outcome is a complete small convex certificate and a justified feasible algorithm, together with precise reasons why a nonconvex KKT point, failed qualification or finite penalty cannot inherit those conclusions automatically.

::: worked title="Recovering a valid bound from an approximate inner solve"
Return to the line $x+y=2$ and fix the equality multiplier at $\nu=-1$. Suppose a numerical routine returns the trial pair $(1.1,0.8)$ for the inner minimisation. Its Lagrangian value is $1.025$. Using this number as a lower bound would put it above the feasible objective at $(1,1)$, which is just 1. We can detect the problem before doing any more optimisation.

For this quadratic, completing the square shows that the error in the inner value equals half the squared norm of its gradient. Here the gradient is $(0.1,-0.2)$, so the correction is $(0.01+0.04)/2=0.025$. Subtracting it gives the genuine lower bound 1. The trial pair itself need never satisfy the line equation when we minimise the Lagrangian.

The same reasoning extends to a differentiable inner objective that is $\mu$-strongly convex on the whole space. Use the gradient bound from Module 19 to subtract $\|\nabla_x L\|^2/(2\mu)$ from the trial value. The result can be conservative. To use rounded calculations for a rigorous bound, round the trial value down and the correction up, including the errors of the evaluations themselves.
:::

::: check
Which gradient quantity can vanish at a boundary optimum? What assumptions give the $O(1/k)$ gap bound for projected gradient descent? Is a finite squared penalty an exact feasibility method?
:::
::: answer
The projected-gradient mapping can vanish while the ordinary gradient is nonzero. The rate requires a convex function $f$ with $L$-Lipschitz gradient, an attained minimiser, exact projection onto a closed convex set $C$ and a fixed step $0<\alpha\le1/L$. The scalar penalty example has positive violation at every finite $\rho$, so it does not enforce exact equality.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| Small objective repairs infeasibility. | A primal candidate must satisfy all restrictions. |
| Normalised clipping is a simplex projection. | A shared threshold solves the nearest-point problem. |
| Every optimum has multipliers. | Necessity needs a qualification or another applicable theorem. |
| Every active constraint has positive price. | Active constraints may have zero multiplier. |
| KKT always certifies a global minimum. | Convex sufficiency requires a convex domain, a convex objective, convex inequalities and affine equalities. |
| A trial Lagrangian value is a dual lower bound. | It is an upper bound on the domain infimum. |
| Failure of Slater’s condition implies a positive gap. | The condition is sufficient, not necessary. |
| Finite squared penalties enforce equalities exactly. | They generally leave a violation. |

## Three reproducible labs {#labs}

### Lab 1 · Box and simplex projections {#lab1}

{{LAB:lab1}}

Derive both nearest points and predict the threshold before running. Compare squared distances with the normalisation shortcut. Testing every simplex vertex proves the variational inequality for all its convex combinations in this particular finite simplex.

### Lab 2 · Feasible projected-gradient descent {#lab2}

{{LAB:lab2}}

Check the sum, nonnegativity and objective at every iterate. Compare the ordinary gradient and the projected mapping at $x_*$. The script prints $x_{k+1}$ beside the norm of the mapping evaluated at $x_k$. Save the Lab 1 script in the same directory so Lab 2 can import its projection routine.

### Lab 3 · KKT conditions, duality and penalty errors {#lab3}

{{LAB:lab3}}

Report the five residuals, keeping equality and inequality violations separate. Explain why the infeasible candidate can have an objective value of $0.06$, below a valid lower bound of $0.10$. In the third test, which sign check fails? A printed difference of $-0.00000000$ in the first test reflects roundoff. Use the exact calculation from Section 5 to establish zero gap.

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 are required. Optional Exercises 13–14 add 35 minutes beyond the twelve-hour core schedule.

::: exercise #e1 level=1 kind=calculation minutes=7
Project $(-0.5,0.3,1.4)$ onto $[0,1]^3$ and state the squared distance.
:::
::: solution
Coordinate clipping gives $(0,0.3,1)$. The squared displacement is $0.25+0+0.16=0.41$. Each coordinate can be minimised independently for this box. Adding a sum constraint would couple the coordinates.
:::

::: exercise #e2 level=1 kind=calculation minutes=7
Project $(1.2,0.4,-0.2)$ onto the probability simplex. Give the equality and lower-bound multipliers for half the squared distance.
:::
::: solution
The threshold $\theta=0.3$ gives $x=(0.9,0.1,0)$ and $\lambda=(0,0,0.5)$. Check $x-v+\theta\mathbf1-\lambda=0$, $x\ge0$, $\sum_i x_i=1$, $\lambda\ge0$ and $\lambda_i x_i=0$. The convex KKT argument proves optimality and strict convexity gives uniqueness.
:::

::: exercise #e3 level=1 kind=calculation minutes=7
Minimise $(x^2+y^2)/2$ subject to $x+y=4$ and interpret the equality multiplier.
:::
::: solution
Stationarity gives $x+\nu=y+\nu=0$. Applying the equality constraint gives $x=y=2$, $\nu=-2$ and $V(4)=4$. Since $V(b)=b^2/4$, the sensitivity at $b=4$ is $V'(4)=2=-\nu$. The sign corresponds to writing $x+y-b=0$.
:::

::: exercise #e4 level=1 kind=calculation minutes=7
Minimise $(x+3)^2/2$ subject to $x\ge0$ using $g(x)=-x$. Check all four KKT conditions.
:::
::: solution
Take $x_*=0$ and $\lambda=3$. We have $-x_*\le0$, $\lambda\ge0$, $\lambda(-x_*)=0$ and $x_*+3-\lambda=0$. Strict convexity gives a unique global solution. The raw objective gradient is 3.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Prove the projection variational characterisation on a nonempty closed convex feasible set.
:::
::: solution
At a nearest point $p$, differentiate $\|p+t(z-p)-v\|^2/2$ from the right at $t=0$ along the feasible segment. This gives $(p-v)^\top(z-p)\ge0$. Conversely, expanding the squared distance as in Section 2 gives $\|z-v\|^2\ge\|p-v\|^2+\|z-p\|^2$. Thus $p$ is the unique nearest point. Existence follows separately by restricting the continuous objective to a nonempty compact sublevel set.
:::

::: exercise #e6 level=2 kind=proof minutes=15
Prove weak duality and say exactly where multiplier signs and primal feasibility enter.
:::
::: solution
For $\lambda\ge0$ and feasible $x$, each $\lambda_i g_i(x)\le0$ and all equality terms vanish. Thus $q=\inf_D L\le L(x)\le f(x)$. Taking the primal infimum and then the dual supremum gives $d_*\le p_*$. With negative multipliers or infeasible points the second inequality is no longer assured. Convexity plays no role.
:::

::: exercise #e7 level=2 kind=proof minutes=15
Prove global sufficiency of convex KKT conditions without claiming unconditional necessity.
:::
::: solution
At the proposed multipliers $\lambda_*\ge0$ and $\nu_*$, the Lagrangian is convex since $f,g_i$ are convex and $h$ is affine. Stationarity implies that $x_*$ minimises $L$. Complementarity and feasibility give $L(x_*)=f(x_*)$. Every feasible $z$ satisfies $f(z)\ge L(z)\ge L(x_*)=f(x_*)$. We have proved sufficiency without assuming that every optimum admits multipliers.
:::

::: exercise #e8 level=2 kind=application minutes=12
Choose nonnegative $x_1,x_2$ subject to $x_1+x_2\le2$ to minimise half the squared distance to $(3,1)$. Give the optimum and multipliers.
:::
::: solution
The optimum is $x=(2,0)$ with budget multiplier $1$ and lower-bound multipliers $(0,0)$. The objective gradient $(-1,-1)$ cancels the budget gradient $(1,1)$ multiplied by $1$. The budget and the second lower bound are active, but the latter has zero price. The KKT conditions hold and convexity gives global optimality. The objective value is $1$ and strict convexity gives uniqueness.
:::

::: exercise #e9 level=2 kind=application minutes=12
Derive the dual function $q$ for minimising $(x^2+y^2)/2$ subject to $x+y=2$. Compare $\nu=0$ and $\nu=-1$.
:::
::: solution
Completing the square gives $q(\nu)=-\nu^2-2\nu$. At zero it gives the lower bound $0$. At $-1$ it gives $1$, the feasible value at $(1,1)$. The infimum of the Lagrangian is taken over $\mathbb R^2$, so its minimiser $(-\nu,-\nu)$ need not be feasible for a nonoptimal multiplier.
:::

::: exercise #e10 level=2 kind=application minutes=12
For the simplex problem with $a=(1.2,0.4,-0.2)$, verify the dual bound at $\theta=0.3$ and $\lambda=(0,0,0.5)$. A feasible candidate has objective $0.1102$. Bound its objective error and distance to the solution.
:::
::: solution
Since $\sum_i a_i-1=0.4$, $-\lambda^\top a=0.1$ and $\|\theta\mathbf1-\lambda\|^2=0.22$, we get $q=0.12+0.1-0.11=0.11$. The objective gap is at most $0.0002$. The projection inequality from Section 2 gives $f(x)-f(x_*)\ge\|x-x_*\|^2/2$, hence $\|x-x_*\|\le\sqrt{0.0004}=0.02$. Both bounds require feasibility.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=12
A solver minimising $-x^2$ on $[-1,1]$ finds zero KKT residuals at $x=0$. It claims that strict feasibility proves global optimality. Identify the mistake.
:::
::: solution
At zero, $\lambda=(0,0)$ satisfies KKT, but $f(\pm1)=-1<f(0)=0$. The objective is nonconvex, so strict feasibility does not justify convex sufficiency or Slater's theorem. With domain $\mathbb R$ and inequalities $x-1\le0$ and $-x-1\le0$, the Lagrangian is $-x^2+(\lambda_1-\lambda_2)x-\lambda_1-\lambda_2$. Its infimum is $-\infty$ for every multiplier pair.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=12
For the problem of minimising $x$ subject to $x^2\le0$, a report claims that failure of Slater’s condition implies a positive gap and that every optimum has finite KKT multipliers. Correct both claims.
:::
::: solution
Only zero is feasible, so $p_*=0$. For $\lambda>0$ we get $q=-1/(4\lambda)$ and at zero $q(0)=-\infty$. The supremum is zero and is never attained. Stationarity $1+2\lambda x=0$ is impossible at zero. Failure of a sufficient qualification leaves open both the size of the gap and the existence of multipliers.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Derive the projected-gradient decrease coefficient and the fixed-point optimality certificate.
:::
::: solution
Write $g=\nabla f(x)$ and $d=x^+-x$. Applying the projection inequality with $z=x$ yields $g^\top d\le-\|d\|^2/\alpha$. The descent lemma gives $f(x^+)\le f(x)-(1/\alpha-L/2)\|d\|^2$. At a fixed point the projection inequality gives $g^\top(z-x)\ge0$ for every $z\in C$. For convex $f$ the supporting inequality then gives $f(z)\ge f(x)$. The decrease estimate requires exact projection onto a nonempty closed convex set and an $L$-Lipschitz gradient along the step.
:::

::: exercise #e14 level=3 kind=extension minutes=20
For $\rho\ge0$, compare the squared penalty $\rho x^2/2$ and the absolute penalty $\rho|x|$ when minimising $(x-2)^2/2$ subject to $x=0$.
:::
::: solution
The squared penalty gives the stationarity equation $(x-2)+\rho x=0$. Its solution $x=2/(1+\rho)$ violates the constraint for every finite $\rho\ge0$. With the absolute penalty, the left and right derivatives at zero are $-2-\rho$ and $-2+\rho$. For $\rho\ge2$ these bracket zero, so convexity makes zero the minimiser. This example shows that a nonsmooth penalty can enforce exact feasibility at a finite weight.
:::

## Ten-question self-check {#quiz}

```quiz
? A low-objective candidate violates an equality. What follows?
- [x] It is not a feasible primal solution
- [ ] Its objective repairs the violation
- [ ] It automatically satisfies weak duality as a feasible point
> Feasibility is independent of objective size; the weak-duality comparison requires a feasible point.

? Which operation gives the Euclidean projection onto the probability simplex?
- [ ] Always clip then normalise
- [x] Subtract the shared threshold and clip at zero
- [ ] Project each coordinate independently onto $[0,1]$ and stop
> The threshold must make the positive coordinates sum to one; box clipping solves a different set.

? For an active constraint written as $g\le0$, which signs are permitted for its KKT multiplier?
- [ ] Strictly positive
- [ ] Negative for every lower bound written $g\le0$
- [x] Nonnegative, possibly zero
> Complementarity only forces zero on inactive constraints. A lower bound written $-x\le0$ still uses a nonnegative multiplier $\lambda$.

? What supplies global KKT sufficiency in this lesson?
- [x] Convex objective and inequalities, affine equalities, and all KKT conditions
- [ ] Stationarity alone for any smooth objective
- [ ] Strict feasibility without convexity
> The convex Lagrangian supports the global proof. A downward quadratic supplies a nonconvex counterexample.

? Where is the dual infimum taken?
- [ ] Only on the primal feasible set
- [x] On the common domain without reimposing primal constraints
- [ ] At one chosen trial point
> A trial value is an upper bound on the Lagrangian infimum, not automatically a lower certificate for the primal.

? Does weak duality require convexity?
- [ ] Yes, always
- [ ] Only for equality constraints
- [x] No; the signs and feasibility prove the bound
> Strong duality needs additional assumptions; the elementary lower-bound chain does not.

? What follows when Slater’s condition fails?
- [x] We cannot invoke this version of Slater’s theorem
- [ ] The duality gap must be positive
- [ ] No KKT multipliers can ever exist
> Other qualifications or direct certificates may work; some zero-gap problems have no attained dual optimum.

? Which pair of gradient observations is possible at a differentiable boundary minimum over a closed convex set?
- [ ] Nonzero projected mapping but necessarily zero raw gradient
- [x] Zero projected mapping and nonzero raw gradient
- [ ] Both the projected mapping and the raw gradient must be nonzero
> Projection encodes the one-sided feasible geometry; ordinary zero-gradient stationarity is unsuitable at a boundary.

? What does adding a squared penalty with a finite positive weight for an equality constraint guarantee?
- [ ] Exact feasibility for every positive weight
- [ ] The original objective and problem stay identical
- [x] A modified objective that can retain constraint violations
> The scalar penalised minimiser $2/(1+\rho)$ remains nonzero for every finite $\rho>0$.
```

<div class="free-response" data-free-response data-key="math-series:m20:q10">
<label for="q10-response">10. Certify the simplex projection of (1.2, 0.4, −0.2) by listing primal feasibility, dual signs, stationarity and complementarity. Compute its dual value, state the convex and Slater assumptions, and distinguish zero gap from primal and dual attainment.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Give the point, threshold, lower multipliers, objective and every assumption."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I checked feasibility and signs and separated necessity, sufficiency, gap and attainment.</label>
</div>

::: answer
Take $x_*=(0.9,0.1,0)$, $\theta=0.3$ and $\lambda=(0,0,0.5)$. The coordinates are nonnegative and sum to one. Also $\lambda\ge0$, $x_*-a+\theta\mathbf1-\lambda=0$ and $\lambda_i(x_*)_i=0$. Both values are $0.11$. Convexity with an affine equality proves KKT sufficiency. The strictly positive point $(1/3,1/3,1/3)$ verifies Slater's condition and compactness gives primal attainment. Equality of the optimal values alone would guarantee neither kind of attainment.
:::

## Guided reading {#reading}

Use the duality and constrained-minimisation chapters in the authors' [Convex Optimization companion](https://web.stanford.edu/~boyd/cvxbook/). Read the qualified Slater theorem as a theorem with hypotheses, then compare it with the direct weak-duality and convex KKT proofs above.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Equality constraints and Lagrangians: what rank and dimension assumptions justify necessity? |
| Session 4 · 20 minutes | Duality and Slater: which hypotheses guarantee zero gap, and which additional facts establish attainment? |

## Review and next steps {#summary}

Specify a feasible set, derive projections, solve one line-constrained quadratic, and write all KKT conditions with the $g\le0$ sign convention. Prove weak duality and convex KKT sufficiency, and recognise exactly when Slater supplies a further theorem.

**Exit task:** complete the simplex QP certificate, derive one projected step and its decrease coefficient, and diagnose the singular qualification and nonconvex stationary examples without conflating gap, attainment and feasibility.

**Ready to move on:** you can use feasible directions, projections and dual bounds to check constrained solutions. The next module introduces probability models and conditioning. For a control application, [Control Theory, Module 11](../control/module_11_EN.html#qp) checks a quadratic programme with 20 inputs. A cart starts 2 m from its target with acceleration limited to 1 m/s². The 14 inputs at the lower bound have gradient components of at least $0.040$, the three at the upper bound have components at most $-0.009$ and the three interior components have magnitudes below $10^{-6}$. Projected gradient descent reaches the same plan. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $C$ / active constraint | Feasible set / inequality at equality | 可行集、活跃约束 |
| $P_C$ / $\theta$ | Euclidean projection / simplex threshold | 欧氏投影、单纯形阈值 |
| $\lambda$ / $\nu$ | Nonnegative inequality / unrestricted equality multiplier | 不等式、等式乘子 |
| KKT / LICQ | Four conditions / independent active gradients | KKT条件、线性独立约束资格 |
| $q,p_*,d_*$ | Dual function, primal infimum and dual supremum | 对偶函数、原始下确界、对偶上确界 |
| Slater / relative interior | Qualified strict feasibility / interior in affine hull | Slater条件、相对内部 |
| $G_\alpha$ / penalty | Projected mapping / modified objective discouraging violation | 投影梯度映射、罚函数 |
