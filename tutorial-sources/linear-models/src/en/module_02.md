---
title: Least squares and the Gauss–Markov theorem
part: 1
minutes: 95
needs: Module 1, covariance matrices and orthogonal projections
lead: Dwell time and temperature can change together. Find out how much information about dwell time remains after accounting for temperature, and prove which unbiased linear estimator has the smallest variance.
goals:
  - Compute the expectation and covariance of the least-squares estimator
  - Prove the Gauss–Markov theorem and identify which hypotheses it uses
  - Recover a partial slope by removing the influence of other columns
---

## Four trials, two changing controls {#fit}

A press operator tests the adhesive at two temperatures. Record $z=(\text{temperature}-60)/5$ with temperature in degrees Celsius and $x=\text{dwell time}-5$ with time in seconds. The force response $Y$ is still measured in newtons. The four trial results below will make it possible to audit each matrix calculation by hand.

| Run | $z$ | $x$ | Force |
|---|---:|---:|---:|
| 1 | $-1$ | $-2$ | 6 |
| 2 | $-1$ | $0$ | 8 |
| 3 | $1$ | $0$ | 14 |
| 4 | $1$ | $2$ | 20 |

Take $E[Y_i\mid X]=\beta_0+\beta_z z_i+\beta_x x_i$. In the model, $\beta_x$ is the change in mean force per additional second **at fixed temperature**. The high-temperature trials use longer dwell times on average. A comparison that ignores temperature answers a different question.

First consider any fixed $n\times p$ design $X$ with linearly independent columns. Orthogonality of the residual to every column gives $X^\mathsf T(Y-X\hat\beta)=0$. For $v\ne0$ we have $v^\mathsf T X^\mathsf T Xv=\|Xv\|^2>0$, so the Gram matrix is invertible. Write

$$
A=(X^\mathsf T X)^{-1}X^\mathsf T,\quad\hat\beta=AY,\quad H=XA.
$$

The equality $AX=I_p$ gives $\hat\beta=\beta+A\varepsilon$. These are useful algebraic identities. For a numerical implementation use a [QR solve](../linear-algebra/module_08_EN.html#solve) or singular value decomposition, especially when columns nearly coincide.

## Where does precision come from? {#variance}

Assume $E[\varepsilon\mid X]=0$ and $\operatorname{Cov}(\varepsilon\mid X)=\sigma^2 I_n$ with $\sigma^2>0$. The second statement specifies a common variance and zero pairwise covariances. We need no distributional shape. With conditioning on $X$ implicit,

$$
E[\hat\beta]=\beta,\qquad\operatorname{Cov}(\hat\beta)=\sigma^2 AA^\mathsf T=\sigma^2(X^\mathsf T X)^{-1}.
$$

For a fixed coefficient vector $c$, estimate $c^\mathsf T\beta$ by $c^\mathsf T\hat\beta$. Its variance is $\sigma^2 c^\mathsf T(X^\mathsf T X)^{-1}c$. This includes the covariances between fitted coefficients. Adding the separate variances of two terms without checking their covariance can give a misleading result.

::: example A covariance you can see in the data
Use the columns $\mathbf1,z,x$ above. Both predictors have mean zero and their inner product is 4. The inverse Gram matrix and fitted coefficients are

$$
X^\mathsf T X=\begin{pmatrix}4&0&0\\0&4&4\\0&4&8\end{pmatrix},\quad (X^\mathsf T X)^{-1}=\frac14\begin{pmatrix}1&0&0\\0&2&-1\\0&-1&1\end{pmatrix},\quad \hat\beta=\begin{pmatrix}12\\3\\2\end{pmatrix}.
$$

For a simultaneous one-unit increase of each coded control, the estimated change is $3+2=5$. Its variance is $\sigma^2(2+1-2)/4=\sigma^2/4$. Omitting the negative covariance would triple the variance estimate. The design contains more information about moving both controls together than about increasing one while decreasing the other.
```check
X_=Matrix([[1,-1,-2],[1,-1,0],[1,1,0],[1,1,2]])
y_=Matrix([6,8,14,20])
V_=(X_.T*X_).inv()
same(4*V_,Matrix([[1,0,0],[0,2,-1],[0,-1,1]]))
same(V_*X_.T*y_,Matrix([12,3,2]))
c_=Matrix([0,1,1])
same(c_.dot(V_*c_),Rational(1,4))
```
:::

## Why these observation weights? {#best}

::: theorem Gauss–Markov theorem
Under the fixed full-rank design and moment assumptions above, $c^\mathsf T\hat\beta$ has the smallest variance among linear estimators $w^\mathsf T Y$ unbiased for $c^\mathsf T\beta$ at every $\beta$. The minimising weights are unique.
:::

**Proof.** By [estimability](module_01_EN.html#estimable), unbiasedness requires $X^\mathsf T w=c$. The least-squares weights $w_*=X(X^\mathsf T X)^{-1}c$ meet this requirement and lie in the column space of $X$. For any other feasible weights write $w=w_*+d$. Then $X^\mathsf T d=0$, so $w_*$ and $d$ are orthogonal. Thus

$$
\operatorname{Var}(w^\mathsf TY)=\sigma^2\|w\|^2=\sigma^2\|w_*\|^2+\sigma^2\|d\|^2.
$$

The last term is positive whenever $d\ne0$. This proves the claim for every linear target. Applied to all $c$, it says the difference between the covariance matrices of any competing linear unbiased vector estimator and least squares is positive semidefinite.

The theorem compares a specific class. A biased estimate may do better for [squared-error risk](../statistical-inference/module_04_EN.html#loss) on part of the parameter space. With unequal variances, the quantity to minimise is a weighted quadratic form. [Module 5](module_05_EN.html#weights) shows how to use known precision differences.

## Remove the other predictors first {#partial}

To isolate one slope, partition the design as $[Z\ x]$ where $Z$ contains all other columns. Put $M_Z=I-H_Z$ with $H_Z$ the projection onto the column space of $Z$. For any proposed slope $b$, the best remaining fit projects $Y-bx$ onto that space. The remaining sum of squares is therefore

$$
\|M_Z(Y-bx)\|^2=\|\tilde Y-b\tilde x\|^2,\qquad\tilde x=M_Zx,\quad\tilde Y=M_ZY.
$$

Minimise this scalar quadratic. When $\tilde x\ne0$, the **Frisch–Waugh–Lovell identity** and the slope variance follow.

$$
\hat\beta_x=\frac{\tilde x^\mathsf T\tilde Y}{\|\tilde x\|^2}=\frac{\tilde x^\mathsf T Y}{\|\tilde x\|^2},\qquad \operatorname{Var}(\hat\beta_x)=\frac{\sigma^2}{\|\tilde x\|^2}.
$$

The second equality uses $M_Z^\mathsf T M_Z=M_Z$. The variance follows by reading off the weights. Here removing the intercept and temperature gives $\tilde x=(-1,1,-1,1)^\mathsf T$ and $\tilde Y=(-1,1,-3,3)^\mathsf T$ for the observed responses. Their dot product is 8. Dividing by 4 gives 2 N per second. Regressing on dwell time with just an intercept instead gives $28/8=3.5$.

::: widget name=partial-slope
Replace $x$ by $z+\delta(-1,1,-1,1)^\mathsf T$ while keeping the four responses fixed. Try $\delta=1,0.5,0$. How much within-temperature variation remains?
:::

::: compute What does near collinearity cost?
At each positive spread the adjusted slope uses only the remaining variation. Print the unadjusted slope, adjusted slope and adjusted standard deviation in units of $\sigma$.
```python
from math import sqrt

z = [-1, -1, 1, 1]
w = [-1, 1, -1, 1]
y = [6, 8, 14, 20]

def dot(a, b):
    return sum(u*v for u, v in zip(a, b))

for delta in (2, 1, 0.5, 0.25):
    x = [u+delta*v for u, v in zip(z, w)]
    proj = dot(x, z)/dot(z, z)
    residual = [v-proj*u for u, v in zip(z, x)]
    unadjusted = dot(x, y)/dot(x, x)
    adjusted = dot(residual, y)/dot(residual, residual)
    sd = 1/sqrt(dot(residual, residual))
    print(delta, unadjusted, adjusted, sd)
```
```output
2 1.8 1.0 0.25
1 3.5 2.0 0.5
0.5 4.8 4.0 1.0
0.25 5.176470588235294 8.0 2.0
```
The inputs are already centred, so the intercept contributes zero to their projections. Here $\|\tilde x\|^2=4\delta^2$. Halving $\delta$ doubles the standard deviation. In the artificial comparison the same responses also imply a steeper adjusted slope. Precision loss would occur even if responses were regenerated at each design with the same true slope and noise scale. At zero spread there is no separate slope to estimate.
:::

## Exercises {#exercises}

:::: exercise Estimate the opposite movement {#ex-2-1} ★
Estimate the change for $z$ up one and $x$ down one, and calculate its variance.
::: solution
Using $c=(0,1,-1)^\mathsf T$ gives $3-2=1$. The variance is $\sigma^2(2+1+2)/4=5\sigma^2/4$, five times that for the simultaneous increase.
```check
c_=Matrix([0,1,-1])
same(c_.dot(V_*c_),Rational(5,4))
```
:::
::::

:::: exercise What happens to the unadjusted slope? {#ex-2-2} ★★
Under the two-predictor model with the original design, what is the expectation of the slope when temperature is left out?
::: solution
Both predictors are centred. Multiply the mean by $x^\mathsf T$ and divide by $x^\mathsf T x$. The result is $\beta_x+\beta_z(x^\mathsf T z)/(x^\mathsf T x)=\beta_x+\beta_z/2$. Omitting temperature changes the target unless its coefficient vanishes here.
```check
same(X_[:,2].dot(X_[:,1])/X_[:,2].dot(X_[:,2]),Rational(1,2))
```
:::
::::

:::: exercise A competitor to least squares {#ex-2-3} ★★★
Add $d=(1,-1,-1,1)^\mathsf T/4$ to the weights estimating the adjusted dwell slope. Check unbiasedness and the variance cost.
::: solution
We have $X^\mathsf T d=0$, so unbiasedness is preserved. Orthogonality adds $\sigma^2\|d\|^2=\sigma^2/4$ to the original variance $\sigma^2/4$. The competitor doubles it.
```check
d_=Matrix([1,-1,-1,1])/4
same(X_.T*d_,zeros(3,1))
same(d_.dot(d_),Rational(1,4))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which assumption does Gauss–Markov use in its Euclidean weights proof?
- [ ] Gaussian errors
- [ ] A random design independent of all responses
- [x] Conditional error covariance proportional to the identity
> This converts variance into squared weight length up to a common factor.

? Which quantity controls precision of a partial slope at fixed noise variance?
- [x] Variation of its predictor after projecting out the other columns
- [ ] Total sample mean
- [ ] Size of the fitted intercept
> Residual predictor variation determines the squared norm of the weights.

? If $x$ lies entirely in the span of $Z$, what happens?
- [ ] The partial slope is estimated with zero variance.
- [x] There is no separately estimable partial slope.
- [ ] The coefficient must equal zero.
> The residualised predictor vanishes.
```
