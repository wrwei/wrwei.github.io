## Approximation becomes a precise geometric problem {#start}

An equation $Xw=y$ can fail to have a solution while still admitting one uniquely closest predicted vector. The distinction matters whenever measured targets do not lie in the design matrix's column space. Least squares chooses that closest prediction according to a specified distance. It does not by itself make the coefficients unique, the measurements trustworthy, or the predictions reliable on future records.

This module derives the geometry before introducing algorithms. You will prove projection formulas, construct an orthonormal basis, solve with QR, and establish the normal equations without differentiation. The last section describes the whole family of rank-deficient minimisers and its minimum-norm representative. The labs compare mathematical equivalence with floating-point computation and data sensitivity.

**Retrieval check:** define the column space and null space of a matrix and explain why a null displacement leaves predictions unchanged. Review [Module 11](module_11_EN.html#s4) if needed. Dot products and lengths come from [Module 09](module_09_EN.html#s3). No calculus is assumed; a later lesson will derive the same normal equations by differentiation. Use the pinned environment in [NumPy preparation](numpy_primer_EN.html).

## Inner products, orthogonality and Pythagoras’ theorem {#s1}

A real **inner product** assigns a real number $\langle u,v\rangle$ to two vectors. It is linear in each argument, symmetric, and positive definite. That is, $\langle v,v\rangle\ge 0$ with equality only for $v=0$. These conditions generalise the coordinate dot product while preserving geometric reasoning. The associated norm is $\sqrt{\langle v,v\rangle}$. Orthogonality means $\langle u,v\rangle=0$. It refers to the selected inner product, so changing coordinate weights can change which vectors are orthogonal even though addition and linear dependence remain the same.

The Euclidean product is $u^\top v=\sum_i u_i v_i$. A weighted product is $u^{\top}Wv$ for a symmetric positive-definite $W$. For a diagonal $W$ with entries $\alpha _i>0$, this is $\sum_i\alpha_i u_i v_i$. Symmetry and bilinearity follow term by term, and a nonzero vector has at least one nonzero coordinate contributing a strictly positive square. Thus this diagonal construction satisfies every condition. It corresponds to scaling coordinates by $\sqrt{\alpha_i}$ before using the ordinary product. A zero weight instead allows a nonzero vector to have zero length, so the expression is only semidefinite and not an inner product on the full coordinate space. Negative weights fail even nonnegativity.

If $u$ and $v$ are orthogonal, expansion gives $\|u+v\|^2=\|u\|^2+2\langle u,v\rangle+\|v\|^2=\|u\|^2+\|v\|^2$. This **Pythagorean identity** underlies projection and least squares. Without orthogonality the cross term remains, and adding squared lengths is generally wrong. The vectors need not be coordinate axes; any pair perpendicular under the specified product works. A decomposition into mutually orthogonal components extends the identity to any finite sum by the same expansion.

::: worked title="The inner product changes the perpendicular direction"
Let $u=(1,1)$ and $r=(1,-1)$. Their Euclidean dot product is zero. With $W=\operatorname{diag}(4,1)$, their weighted product is $4-1=3$, so they are not orthogonal in that geometry. The vector $s=(1,-4)$ is orthogonal to $u$ under the weighted product because $4\cdot1+1\cdot(-4)=0$. The vector space and linear relationships remain unchanged, but distance and perpendicularity now depend on the weights.
:::

An **orthonormal** list $q_1,\ldots,q_r$ has unit vectors that are pairwise orthogonal. Such a list is automatically independent: take the inner product of a zero linear combination with $q_j$ and its $j$th coefficient must vanish. For a matrix $Q$ with these columns under the **Euclidean** inner product, $Q^\top Q=I_r$. Under the weighted product the corresponding identity is $Q^\top WQ=I_r$. This identity has dimensions $r\times r$. It does not generally imply $QQ^\top=I_m$ when $Q$ is $m\times r$ with $r<m$; in the Euclidean case $QQ^\top$ projects onto the smaller column space. For a weighted product, the projection instead takes the form $QQ^\top W$.

In data fitting, a weighted distance encodes a modelling choice about which discrepancies count more. Large weights penalise some coordinate errors more strongly. This can reflect known measurement precision or an application-specific objective, but the weights need justification. Simply declaring a weighted inner product does not supply a statistical noise model. For the main derivations below, use Euclidean geometry unless explicitly labelled otherwise. This keeps the objective, residual-orthogonality condition and algorithm consistent.

The zero vector is perpendicular to every vector but has no unit normalisation or defined angle. A procedure asking for a direction must guard against dividing by its norm. For a pair of nonzero vectors, orthogonality means that the cosine of the angle between them vanishes. In data analysis, orthogonality of two feature columns is a statement about a particular set of numbers and the specified inner product. It does not in general imply that the features are statistically independent.

::: check
Does $Q^{\top}Q=I$ imply $QQ^{\top}=I$ when $Q$ has one unit column in $\mathbb R^3$? Can weights $(1,0,1)$ define an inner product on $\mathbb R^3$?
:::
::: answer
No. $QQ^{\top}$ has image a line and cannot be the identity on $\mathbb R^3$. The zero middle weight gives $(0,1,0)$ zero length, violating positive definiteness. Both conclusions follow from dimensions and definitions, not from an implementation convention.
:::

## Projection onto a line and onto a subspace {#s2}

Given a nonzero vector $u$ and a target $y$, seek its closest point $p=cu$ on the line $\operatorname{span}\{u\}$. Requiring the residual $r=y-cu$ to be perpendicular to $u$ gives $u^{\top}y-c u^{\top}u=0$. Since $u^{\top}u>0$, the unique coefficient is $c=\frac{u^\top y}{u^\top u}$. This coefficient is a scalar; $p$ is a vector in the original target space. For example, if $y$ has three coordinates, $p$ must have three coordinates even though a single number $c$ locates it on the line.

Why does the perpendicular choice minimise distance? For any other scalar $a$, $y-au=r+(c-a)u$. The two terms are orthogonal, so $\|y-au\|^2=\|r\|^2+(c-a)^2\|u\|^2$. The second term is nonnegative and vanishes exactly at $a=c$. This is a complete optimality and uniqueness proof without calculus. If the generator is zero, its span is the zero space and the projection is simply zero; the fraction is undefined and unnecessary. Rescaling a nonzero generator changes $c$ inversely and leaves $p$ unchanged, as a subspace projection should.

::: worked title="Projecting a point onto the diagonal line"
For $y=(3,2)$ and $u=(1,1)$, $c=5/2$ and $p=(5/2,5/2)$. The residual is $(1/2,-1/2)$, perpendicular to $u$. Its squared length is $1/2$. Any candidate $(a,a)$ has squared discrepancy $1/2+2(a-5/2)^2$, so the minimum is unique. The target lies outside the line; a nonzero residual is expected rather than evidence that the projection failed.
:::

For a finite-dimensional subspace $S$ with orthonormal basis columns $Q$, define $p=QQ^{\top}y$. Its coefficients in that basis are $Q^{\top}y$. The residual $r=y-p$ satisfies $Q^\top r=Q^\top y-Q^\top Q Q^\top y=0$, so it is perpendicular to every basis vector and hence every vector of $S$. For any other $s\in S$, $y-s=r+(p-s)$, an orthogonal sum. Pythagoras gives $\|y-s\|^2=\|r\|^2+\|p-s\|^2$, proving existence of a closest point and uniqueness of the predicted vector $p$. Section 4 supplies the orthonormal-basis construction needed for any finite-dimensional $S$.

The projection matrix $P=QQ^{\top}$ is symmetric and idempotent: $P^{\top}=P$ and $P^2=Q(Q^{\top}Q)Q^{\top}=P$. Idempotence means projecting an already projected vector changes nothing. Symmetry reflects Euclidean perpendicularity. The image of $P$ is $S$, since $Py\in S$ and $Ps=s$ for $s\in S$. Its kernel is $S^{\perp}$ because $Q^{\top}y=0$ exactly when $y$ is perpendicular to the basis. The complementary projection $I-P$ sends $y$ to its residual. These operations express one unique orthogonal decomposition $y=p+r$, not an invertible change of coordinates.

Pythagoras also proves that projection cannot increase Euclidean length: $\|Py\|^2\le \|y\|^2$. Applying this to a difference gives $\|Py-Pz\|\le \|y-z\|$, since $P$ is linear. Thus fitted observation vectors vary no more than their targets for a fixed subspace, even though recovering coefficient coordinates from them can be very sensitive. This gives a precise reason to discuss stability of fitted values separately from stability of parameters.

::: figure #fig-12-1
The target decomposes into its diagonal-line projection and a perpendicular residual. Every other point on the line adds an orthogonal extra discrepancy.
:::

If $U$ has independent but nonorthonormal columns spanning $S$, perpendicularity gives $U^{\top}(y-Uc)=0$. The matrix $U^{\top}U$ is invertible: $c^{\top}U^{\top}Uc=\|Uc\|^2$ is positive for every nonzero $c$ by independence. Thus $c$ solves $(U^{\top}U)c=U^{\top}y$, and formally $P=U(U^\top U)^{-1}U^\top$. The formula explains the map; it does not prescribe explicitly calculating an inverse as the best numerical algorithm. QR will compute the same projection without forming that Gram matrix.

For diagonal positive weights, the line coefficient becomes $\frac{u^\top Wy}{u^\top Wu}$, and the residual satisfies $u^{\top}Wr=0$. With $y=(3,2)$, $u=(1,1)$ and $W=\operatorname{diag}(4,1)$, the coefficient is $14/5$, giving $p=(2.8,2.8)$. The residual $(0.2,-0.8)$ is weighted-orthogonal but not Euclidean-orthogonal to $u$. The closest point changed because the objective changed. To project onto an affine set $p_0+S$, project $y-p_0$ onto $S$ then add $p_0$; an offset feasible set should not be silently treated as a subspace through zero.

::: widget name=projections
Change a two-dimensional target and a nonzero line direction. Read the projection, residual and dot-product check; compare Euclidean and positively weighted distances.
:::

::: check
If two different orthonormal bases span the same subspace, can their Euclidean projection matrices send a target to different vectors?
:::
::: answer
No. Both constructions yield a member of $S$ with residual perpendicular to $S$, and the closest-point uniqueness proof forces the same member. Basis coefficients may differ; the projected vector and its projection map are basis independent for the specified subspace and inner product.
:::

## Gram–Schmidt and the meaning of orthonormal coordinates {#s3}

Start with independent vectors $a_1,\ldots,a_d$ in $\mathbb R^m$. Gram–Schmidt constructs orthonormal vectors with the same successive spans. First take $q_1=a_1/\|a_1\|$. At step $j$, remove the components along earlier basis vectors: $v_j=a_j-\sum_{i<j}(q_i^\top a_j)q_i$, then set $q_j=v_j/\|v_j\|$. Dotting $v_j$ with any earlier $q_k$ gives $q_k^\top a_j-q_k^\top a_j=0$, because orthogonality eliminates every other term. Thus the remainder is perpendicular to the existing span.

The remainder cannot be zero in exact arithmetic for an independent input list. If it were, $a_j$ would already be a combination of earlier basis vectors and therefore of earlier input vectors, contradicting independence. Normalisation consequently creates a well-defined unit vector. Each $a_j$ is a combination of $q_1,\ldots,q_j$, and each $q_j$ is a combination of $a_1,\ldots,a_j$, so the successive spans are equal. Induction establishes both the construction and its promised span preservation. This proves every finite-dimensional Euclidean subspace admits an orthonormal basis, starting from any ordinary basis.

::: worked title="A two-column construction"
Take $a_1=(1,1,0)$ and $a_2=(1,0,1)$. Then $q_1=(1,1,0)/\sqrt2$ and $q_1^\top a_2=1/\sqrt2$. The remainder $v_2=(1/2,-1/2,1)$ has length $\sqrt{3/2}$, so $q_2=(1,-1,2)/\sqrt6$. The two basis vectors have dot product zero and both lengths are one. The upper triangular coefficient matrix is $R=\begin{bmatrix}\sqrt2&1/\sqrt2\\0&\sqrt{3/2}\end{bmatrix}$, with columns expressing $a_1$ and $a_2$ in the new basis. The product $QR$ reconstructs the original columns.
:::

Writing all columns together gives $A=QR$. For $m\ge d$ and independent input columns, reduced $Q$ is $m\times d$ with $Q^\top Q=I_d$, while $R$ is $d\times d$ upper triangular. Its entries above the diagonal are $r_{ij}=q_i^\top a_j$ and its positive diagonal entries are the remainder lengths. Having no zeros on the diagonal makes $R$ invertible. This triangular structure records the order in which spans were built. Changing the sign of one column of $Q$ and the matching row of $R$ leaves QR unchanged. A QR factorisation returned by a library can therefore differ in signs from the hand construction without being incorrect.

For dependent columns, the exact zero remainder is a diagnostic. Do not divide by it or claim that $d$ orthonormal directions were obtained. One can skip redundant vectors to construct a basis of $r$ columns for the column space of dimension $r$, or use a factorisation designed to handle dependence. In floating-point arithmetic, a very small remainder needs a stated resolution policy; it may reflect exact dependence, near dependence or accumulated error. A fixed absolute threshold changes meaning when column units change. The simple lab guard illustrates the decision but does not provide a general rank-revealing solver.

Classical Gram–Schmidt computes all removal coefficients against the original $a_j$ and subtracts their combined contribution. Modified Gram–Schmidt removes one component at a time and computes the next coefficient against the current remainder. They give the same exact formulas, because the earlier basis vectors are exactly orthogonal. Floating-point rounding can make the procedures behave differently; sequential removal often preserves orthogonality better, but it is not immune to severe near dependence. Reorthogonalisation or Householder QR can address algorithmic error. Neither creates information missing from an ill-conditioned design.

An orthonormal basis makes subspace coordinates particularly simple: $q_i^{\top}y$ reads the component in direction $i$, and the sum of squared components equals the squared norm of the projection. The residual norm accounts for the missing perpendicular part. For a square orthogonal $Q$, these coordinates preserve the entire vector norm because there is no missing part. For a rectangular $Q$, $Q^{\top}y$ retains only its coordinates in the smaller column space. This is the geometric difference between a full coordinate change and dimension reduction.

::: figure #fig-12-2
Subtracting the first component leaves a perpendicular remainder; normalising it produces the second orthonormal direction. The triangular coefficients retain reconstruction information.
:::

::: check
If a second column is twice the first, what happens to its Gram–Schmidt remainder? Does replacing a tiny computed remainder by zero prove exact dependence?
:::
::: answer
The exact remainder is zero, so it cannot be normalised. Thresholding a tiny computed remainder is a numerical resolution decision, not an exact proof. Report the input model and tolerance, and use exact arithmetic if the intended claim concerns an exact relation.
:::

## Solving least-squares problems with QR in floating-point arithmetic {#s4}

For a full-column-rank design $X$ of shape $m\times d$ with $m\ge d$, use reduced $X=QR$. Decompose $y$ as $Q Q^{\top}y+r$ with $Q^{\top}r=0$. Then $y-Xw=r+Q(Q^{\top}y-Rw)$. Pythagoras and $Q$'s length preservation on $d$-dimensional coordinates give $\|y-Xw\|^2=\|r\|^2+\|Q^\top y-Rw\|^2$. The first term is fixed. Because $R$ is invertible, the second is zero exactly when $Rw=Q^\top y$. Back substitution solves this $d$-dimensional triangular system and gives a unique $w$.

The shapes are explicit: $y$ is length $m$, $Q^{\top}y$ is length $d$, $R$ is $d\times d$, and $w$ is length $d$. The predicted vector $Q Q^{\top}y$ is length $m$. A library implementation may store $y$ as a column or allow several target columns, but those storage conventions must be declared separately. For multiple targets $Y$ of shape $m\times k$, the same $R$ can solve for $d\times k$ weights using the right-hand side $Q^\top Y$; each column is its own target problem. Factorisation reuse avoids recomputing geometry unnecessarily.

::: worked title="A line fit to three records"
Fit $y\approx w_0+w_1x$ for records $(0,1),(1,2),(2,2)$. $X$ has rows $(1,0),(1,1),(1,2)$. The normal equations, proved next, are $3w_0+3w_1=5$ and $3w_0+5w_1=6$. Subtracting the first equation from the second gives $w_1=1/2$. Substitution then gives $w_0=7/6$. Fitted values are $(7/6,5/3,13/6)$, the residual $y-Xw$ is $(-1/6,1/3,-1/6)$, and the sum of squared errors (SSE) is $1/6$. The residual has zero dot product with both the intercept and the $x$ column. QR computes the same weights without using $X^{\top}X$ as its numerical input.
:::

Householder QR offers another orthonormal construction. For a unit vector $v$, $H=I-2vv^{\top}$ is symmetric and $H^{\top}H=I$, since expansion cancels $-4vv^{\top}$ with $4v(v^{\top}v)v^{\top}$. It is a norm-preserving reflection. For a nonzero column segment $x$, take $v$ proportional to $x+s\|x\|e_1$ where $s$ matches the sign of the first coordinate, choosing $s=1$ at zero. This avoids subtracting nearly equal leading quantities. The reflection sends $x$ to $-s\|x\|e_1$. Applying successive reflections to trailing column segments zeros the entries below successive diagonals; multiplying the reflections in reverse order of elimination gives the full orthogonal factor from which we take the first $d$ columns for reduced $Q$. This explains why a practical QR need not use the simple educational Gram–Schmidt routine.

Avoid forming a Gram matrix when its loss of resolution matters. For $X$ with columns $(1,1,1)$ and $(1,1+\delta,1-\delta )$, we have the exact identity $X^\top X=\begin{bmatrix}3&3\\3&3+2\delta^2\end{bmatrix}$. The independent difference $\delta$ becomes a much smaller squared term in the Gram matrix. With $\delta=10^{-8}$ and local double-precision arithmetic, $3+2\delta ^2$ rounds to three in the lab, producing a singular computed matrix. The original floating-point $X$ still retains its distinct column entries, so QR and a least-squares library can use that information. The exact formulas are equivalent; their evaluated numerical intermediates are not.

This example does not establish that every normal-equation computation fails. A well-conditioned small problem may work accurately, as the hand line-fit calculation does. It demonstrates an avoidable source of damage for near-collinear features. The familiar statement that a Gram matrix squares the two-norm condition number will be derived from singular values in Module 14. Here the $\delta ^2$ term already shows the mechanism explicitly without assuming that theorem.

Algorithmic stability and problem sensitivity remain separate. A sound QR calculation can return accurate coefficients for the supplied numbers yet produce very different coefficients after a tiny target perturbation along a weak direction. Lab C adds $(0,\delta,-\delta )$ to $y$, changing weights by approximately $(-1,1)$ while retaining a tiny residual. A small fitted discrepancy establishes agreement with the current targets, not stable recovery of physically true coefficients. Appropriate feature scaling, measurement assumptions and later regularisation can alter the modelling or resolution decisions; they do not change this distinction.

::: check
Why solve $Rw=Q^\top y$ instead of explicitly constructing $R^{-1}$? If QR gives a tiny residual, have we proved robustness to perturbed measurements?
:::
::: answer
The triangular system directly supplies the required weights with back substitution; an explicit inverse adds unnecessary intermediate work. A tiny residual concerns the supplied data only. The design's weak directions can still amplify a small data perturbation, even with a stable numerical algorithm.
:::

## Deriving the normal equations without differentiation {#s5}

For arbitrary $X$, minimise the Euclidean objective $F(w)=\|y-Xw\|^2$. This is the **least-squares** criterion; the word squares refers to the sum of coordinate residual squares. Dividing by the fixed number of observations or multiplying by a positive constant changes the objective value but not its minimisers. Choosing another metric, adding a penalty or restricting $w$ can change the minimising set, so each altered problem needs its own derivation.

The column space $S=C(X)$ is finite dimensional. Its orthogonal projection $p$ of $y$ exists and is unique by Section 3. Because $p$ belongs to $S$, at least one $w$ satisfies $Xw=p$. These and only these weights minimise $F$: for any candidate, $\|y-Xw\|^2=\|y-p\|^2+\|p-Xw\|^2$. Thus existence of minimising weights holds even for a rank-deficient design. The fitted vector is uniquely determined by the subspace and the chosen distance, while the map from weights to that vector may be many-to-one.

Residual perpendicularity gives the **normal equations** $X^\top(y-Xw)=0$, equivalently $X^\top Xw=X^\top y$. Necessity can also be proved by a direct scalar variation. If residual $r$ has a nonzero dot product with a column $a_j$, change only weight $j$ by $t$. The objective change is $t^2\|a_j\|^2-2t a_j^\top r$. The column is nonzero in this situation. Choosing $t=(a_j^\top r)/\|a_j\|^2$ gives a strictly negative change, contradicting minimality. Consequently the residual has zero dot product with every column. This argument has no derivative and covers all unconstrained real weights.

For sufficiency, suppose $X^{\top}r=0$. A weight change $h$ gives residual $r-Xh$, with $r^{\top}Xh=0$. Expansion yields $F(w+h)=F(w)+\|Xh\|^2\ge F(w)$. Hence every normal-equation solution is a global minimiser. Equality holds exactly for $h\in N(X)$. We have proved both directions and the entire minimiser family, rather than merely finding a stationary candidate. With full column rank, $Xh=0$ forces $h=0$ and the minimiser is unique. Otherwise all weights in $w+N(X)$ minimise with the same fitted vector.

::: worked title="Residuals are perpendicular in observation space"
For the three-record line fit, $X^{\top}r$ has two entries: $\sum_i r_i=0$ and $\sum_i x_i r_i=0$. With $r=(-1/6,1/3,-1/6)$, both identities hold. The residual lives in $\mathbb R^3$, perpendicular to the two-dimensional plane of possible predictions. In a scatter plot, its three vertical discrepancies are not generally perpendicular to the fitted line drawn in the $x$–$y$ plane. The normal equations concern observation-vector geometry, a different space.
:::

With an intercept column of ones, orthogonality to that column implies the residuals sum to zero. Without that column, there is no such automatic guarantee. An exact-fit target has residual zero; zero is perpendicular to every column, so the normal equations include interpolation as a special case. The residual can be nonzero while $X^{\top}r$ is zero, as in the line-fit example. Confusing the two arrays would make a correct approximate fit appear exact.

::: figure #fig-12-3
Regression projects an observation vector in $\mathbb R^m$ onto the design's column space. Vertical scatter-plot residuals represent its coordinates, while perpendicularity is a statement in observation space.
:::

Weighted least squares with symmetric positive-definite $W$ minimises $r^{\top}Wr$. The same perpendicular-decomposition or variation argument gives $X^{\top}Wr=0$ and $X^\top WXw=X^\top Wy$. For diagonal weights, one can scale rows of $X$ and $y$ by the square roots of the weights and solve an ordinary Euclidean problem. Zero or negative weights require separate treatment, because the inner-product proof no longer applies unchanged. The numerical shape and interpretation of weights are part of the specification.

Normal equations describe optimality; they do not require using their Gram matrix as the algorithm. A solution computed by QR or by singular value decomposition (SVD, Module 14) can satisfy them to numerical tolerance while avoiding that intermediate. When testing a computed fit, inspect the residual and $X^{\top}r$ with a scale-aware tolerance and the declared rank. A small normal-equation residual tests approximate stationarity. To bound the distance to a minimiser from this check, we also need information about conditioning. It still supplies no independent evidence about noise, omitted variables, causal meaning or extrapolation.

::: check
Why can $X^{\top}r=0$ hold when $r\ne 0$? Under what condition does $F(w+h)=F(w)$ for a minimising $w$?
:::
::: answer
A nonzero residual can lie in the left null space, perpendicular to all prediction directions. The objective remains equal exactly when $Xh=0$, meaning the parameter change lies in the design's null space. Full column rank excludes any nonzero such change.
:::

## Minimum-norm weights and the geometry of the pseudoinverse {#s6}

For a rank-deficient design, a least-squares minimiser $w_0$ (here a complete vector, distinct from the intercept in the line fit) determines the family $w_0+N(X)$. To choose one representative, a common additional rule minimises the Euclidean parameter norm. Module 11 gave the orthogonal decomposition of parameter space into $R(X)$ and $N(X)$. Write $w_0=u+k$ with $u$ in the row space and $k$ in the null space. Since $Xk=0$, $Xu=Xw_0$, so $u$ is also a least-squares minimiser. Every equivalent minimiser has form $u+n$ with $n\in N(X)$. Orthogonality gives $\|u+n\|^2=\|u\|^2+\|n\|^2$, uniquely minimised at $n=0$.

Thus the **minimum-norm least-squares solution** is the unique minimiser that belongs to the row space. Its uniqueness comes from an added choice of parameter metric, not from information newly supplied by the observations. Reparameterising or rescaling features can change which coefficient vector has smallest ordinary Euclidean norm, even when the possible predictions are unchanged. The coordinate convention therefore matters for this selection rule.

::: worked title="Duplicate features split the identifiable coefficient"
Use $X$ with rows $(1,x,x)$ for $x=0,1,2$ and targets $(1,2,2)$. The fit requires $w_0=7/6$ and $w_1+w_2=1/2$, giving the family $(7/6,t,1/2-t)$. Its squared norm is $(7/6)^2+t^2+(1/2-t)^2=(7/6)^2+1/8+2(t-1/4)^2$. The minimum-norm choice is $(7/6,1/4,1/4)$. Adding any multiple of $(0,-1,1)$ leaves the fit unchanged. Splitting the slope equally is a convention justified by this parameter norm, not evidence that each duplicate feature has half the physical effect.
:::

The map taking $y$ to this unique representative is the **pseudoinverse** $X^{+}$. Its geometry has two stages: project $y$ onto $C(X)$, then apply the inverse of $X$ restricted from $R(X)$ to $C(X)$. That restricted map is bijective by Module 11: its kernel in the row space is zero, and it reaches the whole column space. Projection and this inverse are linear, so their composition is a linear map from $\mathbb R^m$ to $\mathbb R^d$, represented by a $d\times m$ matrix. This construction supplies the pseudoinverse without requiring a square inverse of $X$.

It satisfies $XX^+=P_C$ and $X^+X=P_R$, the orthogonal projections onto the column and row spaces. The first identity follows because applying $X$ to the chosen weights gives back the projected target. The second follows because any parameter splits into row-space and null-space parts, and the minimum-norm solution retains exactly its row-space part. Therefore $XX^{+}X=X$ and $X^{+}XX^{+}=X^{+}$, and both $XX^{+}$ and $X^{+}X$ are symmetric. These four identities are the Moore–Penrose conditions. The geometric construction proves them and explains why the rectangular pseudoinverse is different from an ordinary two-sided inverse. Module 14 will derive its singular-value formula and numerical cutoff issues.

::: figure #fig-12-4
Targets first project into the column space. The inverse restricted to the row space then selects a coefficient vector with no null component, producing the minimum-norm representative.
:::

A numerical pseudoinverse may discard sufficiently weak directions according to a tolerance. That changes the effective subspaces used in the calculation. A returned minimum-norm vector concerns that numerical policy and the supplied array; keep the exact mathematical construction separate. In the pinned least-squares interface, rank-deficient designs can also yield an empty returned residual-summary array even when the actual residual is nonzero. Compute $y-Xw$ explicitly to assess the discrepancy rather than treating an empty summary as a proof of exact fit.

Least squares finally separates three questions. What vector is closest to the observed targets under the objective? Which coefficient representative is selected among equivalent fits? What prediction or interpretation should transfer to new records? Orthogonal projection answers the first, and full rank or an added convention answers the second. The third needs a feature-domain assumption and later statistical evidence. A zero training residual can arise from interpolation and still accompany poor future behaviour; a small residual can coexist with unstable coefficients. Keep these limits with the useful algebra, rather than attaching unsupported conclusions to a successful solver call.

::: check
Does the pseudoinverse make all targets exactly reachable? Does its unique minimum-norm vector remove a design's null space?
:::
::: answer
No. $XX^{+}y$ is the projection, equal to $y$ only when $y$ belongs to the column space. The null space remains a property of $X$. Minimum norm selects its row-space representative from an existing equivalence family; it does not make the observation map injective.
:::

## Common misconceptions {#misconceptions}

| Claim | Correction |
|---|---|
| A projection coefficient is the projected vector | Multiply the coefficient by its generator. |
| For rectangular $Q$, $Q^\top Q=I$ implies $QQ^\top=I$ | $QQ^\top$ projects onto the column space of $Q$. |
| Gram–Schmidt can normalise a zero remainder | Zero signals dependence and requires a guard. |
| Normal equations require differentiation | Perpendicularity or scalar variation proves both directions. |
| A scatter-plot residual is perpendicular to its line | Orthogonality holds in observation-vector space. |
| A unique fitted vector implies unique weights | Null directions leave predictions unchanged. |
| An empty residual summary means perfect fit | Compute the actual residual under the library contract. |
| A tiny residual guarantees robust coefficients | Weak directions can amplify data perturbations. |

## Three CPU labs {#labs}

Use the Python 3.11 and NumPy baseline in [array preparation](numpy_primer_EN.html). Outputs below are captured by running the downloadable scripts. Predict the shapes and expected identities first; use tolerances for floating-point equalities and distinguish them from the exact proofs.

### Lab A · Projections and orthonormalisation {#lab1}

Compare the Euclidean and weighted diagonal-line projections. Predict which residual dot product should be zero in each geometry. Trace modified Gram–Schmidt, verify $Q^{\top}Q$ and QR, and explain the duplicate-column guard rather than removing it to continue execution.

{{LAB:lab1}}

**Deliverable:** the two objectives, projected vectors and residual conditions, followed by a two-column factorisation with shapes and reconstruction. Explain why tiny nonzero residual dot products caused by rounding are compatible with an exact orthogonality theorem.

### Lab B · QR fitting and the minimum-norm family {#lab2}

Fit the three records with reduced QR and the library least-squares solver. Check residual perpendicularity explicitly. Duplicate the $x$ feature, predict the weight family, and verify that the minimum-norm representative is perpendicular to the null direction. Inspect the returned residual summary separately from the computed residual.

{{LAB:lab2}}

**Deliverable:** the unique predicted vector, the full equivalent coefficient family, its minimum-norm member and SSE. Explain why the library's empty rank-deficient summary does not mean that all records were fitted exactly.

### Lab C · Gram rounding and target sensitivity {#lab3}

Write the exact Gram matrix before running. Compare it with the rounded matrix, then compare QR and library weights. Perturb the target along the weak direction and measure the coefficient change and residual. The captured normal-equation result is for this baseline; another arithmetic backend may produce an invertible matrix that gives inaccurate coefficients instead of the same exception.

{{LAB:lab3}}

**Deliverable:** separate the avoidable Gram-matrix rounding loss from the design's intrinsic sensitivity to target changes. A stable solver avoids the first issue and cannot remove the second. Explain what a small residual actually certifies.

## Exercises with complete solutions {#exercises}

Exercises 1–12 are required; 13–14 add 35 optional minutes. Unless labelled weighted, every inner product is Euclidean and residual means $y-Xw$.

::: exercise #e1 level=1 kind=calculation minutes=6
Project $(3,2)$ onto $\operatorname{span}\{(1,1)\}$ and compute the residual and its squared length.
:::
::: solution
$c=5/2$, $p=(5/2,5/2)$, $r=(1/2,-1/2)$ and $\|r\|^2=1/2$. The residual has zero dot product with $(1,1)$. Every alternative $(a,a)$ gives squared discrepancy $1/2+2(a-5/2)^2$, proving the displayed minimum.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
Let $Q=(1,0,0)$ be a single unit column. Compute $Q^{\top}Q$, $QQ^{\top}$, and the projection of $(2,3,4)$.
:::
::: solution
$Q^{\top}Q$ is the $1\times 1$ identity, $QQ^{\top}=\operatorname{diag}(1,0,0)$, and the projection is $(2,0,0)$. The residual $(0,3,4)$ is perpendicular to the line. A one-dimensional projection is not the $3\times 3$ identity.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
In Gram–Schmidt for $a_1=(1,1,0),a_2=(1,0,1)$, compute the first removal coefficient and the second remainder.
:::
::: solution
We have $q_1=(1,1,0)/\sqrt2$, coefficient $q_1^\top a_2=1/\sqrt2$, and $v_2=a_2-(1/2,1/2,0)=(1/2,-1/2,1)$. Its squared length is $3/2$, so $q_2=(1,-1,2)/\sqrt6$. This unit vector is perpendicular to $q_1$.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
For a matrix $X$ of shape $7\times3$ with full column rank and a single target $y$, give the shapes of the reduced factors $Q$ and $R$, the vectors $Q^\top y$, $w$ and $p$, and the equation to solve.
:::
::: solution
The matrices $Q$ and $R$ have shapes $7\times3$ and $3\times3$ respectively. The vectors $Q^\top y$ and $w$ have length three, and $p=Xw$ has length seven. Solve $Rw=Q^\top y$ by triangular back substitution. $Q^{\top}Q=I_3$, while $QQ^{\top}$ is a $7\times 7$ projection of rank three.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Prove without differentiation that a point in a subspace is the unique closest point to the target if the residual is perpendicular to that subspace.
:::
::: solution
Suppose $p\in S$ and $r=y-p$ is perpendicular to $S$. For any $s\in S$, $p-s\in S$, so $r$ and $p-s$ are perpendicular. Therefore $\|y-s\|^2=\|r\|^2+\|p-s\|^2\ge\|r\|^2$. Equality requires $p-s=0$ by positive definiteness, proving uniqueness. Existence is supplied by $p=QQ^{\top}y$ for an orthonormal basis of $S$; $Q^{\top}r=0$ verifies perpendicularity.
:::

::: exercise #e6 level=2 kind=proof minutes=15
Prove both necessity and sufficiency of $X^\top(y-Xw)=0$ for unconstrained least squares using scalar variation and orthogonal expansion.
:::
::: solution
If a column $a_j$ has $a_j^\top r\ne 0$, changing weight $j$ by $t=(a_j^\top r)/\|a_j\|^2$ lowers the objective by $(a_j^\top r)^2/\|a_j\|^2$, contradicting minimality. Thus the residual is perpendicular to every column. Conversely, if $X^{\top}r=0$, every change $h$ satisfies $r^{\top}Xh=0$, giving $F(w+h)=F(w)+\|Xh\|^2\ge F(w)$. Equality holds exactly for null directions. No differentiation or full-rank assumption is needed.
:::

::: exercise #e7 level=2 kind=proof minutes=15
Prove a rank-deficient least-squares family has a unique minimum-Euclidean-norm member in the row space.
:::
::: solution
Decompose one minimiser $w_0=u+k$ into row-space and null-space components. Then $Xu=Xw_0$, and all equivalent minimisers are $u+n$, $n\in N(X)$. Row and null spaces are perpendicular, so $\|u+n\|^2=\|u\|^2+\|n\|^2$. Positive definiteness makes $n=0$ the unique norm minimum. The extra norm criterion selects one member of the family of least-squares solutions.
:::

::: exercise #e8 level=2 kind=application minutes=13
Fit the records $(0,1),(1,2),(2,2)$ by $y\approx w_0+w_1x$; give residuals, SSE and both normal-equation checks.
:::
::: solution
We have $X^\top X=\begin{bmatrix}3&3\\3&5\end{bmatrix}$ and $X^\top y=(5,6)$. Solving gives $w_1=1/2$ and $w_0=7/6$. Predictions $(7/6,5/3,13/6)$ produce residuals $(-1/6,1/3,-1/6)$. The SSE is $1/36+1/9+1/36=1/6$. The residuals sum to zero and their $x$-weighted sum is $1/3-2/6=0$. Full column rank ensures unique weights.
:::

::: exercise #e9 level=2 kind=application minutes=13
Project $(3,2)$ onto $\operatorname{span}\{(1,1)\}$ using $W=\operatorname{diag}(4,1)$. Compare the weighted and ordinary residual orthogonality conditions.
:::
::: solution
We obtain $c=(12+2)/(4+1)=14/5$, $p=(14/5,14/5)$ and $r=(1/5,-4/5)$. The weighted inner product with $(1,1)$ is $4/5-4/5=0$, while the ordinary dot product is $-3/5$. The changed closest point minimises $4(3-a)^2+(2-a)^2$; the usual Euclidean point $(5/2,5/2)$ solves a different objective.
:::

::: exercise #e10 level=2 kind=application minutes=13
Duplicate the $x$ column in Exercise 8. Give all minimising weights and derive the minimum-norm one.
:::
::: solution
All weights are $(7/6,t,1/2-t)$ because only the sum of duplicate-feature weights is identified. The squared norm is $(7/6)^2+1/8+2(t-1/4)^2$, uniquely minimised at $t=1/4$. Thus $w_{\min}=(7/6,1/4,1/4)$. The null direction is $(0,-1,1)$, and $w_{\min}$ is perpendicular to it. All family members have the same predictions and SSE $1/6$.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=16
A scatter plot labels vertical residuals perpendicular to the fitted line and asserts every least-squares residual has zero sum. Repair both claims.
:::
::: solution
The residual vector $r\in\mathbb R^m$ is perpendicular to $C(X)$. This says nothing about each vertical segment in the scatter plot. The residual sum is zero when the design includes an intercept column of ones. Without it, take $X=\begin{bmatrix}1\\2\end{bmatrix}$, $y=(1,0)$. The fit coefficient is $1/5$, residual $(4/5,-2/5)$ has $X^{\top}r=0$ but sum $2/5$. Thus the optimality condition alone does not force zero sum for every design.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=16
A program reports an empty least-squares residual-summary array as an exact fit, forms $X^{\top}X$ despite a weak feature direction, and treats a tiny residual as robust coefficient recovery. Give three repairs.
:::
::: solution
Compute $y-Xw$ and its SSE. In Lab B the rank-deficient fit returns an empty summary despite an SSE of $1/6$. Use QR or an appropriate least-squares solver to avoid forming a rounded Gram matrix. In Lab C the difference of order $\delta$ enters that matrix as a term of order $\delta^2$ and can disappear. Then perturb the data and analyse conditioning separately. A change of norm about $1.4\times10^{-8}$ in the target changes the weights by roughly $(-1,1)$ even though QR still gives a tiny residual.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Find the closest point to $y=(3,0)$ on the affine line $(1,0)+\operatorname{span}\{(1,1)\}$, and prove the translation rule.
:::
::: solution
Translate the target to $y-p_0=(2,0)$, whose projection onto the diagonal is $(1,1)$. Add $p_0$ back to get $(2,1)$, with residual $(1,-1)$. Any affine candidate is $p_0+s$, $s\in S$, and $\|y-(p_0+s)\|=\|(y-p_0)-s\|$. Thus the ordinary subspace closest-point theorem proves the rule and uniqueness.
:::

::: exercise #e14 level=3 kind=extension minutes=20
Show that the product of two orthogonal projections need not be an orthogonal projection. Prove that the product of commuting orthogonal projections projects orthogonally onto the intersection of their images.
:::
::: solution
Take $P=\begin{bmatrix}1&0\\0&0\end{bmatrix}$ and $Q=(1/2)\begin{bmatrix}1&1\\1&1\end{bmatrix}$. Both are symmetric and idempotent. $PQ=(1/2)\begin{bmatrix}1&1\\0&0\end{bmatrix}$ is neither symmetric nor idempotent, so is not an orthogonal projection. If $P$, $Q$ commute, $(PQ)^{\top}=QP=PQ$ and $(PQ)^2=P^2Q^2=PQ$. Every image vector $PQy$ is fixed by $P$ and $Q$, hence in both images. Conversely a vector fixed by both is fixed by $PQ$. Thus the product is the orthogonal projection onto the intersection. Indeed, for $T=PQ$ we have $(Tz)^\top (y-Ty)=z^\top(T-T^2)y=0$ for every $z$.
:::

## Ten-question self-check {#quiz}

```quiz
? For nonzero $u$, what is the projection of $y$ onto $\operatorname{span}\{u\}$?
- [x] $u(u^{\top}y)/(u^{\top}u)$
- [ ] The scalar $u^{\top}y$ alone
- [ ] $u(u^{\top}u)/(u^{\top}y)$ for every $y$
> Multiplying $u$ by the stated coefficient makes the residual perpendicular to $u$. The reciprocal expression can be undefined.

? $Q$ is $m\times d$ with orthonormal columns and $d<m$. What is $QQ^{\top}$?
- [ ] The identity on all of $\mathbb R^m$
- [x] The projection onto $C(Q)$
- [ ] A $d\times d$ coordinate identity
> $Q^{\top}Q$ is the $d\times d$ identity. $QQ^{\top}$ is $m\times m$ and retains only the column-space component.

? A Gram–Schmidt remainder is exactly zero. What follows?
- [ ] Normalising it yields a new unit direction
- [ ] All the earlier columns must be dependent
- [x] This column adds no new direction to the previous span
> A zero remainder expresses the column using earlier directions. Division by its norm is invalid.

? Which reduced QR equation solves full-column-rank least squares?
- [x] $Rw=Q^\top y$
- [ ] $Qw=y$ for every target
- [ ] $R^{\top}w=Qy$ with these same shapes
> Orthogonal decomposition makes the variable part of the objective $\|Q^{\top}y-Rw\|^2$. The other equations are generally incompatible or dimensionally invalid.

? What do the normal equations say about the residual $r=y-Xw$?
- [ ] $r=0$ in every fit
- [x] $X^{\top}r=0$
- [ ] Each scatter-plot segment is perpendicular to its drawn line
> Residuals are perpendicular to prediction directions in observation space and may be nonzero.

? When are unconstrained least-squares weights unique?
- [ ] Whenever the fitted vector is unique
- [ ] Whenever a solver returns one vector
- [x] When $X$ has full column rank
> Null directions produce equivalent minimisers. Projection makes fitted vectors unique even when that kernel is nonzero.

? What selects the minimum-Euclidean-norm representative?
- [x] Its null-space component is zero
- [ ] It makes every target exactly reachable
- [ ] It removes the design's existing kernel
> The representative lies in the row space. It adds a selection criterion without altering the map or its reachable targets.

? A rank-deficient library fit returns an empty residual summary. What should be checked?
- [ ] Assume SSE is zero
- [x] Compute $y-Xw$ and its norm explicitly
- [ ] Infer full column rank
> The return contract can omit this summary for rank-deficient designs. The actual discrepancy needs its own calculation.

? Using QR avoids forming a rounded Gram matrix for nearly collinear columns. What remains possible?
- [ ] Exact rank must become one
- [ ] All measurements become trustworthy
- [x] Tiny target changes can still greatly change weights
> Even a stable algorithm can give very different weights after a small change in the data.
```

<div class="free-response" data-free-response data-key="math-series:m12:q10">
<label for="q10-response">10. Derive least-squares optimality without calculus. Explain residual orthogonality, the complete minimiser family, and how the minimum-norm representative is chosen.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Use a perpendicular decomposition or scalar variation, then separate predictions from parameters."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I proved sufficiency, described all changes in the null space, and explained the extra norm criterion.</label>
</div>

::: answer
Projection $p$ onto $C(X)$ gives $y-Xw=(y-p)+(p-Xw)$, an orthogonal sum; minimisation requires $Xw=p$. Equivalently $r$ is perpendicular to every column, $X^{\top}r=0$. Then $F(w+h)=F(w)+\|Xh\|^2$, so all and only changes in $N(X)$ preserve the optimum. Weights form $w+N(X)$, with unique predictions. Decompose $w$ into row and null components and retain the row component: adding any null component strictly increases its squared norm unless that component is zero. This chooses a minimum-norm representative without making the original map injective.
:::

## Guided reading {#reading}

Use orthogonality, projection and linear-regression selections in the authors' [Mathematics for Machine Learning companion](https://mml-book.com/). For numerical contracts, read official NumPy 1.26 documentation for [QR](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.qr.html), [least squares](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.lstsq.html), and [pseudoinverse](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.pinv.html). These supplement the original proofs and examples above.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Projection: which assumption makes the extra squared-distance term nonnegative and uniquely zero? |
| Session 4 · 20 minutes | QR shapes, rank-dependent residual returns, and pseudoinverse cutoffs: what does each numerical call promise? |

## Review and next steps {#summary}

Without notes, derive the line projection, prove subspace uniqueness, and construct a two-column QR factorisation. Derive both directions of the normal equations without calculus. Distinguish fit uniqueness, weight uniqueness and minimum-norm selection, then describe one numerical and one modelling limitation.

**Exit task:** For $X=\begin{bmatrix}1\\1\\1\end{bmatrix}$ and $y=(1,2,3)$, verify that the weight is $2$, the fit is $(2,2,2)$, the residual is $(-1,0,1)$ and the SSE is $2$. Check that the residual is perpendicular to the column of $X$. Duplicating that column yields weights $(t,2-t)$ with minimum norm at $(1,1)$. Explain why the fit is unchanged and what further evidence you would need to assess future predictions.

**Ready to move on:** you can identify the relevant spaces, objective and algorithm before interpreting a fit. Module 13 develops eigenvalues and quadratic forms; Module 14 will derive singular values and the computational pseudoinverse. Check the [course overview](index.html) for availability.

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| Inner product / orthogonal | Symmetric positive-definite bilinear form / zero inner product | 内积、正交 |
| $Q$ / $Q^{\top}Q=I$ | Orthonormal columns / coordinate identity | 标准正交列 |
| $P$ / $p$ / $r$ | Projection map / fitted vector / target minus fit | 投影、拟合向量、残差 |
| Gram–Schmidt | Remove earlier components then normalise | 格拉姆–施密特 |
| QR / $R$ | Orthonormal–triangular factorisation / upper triangular factor | QR 分解、上三角因子 |
| $X^{\top}r=0$ | Euclidean least-squares optimality | 正规方程 |
| SSE | Sum of squared residuals | 残差平方和 |
| Minimum norm / $X^{+}$ | Extra coefficient-selection rule / pseudoinverse map | 最小范数、伪逆 |
| Sensitivity / stability | Data response / numerical algorithm's error behaviour | 敏感性、稳定性 |
