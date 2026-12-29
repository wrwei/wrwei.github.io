---
title: Linear systems
part: 2
minutes: 75
needs: Module 2, matrix multiplication and Gaussian elimination
lead: A harmless two-equation system loses an entire component of its solution. Change the row order and diagnose the result with a residual.
goals:
  - Choose pivots and explain how they control elimination multipliers
  - Distinguish the conditioning of a matrix from stability of a solve
  - Use a scaled residual and a condition number to assess a solution
---

## A small first pivot {#pivoting}

Solve $\varepsilon x+y=1$, $x+y=2$ with $0<\varepsilon\ll1$. Subtract the first equation from the second in exact arithmetic. The result is $x=1/(1-\varepsilon)$ and $y=2-x$. Both are close to 1.

Ordinary elimination in the given order instead uses the **pivot** $\varepsilon$ and subtracts $1/\varepsilon$ times the first row from the second. The reduced equation and back substitution are

$$
(1-1/\varepsilon)y=2-1/\varepsilon,\qquad
x=(1-y)/\varepsilon .
$$

If both large negative coefficients round to the same number, the first calculation returns $y=1$. The second then returns zero for $x$. A small error in $y$ was divided by a much smaller number.

**Partial pivoting** chooses the entry of largest magnitude in the active column among rows still under consideration. If that magnitude is zero, no nonzero pivot is available in this column. Otherwise, swap the selected row into the pivot position, including the right-hand side. Every multiplier below the pivot then has magnitude at most 1 in exact arithmetic. This avoids our large multiplier. In general matrix entries can still grow during elimination, so pivoting alone does not give a universal small-error bound.

::: compute Change only the pivot choice
The last column is the larger absolute residual across the two original equations. This two-row routine assumes both pivots used are nonzero.
```python
def solve(eps, pivot):
    a, b, c, d, u, v = eps, 1., 1., 1., 1., 2.
    if pivot and abs(c) > abs(a):
        a, b, c, d, u, v = c, d, a, b, v, u
    m = c/a
    y = (v-m*u)/(d-m*b)
    x = (u-b*y)/a
    return x, y

for eps in (1e-4, 1e-12, 1e-20):
    for pivot in (False, True):
        x, y = solve(eps, pivot)
        r = max(abs(eps*x+y-1), abs(x+y-2))
        print(eps, pivot, f"{x:.12g} {y:.12g} {r:.2g}")
```
```output
0.0001 False 1.00010001 0.999899989999 2.8e-13
0.0001 True 1.00010001 0.999899989999 0
1e-12 False 0.99997787828 0.999999999999 2.2e-05
1e-12 True 1 0.999999999999 0
1e-20 False 0 1 1
1e-20 True 1 1 0
```
For the last row, substituting $x=y=1$ into the first equation gives $1+\varepsilon$ in real arithmetic. The reported zero residual is itself rounded.
:::

## Reuse the work {#factorisation}

With row permutations collected in $P$, elimination gives $PA=LU$. The unit lower triangular matrix $L$ records multipliers in the appropriate row order. The upper triangular $U$ is the reduced matrix. To solve $Ax=b$, first solve $Lz=Pb$ by forward substitution and then $Ux=z$ by back substitution. Reuse the factors for another right-hand side.

::: example The swapped system
After swapping the rows in the first example, the multiplier is $\varepsilon$. The decomposition is

$$
\begin{pmatrix}1&1\\\varepsilon&1\end{pmatrix}
=\begin{pmatrix}1&0\\\varepsilon&1\end{pmatrix}
\begin{pmatrix}1&1\\0&1-\varepsilon\end{pmatrix}.
$$

The permuted right-hand side is $(2,1)^\mathsf T$. Thus $z=(2,1-2\varepsilon)^\mathsf T$, giving $y=(1-2\varepsilon)/(1-\varepsilon)$ and $x=2-y$.
```check
L_=Matrix([[1,0],[a,1]])
U_=Matrix([[1,1],[0,1-a]])
same(L_*U_,Matrix([[1,1],[a,1]]))
same(U_.inv()*L_.inv()*Matrix([2,1]),Matrix([1/(1-a),(1-2*a)/(1-a)]))
```
:::

## What does the residual guarantee? {#residual}

For a nonsingular square $A$ and $b\ne0$, let $x$ be the exact solution and $\hat x$ the computed one. The residual $r=b-A\hat x$ is exactly the right-hand side correction with reversed sign, since $A\hat x=b-r$. Choose any vector norm and its induced matrix norm $\|A\|=\sup_{v\ne0}\|Av\|/\|v\|$. For instance $\|v\|_\infty$ is the largest absolute component and $\|A\|_\infty$ is the largest absolute row sum.

Since $x-\hat x=A^{-1}r$, the error is bounded by $\|A^{-1}\|\|r\|$. Also $\|b\|\le\|A\|\|x\|$. Combining gives

$$
\frac{\|x-\hat x\|}{\|x\|}
\le\kappa(A)\frac{\|r\|}{\|b\|},
\qquad \kappa(A)=\|A\|\|A^{-1}\|.
$$

::: example A small residual hides a large error
Let $A=\operatorname{diag}(1,\varepsilon)$ with $\varepsilon=10^{-8}$ and $b=(1,\varepsilon)^\mathsf T$. The exact solution is $(1,1)^\mathsf T$. Take $\hat x=(1,2)^\mathsf T$. In the infinity norm the relative residual is $10^{-8}$ while the relative solution error is 1. The condition number is $10^8$, so this example attains the bound.
```check
eps_=Rational(1,10**8)
A_=diag(1,eps_)
b_=Matrix([1,eps_])
same(b_-A_*Matrix([1,2]),Matrix([0,-eps_]))
same(A_.norm(oo)*A_.inv().norm(oo),10**8)
```
:::

### Change one row at a time {#direction}

Now work in the Euclidean norm, with the same diagonal system. Let $\varepsilon$ denote the **stored** positive coefficient, and use it in both the matrix and the unperturbed right-hand side. Let $\delta$ be the actual change in one stored entry after adding a requested perturbation. For the exact solutions of those stored systems,

$$
\frac{\|\Delta b\|_2}{\|b\|_2}=\frac{|\delta|}{\sqrt{1+\varepsilon^2}},\qquad
\frac{\|\Delta x\|_2}{\|x\|_2}=
\begin{cases}
|\delta|/\sqrt2 & \Delta b=(\delta,0)^\mathsf T,\\[2pt]
|\delta|/(\varepsilon\sqrt2)& \Delta b=(0,\delta)^\mathsf T.
\end{cases}
$$

These expressions follow by dividing each perturbed entry by its own diagonal coefficient. Both directions share the bound obtained from $\kappa_2(A)=1/\varepsilon$. When $\varepsilon\ll1$, only the second direction sees a large amplification.

::: widget name=error-direction
Use $k=8,j=-8$ and binary64. Perturb the second row to get the previous candidate, now with relative solution error $1/\sqrt2$. Change only the row. Then change precision, returning to row two and reducing $j$ until the stored data stop changing.
:::

A displayed zero means that the change disappeared in storage. The experiment first rounds the coefficient and requested addition to the selected precision and rounds their sum again. It then evaluates the formulas above in binary64, without rounding the solution back to the selected precision. This isolates input storage from additional errors in a numerical solve.

::: tip
In practice use a library factorisation and solve directly. The inverse in the bound explains sensitivity. Explicitly forming the inverse is unnecessary for the solve. If residuals are close to the rounding scale, recompute them with higher precision where possible.
:::

## Exercises {#exercises}

:::: exercise Select a pivot {#ex-4-1} ★
The active column entries are $-2,1,5$. Which is selected by partial pivoting, and what are the other two multipliers?
::: solution
Select 5, the largest magnitude. Divide the entries $-2,1$ by 5 to get $-2/5,1/5$.
```check
same(max([-2,1,5],key=abs),5)
same(Matrix([-2,1])/5,Matrix([-Rational(2,5),Rational(1,5)]))
```
:::
::::

:::: exercise A residual tolerance {#ex-4-2} ★★
If $\kappa(A)\le10^4$, how small must the relative residual be to guarantee a relative solution error no larger than $10^{-6}$ using the bound?
::: solution
The sufficient condition is $10^4\|r\|/\|b\|\le10^{-6}$. Thus a relative residual at most $10^{-10}$ suffices. This bound need not be sharp for a particular residual direction.
```check
same(10**4*Rational(1,10**10),Rational(1,10**6))
```
:::
::::

:::: exercise Check the original system's conditioning {#ex-4-3} ★★★
For the first example with $0<\varepsilon<1$, compute the infinity-norm condition number. Does it grow without bound as $\varepsilon\to0$?
::: solution
The largest absolute row sum is 2. The inverse equals $\begin{pmatrix}1&-1\\-1&\varepsilon\end{pmatrix}/(\varepsilon-1)$ with norm $2/(1-\varepsilon)$. Hence the condition number is $4/(1-\varepsilon)$, tending to 4. The failure arose from the elimination order.
```check
same(Matrix([[a,1],[1,1]]).inv(),Matrix([[1,-1],[-1,a]])/(a-1))
same(limit(4/(1-a),a,0),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What should accompany a row swap?
- [ ] A change of unknown units
- [ ] A column swap as well
- [x] The same swap in the right-hand side
> Each equation must retain its own right-hand side.

? Which factor do we solve with first in $PA=LU$?
- [x] $L$, with right-hand side $Pb$
- [ ] $U$, with right-hand side $b$
- [ ] $U$, with right-hand side $Pb$
> Introduce $z=Ux$ and solve $Lz=Pb$.

? When can a tiny relative residual coexist with a large forward error?
- [ ] Only when the residual is exactly zero
- [x] When the matrix is ill conditioned
- [ ] Only for a diagonal matrix
> An inverse can amplify particular residual directions strongly.
```
