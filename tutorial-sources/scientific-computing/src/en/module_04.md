---
title: Conjugate gradients and preconditioning
part: 2
minutes: 115
needs: Module 3, eigenvalues and quadratic forms
lead: Solve a large symmetric positive definite system using only products, dot products and vector updates. Understand why changing the coordinates can change the iteration count.
goals:
  - Derive the conjugate gradient iteration from quadratic minimisation
  - Prove residual orthogonality and finite termination in exact arithmetic
  - Construct a positive definite preconditioner and monitor the independently recomputed residual
---

## Turn a system into a minimisation {#quadratic}

For a real symmetric positive definite matrix $A$ and a given vector $b$, let $x_*=A^{-1}b$. We can solve $Ax=b$ by minimising
$$
\Phi(x)=\tfrac12x^\mathsf T Ax-b^\mathsf T x,\qquad
\Phi(x)-\Phi(x_*)=\tfrac12\norm{x-x_*}_A^2,
$$
where $\norm y_A^2=y^\mathsf T Ay$. Expand the square and use $Ax_*=b$ to check the second identity. The residual $r=b-Ax$ is the negative gradient. For any nonzero direction $p$,
$$
\Phi(x+\alpha p)=\Phi(x)-\alpha p^\mathsf T r
+\tfrac12\alpha^2p^\mathsf T Ap .
$$
The minimising step is $\alpha=p^\mathsf T r/(p^\mathsf T Ap)$. The new residual $r-\alpha Ap$ is orthogonal to $p$. Later steps along $q$ keep that orthogonality if $p^\mathsf T Aq=0$. Such directions are called **conjugate** with respect to $A$.

## A short recurrence with a long memory {#cg}

Start at $x_0$ with $r_0=b-Ax_0$ and $p_0=r_0$. Stop whenever the residual vanishes. The conjugate gradient method, or CG, uses
$$
\begin{aligned}
\alpha_k&=\frac{r_k^\mathsf T r_k}{p_k^\mathsf T Ap_k},&
x_{k+1}&=x_k+\alpha_kp_k,\\
r_{k+1}&=r_k-\alpha_kAp_k,&
\beta_k&=\frac{r_{k+1}^\mathsf T r_{k+1}}{r_k^\mathsf T r_k},\\
p_{k+1}&=r_{k+1}+\beta_kp_k .
\end{aligned}
$$
Why is a correction by just the latest direction sufficient? The proof also explains the numerator in $\alpha_k$.

::: proof Orthogonality and termination
Assume $p_0,\ldots,p_k$ are pairwise conjugate and each $r_j$ so far is orthogonal to all earlier directions. This holds at $k=0$. By the direction recurrence the residuals up to each index span the same space as the directions up to that index. Thus $p_k^\mathsf T r_k=r_k^\mathsf T r_k$, which is positive while the iteration continues.

The line minimisation makes $r_{k+1}$ orthogonal to $p_k$, and conjugacy preserves orthogonality to all earlier directions. Hence it is also orthogonal to $r_0,\ldots,r_k$. Now $Ap_j=(r_j-r_{j+1})/\alpha_j$. For $j<k$ this gives $r_{k+1}^\mathsf T Ap_j=0$, so adding $\beta_k p_k$ preserves conjugacy to $p_j$. For $j=k$,
$$
r_{k+1}^\mathsf T Ap_k=-\frac{\norm{r_{k+1}}^2}{\alpha_k},\qquad
p_k^\mathsf T Ap_k=\frac{\norm{r_k}^2}{\alpha_k}.
$$
The stated $\beta_k$ cancels the sum, completing induction. Nonzero mutually conjugate directions are independent because taking their $A$-inner product with a member isolates its coefficient. In $n$ dimensions at most $n$ such directions exist. After $n$ steps a residual orthogonal to all of them must vanish in exact arithmetic.
:::

At step $k$ the iterate minimises $\Phi$ over $x_0+\operatorname{span}(p_0,\ldots,p_{k-1})$. The gradient is orthogonal to this space of directions and the quadratic is strictly convex. The energy error therefore decreases even though the Euclidean residual norm can temporarily grow.

## Change coordinates without forming an inverse {#pcg}

Choose a symmetric positive definite preconditioner $M=LL^\mathsf T$ for which solving $Mz=r$ is inexpensive. Write $x=L^{-\mathsf T}y$ and pre-multiply by $L^{-1}$. The transformed matrix $B=L^{-1}AL^{-\mathsf T}$ remains symmetric positive definite. Its quadratic form at $y$ equals that of $A$ at $x$.

The transformed residual is $L^{-1}r$ and its squared norm is $r^\mathsf T M^{-1}r=r^\mathsf T z$. Mapping CG back to the original variables gives **preconditioned CG**. Set $z_k=M^{-1}r_k$, $p_0=z_0$ and $\rho_k=r_k^\mathsf T z_k$. The formulas for $x,r$ are unchanged. Use
$$
\alpha_k=\frac{\rho_k}{p_k^\mathsf T Ap_k},\qquad
\beta_k=\frac{\rho_{k+1}}{\rho_k},\qquad
p_{k+1}=z_{k+1}+\beta_kp_k .
$$
A useful $M$ makes the eigenvalues of $B$ less spread out at modest setup and application cost. For example if $cM\preceq A\preceq CM$ as quadratic forms with $0<c\le C$, substituting $x=L^{-\mathsf T}y$ gives $c\norm y^2\le y^\mathsf T By\le C\norm y^2$. All eigenvalues then lie in $[c,C]$.

## Test diagonal scaling {#experiment}

::: compute A system with unequal variable scales
Let $T$ be the unscaled tridiagonal matrix of Module 3, $S$ a positive diagonal matrix and $A=STS$. The diagonal preconditioner $M=2S^2$ with $L=\sqrt2 S$ gives $B=T/2$ exactly. Use a known exact solution, and confirm convergence with a fresh product $b-Ax$ before accepting a recursive residual.
```python
from math import fsum

def dot(x, y):
    return fsum(a*b for a,b in zip(x,y))

def add(x, s, y):
    return [a+s*b for a,b in zip(x,y)]

def pcg(A, b, solve_M, tol=1e-11):
    x = [0.0]*len(b)
    r = b[:]
    limit = tol*tol*dot(b,b)
    if dot(r,r) == 0:
        return x, 0
    z = solve_M(r)
    p = z[:]
    rho = dot(r,z)
    for k in range(1, 1001):
        w = A(p)
        assert dot(p,w) > 0 and rho > 0
        alpha = rho/dot(p,w)
        x = add(x, alpha, p)
        r = add(r, -alpha, w)
        if dot(r,r) <= limit:
            actual = add(b, -1, A(x))
            if dot(actual,actual) <= limit:
                return x, k
            r = actual
            z = solve_M(r)
            p, rho = z[:], dot(r,z)
            continue
        z = solve_M(r)
        new = dot(r,z)
        p = add(z, new/rho, p)
        rho = new
    raise RuntimeError("iteration limit")

def test(s):
    def A(x):
        v = [0]+[a*t for a,t in zip(x,s)]+[0]
        return [t*(2*v[i]-v[i-1]-v[i+1]) for i,t in enumerate(s,1)]
    def diagonal(r):
        return [a/(2*t*t) for a,t in zip(r,s)]
    b = A([1.0]*len(s))
    for solve_M in (lambda r: r, diagonal):
        x, steps = pcg(A,b,solve_M)
        print(steps, max(abs(t-1) for t in x) < 1e-6)

test([1]*16)
test([2**(i//2) for i in range(16)])
```
```output
8 True
8 True
31 True
16 True
```
The first pair uses $S=I$, so the preconditioner only multiplies every residual by a constant. The second pair tests increasing scales. Rounding can spoil exact conjugacy and push the step count beyond the dimension. Counts can vary with floating-point evaluation. Compare verified residuals and total costs as well.
:::

## Exercises {#exercises}

:::: exercise First step {#ex-4-1} ★
Take $A=\operatorname{diag}(1,4)$, $b=(1,1)^\mathsf T$ and $x_0=0$. Find $\alpha_0,x_1,r_1$ and verify orthogonality to $p_0$.
::: solution
We have $p_0=r_0=b$, so $\alpha_0=2/5$, $x_1=(2/5,2/5)^\mathsf T$ and $r_1=(3/5,-3/5)^\mathsf T$. Its entries sum to zero.
```check
A = diag(1,4)
rhs = Matrix([1,1])
alpha = rhs.dot(rhs)/rhs.dot(A*rhs)
same(alpha,Rational(2,5))
res = rhs-alpha*A*rhs
same(res,Matrix([3,-3])/5)
same(res.dot(rhs),0)
```
:::
::::

:::: exercise A perfect preconditioner {#ex-4-2} ★★
Show that $M=A$ gives the solution in one step whenever $r_0\ne0$. Why is this seldom useful as an algorithm?
::: solution nocheck
Then $p_0=A^{-1}r_0=x_*-x_0$. Since $Ap_0=r_0$, the step length is one. Computing $p_0$ already solves a system with $A$, so the cost of the preconditioner contains the original difficulty.
:::
::::

:::: exercise A growing residual {#ex-4-3} ★★★
Take $A=\operatorname{diag}(1,100)$, $b=(10,1)^\mathsf T$ and $x_0=0$. Show that one CG step increases the Euclidean residual norm even as the objective decreases.
::: solution
The step is $101/200$. The new residual is $(4.95,-49.5)^\mathsf T$, whose squared norm exceeds $101$. Along the chosen line $\Phi$ drops by $(p_0^\mathsf T r_0)^2/(2p_0^\mathsf T Ap_0)=101^2/400$.
```check
A = diag(1,100)
rhs = Matrix([10,1])
alpha = rhs.dot(rhs)/rhs.dot(A*rhs)
res = rhs-alpha*A*rhs
same(alpha,Rational(101,200))
same(res,Matrix([99,-990])/20)
holds(res.dot(res)>101)
same(alpha*rhs.dot(rhs)-alpha**2*rhs.dot(A*rhs)/2,Rational(101**2,400))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What makes the denominator $p^\mathsf T Ap$ positive for every nonzero direction?
- [ ] Sparsity
- [ ] Symmetry alone
- [x] Positive definiteness
> The quadratic is strictly convex in every direction.

? What does conjugacy preserve after a later line minimisation?
- [x] Residual orthogonality to earlier directions
- [ ] A constant step length
- [ ] A diagonal operator
> The new correction contributes zero in each earlier direction's residual projection.

? What is an appropriate final accuracy check in floating-point CG?
- [ ] Stop after the dimension in all cases.
- [x] Recalculate $b-Ax$ and compare with a suitable tolerance.
- [ ] Check only that the last update changed an entry.
> Rounding errors can separate the recursive residual from the actual residual.
```
