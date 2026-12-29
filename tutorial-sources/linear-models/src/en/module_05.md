---
title: Leverage, influence and model checks
part: 2
minutes: 100
needs: Modules 2–4, sums of squares and matrix multiplication
lead: A sixth strip barely misses the fitted line yet moves the estimated slope by nearly a third. Trace its influence, test for curvature using replication and adapt the fit to unequal measurement precision.
goals:
  - Derive leverage, deleted residuals and Cook's distance
  - Use genuine replication to separate pure error from lack of fit
  - Explain when weighted least squares improves precision and when it cannot repair a model
---

## An observation pulls on its own prediction {#leverage}

Return to the five measurements in [Module 3](module_03_EN.html#prediction). The fitted line is $10+2x$ on centred times from $-2$ through 2. A sixth observation at $x=8$ gives 32 N. The old line predicted 26 N. Refit and the sixth residual is less than one newton. Did the discrepancy disappear?

Let $x_i^\mathsf T$ denote row $i$ of a fixed full-rank design. Write $G=X^\mathsf TX$ and $H=XG^{-1}X^\mathsf T$. Since $\hat y=Hy$, raising only $y_i$ by one raises its own fitted value by $h_i=H_{ii}=x_i^\mathsf T G^{-1}x_i$. This diagonal entry is its **leverage**. It depends on the predictors alone.

A projection cannot increase squared length. Projecting coordinate vector $u_i$ gives $h_i=u_i^\mathsf THu_i=\|Hu_i\|^2$, so $0\le h_i\le1$. Their sum is $p$, the fitted rank. With an intercept and one nonconstant predictor, use the orthogonal columns $\mathbf1,x-\bar x\mathbf1$ to obtain

$$
h_i=\frac1n+\frac{(x_i-\bar x)^2}{\sum_j(x_j-\bar x)^2}.
$$

Under the common-variance uncorrelated error model, $\operatorname{Var}(e_i)=\sigma^2(1-h_i)$. A point with high leverage tends to have a small raw residual even when the underlying error scale is unchanged. Dividing by $s\sqrt{1-h_i}$ accounts for this variation when $s>0$ and $h_i<1$. The numerator and the estimated scale here use overlapping information.

## Predict each row without using its response {#delete}

Write $\hat\beta_{(-i)}$ for the fit omitting observation $i$. Assume $h_i<1$. The reduced Gram matrix is $G-x_i x_i^\mathsf T$. It is positive definite since $(x_i^\mathsf Tv)^2\le h_i v^\mathsf T Gv$ by Cauchy–Schwarz in the $G$ inner product. If $h_i=1$, removing this row would lose rank.

Subtract the reduced normal equations from the full ones. The key vector $G^{-1}x_i$ is easy to multiply by the reduced Gram matrix.

$$
\begin{aligned}(G-x_i x_i^\mathsf T)(\hat\beta-\hat\beta_{(-i)})&=x_i e_i,\\ (G-x_i x_i^\mathsf T)G^{-1}x_i&=(1-h_i)x_i.\end{aligned}
$$

Uniqueness gives the coefficient change. Multiplying it on the left by $x_i^\mathsf T$ and adding the raw residual gives the **deleted residual**, the error made predicting the held-out row.

$$
\hat\beta-\hat\beta_{(-i)}=\frac{G^{-1}x_i e_i}{1-h_i},\qquad y_i-x_i^\mathsf T\hat\beta_{(-i)}=\frac{e_i}{1-h_i}.
$$

If the model was specified in advance and every deletion preserves rank, averaging the squares of these deleted residuals equals the leave-one-out prediction error estimate from $n$ separate fits. Preprocessing or model selection that uses all responses may leak information into the held-out prediction. Refit every data-dependent choice within each training subset.

## A change in all fitted values {#influence}

**Cook's distance** compares the two fits at all original design rows. When the full model gives $s^2>0$, the deletion identity gives

$$
D_i=\frac{\|X\hat\beta-X\hat\beta_{(-i)}\|^2}{p s^2}=\frac{e_i^2}{p s^2}\frac{h_i}{(1-h_i)^2}.
$$

Indeed $\|XG^{-1}x_i\|^2=h_i$. Thus high leverage alone need not make a row influential. A point exactly on the fitted line has zero effect on the coefficients when deletion retains rank.

::: widget name=strip-influence
Start with the extra strip at $x=8$ and six newtons above the original fit. Move the strip back to the centre without changing that discrepancy. Which gets larger, the residual or the change in slope? Set the discrepancy to zero.
:::

::: compute Check deletion against an explicit refit
Each row of output gives the extra strip's centred time, the refitted slope, leverage, residual, deleted residual and Cook's distance. The first five observations remain fixed.
```python
from statistics import mean

def fit(x, y):
    u, v = mean(x), mean(y)
    ss = sum((a-u)**2 for a in x)
    b = sum((a-u)*(z-v) for a, z in zip(x, y))/ss
    fitted = [v+b*(a-u) for a in x]
    return b, fitted, 1/len(x)+(x[-1]-u)**2/ss

for t in (0, 2, 4, 8, 12):
    x = [-2, -1, 0, 1, 2, t]
    y = [7, 7, 10, 11, 15, 16+2*t]
    b, fitted, lev = fit(x, y)
    old = [10+2*a for a in x]
    e = y[-1]-fitted[-1]
    s2 = sum((z-f)**2 for z, f in zip(y, fitted))/4
    D = sum((a-b0)**2 for a, b0 in zip(fitted, old))/(2*s2)
    assert abs(e/(1-lev)-(y[-1]-old[-1])) < 1e-10
    print(t, *[round(v, 4) for v in (b, lev, e, e/(1-lev), D)])
```
```output
0 2.0 0.1667 5.0 6.0 0.3529
2 2.75 0.375 3.75 6.0 1.0189
4 2.8571 0.6429 2.1429 6.0 2.7458
8 2.6316 0.8684 0.7895 6.0 7.1566
12 2.4615 0.9359 0.3846 6.0 10.6829
```
At $x=8$, the slope moves from 2 to about 2.63. The residual falls to about 0.79 because the strip is pulling its own fitted value towards 32. Inspect its original record and whether that dwell time lies in the intended operating range. If it was a legitimate run, repeat at nearby times to test for curvature. Removing a point solely because it changes the conclusion can distort the analysis.
:::

## What would expose curvature? {#replication}

Imagine instead that we had $g>2$ distinct dwell times and $n>g$ independent runs. A line can fit less well than a model with a separate mean at every time. The larger model's residual variation within each time estimates **pure error** from replication. The extra sum of squares measures **lack of fit**, the part of the line's residual variation explained by allowing unrestricted means at those times.

Under an exact line and independent equal-variance Gaussian errors use [Module 4](module_04_EN.html#nested) with $q=g-2$ and $\nu=n-g$. This can reveal deviations at sampled times. No test of this kind can establish the shape between widely spaced design points. A curved pattern in residuals against fitted values is one clue. A widening spread suggests unequal variance, while runs of residuals with the same sign in time order suggest a possible drift or serial correlation.

## Measurements with different precision {#weights}

Suppose the conditional mean is correct but errors are uncorrelated with variances $\sigma^2 v_i$, where the relative variances $v_i>0$ are known. Divide observation $i$ and its entire design row by $\sqrt{v_i}$. The new errors have common variance $\sigma^2$ and zero cross-covariances. By [Gauss–Markov](module_02_EN.html#best), minimising $\sum_i(y_i-x_i^\mathsf Tb)^2/v_i$ gives minimum-variance linear unbiased estimates. The weights are proportional to the inverse **variances**.

More generally, for $\operatorname{Cov}(\varepsilon)=\sigma^2\Omega$ with known positive definite $\Omega=LL^\mathsf T$, solve triangular systems to transform both $Y$ and $X$ by $L^{-1}$. The transformed covariance is $\sigma^2I$. This is **generalised least squares**. If the covariance is estimated from the same data, exact finite-sample guarantees require further work. Reweighting observations cannot create independent replications of a single strip.

## Exercises {#exercises}

:::: exercise A large leverage {#ex-5-1} ★
An observation has $h_i=0.9$ and $e_i=0.4$. How badly did the model trained without it predict it?
::: solution
The deleted residual is $0.4/(1-0.9)=4$. Including this row reduced the residual to one tenth of the held-out error.
```check
same(Rational(4,10)/(1-Rational(9,10)),4)
```
:::
::::

:::: exercise A lack-of-fit test {#ex-5-2} ★★
A straight line fitted to 12 independent measurements at four distinct inputs has RSS 28. The within-input RSS is 8. Compute the test statistic and its null degrees of freedom.
::: solution
The extra sum is 20 on two degrees of freedom. The pure-error sum is 8 on eight degrees of freedom. The statistic is $(20/2)/(8/8)=10$ with null distribution $F_{2,8}$ under the stated Gaussian assumptions.
```check
same(Rational(28-8,4-2)/Rational(8,12-4),10)
```
:::
::::

:::: exercise Two instruments {#ex-5-3} ★★★
Two independent unbiased readings of the same mean have variances $\sigma^2$ and $4\sigma^2$. Compare equal weighting with optimal linear weighting.
::: solution
Equal weighting gives variance $5\sigma^2/4$. Normalised inverse variances are $4/5,1/5$, giving variance $\sigma^2(16+4)/25=4\sigma^2/5$. The noisier instrument still contributes information.
```check
same(Rational(1,2)**2*5,Rational(5,4))
same(Rational(4,5)**2+4*Rational(1,5)**2,Rational(4,5))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What determines leverage?
- [ ] The size of a recorded response
- [x] The design rows
- [ ] The estimated noise variance
> The diagonal of the projection is fixed before seeing responses for a fixed design.

? Why can a high-leverage observation have low Cook's distance?
- [ ] It must be near the predictor mean.
- [ ] Its residual must be large.
- [x] It may agree closely with the other observations' fitted trend.
> Leverage describes potential influence, and a discrepancy determines how much is realised.

? Which design provides pure-error information at one input?
- [x] Independent runs at that input
- [ ] Many columns fitted to a single response
- [ ] A single point with leverage one
> Independent replicates measure spread while the input is fixed.
```
