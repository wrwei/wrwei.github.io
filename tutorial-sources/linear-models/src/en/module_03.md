---
title: Gaussian inference and prediction
part: 2
minutes: 95
needs: Modules 1–2, normal densities, covariance and confidence intervals
lead: A technician wants a range for the mean peel force and a range for tomorrow's strip. Derive both from an orthogonal decomposition and find the source of their different widths.
goals:
  - Obtain the residual degrees of freedom and an unbiased variance estimate
  - Prove the independence behind the exact Student pivot
  - Construct and interpret separate confidence and prediction intervals
---

## What is a residual measuring? {#noise}

Keep the full-rank design $X$ with $n$ rows and $p<n$ columns. Throughout this lesson condition on $X$. Let $H$ be the fitted-value projection and set $M=I-H$. Assume $Y=X\beta+\varepsilon$ with mean-zero errors and covariance $\sigma^2 I_n$, $\sigma>0$. The residual vector is $e=MY=M\varepsilon$. A residual is observable after fitting, whereas the corresponding error involves the unknown true mean.

The matrix $M$ is symmetric and idempotent. Thus $\operatorname{Cov}(e)=\sigma^2 M$. Even when errors are uncorrelated, different residuals can have nonzero covariance. With an intercept in the model they must sum to zero. Their squared length is $\mathrm{RSS}=e^\mathsf Te$. Since the residuals have zero means, the expected squared length is the sum of their variances.

$$
E[\mathrm{RSS}]=\sigma^2\operatorname{tr}(I-H)=(n-p)\sigma^2,\qquad s^2=\frac{\mathrm{RSS}}{n-p}.
$$

To check the trace, write $H=QQ^\mathsf T$ with $p$ orthonormal columns in $Q$. Then $\operatorname{tr}(QQ^\mathsf T)=\operatorname{tr}(Q^\mathsf TQ)=p$. Each fitted direction removes one **degree of freedom**. With redundant columns, replace $p$ by the rank of the design. At rank $n$ there is no residual information for estimating the variance.

## Rotate a normal sample {#rotate}

Now assume additionally that $\varepsilon\sim N_n(0,\sigma^2 I_n)$. Complete $Q$ to a square orthogonal matrix $[Q\ U]$. Its last $n-p$ columns span the residual space. Form the two blocks of coordinates

$$
Z_1=Q^\mathsf T\varepsilon/\sigma,\qquad Z_2=U^\mathsf T\varepsilon/\sigma.
$$

An orthogonal transformation preserves squared length and has absolute determinant one. Thus the joint density after rotation is still $(2\pi)^{-n/2}\exp(-\|z\|^2/2)$, which factors into $n$ standard normal densities. The blocks are independent.

The coefficient error is $(X^\mathsf T X)^{-1}X^\mathsf T\varepsilon$ and uses only $Z_1$ because $X^\mathsf T U=0$. The residual is $\sigma UZ_2$ and uses only $Z_2$. We have proved the following exact finite-sample result.

::: theorem Independent components of a normal fit
The least-squares coefficients and the residual vector are independent under the stated Gaussian model. With $\nu=n-p$,

$$
\hat\beta\sim N_p\!\left(\beta,\sigma^2(X^\mathsf T X)^{-1}\right),\qquad\frac{\mathrm{RSS}}{\sigma^2}=\|Z_2\|^2\sim\chi^2_\nu.
$$

Here $\chi^2_\nu$ is the distribution of the sum of squares of $\nu$ independent standard normal variables.
:::

Uncorrelatedness alone would follow from $X^\mathsf T M=0$ without normality. Independence allows us to divide by a random estimate of the noise scale and know the resulting distribution exactly.

## From a normal contrast to a t interval {#pivot}

Choose a fixed nonzero vector $c$ before inspecting the responses. Put $v_c=c^\mathsf T(X^\mathsf T X)^{-1}c$. The standardised error of $c^\mathsf T\hat\beta$ using the true scale is a standard normal $Z$ independent of $V=\mathrm{RSS}/\sigma^2$. Replacing $\sigma$ by $s$ gives

$$
T=\frac{c^\mathsf T\hat\beta-c^\mathsf T\beta}{s\sqrt{v_c}}=\frac{Z}{\sqrt{V/\nu}}\sim t_\nu.
$$

The last equality in distribution defines Student's $t$ law. Its heavier tails allow for uncertainty in the denominator. Write $t_{\nu,1-\alpha/2}$ for its quantile having cumulative probability $1-\alpha/2$. Symmetry gives $P(-t_{\nu,1-\alpha/2}\le T\le t_{\nu,1-\alpha/2})=1-\alpha$. Solving these inequalities for the unknown target gives the **confidence interval**

$$
c^\mathsf T\hat\beta\ \pm\ t_{\nu,1-\alpha/2}s\sqrt{v_c}.
$$

The coverage statement concerns repeated samples at fixed parameters. It is **pointwise** for the chosen target. Selecting the largest observed contrast from many and reporting this interval as though it were the only comparison can ruin coverage. See [test inversion](../statistical-inference/module_07_EN.html#invert) and [Module 4](module_04_EN.html#multiple).

## One new strip or a mean? {#prediction}

Take a fixed new design row $x_0^\mathsf T$, including any intercept and transformed predictors. Write $h_0=x_0^\mathsf T(X^\mathsf T X)^{-1}x_0$. Taking $c=x_0$ gives an interval for the **mean** $x_0^\mathsf T\beta$ when $h_0>0$. A new observation instead satisfies $Y_0=x_0^\mathsf T\beta+\varepsilon_0$. Require $\varepsilon_0\sim N(0,\sigma^2)$ independent of the fitted sample. Then

$$
Y_0-x_0^\mathsf T\hat\beta=\varepsilon_0-x_0^\mathsf T(\hat\beta-\beta)\sim N(0,\sigma^2(1+h_0)).
$$

Both terms are jointly independent of $s$. Dividing by $s\sqrt{1+h_0}$ again gives the same $t_\nu$ law. The **prediction interval** for a new strip is therefore $x_0^\mathsf T\hat\beta\pm t_{\nu,1-\alpha/2}s\sqrt{1+h_0}$. This time the repetition includes new strips as well as new training samples. A future strip sharing an unmodelled batch effect with the training sample need not have this prediction error.

::: example A calibration at one fixed temperature
Measure five strips at centred dwell times $x=-2,-1,0,1,2$. The forces are $7,7,10,11,15$. Use columns $\mathbf1,x$. Their inner product is zero, so $X^\mathsf T X=\operatorname{diag}(5,10)$. The coefficient estimates are $10,2$ and the residuals are $1,-1,0,-1,1$. Thus $s^2=4/3$ and for a centred time $u$ we get $h_0=1/5+u^2/10$.

At $u=0$, the fitted mean is 10. The 95% critical value for three residual degrees of freedom is about $3.18245$. The mean interval has half-width $1.6434$ N and the prediction interval has half-width $4.0255$ N. Both widen as the requested time moves away from the centre. Extrapolation also raises the risk that the assumed linear shape is wrong, which these formulas cannot measure.
```check
X_=Matrix([[1,i_] for i_ in range(-2,3)])
y_=Matrix([7,7,10,11,15])
V_=(X_.T*X_).inv()
bh_=V_*X_.T*y_
same(bh_,Matrix([10,2]))
same(y_-X_*bh_,Matrix([1,-1,0,-1,1]))
t3_=Rational(3182446305284263,10**15)
rounds(t3_*sqrt(Rational(4,15)),"1.6434")
rounds(t3_*sqrt(Rational(8,5)),"4.0255")
```
:::

::: widget name=strip-intervals
First compare the intervals at $u=0$ and $u=2$. Move outside the measured range. Then vary the confidence level. Which of these changes also moves the centre?
:::

## Compute a small-sample critical value {#critical}

For three degrees of freedom the $t$ density is $2(1+t^2/3)^{-2}/(\pi\sqrt3)$. One derivation transforms the independent pair $Z,V$ to $(T,V)$. For fixed $v>0$ substitute $z=t\sqrt{v/3}$ into the normal density and multiply by $\sqrt{v/3}$ and the $\chi^2_3$ density $v^{1/2}e^{-v/2}/\sqrt{2\pi}$. The remaining integral uses $\int_0^\infty v e^{-av}\,dv=1/a^2$ for $a>0$.

::: compute Invert the distribution by bisection
Integrating that density gives the function below. Bisect to find its 0.975 quantile. The last columns print half-widths for the mean and for a new strip.
```python
from math import atan, pi, sqrt

def cdf3(t):
    z = t/sqrt(3)
    return 0.5 + (atan(z)+z/(1+z*z))/pi

lo, hi = 0.0, 10.0
for _ in range(60):
    mid = (lo+hi)/2
    if cdf3(mid) < 0.975:
        lo = mid
    else:
        hi = mid
critical = (lo+hi)/2
print(round(critical, 6))
for u in (0, 1, 2, 3):
    h = 1/5 + u*u/10
    print(u, 10+2*u, round(critical*sqrt(4*h/3), 4),
          round(critical*sqrt(4*(1+h)/3), 4))
```
```output
3.182446
0 10 1.6434 4.0255
1 12 2.0128 4.1899
2 14 2.8465 4.6483
3 16 3.8541 5.3253
```
The grid of displayed intervals is useful for comparing widths. It still gives no simultaneous coverage guarantee over the whole line.
:::

## Exercises {#exercises}

:::: exercise A slope confidence interval {#ex-3-1} ★
Give a 95% interval for the change per additional second in the five-strip calibration.
::: solution
Use $c=(0,1)^\mathsf T$, giving $v_c=1/10$. The interval is $2\pm3.18245\sqrt{4/30}$, approximately $(0.838,3.162)$ N per second.
```check
rounds(2-t3_*sqrt(Rational(4,30)),"0.838")
rounds(2+t3_*sqrt(Rational(4,30)),"3.162")
```
:::
::::

:::: exercise A group of four new strips {#ex-3-2} ★★
At the centre, predict the average force of four new independent strips under the same conditions. What happens to the extra variance?
::: solution
The average new error has variance $\sigma^2/4$ and remains normal and independent of the sample. Replace $1+h_0$ by $1/4+h_0$. The half-width is about $2.465$ N, between the two earlier values.
```check
rounds(t3_*sqrt(Rational(4,3)*(Rational(1,4)+Rational(1,5))),"2.465")
```
:::
::::

:::: exercise Residuals in an intercept-only model {#ex-3-3} ★★★
For $n>1$ independent errors with a common variance, compute the covariance of any two different residuals when fitting one common mean. Is normality needed?
::: solution
Each fitted value is the sample mean, so every entry of $H$ is $1/n$. The off-diagonal entries of $\sigma^2(I-H)$ equal $-\sigma^2/n$. This uses second moments alone.
```check
n_=symbols("n_",positive=True)
same(-1/n_-1/n_+n_/n_**2,-1/n_)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What makes the residual sum of squares independent of the fitted coefficients in this proof?
- [ ] The errors sum to zero.
- [x] Orthogonal blocks of spherical Gaussian noise are independent.
- [ ] The fitted sample is very large.
> The two quantities use disjoint sets of rotated independent coordinates.

? What residual degrees of freedom does a rank-four fit have with 15 responses?
- [x] 11
- [ ] 4
- [ ] 15
> Subtract the rank of the fitted space.

? Why is a prediction interval wider than a mean interval at the same input?
- [ ] The fitted slope changes.
- [ ] It uses more predictors.
- [x] An independent new error contributes variance.
> The new response varies around its own conditional mean.
```
