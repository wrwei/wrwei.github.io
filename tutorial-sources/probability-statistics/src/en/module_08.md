---
title: Regression, prediction and model checks
part: 3
minutes: 90
needs: Modules 3, 5 and 7, derivatives and vectors
lead: Estimate how much time each extra job adds. Separate uncertainty about a mean response from uncertainty about a new run.
goals:
  - Derive a least-squares line and the sampling variance of its slope
  - Construct intervals under a Gaussian error model
  - Inspect residuals and design a follow-up experiment
---

## From measurements to a fitted line {#least-squares}

A benchmark varies the number $x$ of extra jobs scheduled ahead of a request. We measure the time $y$ to finish the request in milliseconds. These five synthetic observations form a small experiment for which every calculation fits on paper.

| Extra jobs $x$ | 0 | 1 | 2 | 3 | 4 |
|---|---:|---:|---:|---:|---:|
| Time $y$ | 3 | 4 | 7 | 12 | 14 |

For now the data are fixed. Minimise the residual sum of squares $R(a,b)=\sum_i(y_i-a-bx_i)^2$. At any fixed slope $b$ the derivative in $a$ vanishes at $a=\bar y-b\bar x$. Substitution reduces the problem to fitting the centred values.

$$
\begin{aligned}
S_{xx}&=\sum_i(x_i-\bar x)^2,\\
S_{xy}&=\sum_i(x_i-\bar x)(y_i-\bar y),\\
R(\bar y-b\bar x,b)&=\sum_i(y_i-\bar y)^2-2bS_{xy}+b^2 S_{xx}.
\end{aligned}
$$

If $S_{xx}>0$ the quadratic has a unique minimum. The fitted slope is $\hat b=S_{xy}/S_{xx}$ and the intercept is $\hat a=\bar y-\hat b\bar x$. The residuals $e_i=y_i-\hat a-\hat b x_i$ sum to zero and satisfy $\sum_i x_i e_i=0$. These two identities are the derivative equations. They check the computation even when the model is poor.

::: example Three milliseconds per job
The means are $\bar x=2,\bar y=8$, with $S_{xx}=10$ and $S_{xy}=30$. The fitted line is $2+3x$. The residuals are $1,-1,-1,1,0$, so the residual sum of squares is 4. For two extra jobs the fitted time is 8 ms and the observed time is 7 ms.
```check
X_=Matrix([[1,i] for i in range(5)])
Y_=Matrix([3,4,7,12,14])
coef_=(X_.T*X_).inv()*X_.T*Y_
err_=Y_-X_*coef_
same(coef_,Matrix([2,3]))
same(err_,Matrix([1,-1,-1,1,0]))
same(err_.dot(err_),4)
same(X_.T*err_,zeros(2,1))
```
:::

## Turn a fitted line into a statistical model {#uncertainty}

Keep the design values $x_i$ fixed, with $n>2$ and $S_{xx}>0$. Suppose $Y_i=a+b x_i+\varepsilon_i$ with independent errors of mean zero and common variance $\sigma^2>0$. Then $\hat b=b+\sum_i w_i\varepsilon_i$, where $w_i=(x_i-\bar x)/S_{xx}$. This follows because $\sum_i w_i=0$ and $\sum_i w_i x_i=1$. Therefore

$$
E[\hat b]=b,\qquad
\operatorname{Var}(\hat b)=\sigma^2\sum_iw_i^2=\frac{\sigma^2}{S_{xx}}.
$$

Spreading the design points apart makes the slope more precise if the linear model and common variance still apply. To estimate $\sigma^2$, use $s^2=\sum_i e_i^2/(n-2)$. Why subtract two? Expand the squared length of the error vector in three mutually orthogonal components. The first is a constant vector with every entry equal to the mean error. The second lies along the centred $x$ direction. The third is the residual vector.

$$
\sum_i\varepsilon_i^2
=n\bar\varepsilon^2+S_{xx}(\hat b-b)^2+\sum_i e_i^2.
$$

The left side has expectation $n\sigma^2$. The first two terms on the right have expectation $\sigma^2$ each by the variance formulas for the mean and slope. This proves $E[s^2]=\sigma^2$.

## A mean response or a new observation? {#prediction}

At $x_0$ the fitted mean is $\hat m=\bar Y+\hat b(x_0-\bar x)$. Because $\sum_i w_i=0$, $\bar Y$ and $\hat b$ have zero covariance. Thus the variance of the fitted mean is $\sigma^2 h_0$, where

$$
h_0=\frac1n+\frac{(x_0-\bar x)^2}{S_{xx}}.
$$

A new run adds an independent error of variance $\sigma^2$. Its prediction error $Y_{\rm new}-\hat m$ has variance $\sigma^2(1+h_0)$. Even a perfectly known mean line leaves the variability of individual runs.

If the errors are also Gaussian, the standardised mean and slope errors are normal and independent of the residual vector. Indeed, rotating a vector of independent standard normals into an orthonormal basis preserves its density, which depends only on the squared length. The last $n-2$ coordinates then give $(n-2)s^2/\sigma^2$ as a sum of $n-2$ independent squared standard normals. Dividing an independent standard normal by the square root of this sum divided by its degrees of freedom gives **Student's t distribution**.

For pointwise 95% intervals take the 97.5th percentile $t_*$ of the t distribution with $n-2$ degrees of freedom. Use $\hat m\pm t_*s\sqrt{h_0}$ for the mean and $\hat m\pm t_*s\sqrt{1+h_0}$ for a new response at that same preselected $x_0$.

::: compute Predict near and beyond the design
Here $s^2=4/3$. Print the two estimated standard errors and the prediction interval using $t_*\approx3.182$ for three degrees of freedom.
```python
from statistics import mean
from math import sqrt

x, y = range(5), [3, 4, 7, 12, 14]
xb, yb = mean(x), mean(y)
xx = sum((u-xb)**2 for u in x)
b = sum((u-xb)*(v-yb) for u, v in zip(x, y)) / xx
a = yb - b*xb
rss = sum((v-a-b*u)**2 for u, v in zip(x, y))
s = sqrt(rss/(len(x)-2))
for u in (2, 4, 6):
    h = 1/len(x) + (u-xb)**2/xx
    m = a + b*u
    d = 3.182*s*sqrt(1+h)
    values = s*sqrt(h), s*sqrt(1+h), m-d, m+d
    print(u, *(round(v, 3) for v in values))
```
```output
2 0.516 1.265 3.975 12.025
4 0.894 1.461 9.352 18.648
6 1.549 1.932 13.852 26.148
```
The calculation at six extra jobs extrapolates. Its interval accounts for uncertainty under the line model. It cannot protect against a new bottleneck at five jobs.
:::

### How much influence does the final point have? {#leverage}

A fitted value at $x_0$ is a weighted sum of all responses. Substitute the formula for the slope into the fitted mean to get the coefficient of $Y_i$ as

$$
c_i(x_0)=\frac1n+\frac{(x_i-\bar x)(x_0-\bar x)}{S_{xx}}.
$$

In particular, $c_i(x_i)$ is the point's **leverage**, the amount its own fitted value changes for a one-unit change in the response. In our example the two endpoints have leverage $0.6$ each. The middle point has leverage $0.2$. If the last reading rises from 14 to 19 milliseconds, the line's prediction at the centre rises by $5/5=1$ millisecond. At six jobs its coefficient is $1/5+2(6-2)/10=1$, so the prediction rises by the entire five milliseconds.
```check
H_=X_*(X_.T*X_).inv()*X_.T
same([H_[i,i] for i in [0,2,4]],[Rational(3,5),Rational(1,5),Rational(3,5)])
same((Matrix([[1,6]])*(X_.T*X_).inv()*X_.T)[0,4],1)
```

::: widget name=benchmark-prediction
Compare the two intervals at two and six jobs. Change the last response from 14 to 19 ms. Check the predicted shifts and watch the widths change with the residual variance. The two interval markers are offset slightly to show both at one selected load.
:::

The calculation uses the same rounded critical value as the program. The plotted data here are editable for sensitivity analysis. In an actual experiment, modifying observations after seeing the fitted line would invalidate the sampling argument for the intervals.

## Design a more informative benchmark {#diagnostics}

If the original runs were ordered by increasing load, load and elapsed time changed together. A warming cache could conceal part of the cost. Randomise the order within repeated blocks of all five loads. Restore the same starting conditions where possible, and record time, machine and block. Jobs in a shared block can be correlated, so plan the independent replications at the block level.

For a short project, fit a line on the first blocks and reserve entire later blocks to test prediction. Plot residuals against load and run order. Curvature suggests a nonlinear mean, a widening spread suggests unequal variances, and long runs of one sign suggest time dependence. Compare a new-run interval with held-out runs. Report the design, the estimated slope with units, the observed coverage and one reason it might change on another machine.

## Exercises {#exercises}

:::: exercise Check the uncertainty in the slope {#ex-8-1} ★
Find the estimated standard error and a two-sided 95% interval for $b$ under the Gaussian model.
::: solution
The estimated standard error is $\sqrt{(4/3)/10}\approx0.365$. Use $3\pm3.182\sqrt{4/30}$ to obtain approximately $[1.838,4.162]$ milliseconds per job.
```check
se_=sqrt(Rational(4,30))
rounds(se_,"0.365")
rounds(3-Rational(3182,1000)*se_,"1.838")
rounds(3+Rational(3182,1000)*se_,"4.162")
```
:::
::::

:::: exercise Where is the mean most precise? {#ex-8-2} ★★
Minimise $h_0$ over possible $x_0$. At that point, what is the ratio of the prediction error variance for a new run to the variance of the fitted mean in our example?
::: solution
The square term vanishes at $\bar x=2$, giving $h_0=1/5$. The variance ratio is $(1+1/5)/(1/5)=6$. The ratio of standard errors is $\sqrt6$.
```check
same((1+Rational(1,5))/Rational(1,5),6)
```
:::
::::

:::: exercise A line can miss a perfect pattern {#ex-8-3} ★★★
Fit a line with intercept to $x=-2,-1,0,1,2$ and $y=x^2$. What do the residuals reveal?
::: solution
Symmetry gives $S_{xy}=\sum_i x_i^3=0$, so the slope is zero and the intercept is $\bar y=2$. Residuals $2,-1,-2,-1,2$ form a U shape. Both derivative equations hold even though a quadratic would fit every point exactly.
```check
Z_=Matrix([[1,i] for i in range(-2,3)])
r_=Matrix([i*i-2 for i in range(-2,3)])
same(r_,Matrix([2,-1,-2,-1,2]))
same(Z_.T*r_,zeros(2,1))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What if every design point has the same $x$?
- [x] The intercept and slope cannot be identified separately.
- [ ] The slope must be zero.
- [ ] Uncertainty vanishes.
> Then $S_{xx}=0$ and the data constrain only one combination of coefficients.

? Which interval includes a fresh error term?
- [ ] A confidence interval for the mean
- [x] A prediction interval for a new response
- [ ] An interval for the slope
> A new run has its own error in addition to uncertainty in the fitted mean.

? What does it tell us if the residuals sum to zero in a fit with an intercept?
- [ ] Independent errors
- [ ] Gaussian errors
- [x] The intercept equation holds.
> This identity follows from least squares for any data with a fitted intercept.
```
