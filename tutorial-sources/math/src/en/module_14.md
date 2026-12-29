## Rectangular maps need singular directions {#start}

Eigenvectors compare a square map's input and output in the same space. A rectangular design, image matrix or embedding table instead connects different spaces. Even a square nonsymmetric map can lack an orthonormal eigenbasis. The singular value decomposition supplies orthonormal input and output directions for every real finite matrix, with nonnegative strengths connecting them. It extends the useful geometry from the symmetric spectral theorem without claiming that arbitrary eigenvectors are orthogonal.

This module derives that decomposition, the pseudoinverse and best low-rank approximation, then applies them to centred principal component analysis. You will distinguish full, reduced and compact shapes, calculate discarded reconstruction energy, and fit preprocessing on training records before applying it elsewhere. High explained variance measures a particular geometric objective; it does not establish predictive usefulness.

**Retrieval check:** state the real symmetric spectral theorem and explain why $A^{\top}A$ is positive semidefinite. Revisit [Module 13](module_13_EN.html#s3). Projection, minimum-norm selection and the four spaces come from [Module 12](module_12_EN.html#s6) and [11](module_11_EN.html#s4). The PCA scatter calculations here are algebraic; probability and statistical interpretation return in Module 23. Use [NumPy preparation](numpy_primer_EN.html) for labs.

## Deriving the SVD and comparing three shape conventions {#s1}

For a real matrix $A$ of shape $m\times n$ with $m,n\ge1$, $A^{\top}A$ is an $n\times n$ symmetric positive-semidefinite matrix. The spectral theorem supplies an orthonormal basis $v_1,\ldots,v_n$ with nonnegative eigenvalues, sorted from largest to smallest. Define $\sigma _i$ as their nonnegative square roots. For each positive $\sigma _i$, set $u_i=Av_i/\sigma_i$. Then $u_i^\top u_j=\frac{v_i^\top A^\top Av_j}{\sigma_i\sigma_j}$, which equals one for $i=j$ and zero otherwise. Thus the nonzero image directions are orthonormal. A zero eigenvalue gives $\|Av_i\|^2=0$, hence $Av_i=0$.

Expanding any input $x$ in the full $v$ basis now gives $Ax=\sum_{\sigma_i>0}\sigma_i u_i(v_i^\top x)$. This proves $A=\sum_{i=1}^r\sigma_i u_i v_i^\top$, where $r$ is the number of positive values. The first $r$ vectors $u_i$ span the column space and the corresponding vectors $v_i$ span the row space. The remaining vectors $v_i$ span the kernel. Extend the list of $r$ left singular vectors to an orthonormal basis of $\mathbb R^m$. These constructions yield the **singular value decomposition**, or SVD, $A=U\Sigma V^\top$. Its existence follows from the symmetric theorem even if $A$ itself is rectangular or defective.

The **full SVD** has $U$ of shape $m\times m$, $V$ of shape $n\times n$, and rectangular diagonal $\Sigma$ of shape $m\times n$. Its first $q=\min(m,n)$ diagonal entries are singular values, including zeros when rank is smaller than $q$. The remaining positions are zero. Full $U$ and $V$ describe complete output and input bases, including directions not used by the map. The formula does not multiply an $m\times m$ $U$ by an $n\times n$ diagonal array unless $m=n$; the middle factor's rectangular shape matters.

The **reduced SVD** retains $q$ columns on each side: $U_q$ is $m\times q$, $V_q$ is $n\times q$, and the diagonal middle factor is $q\times q$. It still includes zero singular values if $r<q$. The **compact SVD** for a matrix of rank $r$ retains only positive directions: $U_r$ is $m\times r$, $V_r$ is $n\times r$ and $\Sigma_r$ is $r\times r$. Reduced and compact are therefore different when the matrix is rank deficient. Library terminology can vary; specify shapes and whether zero directions are present rather than relying on one word.

::: worked title="A tall rank-two matrix has different reduced and compact shapes"
Consider a $5\times3$ matrix of rank two. In the order $U,\Sigma,V$, the full shapes are $5\times5$, $5\times3$, $3\times3$. The reduced shapes are $5\times3$, $3\times3$, $3\times3$, with one zero singular value. The compact shapes are $5\times2$, $2\times2$, $3\times2$. All three products have shape $5\times3$. In the reduced real SVD, NumPy returns $V_q^\top$ with shape $3\times3$ as `Vh`. Its rows are the right singular vectors.
:::

The rank-zero case also fits the compact formula: the positive lists are empty and the sum is the zero matrix. Full or reduced factors can still contain arbitrary orthonormal zero-direction bases. Repeated positive singular values permit paired orthonormal rotations of the corresponding $u$ and $v$ lists. Flipping both $u_i$ and its matching $v_i$ leaves their outer product unchanged. Comparing signed columns without allowing these ambiguities is not an appropriate correctness criterion.

The construction through $A^{\top}A$ proves existence, but does not prescribe forming that Gram matrix as a numerical SVD algorithm. As Module 12 showed, squaring weak direction strengths can destroy resolution in floating-point intermediates. A library SVD works through specialised numerical routines. Validate the factor shapes, orthogonality and reconstruction, and record dtype and tolerance when deciding which values are effectively zero.

An SVD also separates coordinates from invariant quantities. If orthogonal input and output basis changes replace $A$ by $P^{\top}AQ$, the Gram matrix becomes $Q^{\top}A^{\top}AQ$ and has the same eigenvalues. Singular values, rank and the Frobenius and Euclidean operator norms defined below therefore remain unchanged; singular-vector tuples change with the bases. Multiplying the whole map by a scalar $\alpha$ multiplies every strength by $|\alpha|$. Scaling just one feature generally changes them in a less uniform way because that operation is not an orthogonal coordinate change. These identities let you distinguish a reorientation that preserves Euclidean geometry from a unit conversion that changes its metric.

::: check
Does `full_matrices=False` guarantee only $r$ positive directions are returned? Why do zero eigenvalues of $A^{\top}A$ identify the input kernel?
:::
::: answer
No. The reduced dimension is $q=\min(m,n)$, which can exceed rank $r$. A zero eigenvalue gives $v^{\top}A^{\top}Av=\|Av\|^2=0$, hence $Av=0$; the corresponding full right-basis vectors span every kernel direction.
:::

## Orthogonal transformations and scaling between spaces {#s2}

The full formula acts in three stages. $V^{\top}$ expresses the input in an orthonormal basis, preserving its Euclidean length. $\Sigma$ scales the matched coordinates and inserts or removes coordinates as required by the rectangular dimensions. $U$ expresses the resulting output coordinates in an orthonormal output basis, again preserving length. Orthogonal factors may include reflections as well as rotations. In particular, a factor with determinant $-1$ reverses orientation. The middle diagonal strengths are nonnegative, unlike potentially signed or complex eigenvalues.

For each positive pair, $Av_i=\sigma_i u_i$ and $A^\top u_i=\sigma_i v_i$. The second relation follows from $A^\top Av_i=\sigma_i^2 v_i$. Hence $u_i$ is also an eigenvector of $AA^{\top}$ with value $\sigma _i^2$. $A^{\top}A$ and $AA^{\top}$ share the positive eigenvalues but generally have different numbers of zeros because their dimensions differ. These are input and output versions of one map's direction strengths, not a claim that $A$ has the same ordinary eigenvalues.

::: worked title="A rectangular map stretches and embeds a circle"
Let $A=\begin{bmatrix}3&0\\0&1\\0&0\end{bmatrix}$, mapping $\mathbb R^2$ to $\mathbb R^3$. The coordinate axes are singular directions with singular values three and one. Each point $(\cos t,\sin t)$ on the input unit circle maps to $(3\cos t,\sin t,0)$. The output ellipse lies in $z=0$ with semiaxes three and one. This is an image of a unit circle under $A$, whereas Module 13's quadratic unit contour had inverse-square-root radii. The two geometries answer different questions.
:::

With rank $r<n$, some input directions vanish. Their coordinates remain part of a full $V$ basis even though they contribute no output. With $r<m$, the image occupies a proper subspace of the output space and some output directions are unattainable. The last $m-r$ columns of the full matrix $U$ span the left null space. This makes all four fundamental spaces visible: the first $r$ right directions span the row space, remaining right directions the null space; the first $r$ left directions span the column space, remaining left directions the left null space.

Singular values directly give the Euclidean operator norm. For a unit input $x=Vc$, $\|Ax\|^2=\sum_{i=1}^r\sigma_i^2c_i^2\le\sigma_1^2\sum_i c_i^2=\sigma_1^2$. The first right singular vector attains the bound, so $\|A\|_2=\sigma _1$, with norm zero for the zero map. For a square invertible matrix, the smallest value bounds the least stretching and the inverse norm is $1/\sigma_n$. Therefore $\kappa_2(A)=\sigma_1/\sigma_n$ without a symmetry assumption. This repairs the unqualified eigenvalue-ratio shortcut diagnosed in Module 13.

For an $m\times d$ design $X$ of full column rank, the greatest and least stretches of unit inputs are $\sigma_1$ and $\sigma_d$. The pseudoinverse reverses the positive stretches, so $\|X^+\|_2=1/\sigma_d$ and $\kappa_2(X)=\|X\|_2\|X^+\|_2=\sigma_1/\sigma_d$. Its Gram matrix has eigenvalues $\sigma _i^2$, so $\kappa_2(X^\top X)=(\sigma_1/\sigma_d)^2$. This proves that forming the Gram matrix squares the two-norm condition number. A rank-deficient design has zero input directions and no finite inverse sensitivity over the full input space, although one can discuss a ratio restricted to positive singular directions if that restriction is stated.

Storage conventions deserve the same care as geometry. For a real input, NumPy returns a one-dimensional array `s` of singular values, the left vectors as columns of `U` and the right vectors as rows of `Vh`. For the reduced shapes, `U*s` broadcasts the values across the columns of `U`. Scaling its rows would represent a different matrix. For complex inputs the returned `Vh` is a conjugate transpose; this course's main examples are real, where ordinary transpose suffices. A reconstruction test with the expected shape detects many orientation mistakes before they become misleading interpretations.

::: figure #fig-14-1
The input basis, nonnegative rectangular scaling and output basis have distinct jobs. Positive singular directions reveal the row and column spaces; unused directions reveal the two kernels.
:::

::: check
Why can two matrices have the same positive singular values but different nullities? Does a negative eigenvalue force a negative singular value?
:::
::: answer
The kernels also depend on the input and output dimensions, which can differ despite the same $r$ positive values. Singular values are nonnegative square roots of Gram eigenvalues. For a symmetric map, they are the absolute values of the eigenvalues. Any sign differences can be absorbed by choosing the orientations of the left and right vectors.
:::

## The pseudoinverse, weak directions and numerical resolution {#s3}

For the compact decomposition $A=U_r\Sigma_r V_r^\top$, define $A^+=V_r\Sigma_r^{-1}U_r^\top$, where only positive strengths are inverted. Its shape is $n\times m$. It projects an output target onto the column space by taking $u$ coordinates, divides each retained coordinate by its strength, and constructs an input in the row space. This is precisely Module 12's geometric minimum-norm least-squares map. An ordinary inverse appears as the special square full-rank case, not as a requirement for the formula.

Multiplying gives $AA^+=U_r U_r^\top$ and $A^+A=V_r V_r^\top$, the column- and row-space projections. They are symmetric and idempotent. Consequently $AA^{+}A=A$ and $A^{+}AA^{+}=A^{+}$, recovering all Moore–Penrose conditions. For any $y$, $w_{\min}=A^+ y$ has prediction $U_r U_r^\top y$, the unique closest reachable output. Every least-squares minimiser is $w_{\min}+n$ with $n$ in the kernel, and orthogonality makes $w_{\min}$ uniquely smallest in Euclidean norm.

::: worked title="Minimum-norm least squares for a rank-one map"
Let $A=\begin{bmatrix}1&1\\0&0\end{bmatrix}$. The only positive singular value is $\sqrt2$, with right singular vector $(1,1)/\sqrt2$ and left singular vector $(1,0)$. The pseudoinverse is $\begin{bmatrix}1/2&0\\1/2&0\end{bmatrix}$. For $y=(4,3)$, it returns $w=(2,2)$, with predicted output $(4,0)$ and residual $(0,3)$. Every weight $(2+t,2-t)$ has that same fit. The second target coordinate cannot be recovered because it lies outside the column space, and the minimum-norm rule splits the first equally.
:::

A small positive singular value $\sigma_i$ can amplify target noise: a disturbance $\varepsilon u_i$ produces coefficient change $(\varepsilon /\sigma _i)v_i$ when that direction is retained. The coefficient change has norm $|\varepsilon|/\sigma_i$ even though the disturbance in the target has norm only $|\varepsilon|$. This is an exact directional sensitivity statement. It explains why a numerical algorithm can be accurate for the supplied targets and yet return unstable coefficients after a measurement perturbation. Singular vectors make the mechanism visible rather than hiding it behind one scalar condition number.

For $\operatorname{diag}(1,10^{-10})$, the target $(1,10^{-10})$ gives inverse weights $(1,1)$. Adding $(0,10^{-8})$ changes them to $(1,101)$. A numerical pseudoinverse that discards the second direction returns $(1,0)$ instead and leaves a second-coordinate residual. It has deliberately altered the effective inverse problem to limit amplification. That choice is not a proof that the exact second singular value vanished. It trades resolution and fit against parameter response, requiring a stated tolerance and purpose.

The pinned pseudoinverse interface uses a relative cutoff based on the largest singular value. An absolute rank threshold, a relative pseudoinverse threshold and a measurement-noise policy are not automatically interchangeable. Global scaling interacts with absolute thresholds differently from relative ones, and scaling individual columns also changes the geometry. Report the positive directions retained, the feature units, dtype and tolerance. If a value is close to the cutoff, small input changes can change the selected rank and the returned representative.

Do not form `1/s` blindly when the reduced list includes zeros. Even “multiply by zero afterwards” is unsafe because an infinite intermediate can yield NaN. Build a retained-direction mask or use a library with an explicit cutoff policy. An all-zero matrix has a zero pseudoinverse; there is no positive direction to divide by. A meaningful verification checks the selected projected output and minimum-norm geometry, not just that a numerical call finished without an exception.

::: check
Does $A^{+}$ undo every output target? If weak directions are discarded, is the result still the exact pseudoinverse of the original real matrix?
:::
::: answer
$AA^{+}y$ is the column-space projection, equal to $y$ only for reachable targets. A cutoff that removes an exactly nonzero direction computes a pseudoinverse for an effective truncated map, so distinguish that policy from the exact mathematical pseudoinverse of the original matrix.
:::

## Truncation, reconstruction error and best low-rank approximation {#s4}

Keep the $k$ strongest terms to define $A_k=\sum_{i=1}^k\sigma_i u_i v_i^\top$, with $0\le k\le r$. Its rank is $k$ for positive retained values, and $A_0=0$. This is a low-rank approximation in the original matrix shape. Keeping factors rather than constructing all entries can save storage or computation when $k$ is small. The factor scalar count is $k(m+n+1)$ if both direction factors and $k$ strengths are stored. This must be compared with $mn$ and with actual file-format overhead; low rank alone does not guarantee a smaller stored file.

The **Frobenius norm** is $\|M\|_F=\sqrt{\sum_{i,j}M_{ij}^2}$, equivalently the square root of the sum of squared column lengths. Left multiplication by an orthogonal matrix preserves each column length; right orthogonal multiplication also preserves the total, by applying the same reasoning to the transpose. Hence Frobenius norm is unchanged by full orthogonal basis changes. In the SVD coordinates, $A-A_k$ has only discarded strengths on its diagonal, so $\|A-A_k\|_F^2=\sum_{i>k}\sigma_i^2$. The operator norm error is the largest discarded value $\sigma_{k+1}$, with zero after every positive direction is kept.

::: worked title="Three strengths give an exact error budget"
Suppose $A$ has positive singular values six, three and one. Its squared Frobenius norm is $36+9+1=46$. Rank-one truncation leaves squared error ten, rank-two leaves one and rank-three leaves zero. Retained energy ratios are $36/46$ and $45/46$. For the lab's $8\times 6$ matrix, one, two and three retained terms require 15, 30 and 45 scalar entries versus 48 original entries; these are factor counts, not measured file sizes or task-quality scores.
:::

The **best low-rank approximation theorem** says no matrix $B$ of rank at most $k$ has smaller Frobenius or operator error than $A_k$. Here is a complete Frobenius proof. Let $P$ project orthogonally onto $C(B)$, of dimension $t\le k$. In each column, the error splits into its component in that space and the perpendicular component, so $\|A-B\|_F^2\ge\|(I-P)A\|_F^2=\|A\|_F^2-\|PA\|_F^2$. Using the left singular basis gives $\|PA\|_F^2=\sum_i \sigma_i^2 w_i$, where $w_i=\|Pu_i\|^2$ lies between zero and one. Include all full left-basis vectors, assigning zero strength to unused directions. To see why their weights sum to $t$, choose an orthonormal basis $p_1,\ldots,p_t$ of $C(B)$. Then $w_i=\sum_{j=1}^t(p_j^\top u_i)^2$. Summing over $i$ first gives $\sum_i w_i=\sum_{j=1}^t\|p_j\|^2=t$.

The weighted strength sum is at most $\sum_{i\le k}\sigma_i^2$. To see this when $k>0$, bound every squared singular value in the tail by $\sigma_k^2$ and use the remaining weight budget $k-\sum_{i\le k}w_i$. Then the sum is at most $\sum_{i\le k}[\sigma_i^2 w_i+\sigma_k^2(1-w_i)]$, no greater than $\sum_{i\le k}\sigma_i^2$. For $k=0$ the projection is zero. Thus every candidate has squared Frobenius error at least as large as the sum of the discarded squares, which $A_k$ attains. The argument handles arbitrary candidate images rather than assuming their directions already align with $A$.

For the operator norm error with $k<r$, restrict $B$ to the span of the first $k+1$ right singular vectors. Its rank is at most $k$, so rank–nullity gives a unit vector $z$ in this subspace with $Bz=0$. Then $\|A-B\|_2\ge\|(A-B)z\|=\|Az\|\ge\sigma_{k+1}$, since all its included strengths are at least that large. The truncated matrix attains equality. For $k=r$ we have $A_k=A$, so the error is zero. With repeated values at the truncation boundary, several retained subspaces can be optimal; best error need not identify a unique approximation.

::: figure #fig-14-2
Discarding strengths has a calculable squared-error budget. Optimality concerns the specified matrix norm, rather than future prediction quality or every alternative task loss.
:::

::: widget name=truncation
Move the retained-rank control for a generated small matrix. Compare its reconstructed entries, discarded squared energy and factor storage; include rank zero and full reconstruction.
:::

::: check
Does keeping ninety-nine percent of squared singular energy prove ninety-nine percent classification accuracy? Can a rank-three factorisation always save scalar storage?
:::
::: answer
Neither follows. Energy measures a reconstruction objective, not labelled prediction performance. Storage depends on dimensions and retained rank; compare $k(m+n+1)$ with $mn$, then account for the actual encoding and overhead.
:::

## Centred PCA, scores, reconstruction and scatter {#s5}

Let the training matrix $X$ contain $m\ge1$ records as rows and $d\ge1$ features as columns. With $\mathbf1$ the column of $m$ ones, the feature mean is $\mu=X^\top\mathbf1/m$. Form $Z=X-\mathbf1\mu^\top$, so each column sums to zero. Its right singular vectors are principal feature directions. For the $k$ leading columns $V_k$ of $V$, where $0\le k\le\min(m,d)$, **PCA scores** are $T=ZV_k$, shape $m\times k$. Reconstruction is $\widehat X=TV_k^\top+\mathbf1\mu^\top$. Subtraction and addition of the mean make this an affine reconstruction of the original records, with a linear projection of their centred displacements.

The sample scatter matrix is $Z^{\top}Z$. The columns of $V$ are eigenvectors, with eigenvalues $\sigma_i^2$ padded by zeros to length $d$ when $d>m$. With $m>1$, dividing by $m-1$ gives the customary sample covariance matrix and eigenvalues $\sigma_i^2/(m-1)$. At this stage this is an algebraic normalisation convention; distributional estimation claims come later. Scores along orthonormal principal directions have diagonal cross-product matrix $\operatorname{diag}(\sigma_1^2,\ldots,\sigma_k^2)$, since $T^\top T=V_k^\top Z^\top ZV_k$. This explains the decorrelation of these centred coordinates without claiming statistical independence.

::: worked title="Training mean and a two-feature scatter matrix"
For the training rows $(10,0)$, $(12,1)$, $(14,0)$ and $(16,1)$, the mean is $\mu=(13,0.5)$. The centred rows are $(-3,-0.5)$, $(-1,0.5)$, $(1,-0.5)$ and $(3,0.5)$, so $Z^\top Z=\begin{bmatrix}20&2\\2&1\end{bmatrix}$. Its eigenvalues are $(21\pm\sqrt{377})/2$. The leading unit direction is approximately $(0.994623,0.103562)$. It explains about $0.962297$ of the total centred squared spread. Discarding the other direction leaves squared reconstruction error $(21-\sqrt{377})/2\approx0.791756$. Dividing the two scatter eigenvalues by three gives the sample covariance eigenvalues.
:::

Explained variance ratios are $\sigma_i^2/\sum_j\sigma_j^2$. Their retained sum measures the fraction of centred training squared spread preserved by the projection. If all training records are identical, $Z=0$ and the denominator is zero; the ratios are undefined rather than automatically perfect. With one record, the denominator $m-1$ is also zero, so the sample covariance is undefined. State these boundary cases instead of quietly emitting NaN or changing the mathematical definition.

PCA chooses an orthonormal basis for a $k$-dimensional feature subspace that minimises centred squared reconstruction error. For any candidate orthonormal $W$, its projection is $ZWW^\top$, and retained energy is the sum of the Rayleigh quotients along the selected directions of $Z^{\top}Z$. The same projection-weight argument from the best-rank theorem bounds this by the top $k$ squared strengths. Taking $V_k$ attains the bound. Its scores reconstruct $Z_k=U_k\Sigma_k V_k^\top$, exactly the truncated SVD of the centred data. Thus variance maximisation and squared-error minimisation are two algebraic views of the same objective.

Because centring forces $\mathbf1^\top Z=0$, rank is at most $\min(d,m-1)$, not merely $\min(d,m)$. This matters for small training sets. A wide dataset cannot produce more than $m-1$ positive principal components after centring. Repeated scatter eigenvalues also make individual principal directions nonunique, while the corresponding whole eigenspace remains well defined. A sign flip changes scores and basis signs together and leaves reconstruction unchanged.

For a new observation written as a column $x$, use $t=V_k^\top(x-\mu)$, with $t$ of length $k$. For a stored row $x^\top$, compute $(x^\top-\mu^\top)V_k$. Reuse the training $\mu$ and $V_k$. The new row need not project with zero residual, and held-out scores need not have mean zero; neither indicates failure. They are measurements in a coordinate system fixed by training data. Refitting that system on each test batch creates a different transformation and changes what the evaluation means.

For one new centred displacement $z$, the reconstruction is $V_kV_k^\top z$. Its discarded part is perpendicular to the retained subspace, so its squared error is the sum of its discarded coordinate squares. Training tail strengths give the aggregate training error, but they do not predict this new displacement's error automatically. A new record can lie largely outside the retained subspace even when training reconstruction was excellent. Evaluate held-out reconstruction separately if that is the intended task.

::: figure #fig-14-3
Training records determine the centre and principal directions. Held-out records use the same transformation rather than defining a new centre or basis.
:::

::: check
Why does centred PCA have at most $m-1$ positive components? Must held-out score means be zero? Does diagonal score covariance prove independence?
:::
::: answer
The all-ones left-null vector from centring limits rank. Held-out rows use the training centre and need not share its mean. Diagonal sample covariance gives zero cross-covariances. Correlations are zero when both variances are positive and undefined otherwise. This does not establish statistical independence.
:::

## Scaling, leakage and the limits of explained variance {#s6}

PCA depends on feature units because its Euclidean reconstruction objective adds coordinate squares. Multiplying one feature by a hundred multiplies its contribution to squared spread by ten thousand and alters the scatter cross terms. A largest-spread direction can therefore change even when the underlying physical measurements are the same. In the lab, changing the second feature's scale rotates the leading direction almost onto that axis and changes its explained-energy share. Those are meaningful consequences of a changed coordinate metric, not automatically a computational error.

Standardising features by training means and scales can create another justified objective, but it is a modelling choice. A zero-variance feature cannot be divided by its zero standard deviation; remove it or define a documented policy. Scales and any feature-selection decisions belong to the fitted transformation and must also be estimated from training data. A centre, scale and basis have to be kept together for subsequent scores and inverse reconstruction in original units.

::: worked title="Keeping nearly all the variance can erase the class distinction"
Take centred records $(-100,-1)$, $(-100,1)$, $(100,-1)$ and $(100,1)$, with label determined by the sign of the second coordinate. Scatter is $\operatorname{diag}(40000,4)$, so the first direction explains $40000/40004\approx 99.99$ percent of spread. Keeping only it maps opposite-label records at each first-coordinate value to identical scores. The small second direction perfectly distinguishes these labels; the large first one does not. Reconstruction energy alone cannot promise classification accuracy.
:::

**Leakage** occurs when information reserved for evaluation influences the fitted model or preprocessing. PCA uses no labels, yet fitting its mean or directions on combined training and held-out features still changes the learning procedure. The usual held-out question concerns a transformation trained without those records. In Lab C, adding two distant held-out rows changes the mean from $(13,0.5)$ to about $(58.666667,5.333333)$. Replacing the training centre with that value is already a different transformation, even before its directions are recomputed.

Split the records first. Fit the mean, any scales and the components using the training records alone. Apply the saved parameters to the validation records to choose $k$ and make other modelling decisions. Use that same transformation on the reserved test records to evaluate the selected procedure. In cross-validation, each fold needs its own training-fitted transform. Reusing components fitted on the whole dataset across folds gives each fold access to its held-out features. If a deliberately transductive setting permits using unlabelled evaluation features, state that different task explicitly rather than presenting its result as ordinary inductive evaluation.

Uncentred SVD is also a different objective. It approximates raw vectors about the origin, combining mean offset and variation. With records far from zero, a leading direction can primarily represent their common location rather than deviations around their mean. Uncentred factorisation can be useful for a stated application, but should not be silently interpreted as centred PCA. The lab compares line projectors to distinguish actual directional changes from arbitrary vector-sign changes.

::: figure #fig-14-4
Variance retained, feature scaling and labelled usefulness are separate decisions. Preprocessing fitted on held-out records changes the procedure being evaluated even when no labels are used.
:::

Low-rank factors can support image approximation, embedding compression and compact parameter updates. The best-rank theorem guarantees the closest matrix under its specified norms, not the best downstream model, fastest implementation or minimum file size. An update $UV^{\top}$ has rank at most $k$ when both factors have $k$ columns, but choosing such an update for a learning task introduces optimisation and statistical questions beyond SVD truncation. Keep the algebraic rank statement separate from a claim of task equivalence.

Finally, numerical rank and principal-component interpretation need a declared resolution. Repeated or near-repeated strengths can make individual directions unstable even when their combined subspace and reconstruction remain stable. A weak inverse direction can magnify noise, while discarding it changes the effective operator. Record selected $k$, retained strengths, training centre and scales, dtype and tolerances alongside reconstruction error. Those details make the approximation reproducible and its limits assessable without treating one successful decomposition as evidence for every intended use.

::: check
Does unsupervised PCA fitted on test features avoid leakage? Is uncentred SVD the same objective? What does high explained variance establish?
:::
::: answer
For ordinary held-out evaluation, preprocessing fitted on test records leaks information into training even without labels. Uncentred SVD approximates around zero rather than the training mean. High explained variance establishes retained centred squared spread under the chosen feature metric, not prediction accuracy or causal meaning.
:::

## Common misconceptions {#misconceptions}

| Claim | Correction |
|---|---|
| Reduced SVD always omits zero directions | It retains $q=\min(m,n)$, not necessarily rank $r$. |
| `Vh` contains right vectors in columns | In real NumPy output, they are its rows. |
| Constructing $A^{\top}A$ is required for a numerical SVD | It proves existence but can lose weak-direction resolution. |
| Pseudoinverse reaches every target exactly | It projects onto the column space first. |
| Low rank always saves storage | Compare factor counts with original entries and actual encoding. |
| Explained variance means prediction accuracy | A low-spread direction can contain every label distinction. |
| No labels means no preprocessing leakage | Held-out features can still alter the fitted transform. |
| PCA is independent of feature units | Units change its Euclidean objective and spectrum. |
| Zero score covariance proves independence | It establishes a linear second-moment relation only. |

## Three CPU labs {#labs}

Use the Python 3.11 and NumPy baseline in [array preparation](numpy_primer_EN.html). Outputs below come from executing the downloadable scripts. Predict shapes, retained directions and error budgets first. Lab values can differ in harmless signed basis conventions; compare reconstructed maps and subspaces.

### Lab A · Compressing a generated matrix {#lab1}

The script constructs an $8\times 6$ matrix from three orthonormal direction pairs and strengths six, three and one. Verify those generating directions, then compare reduced dimensions with exact rank. For each retained rank, predict the discarded squared error and factor scalar count before running.

{{LAB:lab1}}

**Deliverable:** rank, factor shapes, reconstruction error and storage table, with a proof of the tail formula. Explain why a printed zero after rounding does not itself establish exact rank, and why the known construction supplies that exact claim here.

### Lab B · Training-centred PCA {#lab2}

Compute the training mean and scatter by hand. Compare the scatter eigenvalues with the squared singular values, then reconstruct the training data using one component. Apply the saved training parameters to two held-out batches without refitting. Check the score and reconstruction shapes and the aggregate tail-error identity.

{{LAB:lab2}}

**Deliverable:** saved mean and component directions, training scores and reconstruction, held-out scores and explained-energy ratios. State the undefined ratio policy for all-zero centred data and the difference between training and new-record error.

### Lab C · Centring, leakage, scaling and small singular values {#lab3}

Compare centred and uncentred line projectors, then compute the leaked combined mean. Change feature units and explain the rotated principal line. Finally compare two relative pseudoinverse cutoffs under a small target perturbation.

{{LAB:lab3}}

**Deliverable:** identify each changed objective or evaluation procedure, and report the inverse resolution trade-off with actual residuals. Distinguish deliberate weak-mode truncation from a claim that the exact nonzero direction disappeared.

## Exercises with complete solutions {#exercises}

Exercises 1–12 are required; 13–14 add 35 optional minutes. Use real factors and state rank, retained dimension and centring assumptions.

::: exercise #e1 level=1 kind=calculation minutes=6
For a $5\times 3$ rank-two matrix, list full, reduced and compact SVD shapes, including NumPy’s `Vh` and the number of positive values.
:::
::: solution
In the order $U,\Sigma,V$, the full shapes are $5\times5$, $5\times3$, $3\times3$. The reduced shapes are $5\times3$, $3\times3$, $3\times3$ with two positive singular values and one zero. Retaining only positive terms gives $5\times2$, $2\times2$, $3\times2$. NumPy returns $V_q^\top$ of shape $3\times3$ with right vectors in rows, while compact $V_r^\top$ has shape $2\times3$. Each reconstruction has shape $5\times3$.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
For $A=\begin{bmatrix}3&0\\0&1\\0&0\end{bmatrix}$, find its positive singular values, right and left directions, and the image of the input unit circle.
:::
::: solution
The singular values are three and one. The right singular vectors are the two standard basis vectors of $\mathbb R^2$ and the left singular vectors are the first two standard basis vectors of $\mathbb R^3$. Each input $(\cos t,\sin t)$ maps to $(3\cos t,\sin t,0)$ on an ellipse in $z=0$ with semiaxes three and one. The left null space is $\operatorname{span}\{(0,0,1)\}$ and the input kernel is zero.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
Compute the pseudoinverse solution for $A=\begin{bmatrix}1&1\\0&0\end{bmatrix}$ and $y=(4,3)$, its prediction, and every least-squares minimiser.
:::
::: solution
The pseudoinverse is $A^+=\begin{bmatrix}1/2&0\\1/2&0\end{bmatrix}$. It gives $w_{\min}=(2,2)$ with prediction $(4,0)$, residual $(0,3)$ and squared error $9$. Every minimiser has the form $(2+t,2-t)$ because only the sum of the weights affects the reachable first coordinate, and that sum must equal four. The **squared** norms are $8+2t^2$, uniquely smallest at $t=0$. The target’s second coordinate is unattainable.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
Given singular values six, three and one, find the squared Frobenius error of the rank-one approximation, operator error and retained-energy fraction. For an $8\times 6$ matrix, compare factor scalar count with original count.
:::
::: solution
The discarded squares sum to $9+1=10$. The operator error is the next singular value, three, and the retained fraction is $36/46$. One retained pair requires $1(8+6+1)=15$ scalars compared with the original 48 entries. These calculations concern the specified reconstruction and scalar storage, not measured file size or labelled accuracy.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Starting from the eigenpairs of $A^\top A$, prove that the vectors $u_i=Av_i/\sigma_i$ for $\sigma_i>0$ are orthonormal. Why do the right singular vectors for zero singular values lie in the kernel?
:::
::: solution
$u_i^\top u_j=\frac{v_i^\top A^\top Av_j}{\sigma_i\sigma_j}=\frac{\sigma_j^2v_i^\top v_j}{\sigma_i\sigma_j}$, giving one when $i=j$ and zero otherwise. If $\sigma _i=0$, $\|Av_i\|^2=v_i^{\top}A^{\top}Av_i=0$, so $Av_i=0$. Expanding every input in the complete right basis shows the positive pairs reconstruct all of $A$ and the zero directions span its whole kernel.
:::

::: exercise #e6 level=2 kind=proof minutes=15
Derive the squared Frobenius error of the truncation. For a candidate of rank at most $k$, project onto its image to prove that its error cannot be smaller.
:::
::: solution
Orthogonal transformations on either side preserve the Frobenius norm, so the truncated diagonal gives tail sum $\sum_{i>k}\sigma_i^2$. For candidate $B$, project onto $C(B)$ by $P$. Columnwise Pythagoras gives $\|A-B\|_F^2\ge\|A\|_F^2-\|PA\|_F^2$. The retained term is $\sum_i \sigma_i^2 w_i$ with $w_i=\|Pu_i\|^2\in[0,1]$ and $\sum_i w_i$ at most $k$. Sorted strengths make this no larger than the sum of the first $k$ squares: bound tail strengths by $\sigma_k^2$ and allocate remaining weight budget to the top $k$. The error is therefore at least the tail sum, attained by $A_k$. For $k=0$ the projection and candidate are zero.
:::

::: exercise #e7 level=2 kind=proof minutes=15
Prove the SVD pseudoinverse yields the column-space and row-space projections and the minimum-norm least-squares representative.
:::
::: solution
$A=U_r\Sigma_r V_r^\top$ and $A^+=V_r\Sigma_r^{-1}U_r^\top$ give $AA^+=U_r U_r^\top$, $A^+A=V_r V_r^\top$ using orthonormal columns. Thus $A^{+}y$ lies in the row space and its prediction is the closest column-space projection. Every minimiser differs by $n\in N(A)$. Orthogonality of the row and null spaces gives $\|A^+y+n\|^2=\|A^+y\|^2+\|n\|^2$, uniquely smallest at $n=0$. The two projection identities also imply the four Moore–Penrose conditions.
:::

::: exercise #e8 level=2 kind=application minutes=13
For training rows $(10,0)$, $(12,1)$, $(14,0)$ and $(16,1)$, calculate the centre, scatter and one-component squared reconstruction error.
:::
::: solution
The centre is $(13,0.5)$, giving centred rows $(-3,-0.5)$, $(-1,0.5)$, $(1,-0.5)$ and $(3,0.5)$. Summing outer products gives scatter $\begin{bmatrix}20&2\\2&1\end{bmatrix}$ with trace $21$ and determinant $16$. Its eigenvalues are $(21\pm\sqrt{377})/2$, so the rank-one squared error is $(21-\sqrt{377})/2\approx0.791756$. For sample covariance divide those eigenvalues by $m-1=3$. For explained ratios divide them by their sum, $21$.
:::

::: exercise #e9 level=2 kind=application minutes=13
Using the training centre from Exercise 8 and leading direction approximately $(0.994623,0.103562)$, compute scores for held-out rows $(20,2)$ and $(8,-1)$. Must their mean be zero?
:::
::: solution
The centred rows $(7,1.5)$ and $(-5,-1.5)$ give scores $7(0.994623)+1.5(0.103562)\approx7.117704$ and $-5(0.994623)-1.5(0.103562)\approx-5.128458$. Their mean need not be zero because the transform uses the training centre instead of the held-out centre. Refitting on these rows would change the evaluated procedure. Reversing the principal direction reverses both scores without changing reconstructed points.
:::

::: exercise #e10 level=2 kind=application minutes=13
For records $(\pm100,\pm1)$, all four combinations, labels follow the second sign. Compute scatter and leading explained share, then explain what one-component scores lose.
:::
::: solution
The mean is zero and the cross terms cancel, giving scatter $\operatorname{diag}(40000,4)$. The leading share is $40000/40004\approx0.999900$. Scores retain only $\pm100$, so each first-coordinate value occurs with both labels and those opposite-label records become identical. The second coordinate alone distinguishes every label. Excellent reconstruction-energy retention need not preserve the information needed by a supervised task.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=16
A pipeline calls uncentred raw SVD “centred PCA,” fits its mean and components on training plus test because labels are unused, and reuses this fit across validation folds. Repair the objective and evaluation contract.
:::
::: solution
Centred PCA subtracts a training-fitted feature mean before SVD; raw SVD approximates vectors about zero and includes their mean offset. Split data first and fit every mean, scale and component on training only for ordinary held-out evaluation. Test features can alter the transformation without labels, so combining them is leakage for that procedure. In cross-validation each fold needs preprocessing fitted on that fold's training partition. Any transductive alternative using evaluation features must be explicitly identified as a different task.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=16
A program treats the columns of `Vh` as right singular vectors, inverts every entry of `s` including zeros, and claims that discarding $10^{-10}$ proves exact rank one. Give three repairs.
:::
::: solution
For real inputs `Vh` contains right vectors in rows; use its transpose for feature-direction columns and check reconstruction dimensions. Reduced lists can contain zeros, so retain only directions with singular values above the chosen nonnegative threshold before taking reciprocals or use a library cutoff policy; blind division can create infinities or NaN values. $\operatorname{diag}(1,10^{-10})$ has exact rank two. Dropping its weak direction is an effective-resolution decision with a residual trade-off, not an exact zero certificate.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Prove the operator-norm best-rank-$k$ error bound using rank–nullity on the first $k+1$ right singular directions.
:::
::: solution
For $k<r$, any matrix $B$ of rank at most $k$ restricted to the $(k+1)$-dimensional span of $v_1,\ldots,v_{k+1}$ has a nonzero kernel vector. Normalise it to $z$. Then $Bz=0$ and $\|(A-B)z\|=\|Az\|\ge\sigma_{k+1}$, since each included strength is at least that value. Thus $\|A-B\|_2\ge\sigma_{k+1}$. $A-A_k$ retains only the tail and has operator norm exactly $\sigma_{k+1}$, attaining the bound. For $k\ge r$ exact reconstruction gives zero.
:::

::: exercise #e14 level=3 kind=extension minutes=20
For full-column-rank $X$, derive $\kappa_2(X^\top X)=(\sigma_1/\sigma_d)^2$, then explain why this is a warning about forming a Gram matrix rather than proof every normal-equation computation fails.
:::
::: solution
$X^\top X=V\operatorname{diag}(\sigma_i^2)V^\top$ is positive definite. Its norm is $\sigma_1^2$ and the inverse norm is $1/\sigma_d^2$, so the condition number is $(\sigma_1/\sigma_d)^2$. Weak differences therefore enter squared strengths and can lose resolution. But actual numerical errors depend on conditioning, arithmetic and data; a well-conditioned small system can be solved accurately through normal equations. Using QR or SVD avoids an extra source of rounding error without removing sensitivity already present in $X$ or its measurements.
:::

## Ten-question self-check {#quiz}

```quiz
? For a matrix of shape $m\times n$ and rank $r$, which statement always describes the sizes of the reduced SVD factors?
- [x] $q=\min(m,n)$ pairs of singular vectors, possibly with some zero singular values
- [ ] Exactly $r$ columns on each side, with every zero singular value omitted
- [ ] Only one direction whenever the matrix is rectangular
> Compact factors of rank $r$ omit zero directions. Reduced shapes use the smaller matrix dimension regardless of exact rank.

? In real NumPy SVD output, where are right singular vectors stored?
- [ ] Columns of `Vh`
- [x] Rows of `Vh`
- [ ] Entries of the singular-value array
> `Vh` is $V^{\top}$; transpose it for feature-direction columns. The one-dimensional array contains nonnegative strengths.

? What are the positive eigenvalues of $A^{\top}A$?
- [ ] Signed ordinary eigenvalues of $A$
- [ ] Singular values with no squaring
- [x] Squared positive singular values
> The SVD construction defines strengths as nonnegative square roots of the positive Gram spectrum.

? What is the squared Frobenius error of retaining the leading $k$ terms?
- [x] Sum of discarded singular-value squares
- [ ] Sum of retained singular values
- [ ] Classification error on future records
> Orthogonal invariance reduces the reconstruction discrepancy to its discarded diagonal strengths. It is a matrix-error objective.

? For least-squares weights $w=A^+y$, what is the fitted vector $Aw$?
- [ ] The target itself in every case
- [x] The orthogonal projection of $y$ onto the column space of $A$
- [ ] The projection of $y$ onto the left null space of $A$
> The pseudoinverse selects minimum-norm weights. Multiplying by $A$ gives the closest reachable prediction, leaving the orthogonal component as the residual.

? Which records should you use to fit the PCA mean and directions in an ordinary held-out evaluation?
- [ ] Training plus test because PCA uses no labels
- [ ] Each test batch independently
- [x] Training data only
> Preprocessing is part of the learned procedure. Held-out features can alter it even without their labels.

? All centred training records are zero. What is the explained-variance ratio?
- [x] Undefined because total spread is zero
- [ ] Automatically one for every component
- [ ] A proof that future predictions are perfect
> The denominator vanishes. Handle this boundary explicitly rather than divide by zero or attach a predictive claim.

? A component retains 99.99% of training variance. What follows?
- [ ] Classification accuracy is 99.99%
- [x] That share of centred squared spread is retained under the chosen metric
- [ ] Feature units cannot affect it
> Labels can lie entirely in a low-spread direction. Scaling changes the geometric objective and often the spectrum.

? What does it mean to drop a small nonzero singular value when computing a numerical pseudoinverse?
- [ ] The exact original rank has been proved smaller
- [ ] Every target is now fitted exactly
- [x] The effective inverse resolves fewer directions and can amplify noise less
> The cutoff changes retained directions and can leave extra residual while reducing noise amplification. State the policy.
```

<div class="free-response" data-free-response data-key="math-series:m14:q10">
<label for="q10-response">10. Specify a training-centred PCA pipeline for held-out records. Give every shape, the reconstruction-error formula, a zero-spread boundary, and one reason high explained variance need not preserve labels.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State which parameters are fitted and reused, then separate geometric and predictive claims."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I kept held-out rows out of fitting and included both boundary and interpretation limits.</label>
</div>

::: answer
For training $X$ of shape $m\times d$, estimate the mean $\mu$ of length $d$ and compute the SVD of $Z=X-\mathbf1\mu^\top$. Retain $V_k$ of shape $d\times k$; scores $ZV_k$ are $m\times k$ and reconstruction $ZV_kV_k^\top+\mathbf1\mu^\top$ is $m\times d$. Training squared Frobenius error is $\sum_{i>k}\sigma_i^2$. Apply the saved mean and directions to new rows without refitting; fit any scales on training data too. Explained variance ratios are $\sigma_i^2/\sum_j\sigma_j^2$ and are undefined at zero spread. The four $(\pm100,\pm1)$ records show that the largest-spread first direction can discard every second-coordinate label distinction. Reconstruction and evaluation claims are separate.
:::

## Guided reading {#reading}

Use SVD, pseudoinverse and PCA selections in the authors' [Mathematics for Machine Learning companion](https://mml-book.com/). The official NumPy 1.26 [SVD interface](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.svd.html) and [pseudoinverse interface](https://numpy.org/doc/1.26/reference/generated/numpy.linalg.pinv.html) specify the numerical shapes and cutoff conventions. The original derivations above prove the geometry and approximation claims.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | SVD geometry: how do input and output spaces differ for a rectangular map? |
| Session 4 · 20 minutes | Returned factors and cutoffs: where are right vectors, and which exact directions does the numerical policy discard? |

## Review and next steps {#summary}

Without notes, derive positive singular directions from $A^{\top}A$, state full, reduced and compact shapes, and recover the four spaces. Prove one optimal rank-$k$ error bound, write the pseudoinverse, and specify a training-only PCA pipeline with a label-information counterexample.

**Exit task:** The matrix $\operatorname{diag}(4,2,0)$ has rank two. Verify that its rank-one truncation has squared Frobenius error four and operator norm error two, and that its exact pseudoinverse is $\operatorname{diag}(1/4,1/2,0)$. Why does the target’s third coordinate remain in the residual? Explain why the reduced SVD still has three singular values, why zero must never be inverted and what would change if a cutoff discarded the singular value two.

**Ready to move on:** you can distinguish exact map geometry, numerical resolution, reconstruction and task evaluation. The next block develops limits, derivatives and optimisation, using this linear-algebra foundation. Check the [course overview](index.html) for availability.

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $U\Sigma V^{\top}$ / $\sigma _i$ | Singular direction factors / nonnegative strengths | 奇异值分解、奇异值 |
| Full / reduced / compact | Complete bases / $q$ directions / positive $r$ directions | 完整、约化、紧致 |
| $A^{+}$ | Minimum-norm least-squares map | 伪逆 |
| $A_k$ / $\lVert\cdot\rVert_F$ | Rank-$k$ truncation / square root of the sum of squared entries | 低秩截断、弗罗贝尼乌斯范数 |
| $\mu$ / $Z$ | Training feature mean / centred data | 均值、中心化 |
| $V_k$ / $T$ | Principal feature directions / score matrix | 主方向、得分 |
| Scatter / sample covariance | $Z^{\top}Z$ / $Z^\top Z/(m-1)$ for $m>1$ | 散布矩阵、样本协方差矩阵 |
| Explained ratio | Retained fraction of centred squared spread | 解释方差比例 |
| Leakage / cutoff | Evaluation information in fitting / retained-direction policy | 数据泄漏、阈值 |
