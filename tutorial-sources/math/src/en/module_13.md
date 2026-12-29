## What invariant directions tell us about a linear map {#start}

A repeated linear transformation can stretch one direction, reverse another, rotate a plane or mix directions through a shear. Eigenvectors identify directions that the map leaves invariant up to scalar multiplication. When enough independent eigenvectors exist, their coordinates turn the map into separate scalar actions. A real symmetric matrix has an especially strong version: an orthonormal eigenbasis, real eigenvalues and a direct interpretation of quadratic geometry.

Those conclusions do not hold for every matrix. A quarter-turn has no real eigenvector. A defective two-dimensional map has too few independent eigenvectors even though its characteristic equation has two roots counting multiplicity. A nonsymmetric map can amplify a norm temporarily while every eigenvalue has magnitude below one. This lesson teaches the useful spectral results together with the assumptions that make each conclusion valid.

**Retrieval check:** explain orthonormal coordinates and a similarity transformation $P^{-1}AP$. Review [Module 12](module_12_EN.html#s3) and [basis changes](module_11_EN.html#s3). Determinants and inverse maps come from [Module 10](module_10_EN.html#s5). Complex numbers are introduced below where needed; no calculus is required for the finite-dimensional arguments.

## Eigenpairs, invariant lines and characteristic equations {#s1}

For a linear map $A$ from a finite-dimensional vector space to itself, an **eigenvector** $v$ is a nonzero vector satisfying $Av=\lambda v$ for some scalar **eigenvalue** $\lambda$. Together they form an eigenpair. Nonzero is essential: zero satisfies the equation for every $\lambda$ and therefore identifies no special direction. Every nonzero scalar multiple of an eigenvector is another eigenvector for the same value. The invariant object is usually its line or larger eigenspace, not one uniquely signed and normalised coordinate array.

If $\lambda>0$ in a real eigenpair, $A$ preserves the ray's orientation and scales its length by $\lambda$. Negative $\lambda$ reverses orientation, and $\lambda=0$ collapses that eigenvector to zero. An eigenvalue equal to one fixes that entire eigendirection. The eigenvalue need not describe the scaling of every vector, since other vectors can combine several eigendirections or the map can lack a complete eigenbasis. The eigenvector equation compares $Av$ and $\lambda v$ in the same space. A rectangular matrix with unequal dimensions maps between different coordinate spaces, so these two vectors would have different lengths as arrays.

Rearranging gives $(A-\lambda I)v=0$. A nonzero solution exists exactly when the square matrix $A-\lambda I$ is singular, equivalently $\det(A-\lambda I)=0$. This is the characteristic equation. For $A=\begin{bmatrix}a&b\\c&d\end{bmatrix}$, it is $(a-\lambda)(d-\lambda)-bc=\lambda^2-(a+d)\lambda+(ad-bc)=0$. Thus the two roots, counting multiplicity over the complex numbers, have sum $\operatorname{tr}(A)=a+d$ and product $\det(A)=ad-bc$. These checks help detect arithmetic mistakes but do not replace verifying each corresponding vector.

::: worked title="A symmetric map's sum and difference directions"
For $A=\begin{bmatrix}2&1\\1&2\end{bmatrix}$, the characteristic polynomial is $(2-\lambda )^2-1=(\lambda-1)(\lambda-3)$. With $\lambda=3$, the equations give $v_1=v_2$, so $(1,1)$ is an eigenvector. With $\lambda=1$, they give $v_1=-v_2$, so $(1,-1)$ is one. Multiplication verifies $A(1,1)=(3,3)$ and $A(1,-1)=(1,-1)$. Their unit versions are perpendicular; trace four and determinant three agree with eigenvalue sum and product.
:::

The **eigenspace** $E_\lambda$ is the kernel $N(A-\lambda I)$, a subspace containing the zero vector even though zero is not itself an eigenvector. A basis for that kernel gives all eigenvectors for $\lambda$ through nonzero combinations. Its dimension is the geometric multiplicity. The number of times $\lambda$ appears as a characteristic-polynomial root is the algebraic multiplicity. They are different quantities; repeated roots do not automatically supply additional independent directions. A scalar matrix $\lambda I$ in dimension at least two has a repeated root and every nonzero vector as an eigenvector, while the defective example below has a repeated root and only one line.

Eigenvalues are invariant under a basis change. If $B=P^{-1}AP$ and $Av=\lambda v$, then $B(P^{-1}v)=P^{-1}Av=\lambda P^{-1}v$. The transformed vector is nonzero because $P$ is invertible, and reversing the change gives the converse. The coordinate tuples can differ, but the map's spectral values do not. Some simple modifications can also be predicted directly: $A+\alpha I$ has the same eigenvectors with values $\lambda+\alpha$, and the inverse of an invertible matrix $A$ has eigenvalues $1/\lambda$. Verify the latter by applying $A^{-1}$ to $Av=\lambda v$, noting that invertibility excludes $\lambda=0$. These identities are useful checks when analysing a shifted system or an inverse solve.

To find the eigenpairs of a small matrix, first solve the characteristic equation, then solve each homogeneous system, and finally substitute into $Av=\lambda v$. Choosing a unit length makes comparisons convenient but does not remove sign ambiguity. In floating-point calculations, inspect a scaled residual such as $\|Av-\lambda v\|$ relative to $\|A\|\|v\|$ and the intended tolerance. When $A=0$, check the absolute residual instead of dividing by zero. A tiny residual indicates approximate satisfaction of the equation. For a nonsymmetric matrix it need not imply proximity to an exact eigenvalue, and it gives no uniqueness guarantee for the eigenvector.

::: check
Is zero an eigenvector? If $v$ is a unit eigenvector, does $-v$ indicate a different eigendirection? What does $\lambda=0$ tell you about invertibility?
:::
::: answer
Zero is excluded. The sign-flipped vector spans the same line and satisfies the same equation. A zero eigenvalue supplies a nonzero null vector, so the square map is not invertible. Conversely a nonzero kernel vector is an eigenvector with eigenvalue zero.
:::

## Diagonalisation, defective matrices and complex eigenvalues {#s2}

If $A$ has $d$ independent eigenvectors in a $d$-dimensional space, put them into an invertible matrix $V$ and their eigenvalues into diagonal $\Lambda$ in the same order. The column equations give $AV=V\Lambda$, hence $A=V\Lambda V^{-1}$. This is **diagonalisation**. In eigenbasis coordinates $c=V^{-1}x$, one application becomes Λc. The columns need not be orthogonal; replacing $V^{-1}$ by $V^{\top}$ is valid only when $V$ is orthogonal over the reals. Conversely any such diagonal representation supplies an eigenbasis from its columns, so the existence of a full independent eigenbasis is exactly the condition.

Eigenvectors for distinct eigenvalues are independent. A short proof uses a minimal dependent sublist. Suppose $\sum_i c_i v_i=0$ with every coefficient in that minimal sublist nonzero. Apply $A$ and then subtract $\lambda_{\rm last}$ times the original relation. The last term vanishes and each remaining coefficient becomes $c_i(\lambda_i-\lambda_{\rm last})$, which is nonzero because the values are distinct. This is a shorter dependence relation, a contradiction. Thus $d$ distinct eigenvalues guarantee diagonalisation over the field containing them. Repeated values require checking the dimensions of their eigenspaces instead of assuming the same conclusion.

::: worked title="A repeated eigenvalue with only one eigenvector direction"
$J=\begin{bmatrix}1&1\\0&1\end{bmatrix}$ has characteristic polynomial $(\lambda-1)^2$. But $(J-I)v=(v_2,0)$, so eigenvectors satisfy $v_2=0$. Its only eigenspace is $\operatorname{span}\{(1,0)\}$, dimension one, insufficient for $\mathbb R^2$. Therefore $J$ is defective and cannot be diagonalised. It still acts on every vector; the missing eigenbasis is a limitation of the proposed representation, not a failure of the linear map.
:::

Complex numbers allow characteristic roots that are not real. Write $i^2=-1$ and $z=a+bi$; addition and multiplication follow this rule, and $|z|=\sqrt{a^2+b^2}$. Real matrices can act on complex vectors by the same entry formulas. A quarter-turn $R=\begin{bmatrix}0&-1\\1&0\end{bmatrix}$ has characteristic equation $\lambda ^2+1=0$ and eigenvalues $i$ and $-i$. For $i$, a vector $(1,-i)$ satisfies $R(1,-i)=(i,1)=i(1,-i)$. No nonzero real $v$ satisfies $Rv=\lambda v$ with a real $\lambda$, since rotating by ninety degrees does not keep a real line invariant.

The quarter-turn is diagonalisable over the complex numbers, but it has no real eigenbasis. Always specify the field when discussing diagonalisation. Nonreal roots of a real characteristic polynomial come in conjugate pairs. Conjugating a complex eigenpair of a real matrix produces another eigenpair. A real plane rotation thus has a description either as a real rotation block or in a complex eigenbasis. For the quarter-turn, the two eigenvalues both have modulus one. The orthogonality of the rotation matrix guarantees that real vector lengths are preserved, even though individual coordinates can change.

Repeated eigenvalues can also introduce basis ambiguity even when diagonalisation succeeds. For $A=I_2$ every nonzero vector is an eigenvector with value one. Any independent basis diagonalises it, and any orthonormal basis is equally valid for its symmetric spectral representation. A library can rotate the basis inside this repeated eigenspace. Comparing its individual columns with one preferred answer is consequently the wrong correctness test; compare the eigenspace or reconstructed map instead.

Diagonalisation is a change of description. It can simplify a map's powers and geometry, but it does not automatically make the coordinate change numerically safe. A nearly dependent eigenvector matrix $V$ can strongly distort lengths in its coordinates, and an exact defective map has no invertible $V$ at all. Numerical output that presents almost parallel columns should not be accepted as a robust independent basis merely because the array has two columns.

::: check
Why are two printed eigenvalues for $J$ not enough to justify $J=V\Lambda V^{-1}$? Does a complex pair for a real rotation indicate an invalid numerical result?
:::
::: answer
The required $V$ must contain a full independent eigenbasis; $J$'s repeated root has only one eigendirection. A real rotation can have valid complex eigenpairs. To assess diagonalisation, check both the scalar field and the number of independent eigenvectors.
:::

## The spectral theorem for real symmetric matrices {#s3}

The **real symmetric spectral theorem** states that $A=A^{\top}$ has an orthonormal basis of real eigenvectors, so $A=Q\Lambda Q^\top$ with real diagonal $\Lambda$ and orthogonal $Q$. This is stronger than arbitrary diagonalisation: $Q^{-1}=Q^{\top}$ preserves Euclidean lengths, and the eigenvalues can be ordered as real numbers. Symmetry is a hypothesis to verify. A routine that reads only one triangle of an array can return a valid decomposition of the symmetric matrix implied by that triangle without solving the nonsymmetric array you intended.

Eigenvectors with distinct eigenvalues of a symmetric matrix are perpendicular. If $Au=\lambda u$ and $Av=\mu v$, then $\lambda u^\top v=(Au)^\top v=u^\top Av=\mu u^\top v$. Thus $(\lambda-\mu )u^{\top}v=0$, and $\lambda \ne \mu$ forces $u^{\top}v=0$. Inside a repeated eigenspace, every nonzero linear combination remains an eigenvector, so Gram–Schmidt can create an orthonormal basis without changing its eigenvalue. These arguments explain orthogonality once eigenvectors exist; existence of enough real directions needs an additional argument.

The following finite-dimensional proof uses one fact from analysis. A continuous real function on the compact unit sphere attains a maximum; Module 15 explains why. Apply it to $q(x)=x^\top Ax$ to obtain a unit maximiser $v$ with value $\lambda$. For any $u$ perpendicular to $v$ and any real $t$, the normalised candidate $(v+tu)/\sqrt{1+t^2\|u\|^2}$ has quadratic value no larger than $\lambda$. Expanding and cancelling yields $2t u^\top Av+t^2(u^\top Au-\lambda\|u\|^2)\le0$ for every $t$. If $u^{\top}Av$ were nonzero, a sufficiently small $t$ of the same sign would make the linear term dominate the quadratic term and violate this inequality. Hence $u^{\top}Av=0$ for every $u$ perpendicular to $v$.

It follows that $Av$ is parallel to $v$, and dotting with $v$ gives $Av=\lambda v$. The perpendicular complement of $v$ is invariant: for $w\perp v$, $v^{\top}Aw=(Av)^{\top}w=\lambda v^{\top}w=0$. The restriction of $A$ to this $(d-1)$-dimensional complement is still symmetric in any orthonormal basis of it. By induction on dimension, starting from a one-dimensional real scalar map, the restriction has an orthonormal real eigenbasis. Joining $v$ gives one for the entire space. This proves the spectral theorem from the declared compactness fact and previously established orthonormal-basis construction, with no differentiation.

::: worked title="An orthogonal spectral reconstruction"
For $A=\begin{bmatrix}2&1\\1&2\end{bmatrix}$, take the columns of $Q$ to be $q_1=(1,-1)/\sqrt2$ and $q_2=(1,1)/\sqrt2$ and $\Lambda=\operatorname{diag}(1,3)$. Direct expansion gives $A=q_1q_1^{\top}+3q_2q_2^{\top}=\begin{bmatrix}2&1\\1&2\end{bmatrix}$. A vector $x=c_1q_1+c_2q_2$ maps to $c_1q_1+3c_2q_2$. Its squared output length is $c_1^2+9c_2^2$. The perpendicular principal directions isolate the two scaling actions without mixing their length contributions.
:::

::: figure #fig-13-1
The difference and sum directions are perpendicular eigenvectors with scaling factors one and three. The spectral representation reconstructs the same map.
:::

In general $A=\sum_i\lambda_i q_iq_i^\top$. Each $q_iq_i^{\top}$ projects onto an eigendirection and $\lambda _i$ scales it. For a repeated value, sum the projectors for any orthonormal basis of its eigenspace; that sum is basis independent. Individual signed vectors are not. This is useful for validating decompositions and interpreting geometry without attaching significance to arbitrary column signs or rotations within a repeated subspace.

Orthogonal diagonalisation also characterises real symmetry in the reverse direction: if $A=Q\Lambda Q^\top$ with real diagonal $\Lambda$, transposing gives $A^{\top}=Q\Lambda Q^{\top}=A$. Thus a nonsymmetric real matrix cannot have this representation, even if all its eigenvalues happen to be real. The theorem is a structural result about self-adjoint Euclidean maps, not a general promise made by an eigenvalue solver.

::: check
Do distinct eigenvalues guarantee perpendicular eigenvectors for a nonsymmetric matrix? If a symmetric matrix has a repeated value, must its eigenvectors be unique up to sign?
:::
::: answer
No to both. Distinct values guarantee independence, but the perpendicularity proof used symmetry. A repeated eigenspace permits arbitrary orthonormal rotations inside that subspace; sign ambiguity is only the one-dimensional special case.
:::

## Quadratic forms, definiteness and level sets {#s4}

A **quadratic form** is $q(x)=x^\top Ax$. For a real nonsymmetric $A$, only its symmetric part $S=(A+A^{\top})/2$ contributes: the skew part $K=(A-A^{\top})/2$ satisfies $x^{\top}Kx=0$ because this scalar equals its own transpose $x^{\top}K^{\top}x=-x^{\top}Kx$. Thus quadratic classification concerns $S$, not arbitrary nonsymmetric eigenvalues of $A$. In the main discussion $A$ is symmetric, making the spectral theorem directly applicable.

Write $x=Qc$ and use $Q^{\top}Q=I$. Then $x^\top Ax=c^\top\Lambda c=\sum_i\lambda_i c_i^2$. The matrix $A$ is **positive definite** if this value is strictly positive for every nonzero $x$, exactly when every $\lambda _i>0$. It is **positive semidefinite** if it is nonnegative for every $x$, exactly when every $\lambda _i\ge 0$. Negative definite and semidefinite reverse the signs. It is **indefinite** when both positive and negative values occur, exactly when there are eigenvalues of both signs. Zero eigenvalues create flat directions and prevent strict definiteness.

The equivalences follow in both directions: the sign conditions make every squared-coordinate sum have the claimed sign, while an eigenvector with a forbidden-sign eigenvalue supplies a counterexample. For a positive-semidefinite matrix, $q(x)=0$ exactly when $x$ has components only in its zero eigenspaces, equivalently $Ax=0$. This implication fails for indefinite forms: positive and negative terms can cancel at a nonzero $x$ while $Ax$ remains nonzero. A zero quadratic value must therefore be interpreted with the definiteness assumption.

::: worked title="An ellipse and two different degeneracies"
For $A=\begin{bmatrix}2&1\\1&2\end{bmatrix}$, $q(x)=2x_1^2+2x_1x_2+2x_2^2$. In the difference and sum coordinates it is $c_1^2+3c_2^2$, so $q=1$ is an ellipse with semiaxes one and $1/\sqrt{3}$ along those respective directions. For $\operatorname{diag}(1,0)$, $q=1$ consists of the two parallel lines $x_1=\pm1$, unrestricted in $x_2$. For $\operatorname{diag}(1,-1)$, $q=1$ is a hyperbola and $q$ vanishes on $x_1=\pm x_2$ despite a zero-dimensional kernel. These are positive-definite, semidefinite and indefinite cases, respectively.
:::

::: figure #fig-13-2
Positive eigenvalues yield an ellipse; a zero value leaves a flat direction; mixed signs yield an indefinite contour. The zero set of an indefinite form is not its kernel.
:::

For a positive-definite form in $d$ dimensions, the $q=1$ surface has principal semiaxis lengths $1/\sqrt{\lambda_i}$. Large eigenvalues penalise movement strongly and make the corresponding contour axis short. The transformation $A$ itself scales eigenvector lengths by $\lambda _i$, which is a different geometric statement. Confusing the map's stretching factors with its quadratic level-set radii reverses the contour interpretation.

These forms appear in squared errors, energy functions and later curvature matrices. A Gram matrix $X^{\top}X$ is always positive semidefinite because $x^{\top}X^{\top}Xx=\|Xx\|^2\ge 0$. It is positive definite exactly when $X$ has full column rank. That conclusion can be proved directly before computing eigenvalues; the spectrum then supplies direction strengths. A symmetric matrix with positive entries is not necessarily positive definite: $\begin{bmatrix}1&2\\2&1\end{bmatrix}$ has eigenvalues three and minus one. Entrywise positivity and quadratic positivity are different properties.

An optional connection to undirected graphs is the Laplacian $L=D-G$, where $G$ is a symmetric adjacency matrix with nonnegative edge weights and $D$ is the diagonal matrix of row sums. Count connected components using only edges with strictly positive weight. Expanding gives $x^\top Lx=\sum_{i<j}G_{ij}(x_i-x_j)^2$, so $L$ is positive semidefinite. The all-ones vector has eigenvalue zero because each row sum of $L$ is zero. Zero energy requires equal values across every positive-weight edge, hence values constant on each connected component. Conversely such vectors have zero energy and belong to the kernel. Therefore the zero eigenspace dimension counts components. This spectral fact has a concrete proof from an energy expression; it does not require guessing eigenvalues from a drawing.

For numerical classification, specify how close-to-zero values are treated, and do not treat rounded negative values as automatically meaningful physical instability. The exact symmetric matrix, its measurement uncertainty and arithmetic error may give different levels of certainty about the sign of a tiny eigenvalue. The explorer uses deliberately separated preset spectra so its exact classifications are clear; later numerical computation develops the more delicate cases.

::: widget name=spectra
Choose a symmetric matrix, inspect its eigenvalues and principal directions, and evaluate the quadratic form on a selected vector. Compare positive-definite, semidefinite and indefinite level sets.
:::

::: check
Can a matrix with all positive entries be indefinite? Can $q(x)=0$ for nonzero $x$ prove $Ax=0$ without a semidefinite assumption?
:::
::: answer
Yes to the first: $\begin{bmatrix}1&2\\2&1\end{bmatrix}$ is negative on $(1,-1)$. No to the second: $\operatorname{diag}(1,-1)$ has $q(1,1)=0$ while $A(1,1)=(1,-1)\ne 0$. State the sign assumption before equating zero energy and kernel membership.
:::

## Matrix powers, spectral radius and discrete stability {#s5}

For $e_{k+1}=Be_k$, induction gives $e_k=B^ke_0$. In a diagonalisable case $B=V\Lambda V^{-1}$, cancelling adjacent inverse factors gives $B^k=V\Lambda^kV^{-1}$. Each eigenmode has coefficient $\lambda_i^k$ times its initial coefficient. Magnitude below one decays geometrically; above one grows when that mode is excited; magnitude one need not decay and may oscillate. A negative real value alternates sign, while a complex value combines amplitude scaling and rotation.

The **spectral radius** $\rho(B)$ is the largest eigenvalue magnitude, including complex values. For a diagonalisable finite matrix, $\rho<1$ makes every initial state tend to zero. If some value has magnitude at least one, its eigenvector provides a trajectory that does not tend to zero. For complex vectors of a real matrix, at least one of the real and imaginary parts must fail to tend to zero if the complex trajectory fails, so this obstruction also concerns real initial states. “Every initial state” distinguishes global asymptotic decay from a single trajectory that does not excite an unstable mode.

::: worked title="Decay, growth and an unstable mode with zero initial coefficient"
For $B=\operatorname{diag}(0.5,-0.8)$, $e_0=(1,1)$ yields $e_k=(0.5^k,(-0.8)^k)$ and tends to zero. For $C=\operatorname{diag}(1.2,0.5)$, the first component grows from an initial state of $(1,1)$, whereas the solution decays from $(0,1)$. The second trajectory does not make $C$ globally asymptotically stable; its spectral radius is 1.2 and an unstable initial direction exists.
:::

For symmetric $B$, orthonormal coordinates give the stronger estimate $\|B^ke_0\|\le\rho(B)^k\|e_0\|$. If $\rho<1$, Euclidean norm contracts at every step. For general diagonalisable $B$, a bound also includes the distortion factors of $V$ and $V^{-1}$, so decay need not be monotone in ordinary coordinates. Nonsymmetric mixing can amplify some vectors before eventual decay. An estimate of an asymptotic rate is not the same as a one-step Euclidean contraction guarantee.

Defective maps require more than the simple eigenbasis power formula. Let $N=\begin{bmatrix}0&3\\0&0\end{bmatrix}$, so $N^2=0$, and $B=0.5I+N$. The binomial expansion terminates: for $k\ge 1$, $B^k=0.5^k I+k\cdot 0.5^{k-1}N$. At $e_0=(0,1)$, the first step is $(3,0.5)$, larger in norm than the initial unit vector, but both coordinates eventually decay. The factor $k$ delays geometric decay without preventing it. At $B=I+\begin{bmatrix}0&1\\0&0\end{bmatrix}$, the analogous formula gives $B^ke_0=(k,1)$, unbounded although the spectral radius is one. Equality at one is a boundary requiring further analysis.

The full finite-dimensional theorem states $B^k\to0$ exactly when $\rho(B)<1$, even for defective matrices. Its general sufficiency proof uses the Jordan-form existence theorem, whose canonical-form construction is beyond this lesson. A Jordan block has the form $\lambda I+N$, where $N$ is nilpotent, meaning $N^s=0$ for some positive integer $s$. For $k\ge s$, its powers are sums of $\binom{k}{j}\lambda^{k-j}N^j$ over $0\le j<s$. If $0<|\lambda|<1$, each term has a polynomial factor in $k$ multiplied by a decaying geometric factor. The ratio of successive absolute scalar coefficients tends to $|\lambda|<1$, so each term tends to zero. Blocks with zero eigenvalue vanish after finitely many powers. Combining finitely many blocks and a fixed coordinate change preserves convergence. Necessity follows from the eigenvector obstruction above. This explains the theorem's mechanism and explicitly identifies the additional canonical-form result used.

::: figure #fig-13-3
A defective stable map initially amplifies a vector before its geometric factor dominates the polynomial factor. The same nilpotent coupling at eigenvalue one produces growth.
:::

The weaker condition $\rho \le 1$ is not a universal boundedness guarantee, as the defective example with eigenvalue one demonstrates. Conversely a quarter-turn has $\rho=1$ and bounded norms but does not converge to zero. Boundedness, monotone contraction and asymptotic decay are different behaviours. In an affine iteration $x_{k+1}=Bx_k+c$, subtract a fixed point $x_\ast$ satisfying $x_\ast=Bx_\ast+c$ to obtain this error equation. If no fixed point has been established, one cannot simply identify $x_k$ itself with the homogeneous error. These distinctions prepare for optimisation and iterative algorithms later in the course.

::: check
Does $\rho<1$ imply every Euclidean step decreases norm for a nonsymmetric map? Does a decaying trajectory prove all initial states decay? What fails at a defective block with eigenvalue one?
:::
::: answer
The stable defective example disproves monotone contraction. A trajectory can avoid the unstable mode and decay even when the global property fails. A defective block with eigenvalue one has polynomial growth, so $\rho=1$ does not ensure bounded powers or convergence to zero.
:::

## Rayleigh quotients, principal directions and conditioning {#s6}

For nonzero $x$ and real symmetric $A$, the **Rayleigh quotient** is $R_A(x)=\frac{x^\top Ax}{x^\top x}$. With $x=Qc$, it is $\frac{\sum_i\lambda_i c_i^2}{\sum_i c_i^2}$, a weighted average of the eigenvalues with nonnegative weights summing to one. Therefore $\lambda_{\min}\le R_A(x)\le\lambda_{\max}$. Equality at an extreme occurs when $x$ lies entirely in its extreme eigenspace. This proves the bounds and their attainment without differentiating a constrained objective.

The largest quotient identifies a direction of greatest quadratic energy per unit squared length. The smallest identifies the least. For a repeated extreme value, there is an entire subspace of maximising or minimising directions, not one preferred vector. For a nonsymmetric real matrix, the quotient describes its symmetric part, so it should not be used to claim those same ordered bounds for possibly complex eigenvalues of the original map. Match the quotient's structural hypothesis to the intended interpretation.

::: worked title="Directional energy and a condition ratio"
For $A=\begin{bmatrix}2&1\\1&2\end{bmatrix}$, the quotient is one on $(1,-1)$, three on $(1,1)$, and two on either coordinate unit vector. The quotient lies between one and three in every nonzero direction. The two-norm condition number of this symmetric positive-definite matrix is $3/1=3$. The quadratic contour has semiaxis ratio $\sqrt{3}$, a different ratio because level-set radii involve square roots of inverse eigenvalues.
:::

The Euclidean operator norm is $\|A\|_2=\max_{\|x\|=1}\|Ax\|$. For symmetric $A$, squared length in eigen-coordinates is $\sum_i\lambda_i^2 c_i^2$, so the norm is $\max_i|\lambda_i|$, attained on a corresponding eigenvector. For symmetric invertible $A$, its inverse has eigenvalues $1/\lambda _i$ and norm $1/\min_i|\lambda_i|$. Thus $\kappa_2(A)=\|A\|_2\|A^{-1}\|_2=\frac{\max_i|\lambda_i|}{\min_i|\lambda_i|}$. In the positive-definite case every value is positive, giving $\lambda_{\max}/\lambda_{\min}$. A singular matrix has no finite ordinary inverse-condition ratio.

For an invertible matrix $A$ in $Ax=b$ with nonzero $b$, a change $\delta b$ in the right-hand side changes the exact solution by $\delta x=A^{-1}\delta b$. The norm bounds give $\|\delta x\|\le\|A^{-1}\|\|\delta b\|$ and $\|b\|=\|Ax\|\le\|A\|\|x\|$. Combining them yields $\frac{\|\delta x\|}{\|x\|}\le\kappa_2(A)\frac{\|\delta b\|}{\|b\|}$. This is an upper bound, not a statement that every perturbation attains the amplification. It concerns changes to the right-hand side for a fixed invertible matrix $A$; matrix perturbations require an additional analysis. The direction of the disturbance matters as well as its size.

::: figure #fig-13-4
For a positive-definite map, weak and strong eigenvalues bound directional energy and determine the worst-case inverse sensitivity ratio. This ratio is not an unrestricted formula for nonsymmetric matrices.
:::

For a nonsymmetric matrix, eigenvalue magnitudes do not generally give the Euclidean condition number. The unit defective shear $\begin{bmatrix}1&1\\0&1\end{bmatrix}$ has both eigenvalues one but distorts lengths and has condition number larger than one. General condition analysis uses singular values, which Module 14 develops. Similarly, a large or small spectral radius describes repeated-map modes, not automatically conditioning of a one-time solve or a statistical uncertainty estimate.

In later lessons, covariance and symmetric curvature matrices will admit this principal-direction interpretation when their assumptions are met. Here the algebra establishes which directions have high energy, which are flat and which are sensitive in an inverse calculation. It does not say that the largest-variance direction is the best classifier, or that an eigenvector is a causal feature. Numerical comparisons should allow sign changes, eigenvalue ordering and rotations inside repeated eigenspaces, and should verify eigenpair residuals, orthogonality for symmetric inputs, and reconstruction. Interpretation begins after those structural checks, not merely after a solver returns.

A simple power iteration repeatedly applies $A$ and normalises to approximate a dominant eigendirection. For a symmetric $A$ with a nonzero simple eigenvalue of strictly largest magnitude and a starting vector containing that mode, divide its spectral expansion after $k$ steps by the dominant factor. Every other coefficient is multiplied by $(\lambda_i/\lambda_{\rm dom})^k$ and decays. This proves direction convergence up to sign. A negative dominant value can make the signed unit vector alternate, and equal largest magnitudes can prevent selection of a unique direction. Starting perpendicular to the dominant eigenspace also defeats that claim. Thus an attractive short numerical algorithm still needs a spectral gap and a nonzero starting component; its stopping criterion should inspect an eigenpair residual rather than just one pair of nearly equal signed arrays.

::: check
Why does $\kappa_2=\lambda_{\max}/\lambda_{\min}$ require positive definiteness in this form? Is $R_A(x)$ a probability? Does the worst-case bound assert equal sensitivity in every direction?
:::
::: answer
Positive values make the absolute-value norm ratio equal the stated ordered ratio; general nonsymmetric matrices need singular values. The quotient is quadratic energy per squared length, not a probability. The condition number bounds worst-case amplification; actual response depends on the perturbation direction.
:::

## Common misconceptions {#misconceptions}

| Claim | Correction |
|---|---|
| A zero vector is an eigenvector for every value | It is excluded from the definition. |
| Counting characteristic roots guarantees an eigenbasis | Repeated roots can have too few independent eigenvectors. |
| Every real matrix has a real orthonormal eigenbasis | Real symmetry guarantees it; rotations and defective maps show failures. |
| All positive entries imply positive definiteness | $\begin{bmatrix}1&2\\2&1\end{bmatrix}$ is indefinite. |
| Quadratic contour radii equal eigenvalues | For the unit level of a positive-definite form the semiaxes are $1/\sqrt{\lambda}$. |
| $\rho<1$ guarantees monotone norm decrease | Nonsymmetric maps can have transient amplification. |
| $\rho=1$ guarantees boundedness | A defective block with eigenvalue one has polynomial growth. |
| Eigenvector signs or repeated-space bases are unique | Compare relations, projectors and reconstruction. |
| Eigenvalue ratios give every matrix's condition number | General matrices require singular values. |

## Three CPU labs {#labs}

Use the Python 3.11 and NumPy environment from [array preparation](numpy_primer_EN.html). Outputs are captured by executing each downloadable script. Validate equations and subspaces with tolerances; the exact examples supply the mathematical classification independently of rounded output.

### Lab A · Symmetric eigenpairs and reconstruction {#lab1}

Predict the eigenvalues and unit eigenvectors before running. Compare columns allowing sign changes, verify $AQ=Q\Lambda$, $Q^\top Q=I$ and $Q\Lambda Q^{\top}=A$, then evaluate two Rayleigh quotients. Explain why a rotated basis is also valid for the repeated spectrum of the identity.

{{LAB:lab1}}

**Deliverable:** eigenpairs calculated by hand, numerical checks on the residuals and reconstruction, the classification of the form and the condition number of this symmetric positive-definite (SPD) matrix. Distinguish a sign change from a different eigenspace.

### Lab B · Linear iterations and scope of stability {#lab2}

Predict each behaviour from the matrix structure. Compare an excited unstable direction with an unexcited one. For the defective stable case, derive $B^k=0.5^k I+k\cdot 0.5^{k-1}N$, then compare initial amplification and eventual decay. Explain what the unit defective and rotation cases show about the boundary $\rho=1$.

{{LAB:lab2}}

**Deliverable:** distinguish global asymptotic decay, one-trajectory decay, boundedness and monotone norm contraction. A finite table illustrates these behaviours; the formulas prove the infinite-time statements.

### Lab C · Signs, defects and solver assumptions {#lab3}

Flip a symmetric eigenvector's sign and compare its projector. Diagnose $J$'s exact one-dimensional eigenspace, then inspect the near-parallel columns returned numerically. Deliberately pass a nonsymmetric $J$ to the symmetric solver and verify its output against the original $J$. Finally check the valid complex eigenpairs of a real quarter-turn.

{{LAB:lab3}}

**Deliverable:** repair a direct-array comparison, reject a purported complete eigenbasis for $J$, and state the correct symmetry contract. Explain why you must check the returned eigenpairs against the original matrix.

## Exercises with complete solutions {#exercises}

Exercises 1–12 are required; 13–14 add 35 optional minutes. State the scalar field, symmetry and initial-state assumptions whenever they matter.

::: exercise #e1 level=1 kind=calculation minutes=6
Find and verify the eigenvalues and eigenvector lines of $\begin{bmatrix}2&1\\1&2\end{bmatrix}$.
:::
::: solution
The characteristic polynomial $(2-\lambda )^2-1$ gives $\lambda=1,3$. Their lines are $\operatorname{span}\{(1,-1)\}$ and $\operatorname{span}\{(1,1)\}$. Multiplication scales these directions by one and three respectively. Unit vectors are these generators divided by $\sqrt{2}$ and are perpendicular. Trace four and determinant three match the eigenvalue sum and product.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
Find all eigenvectors of $J=\begin{bmatrix}1&1\\0&1\end{bmatrix}$ and decide whether $J$ is diagonalisable over $\mathbb R$.
:::
::: solution
The sole value is one with algebraic multiplicity two. $(J-I)v=0$ forces $v_2=0$, so eigenvectors are nonzero multiples of $(1,0)$. A one-dimensional eigenspace cannot supply a basis for $\mathbb R^2$, so $J$ is defective and cannot be diagonalised.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
Classify $\operatorname{diag}(2,3)$, $\operatorname{diag}(2,0)$ and $\operatorname{diag}(2,-3)$, and give one nonzero vector with zero quadratic value in the last case.
:::
::: solution
They are positive definite, positive semidefinite but not definite, and indefinite. In the last case $(\sqrt{3},\sqrt{2})$ gives $2\cdot 3-3\cdot 2=0$, while multiplying by the matrix gives $(2\sqrt{3},-3\sqrt{2})\ne 0$. Cancellation differs from a zero-eigenvalue flat direction.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
For $B=\operatorname{diag}(0.5,-0.8)$ and $e_0=(1,1)$, find $e_4$ and the spectral radius. State the global decay claim.
:::
::: solution
We have $e_4=(0.5^4,(-0.8)^4)=(0.0625,0.4096)$ and $\rho=0.8$. Every initial state decays to zero. Symmetry gives the bound $\|e_{k+1}\|\le 0.8\|e_k\|$ at each step.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Prove eigenvectors for distinct eigenvalues are independent, using a shortest dependence relation.
:::
::: solution
Suppose a shortest dependent sublist satisfies $\sum_i c_i v_i=0$. Every coefficient is nonzero, or a shorter relation exists. Apply $A$ and subtract the last eigenvalue times the relation. The last term vanishes and all remaining coefficients $c_i(\lambda_i-\lambda_{\rm last})$ are nonzero by distinctness. This is a shorter nontrivial relation, contradicting minimality. A one-vector sublist cannot be dependent because its eigenvector is nonzero.
:::

::: exercise #e6 level=2 kind=proof minutes=15
For symmetric $A$, prove eigenvectors for distinct values are perpendicular and explain how to orthonormalise a repeated eigenspace.
:::
::: solution
From $Au=\lambda u$ and $Av=\mu v$ we get $\lambda u^\top v=(Au)^\top v=u^\top Av=\mu u^\top v$ by symmetry. Distinctness forces $u^{\top}v=0$. In a repeated eigenspace, all combinations still satisfy $Av=\lambda v$. Gram–Schmidt applied to an independent eigenspace basis stays inside it and produces unit perpendicular vectors, preserving the common eigenvalue.
:::

::: exercise #e7 level=2 kind=proof minutes=15
Use an orthonormal spectral basis to prove Rayleigh bounds and characterise positive definiteness.
:::
::: solution
Write $x=Qc$. The quotient $\frac{\sum_i\lambda_i c_i^2}{\sum_i c_i^2}$ is an average with nonnegative weights and thus lies between the smallest and largest eigenvalues; eigenvectors attain the extremes. If all values are positive, every nonzero $x$ has strictly positive quadratic value. If one value is nonpositive, its eigenvector gives nonpositive value, disproving positive definiteness. Both arguments use real symmetry to justify the orthonormal real basis.
:::

::: exercise #e8 level=2 kind=application minutes=13
Describe $q=1$ for $\begin{bmatrix}2&1\\1&2\end{bmatrix}$ in principal coordinates, with directions and semiaxes. Compare map stretching and contour radii.
:::
::: solution
The unit difference vector $q_1=(1,-1)/\sqrt{2}$ has eigenvalue one, and the unit sum vector $q_2=(1,1)/\sqrt2$ has eigenvalue three. Thus $c_1^2+3c_2^2=1$ with semiaxes one and $1/\sqrt{3}$. The matrix $A$ stretches those vectors by one and three respectively; level-set radii are inverse square roots, so the stronger energy direction has the shorter axis.
:::

::: exercise #e9 level=2 kind=application minutes=13
Analyse $B=\begin{bmatrix}0.5&3\\0&0.5\end{bmatrix}$ at $e_0=(0,1)$. Prove eventual decay and explain why the first step contradicts a monotonicity claim.
:::
::: solution
Write $B=0.5I+N$ with $N^2=0$. For $k\ge 1$ the binomial expansion gives $B^k=0.5^k I+k\cdot 0.5^{k-1}N$, so $e_k=(3k\cdot0.5^{k-1},0.5^k)$. Both coordinates tend to zero; the ratio of successive $k\cdot0.5^k$ terms tends to 0.5. The first step $(3,0.5)$ has norm $\sqrt{9.25}>1$, despite $\rho=0.5$. The map is asymptotically stable but does not monotonically contract every Euclidean norm.
:::

::: exercise #e10 level=2 kind=application minutes=13
For $A=\operatorname{diag}(1,100)$ and $b=(0,100)$, perturb the right-hand side by $\delta b=(0.01,0)$. Compare relative input/output changes with the condition bound.
:::
::: solution
The solution is $x=(0,1)$ and $\delta x=(0.01,0)$. The relative change in the right-hand side is $0.01/100=10^{-4}$ and relative solution change is $0.01=10^{-2}$, giving an amplification factor of 100. The SPD condition number is $100/1=100$, and this choice attains its bound because the original target uses the strong direction while the perturbation uses the direction of the smallest eigenvalue. Other directions need not attain it.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=16
A test rejects a sign-flipped eigenvector and treats two columns returned for $J$ as an independent basis. Repair the tests and state the exact defect.
:::
::: solution
Check $Av=\lambda v$, unit norm if requested, and the line projector $vv^{\top}$ for a unit vector rather than direct signed equality. For a repeated eigenspace compare the whole subspace projector. $J$'s eigenspace is exactly $v_2=0$, dimension one; its two repeated roots do not make two independent directions. Near-parallel numerical columns need a rank/resolution check, but the exact homogeneous equations already prove the failure of diagonalisation.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=16
A report uses `eigh` on a nonsymmetric matrix, calls $\rho \le 1$ a boundedness guarantee, and uses eigenvalue max/min as every matrix's Euclidean condition number. Give the missing hypotheses or counterexamples.
:::
::: solution
Check real symmetry before using the symmetric solver and verify the returned eigenpairs on the intended full array. A routine using only one triangle can solve a different problem. $J=\begin{bmatrix}1&1\\0&1\end{bmatrix}$ has $\rho=1$ but $J^k(0,1)=(k,1)$, unbounded. Its eigenvalue ratio is one, yet $\|J(0,1)\|_2=\sqrt2$ and $\|J^{-1}(1,0)\|_2=1$. Hence $\kappa_2(J)=\|J\|_2\|J^{-1}\|_2\ge\sqrt2>1$. The positive eigenvalue ratio formula applies to symmetric positive-definite matrices; nonsymmetric conditioning needs singular values.
:::

::: exercise #e13 level=3 kind=extension minutes=15
For an undirected graph with nonnegative edge weights, prove the Laplacian is positive semidefinite and its zero eigenspace dimension equals the number of connected components after removing all zero-weight edges.
:::
::: solution
With $L=D-G$ and symmetric $G$, expansion gives $x^\top Lx=\sum_{i<j}G_{ij}(x_i-x_j)^2\ge0$. Zero requires equality across each positive-weight edge, hence a constant on each connected component. Conversely component-constant vectors satisfy $Lx=0$ by row-sum cancellation within each component. The component indicator vectors are independent and span these vectors, so kernel dimension and zero eigenspace multiplicity equal the number of components, including isolated vertices.
:::

::: exercise #e14 level=3 kind=extension minutes=20
Prove power iteration approaches a dominant eigendirection for symmetric $A$ when a nonzero simple eigenvalue strictly exceeds all the others in magnitude and the start has a nonzero component there. Explain two failures of the assumptions.
:::
::: solution
Expand $e_0=\sum_i c_iq_i$ and divide $A^k e_0$ by $c_{\rm dom}\lambda_{\rm dom}^k$. The expression is $q_{\rm dom}+\sum_{i\ne{\rm dom}}\frac{c_i}{c_{\rm dom}}\left(\frac{\lambda_i}{\lambda_{\rm dom}}\right)^k q_i$. Each remaining ratio has magnitude below one, so every term in the sum tends to zero. Normalisation therefore approaches the dominant line, with alternating sign possible for a negative dominant value. A zero initial dominant component prevents recovery of that mode; tied largest magnitudes can leave alternating combinations rather than one direction. Residual checks should allow the sign ambiguity.
:::

## Ten-question self-check {#quiz}

```quiz
? Which vector qualifies as an eigenvector?
- [x] A nonzero $v$ satisfying $Av=\lambda v$
- [ ] Zero, for any chosen $\lambda$
- [ ] Every unit vector of a general matrix
> Nonzero is part of the definition. Normalisation alone does not give the invariant-direction equation.

? When is a $d\times d$ matrix diagonalisable over a given field?
- [ ] Counting $d$ roots with multiplicity
- [x] A full independent eigenbasis
- [ ] A square array printed by a solver
> A full set of independent eigenvectors forms an invertible change of basis. Repeated roots can have insufficient eigenspace dimension.

? Which hypothesis guarantees a real orthonormal eigenbasis?
- [ ] All entries positive
- [ ] The matrix is merely invertible
- [x] Real symmetry
> The symmetric spectral theorem supplies real values and orthonormal directions. Entrywise positivity and invertibility do not.

? Which spectrum makes a symmetric matrix positive definite?
- [x] Every eigenvalue strictly positive
- [ ] Every eigenvalue nonnegative, including zeros
- [ ] A positive determinant alone in all dimensions
> Zero directions exclude strict positivity. A determinant alone does not classify all directional signs.

? For the level set $x^\top A x=1$ with $A$ symmetric positive definite, what is the semiaxis length along a unit eigenvector of eigenvalue $\lambda$?
- [ ] $\lambda$
- [x] $1/\sqrt{\lambda}$
- [ ] $\sqrt{\lambda}$
> On that axis $\lambda c^2=1$, so the endpoints have coordinates $\pm 1/\sqrt\lambda$.

? For a fixed nonsymmetric matrix $B$ with $\rho(B)<1$, what holds for $x_{k+1}=Bx_k$?
- [ ] Every Euclidean step must decrease norm
- [ ] Every eigenvector basis must be orthonormal
- [x] Every initial state asymptotically tends to zero
> Defective blocks still decay through polynomial times geometric factors, but transient norm amplification is possible.

? What does $\rho=1$ alone guarantee about powers?
- [x] The powers cannot tend to zero and may be bounded or unbounded
- [ ] They are always bounded
- [ ] They always converge to zero
> A unit-modulus eigenvalue prevents decay of the powers to zero. Nontrivial Jordan blocks at such a value produce polynomial growth, while rotations remain bounded.

? Which comparison respects eigenvector ambiguity?
- [ ] Require identical signed columns in every decomposition
- [x] Check equations and compare appropriate eigenspace projectors
- [ ] Declare any repeated eigenvalue a solver failure
> Signs and orthonormal bases inside repeated spaces can vary while the invariant subspace and reconstruction remain correct.

? For a symmetric positive-definite $A$, what is $\kappa _2(A)$?
- [ ] The trace
- [ ] The average of the eigenvalues
- [x] $\lambda_{\max}/\lambda_{\min}$
> Orthogonal spectral coordinates give the operator norms of $A$ and $A^{-1}$. The resulting number bounds worst-case relative amplification.
```

<div class="free-response" data-free-response data-key="math-series:m13:q10">
<label for="q10-response">10. Explain how asymptotic decay differs from contraction at every step and why ρ ≤ 1 does not guarantee boundedness. Use both defective examples and state when every initial state decays.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Give power formulas and separate asymptotic behaviour from each individual step."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I used both defective examples and explained which statement concerns every initial state.</label>
</div>

::: answer
For finite fixed $B$, $\rho<1$ makes $B^k e_0$ tend to zero for every initial state, with the general proof using Jordan blocks. $B=\begin{bmatrix}0.5&3\\0&0.5\end{bmatrix}$ can be written as $0.5I+N$ with $N^2=0$. For $k\ge1$, $B^k=0.5^k I+k\cdot 0.5^{k-1}N$ tends to zero as $k$ increases, yet $(0,1)$ first maps to $(3,0.5)$, increasing its norm. $J=\begin{bmatrix}1&1\\0&1\end{bmatrix}$ has $\rho=1$ and $J^k(0,1)=(k,1)$, so the nonstrict spectral bound does not ensure boundedness. Symmetry supplies the stronger Euclidean contraction estimate $\|Be\|_2\le\rho(B)\|e\|_2$ when $\rho(B)<1$. A single trajectory can miss an unstable mode and is insufficient to prove a global property.
:::

## Guided reading {#reading}

Use eigenvalues, symmetric decompositions and quadratic geometry in the authors' [Mathematics for Machine Learning companion](https://mml-book.com/). Numerical contracts are in the official NumPy 1.26 [eig](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.eig.html) and [eigh](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.eigh.html) documentation. The original arguments above label the compactness input to the spectral proof and the canonical-form input to general defective stability.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Eigenbases: what fails when geometric multiplicity is smaller than algebraic multiplicity? |
| Session 4 · 20 minutes | Solver contracts: which columns correspond to each eigenvalue, and how does eigh interpret the stored triangle? |

## Review and next steps {#summary}

Without notes, verify a two-dimensional eigenpair and prove the diagonal representation when a basis exists. State the symmetric theorem and its proof inputs. Classify a form, draw its principal axes, and explain each stability and condition-number hypothesis separately.

**Exit task:** Verify that $A=\begin{bmatrix}3&1\\1&3\end{bmatrix}$ has eigenvalue two in the difference direction and four in the sum direction. Derive the semiaxes $1/\sqrt2$ and $1/2$ of its unit quadratic contour and check that $\kappa_2(A)=2$. For $B=A/5$, show that $\rho(B)=4/5$ and $\|Be\|\le (4/5)\|e\|$ for every error vector $e$. Which steps use symmetry? Which conclusions might fail for a nonsymmetric matrix?

**Ready to move on:** you can recognise which spectral conclusions are justified and verify the representation that supports them. Module 14 develops singular values for rectangular and nonsymmetric maps, low-rank approximation, the pseudoinverse and centred PCA. Check the [course overview](index.html) for availability.

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $Av=\lambda v$ | Eigenpair with a nonzero eigenvector | 特征值、特征向量 |
| $E_\lambda$ | Kernel of $A-\lambda I$ | 特征空间 |
| Algebraic / geometric multiplicity | Root count / eigenspace dimension | 代数重数、几何重数 |
| Diagonalisable / defective | Complete eigenbasis / insufficient eigenvectors | 可对角化、亏损 |
| $Q\Lambda Q^{\top}$ | Real symmetric orthogonal spectral representation | 对称谱分解 |
| $x^{\top}Ax$ / PSD / PD | Quadratic energy / nonnegative / strictly positive for nonzero inputs | 二次型、半正定、正定 |
| $\rho(B)$ | Largest eigenvalue magnitude | 谱半径 |
| $R_A(x)$ | Quadratic energy per squared length | 瑞利商 |
| $\kappa _2(A)$ | Two-norm condition number | 二范数条件数 |
