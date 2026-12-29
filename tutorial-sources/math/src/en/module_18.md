## Derivatives as linear maps between spaces of different dimensions {#start}

A scalar training objective depends on many parameters, often through repeated computations and batches of records. Its derivative must account for every dependency, distinguish a change in one coordinate from a simultaneous change in several, and preserve array shapes. This lesson develops total differentials, Jacobians, Hessians and matrix gradients before implementing the chain rule as automatic differentiation.

**Retrieval check:** recall [Module 10](module_10_EN.html#s1) matrix multiplication, transposes and batch shapes, and [Module 16](module_16_EN.html#s1) local models, chain rules and nondifferentiable boundaries. The NumPy labs use the course's pinned baseline; the scalar reverse-mode implementation needs only standard-library Python.

## Partial derivatives, directional derivatives and level sets {#s1}

Let $f$ be real-valued on an open subset of $\mathbb R^n$. At a point $a$ in that set, vary only coordinate $i$. With $e_i$ the corresponding unit vector, the **partial derivative** is $\partial_i f(a)=\lim_{h\to0}(f(a+he_i)-f(a))/h$ when this limit exists. A partial derivative tests one coordinate line. Simultaneous changes of several coordinates can lead to different behaviour.

More generally, define the **directional derivative** by $D_v f(a)=\lim_{t\to0}(f(a+tv)-f(a))/t$ when this limit exists and is finite. A unit $v$ gives the rate per unit distance. A nonunit $v$ also sets the speed along the path. We use a two-sided limit here. A one-sided convention at a boundary can give a different answer. We will need to check whether the rates for different $v$ fit together as a single linear map.

A level set consists of inputs with the same scalar output. At a differentiable point with a nonzero gradient, the gradient points in the direction of steepest first-order increase in the Euclidean metric. It is perpendicular to every nonzero tangent of a differentiable path in the level set. If the function is differentiable at a point and the gradient there is zero, every directional derivative there vanishes. The metric matters because changing the units of one feature can change which direction counts as a unit step.

::: worked title="Partial and directional derivatives on an ellipse"
At $(1,1)$, the partial derivatives of $f(x,y)=x^2+3y^2$ are 2 and 6. Along the unit direction $v=(0.6,0.8)$, the rate is $2(0.6)+6(0.8)=6$. The maximum unit-direction rate is $\sqrt{40}$, attained at $(2,6)/\sqrt{40}$. The level curve is $x^2+3y^2=4$. At $(1,1)$ the tangent directions satisfy $2v_1+6v_2=0$. The vector $(3,4)$ points the same way as the first direction but moves five times as fast, giving a rate of 30.
:::

Define $f(x,y)=xy/(x^2+y^2)$ off the origin and $f(0,0)=0$. Along each coordinate axis the function is zero, so both partial derivatives at the origin vanish. Along $x=y=t\ne0$, however, $f(t,t)=1/2$. The function is discontinuous at the origin and therefore cannot be differentiable there. Lab 1 illustrates the paths. The exact diagonal calculation proves the claim.

A stronger example is $g(x,y)=x^3/(x^2+y^2)$ off the origin, with $g(0,0)=0$. It is continuous there because $|g(x,y)|\le |x|\le\|(x,y)\|$. For any nonzero $v$ the directional quotient at the origin is $v_1^3/(v_1^2+v_2^2)$. The two coordinate rates are 1 and 0. If all rates came from one linear map, the rate along $(1,1)$ would be their sum, 1. In fact it is $1/2$. Even continuity together with existence of every directional derivative need not give total differentiability.

::: figure #fig-18-1
Axis restrictions can hide a diagonal discontinuity. Total differentiability requires one local linear map for every sufficiently small displacement.
:::

::: check
Does the existence of all partial derivatives prove continuity? Do all directional derivatives necessarily equal a dot product with one gradient? Why specify a unit direction for a geometric rate?
:::
::: answer
Both partial derivatives of $xy/(x^2+y^2)$ extended by zero exist at the origin, yet the extension is discontinuous there. The continuous extension of $x^3/(x^2+y^2)$ has directional rates that do not depend linearly on the direction. A nonunit direction changes the speed along the path and scales the rate by its length.
:::

## Total differentials and gradients as column vectors {#s2}

A scalar function is **differentiable** at $a$ if there is a linear functional $L$ such that

$$
f(a+h)=f(a)+L(h)+r(h),\qquad\frac{|r(h)|}{\|h\|}\longrightarrow0\quad(h\to0,\ h\ne0).
$$

The approximation must work for every sufficiently small displacement, even if its direction changes with its length. Taking $h=te_i$ identifies $L(e_i)=\partial_i f(a)$. The values on the basis determine $L$ uniquely.

We represent $L$ by a **column gradient** $\nabla f(a)$ of shape $n\times1$. The row derivative is its transpose, so $df=\nabla f(a)^\top dx$ is scalar. A NumPy array of shape `(n,)` has only one axis. Transposing it leaves the shape unchanged. Use `(n, 1)` and `(1, n)` when a calculation needs explicit column and row axes.

For $F:\mathbb R^n\to\mathbb R^m$, write $F(a+h)=F(a)+Jh+r(h)$ with $\|r(h)\|/\|h\|\to0$. The **Jacobian** $J$ has shape $m\times n$ and entries $J_{ij}=\partial_j F_i(a)$. Each row describes one output's derivatives. Column $j$ shows how all outputs respond to changing input $j$.

Continuous first partial derivatives in a neighbourhood imply differentiability. For a scalar function, change coordinates one at a time and telescope the increment. Each nonzero change contributes $h_i\partial_i f(\xi_i)$ by the one-variable mean value theorem, with $\|\xi_i-a\|\le\|h\|$. Subtract $\sum_i h_i\partial_i f(a)$. Given $\varepsilon>0$, continuity makes each coefficient error smaller than $\varepsilon$ for all sufficiently small $\|h\|$. Thus $|r(h)|\le\varepsilon\sum_i|h_i|\le\varepsilon\sqrt n\|h\|$. As $\varepsilon$ is arbitrary, $r(h)/\|h\|\to0$. The $C^1$ condition is sufficient. Differentiability at one point does not require a continuous derivative throughout a neighbourhood.

::: worked title="Reading a Jacobian as an input-to-output map"
Let $F(x,y)=(x^2y,\sin x+y^2)$. Differentiate each component with respect to each input.

$$
J_F(x,y)=\begin{pmatrix}2xy&x^2\\\cos x&2y\end{pmatrix},\qquad
J_F(0.7,-0.4)\approx\begin{pmatrix}-0.56&0.49\\0.764842&-0.8\end{pmatrix}.
$$

For $v=(0.6,0.8)^\top$ the product is $J_Fv\approx(0.056,-0.181095)^\top$. The displacement $tv$ therefore changes the output by $tJ_Fv$ plus an error negligible compared with $|t|$.
:::

Total differentiability implies continuity because the linear term and the remainder both tend to zero as $h\to0$. Substituting $h=tv$ in the local model for a fixed $v$ gives $D_v f=\nabla f^\top v$. For a unit vector $v$, Cauchy–Schwarz gives $\nabla f^\top v\le\|\nabla f\|$, with equality in the gradient direction if the gradient is nonzero. If it vanishes, every first-order rate is zero, though higher-order changes may remain. Along a differentiable path $c(t)$ in a level set, the chain rule gives $\nabla f(c(t))^\top c'(t)=0$. Thus the gradient is perpendicular to every tangent along that path.

The differential is a mathematical first-order mapping, not a literal infinitesimal stored by Python. It can be applied to a specified finite perturbation as an approximation, with a remainder whose size must be controlled separately. Scaling coordinates or changing the metric changes which gradient vector represents the same differential. In a weighted inner product with a symmetric positive-definite matrix $M$, the representing gradient is $M^{-1}$ times the Euclidean gradient. The differential itself retains the same scalar action; geometric steepest directions depend on the chosen notion of length.

Consider differentiability at one point without continuous first derivatives nearby. Define $s(x)=x^2\sin(1/x)$ for $x\ne0$ and $s(0)=0$. At zero the quotient is $x\sin(1/x)$, bounded in magnitude by $|x|$, so $s'(0)=0$. Away from zero, $s'(x)=2x\sin(1/x)-\cos(1/x)$ oscillates as $x\to0$. The function $f(x,y)=s(x)+y^2$ is differentiable at the origin because $|f(x,y)|\le x^2+y^2=\|(x,y)\|^2$. This gives a zero linear map and a vanishing remainder ratio. Yet its first partial derivative is discontinuous at the origin. Requiring $C^1$ regularity in a neighbourhood would exclude this valid example of differentiability at a point.

::: check
For $F:\mathbb R^4\to\mathbb R^3$, what is the Jacobian shape? For scalar $f:\mathbb R^4\to\mathbb R$, what shapes do the column gradient and row derivative have? Does $C^1$ mean only that the partial derivatives exist at the centre?
:::
::: answer
The Jacobian has shape $3\times4$, the column gradient $4\times1$ and the row derivative $1\times4$. The $C^1$ hypothesis requires the first partial derivatives to exist and be continuous throughout a neighbourhood.
:::

## Composing Jacobians, Jacobian–vector products and vector–Jacobian products {#s3}

For differentiable $F:\mathbb R^n\to\mathbb R^m$ and $G:\mathbb R^m\to\mathbb R^p$, the chain rule gives $J_{G\circ F}(a)=J_G(F(a))J_F(a)$. The dimensions are $(p\times m)(m\times n)$, so the result has $p$ rows and $n$ columns. The rightmost matrix acts first on an input increment.

To prove the rule, write $\Delta F=J_F h+r_F(h)$, with $\|r_F(h)\|=o(\|h\|)$. Thus $\|\Delta F\|/\|h\|$ is bounded for small nonzero $h$. The outer increment is $J_G\Delta F+r_G(\Delta F)$. Subtract $J_GJ_Fh$ and divide the norm of the remainder by $\|h\|$. The contribution from $J_G r_F(h)$ tends to zero because $J_G$ is bounded. If $\Delta F\ne0$, the remaining contribution is

$$
\frac{\|r_G(\Delta F)\|}{\|\Delta F\|}\cdot\frac{\|\Delta F\|}{\|h\|}.
$$

The first factor tends to zero while the second stays bounded. If $\Delta F=0$, the outer remainder itself is zero. Both cases give the required limit.

::: worked title="Pulling a scalar objective back through a vector map"
Use $F$ from Section 3 and $G(u,v)=u^2+3v$. The gradient at the output of $F$ is $q=(2u,3)^\top$. The input gradient is $J_F^\top q$. At $(0.7,-0.4)$, $u=-0.196$, giving an input gradient of approximately $(2.514047,-2.59208)^\top$. We can check both entries by differentiating $(x^2y)^2+3(\sin x+y^2)$ directly. The result is $(4x^3y^2+3\cos x,2x^4y+6y)^\top$.
:::

A **Jacobian–vector product** (JVP) takes an input direction $v\in\mathbb R^n$ to $Jv\in\mathbb R^m$. A **vector–Jacobian product** (VJP) takes an output row seed $q^\top$ to $q^\top J$. In the column convention its transpose is $J^\top q\in\mathbb R^n$. For a fixed $q$, this is the gradient of $q^\top F$. A different seed chooses a different scalar combination of the outputs.

A rectangular Jacobian exposes errors that a square one can hide. Take $F(x,y)=(xy,x^2,y^2)$ and $L(u,v,w)=u+2v-3w$. At $(1,2)$, the Jacobian has three rows and two columns.

$$
J_F=\begin{pmatrix}2&1\\2&0\\0&4\end{pmatrix},\qquad q=\begin{pmatrix}1\\2\\-3\end{pmatrix},\qquad J_F^\top q=\begin{pmatrix}6\\-11\end{pmatrix}.
$$

Differentiate $xy+2x^2-3y^2$ to verify both entries. The product $J_Fq$ has incompatible inner dimensions. In contrast, for an input direction $v$ with two entries, $J_Fv$ gives three output rates.

Forward mode propagates an input tangent through each local JVP. Reverse mode propagates an output adjoint through each local transpose-Jacobian action. For a scalar output with many inputs, one reverse pass with seed one returns the whole gradient. Obtaining a full $m\times n$ Jacobian can require $n$ forward passes with input basis vectors or $m$ reverse passes with output basis vectors; neither mode automatically produces every entry in the cost of one scalar path. Special structure can alter practical costs, but the shape and seed contract remains.

For a scalar loss $L(y)$ with $y=Ax$, let $q=\nabla_y L$. Then $dy=A\,dx$ and $dL=q^\top A\,dx$, so the input gradient is $A^\top q$. For a composed nonlinear map, evaluate local Jacobians at the actual forward values before reversing them. Reusing a derivative from a different input or changing stored forward values before backward propagation can invalidate the result. Automatic differentiation systems store or recompute the required intermediate information; the chain rule explains why it is needed.

Shared inputs require sums of contributions. If a variable feeds two outputs or two parents, its differential influences each path, and the final scalar coefficient adds those influences. Reverse traversal must wait until all downstream contributions have reached a shared node before applying its local backward rule. A unique-node topological order ensures this schedule; treating a graph as a tree by recursively backpropagating without accumulation can lose paths or propagate a shared total multiple times.

::: figure #fig-18-2
Forward tangents move with Jacobian products; reverse adjoints move with transpose products and add at shared inputs.
:::

::: check
For $F:\mathbb R^2\to\mathbb R^3$ and $G:\mathbb R^3\to\mathbb R^4$, which product gives the derivative of $G\circ F$? If a scalar loss depends on that output, what seed does the reverse pass use and what shape does it return at the input? Why are contributions added at a shared input?
:::
::: answer
The product $J_GJ_F$ has shape $(4\times3)(3\times2)$, giving a $4\times2$ Jacobian. Start at the scalar loss with seed one, propagate it to the four output components, then multiply their adjoints by $(J_GJ_F)^\top$ to obtain a two-component column adjoint at the input. Each path that depends on the shared input contributes a term to the differential, so these terms add.
:::

## Hessians, mixed partial derivatives and second-order models {#s4}

For a scalar function $f$, the Hessian is the $n\times n$ Jacobian of its column gradient. Entry $H_{ij}$ is the derivative of gradient component $i$ with respect to coordinate $j$. If the second partials are continuous in a neighbourhood, mixed derivatives commute and $H$ is symmetric. One justification considers the four-corner increment over a small coordinate rectangle and applies the mean value theorem in both orders. Dividing by the rectangle's area and taking both widths to zero gives equal limits by mixed-partial continuity. State that hypothesis rather than assume all mixed partial derivatives must agree whenever both orders exist.

If the continuity hypothesis fails, mixed partials may differ. Set $f(0,0)=0$ and $f(x,y)=xy(x^2-y^2)/(x^2+y^2)$ elsewhere. From the definition, $f_x(0,y)=-y$ and $f_y(x,0)=x$. Thus $\partial_y(\partial_x f)(0,0)=-1$ while $\partial_x(\partial_y f)(0,0)=1$. The order of differentiation matters here. Exercise 14 works through the limits.

For a $C^2$ function, Taylor's formula gives

$$
f(a+h)=f(a)+\nabla f(a)^\top h+\frac12 h^\top H(a)h+o(\|h\|^2).
$$

To see this, set $g(t)=f(a+th)$. Then $g'(t)=\nabla f(a+th)^\top h$ and $g''(t)=h^\top H(a+th)h$. Apply one-variable Taylor expansion from 0 to 1. The Hessian in the second-order term is evaluated at $a+\theta h$ for some $0<\theta<1$. Continuity of $H$ at $a$ makes $\|H(a+\theta h)-H(a)\|$ tend to zero uniformly in $\theta$. Thus the error from replacing this Hessian by $H(a)$ is negligible compared with $\|h\|^2$.

Listing existing second coordinate partials is weaker than proving the gradient itself has a total derivative. The unequal-mixed-partial example above supplies such entries but does not supply the smooth second-order map required by this Taylor argument. Its failure should therefore be described as a failure of the hypotheses, rather than inserting a nonsymmetric entry table into a theorem that requires $C^2$ regularity. In numerical work, a nearly nonsymmetric estimate can also arise from finite differences or implementation errors even for a smooth objective. Identify the mathematical regularity first, then assess the estimator and array convention separately.

::: worked title="A scalar objective with coupled curvature"
For $f(x,y)=x^2y+e^y$, the gradient is $(2xy,x^2+e^y)^\top$ and the Hessian is

$$
H(x,y)=\begin{pmatrix}2y&2x\\2x&e^y\end{pmatrix},\qquad H(0.7,-0.4)\approx\begin{pmatrix}-0.8&1.4\\1.4&0.67032\end{pmatrix}.
$$

At the same point the gradient is approximately $(-0.56,1.16032)^\top$. For a displacement $(h_1,h_2)$, the quadratic correction is $yh_1^2+2xh_1h_2+e^yh_2^2/2$. Both off-diagonal entries contribute to the mixed term.
:::

At an interior local extremum of a differentiable function, the gradient vanishes by the one-dimensional Fermat theorem on each coordinate line. Conversely, at a stationary point of a $C^2$ function, a positive definite Hessian gives a strict local minimum, a negative definite one a strict local maximum, and an indefinite one a saddle. A semidefinite Hessian with zero directions is inconclusive. At the origin both $x^4+y^4$ and $x^4-y^4$ have zero Hessian, but the first has a strict minimum and the second a saddle.

For a twice continuously differentiable function, the directional second derivative along $v$ is $v^{\top}Hv$. Hessian–vector multiplication $Hv$ also describes first-order change of the gradient along $v$. Computing such products can avoid storing all $n^2$ entries, which matters for large models. It still differentiates a gradient under sufficient smoothness; at a kink the classical Hessian may not exist. A finite difference of gradients is a separate estimator with its own step and rounding errors.

The positive-definite local-minimum test requires a uniform quadratic margin, not only positive values in a few sampled directions. The minimum of $v^{\top}Hv$ over the unit sphere is some $\lambda>0$ by compactness and positivity. Thus $h^{\top}Hh\ge \lambda \|h\|^2$ for all $h$. The little-o remainder can be bounded by $\lambda \|h\|^2/4$ in a sufficiently small neighbourhood, leaving the stationary function increment at least $\lambda \|h\|^2/4$ for every nonzero $h$ there. This completes the domination argument behind the strict local test and explains why zero curvature directions prevent this certificate.

::: figure #fig-18-3
Gradient and Hessian have different roles: a vector of first-order sensitivities and a square map of their changes, including mixed terms.
:::

::: check
When does Hessian symmetry follow here? Does a zero Hessian classify a stationary point? What is the shape and meaning of $Hv$?
:::
::: answer
Continuous second partials in a neighbourhood suffice. Zero curvature is inconclusive, as the fourth-power examples show. $Hv$ has length $n$ and is the derivative of the gradient in direction $v$, while $v^{\top}Hv$ is a scalar directional curvature.
:::

## Matrix gradients through differentials {#s5}

For vectors, collect the coefficient of $dx$ in $df=g^\top dx$. For a matrix $A$, use the Frobenius inner product. The gradient has one coefficient for each entry of $A$, hence the same shape.

$$
df=\sum_{i,j}(\nabla_A f)_{ij}\,dA_{ij}=\operatorname{tr}((\nabla_A f)^\top dA).
$$

The trace sums the diagonal entries. Expanding it gives the sum over entries on the left. Cyclically permuting factors inside a trace preserves its value when the products are defined. Reversing the order in general does not.

For fixed $b$, $f(x)=b^\top x$ gives $df=b^\top dx$, so $\nabla f=b$. For a general square $A$, vary both copies of $x$ in $x^\top Ax$. Then $df=dx^\top Ax+x^\top A\,dx=[(A+A^\top)x]^\top dx$. Thus $\nabla f=(A+A^\top)x$. The shortcut $2Ax$ is valid for every $x$ exactly when $A$ is symmetric.

::: worked title="Least-squares gradients with the residual shape intact"
Let $X$ be a $B\times d$ matrix, with column vectors $w\in\mathbb R^d$ and $y\in\mathbb R^B$. Hold $X,y$ fixed and write $r=Xw-y$ and $L=\|r\|^2$. Here the residual is prediction minus target, the opposite sign to Module 12. The squared loss is unchanged. Then $dL=2r^\top dr=2r^\top X\,dw$, so $\nabla_w L=2X^\top r$ and $H=2X^\top X$. For example,

$$
X=\begin{pmatrix}1&0\\1&1\\1&2\end{pmatrix},\quad y=\begin{pmatrix}1\\2\\2\end{pmatrix},\quad w=\begin{pmatrix}1\\0\end{pmatrix}.
$$

The residual is $(0,-1,-1)^\top$, giving gradient $(-4,-6)^\top$. A half-squared loss halves that gradient. A mean-squared loss divides the original gradient by $B$.
:::

The way we combine losses determines the scale of the gradient. For $L=(1/B)\sum_{i=1}^B r_i^2$, the gradient is $(2/B)X^\top r$. With $o$ output columns, averaging over all entries divides the sum of squares by $B\cdot o$. If we first sum the squared errors within each row and then average the rows, the denominator is $B$. The two objectives differ by a factor of $o$. State the exact reduction because changing it alters the derivatives and the scale of subsequent updates.

For matrix predictions, take $X\in\mathbb R^{B\times d}$, $W\in\mathbb R^{d\times o}$ and $Y\in\mathbb R^{B\times o}$. Set $R=XW-Y$ and $L=\tfrac12\|R\|_F^2$. Since $dR=X\,dW+dX\,W-dY$, the differential is

$$
dL=\operatorname{tr}(R^\top X\,dW)+\operatorname{tr}(WR^\top dX)-\operatorname{tr}(R^\top dY).
$$

Read off $\nabla_W L=X^\top R$ of shape $d\times o$, $\nabla_X L=RW^\top$ of shape $B\times d$ and $\nabla_Y L=-R$ of shape $B\times o$. Keep explicit columns even for one output. Subtracting a flat target of shape `(B,)` from predictions of shape `(B, 1)` would form a `(B, B)` array by broadcasting.

For a shared bias column $b\in\mathbb R^o$, use $R=XW+\mathbf1_B b^\top-Y$, where $\mathbf1_B$ is a column of $B$ ones. A change $db$ appears in all $B$ rows, so $\nabla_b L=R^\top\mathbf1_B$. Its $j$th entry is $\sum_i R_{ij}$. This gives one sum for each output, exactly the shape of the bias.

Now set $Z=XW_1+\mathbf1_B b_1^\top$, $H=\tanh Z$ element by element and $P=HW_2+\mathbf1_B b_2^\top$. Given $G=\nabla_P L$, pass through the second layer to get $\nabla_{W_2}L=H^\top G$, $\nabla_{b_2}L=G^\top\mathbf1_B$ and $\nabla_H L=GW_2^\top$. For the hyperbolic tangent, $\tanh z=(e^{2z}-1)/(e^{2z}+1)$, the quotient rule gives $(\tanh z)'=1-\tanh^2z$. Multiply the incoming contribution at each activation by this derivative. With $\odot$ denoting entrywise multiplication and $\mathbf1$ an array of ones the size of $H$,

$$
D=\nabla_Z L=(GW_2^\top)\odot(\mathbf1-H\odot H),\qquad \nabla_{W_1}L=X^\top D,\qquad \nabla_{b_1}L=D^\top\mathbf1_B.
$$

The lab has three records, two features, three hidden units and one output. Then $W_1$ is $2\times3$, $Z$ and $H$ are $3\times3$, while $W_2$, $P$ and $G$ are $3\times1$. Consequently $GW_2^\top$ is $3\times3$ and $X^\top D$ is $2\times3$. Check the shapes and then compare individual entries with finite differences. A transpose error in a square matrix would pass a shape check alone.

::: check
Why is a matrix gradient the same shape as its parameter? What is the general quadratic gradient? Why does a broadcast bias sum over rows? Does a mean over all output entries always divide by $B$ alone?
:::
::: answer
It supplies one coefficient for each parameter entry in the Frobenius differential. The quadratic gradient is $(A+A^\top)x$. Every repeated row contributes to the same bias, so contributions add. An all-entry mean divides by $B\cdot o$; a row mean of summed outputs is a different definition.
:::

## Automatic differentiation and gradients at shared nodes {#s6}

Automatic differentiation (AD) applies local derivative rules to the executed computation graph. It is distinct from finite differences, which perturb inputs and divide output differences, and from symbolic differentiation, which constructs algebraic expressions. Forward mode carries values and tangents; reverse mode first records forward values and then propagates adjoints in reverse dependency order. Both evaluate chain-rule derivatives of the selected mathematical primitive operations, with ordinary numerical rounding in those evaluations.

The literal floating-point input-output map includes discrete rounding behaviour; AD normally differentiates the intended real primitive formulas evaluated at stored values, rather than the staircase map of every rounding instruction. Thus “automatic” does not imply exact real arithmetic, eliminate conditioning, or establish differentiability across a branch. If a program selects a branch, the returned derivative describes that executed path under the primitive conventions. Thresholds and kinks need separate interpretation; a chosen ReLU backward value at zero remains a convention.

::: worked title="A repeated intermediate collects every reverse path"
Let $u=x\cdot x$ and $z=u\cdot u+u+x$. At $x=2$, we have $u=4$ and $z=22$. A bar denotes the adjoint of a node, the derivative of the selected scalar output with respect to that node. The reverse seed $\bar z=1$ gives $\bar u=2u+1=9$ because both inputs of the multiplication and the addition depend on $u$. Then $\bar x=2x\bar u+1=37$. Visiting a node once still requires adding the contributions from every edge. As a check, the expanded polynomial $x^4+x^2+x$ has derivative $4x^3+2x+1$, also 37 at 2.
:::

::: figure #fig-18-4
The repeated-square graph shows forward values and reverse adjoints. Shared intermediates accumulate contributions before their local rule runs.
:::

::: widget name=adjoints
Vary $x$ and the output seed for $z=(x\cdot x)^2+x\cdot x+x$. Inspect the forward graph and every reverse contribution. Try a zero seed, then a negative one.
:::

The lab engine stores parents and a local backward closure for each node. It first creates a topological list containing every reachable node once. Before a fresh backward pass it resets all adjoints, seeds the output, and traverses the reversed list. Each closure uses `+=` for every parent edge, including when both operands are the same object. This ensures all downstream contributions are present before a shared node propagates its accumulated adjoint. Repeated passes with no reset would instead accumulate old and new requests, which is useful only when deliberately specified.

A scalar seed scales the reverse result. At $x=2$, a seed of 2 returns 74 and a seed of 0 returns zero. The ordinary derivative remains 37. For a vector output, a fixed seed $q$ specifies which scalar combination $q^\top F(x)$ we differentiate. Specify this combination, the model state and the reduction over the batch before comparing gradients.

Gradient checks compare an analytic or AD result with central differences at selected smooth points and a range of meaningful step sizes. Use absolute and relative tolerances suitable for magnitude, and inspect shapes before comparing entries. An erroneous formula can agree at a symmetric or zero-residual point, so choose nontrivial values and perturb each parameter or independent directions. The network lab checks every entry of each parameter array, then explicitly exhibits a transpose fault, lost batch contribution and missing mean factor. Passing these checks supports that implementation on those examples; the differential derivation supplies the general formula.

Reverse mode needs stored or recomputed intermediate values and a sound graph schedule. Its practical memory and execution cost depend on the computation, not only the parameter count. Large systems can use checkpointing or Hessian–vector products, but those engineering choices still rely on the chain rule and on summing contributions. This foundation is sufficient to assess a manual backward pass and interpret what an automatic one is calculating before studying optimisation.

::: worked title="A derivative through a linear solve"
Let $A$ be an invertible square matrix and let $x$ be the solution of $Ax=b$. Suppose a later calculation returns the loss $L=\|x-c\|^2/2$, where $c$ is fixed. A change to one entry of $A$ can move every entry of $x$. How can we compute all those sensitivities without differentiating each step of elimination?

Differentiate the equation that defines the solution. Invertible matrices form an open set, and locally the entries of the inverse are smooth ratios of polynomials with nonzero denominator. The product rule therefore gives $A\,dx+(dA)x=db$. For the scalar loss, $dL=(x-c)^\top dx$. We could solve for $dx$ separately for each choice of $dA$ and $db$. Instead solve one more system, this time with a transposed matrix.

$$
A^\top u=x-c,\qquad dL=u^\top A\,dx=u^\top db-u^\top(dA)x.
$$

Read off the two gradients. The right-hand side has gradient $u$. The matrix has gradient $-ux^\top$ because the coefficient of $dA_{ij}$ is $-u_i x_j$. Each entry pairs a component of the backward calculation with a component of the forward solution. In particular, reversing the order of the two vectors would silently transpose the answer while preserving its shape.

For a check take $A=\begin{pmatrix}2&1\\0&1\end{pmatrix}$, $b=(4,2)^\top$ and $c=0$. Then $x=(1,2)^\top$ and $u=(1/2,3/2)^\top$. Our prediction for the derivative with respect to $A_{12}$ is $-1$. Replace that entry by $1+t$ and solve again by hand. The second equation still gives $x_2=2$. The first gives $x_1=1-t$. Differentiating $((1-t)^2+4)/2$ at zero confirms the prediction. The transposed answer would incorrectly give $-3/2$.

This derivation differentiates the exact solution map. If a numerical solver stops early, check its residual as well as the derivative. Near singularity, even a small residual may correspond to a substantial error in either solve.
:::

::: check
Does AD estimate derivatives by choosing $h$? Why must a shared-node adjoint use addition? What does output seed zero return, and does it change the function's derivative?
:::
::: answer
AD applies primitive chain rules rather than a finite perturbation quotient. Every path contributes to the same input coefficient, so adjoints add. Seed zero returns a zero pullback for the zero-weighted output; it does not change the ordinary derivative.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| Existing partials certify total differentiability. | Axis restrictions can hide discontinuity or nonlinear direction rates. |
| A gradient and Jacobian use arbitrary orientation. | State column gradients and output-by-input Jacobians. |
| Reverse mode multiplies $J$ by an output seed. | Its column pullback is $J^\top q$. |
| Mixed derivatives always commute. | Check the stated smoothness neighbourhood. |
| The gradient of every quadratic form is $2Ax$. | For $x^\top Ax$ the general formula is $(A+A^\top)x$. |
| Broadcast bias keeps one row's gradient. | Sum every replicated contribution. |
| Mean and sum losses have identical gradients. | Their reduction factors differ. |
| AD proves differentiability at every branch. | It follows executed primitives and stated kink conventions. |

## Three reproducible labs {#labs}

### Lab 1 · Vector derivatives and a counterexample involving partial derivatives {#lab1}

{{LAB:lab1}}

Derive $J$, $\nabla f$ and $H$ before running the script, then compare their shapes and numerical errors. Explain the JVP’s output dimension and the smoothness assumptions for each check. Compare values along the axes and the diagonal. Use the formula to prove discontinuity at the origin.

### Lab 2 · A minimal reverse-mode engine {#lab2}

{{LAB:lab2}}

Trace the topological ordering of the nodes and list the incoming contributions at each node. Explain why `x*x` contributes twice when both operands are the same object. Predict the result after a reset and a new seed of 2. Compare the smooth nonlinear example with its finite differences.

### Lab 3 · Checking every parameter gradient in a two-layer network {#lab3}

{{LAB:lab3}}

Annotate forward and backward shapes and write the exact mean loss. Check each parameter entry, inspect the rejected transpose, and explain why overwriting a shared bias or omitting the mean factor gives an incorrect derivative even when resulting arrays have plausible shapes.

## Fourteen exercises with full solutions {#exercises}

Exercises 1–12 are required. Optional Exercises 13–14 add 35 minutes beyond the twelve-hour core schedule.

::: exercise #e1 level=1 kind=calculation minutes=7
For $x^2+3y^2$ at $(1,1)$, calculate the gradient and rate along the unit vector $(0.6,0.8)^\top$. Give a unit direction of steepest increase.
:::
::: solution
The gradient is $(2,6)^\top$. Its dot product with the given direction is $2(0.6)+6(0.8)=6$. The gradient has norm $\sqrt{40}$, so the unit vector $(2,6)^\top/\sqrt{40}$ attains the maximum possible dot product by Cauchy–Schwarz.
:::

::: exercise #e2 level=1 kind=calculation minutes=7
For $F(x,y)=(xy,x^2,y^2)$ at $(1,2)$, give $J$ and the column form of the vector–Jacobian product for output seed $q=(1,2,-3)^\top$.
:::
::: solution
The rows of $J$ are $(2,1)$, $(2,0)$ and $(0,4)$. Thus $J^\top q=(2+4,1-12)^\top=(6,-11)^\top$. This is the gradient of the scalar combination $q^\top F$ and has two entries, one per input.
:::

::: exercise #e3 level=1 kind=calculation minutes=7
Take $A=\begin{pmatrix}1&2\\0&3\end{pmatrix}$ and $x=(1,-1)^\top$. Calculate the gradient of $x^\top Ax$ and compare it with $2Ax$.
:::
::: solution
Since $A+A^\top=\begin{pmatrix}2&2\\2&6\end{pmatrix}$, the gradient is $(0,-4)^\top$. But $2Ax=(-2,-6)^\top$. We need a term from each occurrence of $x$, and $A$ is asymmetric.
:::

::: exercise #e4 level=1 kind=calculation minutes=7
Let $X$ have rows $(1,0),(1,1),(1,2)$, with $y=(1,2,2)^\top$ and $w=(1,0)^\top$. Calculate the gradient and Hessian of the mean squared residual with respect to $w$.
:::
::: solution
With $r=(0,-1,-1)^\top$ and $B=3$, the gradient is $\tfrac23 X^\top r=(-4/3,-2)^\top$. The Hessian is $\tfrac23 X^\top X=\begin{pmatrix}2&2\\2&10/3\end{pmatrix}$. A sum loss multiplies both by three. Keep the predictions and targets in the same shape to avoid an unintended broadcast.
:::

::: exercise #e5 level=2 kind=proof minutes=15
Prove continuous coordinate partials in a neighbourhood imply total differentiability, using coordinate telescoping and a norm bound.
:::
::: solution
Change the coordinates successively from $a$ to $a+h$. In a sufficiently small ball inside the domain, each increment equals $h_i$ times the corresponding partial at an intermediate point by the mean value theorem. Each point lies within $\|h\|$ of $a$. Subtract $\sum_i\partial_i f(a)h_i$. Since there are finitely many continuous partials, their changes can all be made smaller than $\varepsilon$. Hence $|r(h)|\le\varepsilon\sum_i |h_i|\le\varepsilon\sqrt n\|h\|$. Since $\varepsilon$ is arbitrary, $r(h)/\|h\|\to0$.
:::

::: exercise #e6 level=2 kind=proof minutes=15
Derive the multivariable chain rule from total local models and account for $\Delta F=0$.
:::
::: solution
Write $\Delta F=J_F h+r_F(h)$ with $r_F(h)=o(\|h\|)$. The outer increment is $J_G\Delta F+r_G(\Delta F)$, so the linear term is $J_GJ_F h$. Boundedness of $J_G$ gives $J_G r_F(h)=o(\|h\|)$. For $\Delta F\ne0$, the ratio $\|r_G(\Delta F)\|/\|h\|$ factors into $\|r_G(\Delta F)\|/\|\Delta F\|$, which tends to zero, and $\|\Delta F\|/\|h\|$, which stays bounded. For $\Delta F=0$, the outer remainder is zero directly.
:::

::: exercise #e7 level=2 kind=proof minutes=15
For $L=\tfrac12\|XW-Y\|_F^2$, derive the gradients with respect to $W,X,Y$ from the differential. State all shapes.
:::
::: solution
Let the shapes of $X,W,Y$ be $B\times d,d\times o,B\times o$ respectively. Then $R=XW-Y$ is $B\times o$. Expand $dL=\operatorname{tr}(R^\top(X\,dW+dX\,W-dY))$. Cyclically moving $W$ to the front of the middle trace gives the three gradient matrices $X^\top R$, $RW^\top$ and $-R$ in the requested order. Their shapes are $d\times o,B\times d,B\times o$.
:::

::: exercise #e8 level=2 kind=application minutes=12
For $u=x\cdot x$ and $z=u\cdot u+u+x$ at $x=2$, trace the reverse seed $-1$ through $u$ and $x$. Compare the result with the ordinary derivative.
:::
::: solution
The forward values are $u=4$ and $z=22$. With $\bar z=-1$, the two multiplication edges and the addition give $\bar u=-(2u+1)=-9$. Then $\bar x=2x(-9)-1=-37$. The ordinary derivative is 37. The seed asks for the derivative of $-z$.
:::

::: exercise #e9 level=2 kind=application minutes=12
A residual matrix has rows $(1,-1),(2,0),(-1,3)$. For the mean over all six squared entries, give the output adjoint and shared-bias gradient. Compare with the sum loss and with the mean of three row sums.
:::
::: solution
The all-entry mean gives $G=2R/6=R/3$, so the bias gradient is $(2/3,2/3)^\top$. The sum loss gives $G=2R$ and bias gradient $(4,4)^\top$, six times as large. The mean of row sums gives $G=2R/3$ and bias gradient $(4/3,4/3)^\top$, twice the first result. All three gradients have the same shape.
:::

::: exercise #e10 level=2 kind=application minutes=12
Write the second-order model of $f(x,y)=x^2y+e^y$ about $(0.7,-0.4)$ at displacement $(0.01,-0.02)$. Explain which assumption controls the remainder.
:::
::: solution
The centre value is $-0.196+e^{-0.4}$. For $h=(0.01,-0.02)$ add the linear correction $-0.56h_1+(0.49+e^{-0.4})h_2$ and the quadratic correction $-0.4h_1^2+1.4h_1h_2+e^{-0.4}h_2^2/2$. The prediction is approximately $0.445327709$ and the actual value is approximately $0.445324820$. Continuity of the Hessian ensures a remainder $o(\|h\|^2)$. Here we can even bound it explicitly. The omitted polynomial term is $h_1^2h_2$ and the exponential remainder has magnitude at most $e^{-0.4}|h_2|^3/6$ since $h_2<0$. Together these give an absolute error bound below $2.9\times10^{-6}$.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=12
A proof computes two zero partials for $f(x,y)=xy/(x^2+y^2)$ at the origin, where $f(0,0)$ is defined as zero, and claims a zero total derivative. Find the gap.
:::
::: solution
On both axes the function is zero, but $f(t,t)=1/2$ for every nonzero $t$. Thus continuity and hence differentiability fail at the origin. The proposed linear approximation would have to work for all small displacements, including these diagonal ones.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=12
A backward pass uses $GW_2$, keeps only the last record for a shared bias and uses $2R$ for a mean over all squared residuals. Give three repairs.
:::
::: solution
Use $GW_2^\top$ so the product of shapes $B\times o$ and $o\times h$ has the required shape $B\times h$, with $h$ hidden units. Sum the adjoints over every row that used the shared bias. For a mean over all entries use $G=2R/(Bo)$ and propagate this scale through the graph.
:::

::: exercise #e13 level=3 kind=extension minutes=15
Explain a Hessian–vector product as a derivative of the gradient along a path, and derive it for $f(x)=x^\top Ax$ for any fixed square matrix $A$.
:::
::: solution
The chain rule gives $\left.\frac{d}{dt}\nabla f(x+tv)\right|_{t=0}=H(x)v$ whenever the gradient is differentiable at $x$. Here $\nabla f=(A+A^\top)x$, so $Hv=(A+A^\top)v$. The directional curvature is the scalar $v^\top Hv$. A Jacobian–vector product applied to a gradient computation can obtain $Hv$ without storing the full Hessian.
:::

::: exercise #e14 level=3 kind=extension minutes=20
Let $f(x,y)=xy(x^2-y^2)/(x^2+y^2)$ off the origin and $f(0,0)=0$. Derive the unequal mixed partials. Which hypothesis of the symmetry theorem is missing?
:::
::: solution
For $y\ne0$, $f(h,y)/h=y(h^2-y^2)/(h^2+y^2)\to-y$. On the axis $y=0$, $f_x(0,0)=0$ as well, so $f_x(0,y)=-y$ for all $y$. Similarly $f_y(x,0)=x$. Thus $\partial_y f_x(0,0)=-1$ and $\partial_x f_y(0,0)=1$. The mixed partials cannot both be continuous in a neighbourhood of the origin. Their existence at the origin alone does not imply differentiability of the gradient.
:::

## Ten-question self-check {#quiz}

```quiz
? What does the existence of all partial derivatives at a point establish on its own?
- [x] Coordinate-line rates, without necessarily a total derivative
- [ ] Full continuity in every direction
- [ ] A uniform linear remainder bound
> Axis restrictions can miss diagonal behaviour. Additional hypotheses or a direct proof of total differentiability are needed.

? For $F:\mathbb R^4\to\mathbb R^3$, what shape does the Jacobian have?
- [ ] $4\times 3$
- [x] $3\times 4$
- [ ] One scalar
> Rows index outputs and columns inputs, so the map acts on a four-component increment to produce three components.

? How does a column output seed $q$ propagate backwards through $J$?
- [ ] $Jq$ in every case
- [ ] $q$ without a derivative map
- [x] $J^\top q$
> The row form is $q^\top J$. Its transpose $J^\top q$ has one entry per input.

? Which condition suffices for mixed-partial symmetry here?
- [x] Continuous second partials in a neighbourhood
- [ ] Merely writing both derivative symbols
- [ ] Equality of one sampled finite difference
> Continuity of the mixed partials makes the two limiting values in the rectangle argument agree. Existence at a point alone does not suffice.

? For a general square matrix $A$, what is $\nabla_x(x^\top Ax)$?
- [ ] Always $2Ax$
- [x] $(A+A^\top)x$
- [ ] $\operatorname{tr}(A)$ alone
> Both occurrences of $x$ contribute. The expression $2Ax$ works for all inputs when $A$ is symmetric.

? For $R=P-Y$ of shape $B\times o$, what is the gradient with respect to $P$ of the mean of all squared residuals?
- [ ] $2R$ in every case
- [ ] $R$ regardless of batch size
- [x] $2R/(B\cdot o)$
> Averaging the row sums of squared errors would divide by $B$. Averaging all entries divides by $B\cdot o$.

? A bias is broadcast over all rows. How do we compute its adjoint?
- [x] Sum contributions over those rows
- [ ] Keep only the last row
- [ ] Add a new output dimension
> Every replicated use depends on the same parameter, so chain contributions accumulate.

? What must reverse mode do at a shared node?
- [ ] Overwrite each earlier contribution
- [x] Accumulate downstream contributions before applying its local rule
- [ ] Process its total repeatedly once per graph appearance
> A unique-node topological schedule and per-edge additions avoid lost or duplicated paths.

? Does automatic differentiation prove a classical derivative exists at a ReLU kink?
- [ ] Yes, because no step $h$ is chosen
- [ ] Yes, if a number is returned
- [x] No; an executed backward value can be a convention
> AD follows primitive and branch rules. Mathematical differentiability needs its own hypotheses.
```

<div class="free-response" data-free-response data-key="math-series:m18:q10">
<label for="q10-response">10. Derive the gradient of the mean squared error in linear regression with every shape, then trace z=(x*x)²+x*x+x at x=2 with reverse seed one. Explain shared accumulation and one limit of a numerical gradient check.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="State the column convention, residual reduction, transpose, path sums and evidence boundary."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I kept shapes and loss scaling explicit and included every shared path.</label>
</div>

::: answer
Let $X$ have shape $B\times d$, $w$ shape $d\times1$ and $y$ shape $B\times1$. Then $r=Xw-y$ is $B\times1$. For $L=r^\top r/B$, the differential $(2/B)r^\top X\,dw$ gives $\nabla_w L=(2/B)X^\top r$ of shape $d\times1$. For the scalar graph at $x=2$, $u=x^2=4$ and $z=u^2+u+x=22$. Seed 1 gives $\bar u=2u+1=9$ and $\bar x=2x\bar u+1=37$. Every operand and direct path contributes. A finite check at smooth inputs can reveal implementation faults, but it cannot establish differentiability at a kink or prove a global identity.
:::

## Guided reading {#reading}

Use gradient, Jacobian, Hessian and chain-rule selections in the authors' [Mathematics for Machine Learning companion](https://mml-book.com/) and the primary [MIT OpenCourseWare multivariable calculus course](https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/). The differential derivations and small reverse engine above provide the lesson's own concrete shape and accumulation conventions.

| When | Selection and question |
|---|---|
| Session 1 · 20 minutes | Total derivatives and gradients: what does one uniform remainder require beyond partials? |
| Session 4 · 20 minutes | Matrix calculus and chain rules: which transpose and reduction carry an output adjoint back to each parameter? |

## Review and next steps {#summary}

Give a counterexample showing that partial derivatives alone are insufficient and prove that $C^1$ regularity implies differentiability. State the conventions for column gradients and Jacobians. Derive a reverse pass using the chain rule, write a second-order model and recover quadratic and least-squares gradients through differentials.

**Exit task:** For $X$ of shape $B\times d$ and $W$ of shape $d\times o$, derive the gradients of $\tfrac12\|XW+\mathbf1_B b^\top-Y\|_F^2$ with respect to $W,X,b$. Extend the argument through a hidden layer with a hyperbolic tangent activation. Specify what changes for a mean over all squared entries. Explain why a reverse traversal that visits every node once must still count both edges of `x*x`.

**Ready to move on:** you can derive and verify local vector and matrix sensitivities and interpret an automatic backward pass. Optimisation next studies what those derivatives do and do not imply about minimisers and update convergence. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $\partial_i f$ / $D_v f$ | Coordinate / path-direction rate | 偏导、方向导数 |
| $df=\nabla f^\top dx$ | Scalar total differential, column-gradient convention | 全微分、列梯度 |
| $J$ of shape $m\times n$ | Output-by-input local linear map | 雅可比矩阵 |
| $Jv$ / $J^\top q$ | Input tangent / output-adjoint propagation | JVP、VJP |
| $H$ / $h^\top Hh$ | Derivative of gradient / directional curvature | Hessian、曲率 |
| Frobenius differential | One coefficient per matrix parameter entry | 弗罗贝尼乌斯微分 |
| Reverse adjoint / seed | Output sensitivity at a node / selected output weighting | 反向伴随量、种子 |
| Accumulation / broadcast | Sum dependency contributions / replicated forward use | 累积、广播 |
| AD / finite difference | Primitive chain propagation / perturbed numerical estimator | 自动微分、有限差分 |
