---
title: Forecasts and innovations
part: 2
minutes: 100
needs: Modules 1–3, conditional expectation, covariance matrices and Gaussian distributions
lead: Predict tomorrow's load from a finite record. Separate the best linear forecast from the best possible forecast and compute how uncertainty grows over time.
goals:
  - Solve the normal equations for a finite-history forecast
  - Build innovations from one-step forecast errors and use them to update a prediction
  - Derive multi-step forecast error variances and identify exact Gaussian prediction intervals
---

## What is a forecast allowed to use? {#loss}

It is 6 pm. You need a forecast of the load at 9 pm. You know all readings through 6 pm, the day of the week and the published schedule. You cannot use the average load of the entire evening to normalise the data, because that average already contains the quantity you are predicting. Specify the **forecast origin**, the **horizon** and the information available before comparing methods.

Write $Y=X_{t+h}$ for a square-integrable target at horizon $h\ge1$ and let $\mathcal F_t$ contain the available information. For squared error the optimal prediction is $m=E[Y\mid\mathcal F_t]$. For every square-integrable forecast $Z$ using this information, the [projection identity](../measure-probability/module_04_EN.html#prediction) gives

$$
E[(Y-Z)^2]=E[(Y-m)^2]+E[(m-Z)^2].
$$

Indeed, the cross term contains $E[Y-m\mid\mathcal F_t]=0$. Under absolute error a conditional median minimises expected loss instead. We use squared error here because it makes linear forecasting a problem in covariance geometry.

## Best linear prediction from a finite record {#projection}

Suppose only means and covariances are known. Let $Z=(Z_1,\ldots,Z_n)^\top$ be a column of centred past observations and centre the target $Y$ as well. Write $\Gamma=E[ZZ^\top]$ and $c=E[ZY]$. To choose the coefficient vector $a$, expand

$$
E[(Y-a^\top Z)^2]=E[Y^2]-2a^\top c+a^\top\Gamma a.
$$

If $\Gamma$ is positive definite, the minimum is unique and satisfies the **normal equations** $\Gamma a=c$. The residual $Y-a^\top Z$ is orthogonal to each $Z_i$. The minimum mean squared error is $\operatorname{Var}(Y)-c^\top\Gamma^{-1}c$. For noncentred data, subtract the past means before multiplying and add back the target mean. A singular matrix can indicate repeated information. Remove redundant columns or solve on the smaller span.

For jointly Gaussian data the residual is jointly Gaussian with the history and uncorrelated with it, hence independent. The best linear predictor then agrees with the conditional mean given those observations. A counterexample outside the Gaussian case takes $Z$ standard normal and $Y=Z^2-1$. The covariance $E[ZY]=0$ by symmetry, so the best linear prediction is zero even though observing $Z$ determines $Y$ exactly.

::: example Does an older observation help if its covariance with the target is zero?
Take $X_t=\varepsilon_t+\varepsilon_{t-1}/2$ with white-noise variance one. Predict $X_3$ from $X_1,X_2$. By [Module 2](module_02_EN.html#filter),

$$
\Gamma=\begin{pmatrix}5/4&1/2\\1/2&5/4\end{pmatrix},\qquad c=\begin{pmatrix}0\\1/2\end{pmatrix}.
$$

Solving gives $a=(-4/21,10/21)^\top$ with mean squared error $5/4-5/21=85/84$. With $X_2$ alone the coefficient is $2/5$ and the error variance is $21/20$. The older observation helps separate the old part of $X_2$ from its fresh shock. Its negative coefficient removes some variation that does not predict $X_3$.
```check
G_=Matrix([[5,2],[2,5]])/4
c_=Matrix([0,Rational(1,2)])
a_=G_.inv()*c_
same(a_,Matrix([-4,10])/21)
same(Rational(5,4)-c_.dot(a_),Rational(85,84))
same(Rational(5,4)-Rational(1,4)/G_[0,0],Rational(21,20))
```
:::

## Learn only from the new part {#innovations}

For centred observations define the **linear innovation** $v_k=X_k-\widehat X_{k\mid k-1}$, subtracting the best linear prediction from $X_1,\ldots,X_{k-1}$, with $v_1=X_1$. It is orthogonal to every earlier observation and hence to every earlier innovation. Conversely, the first $k$ innovations span the same space as the first $k$ observations. This is Gram–Schmidt orthogonalisation in time order.

For any fixed centred target $Y$, adding a nonzero-variance innovation updates its forecast by a single term. Let $\widehat Y_k$ be the prediction from observations through $k$. Since the innovations are orthogonal,

$$
\widehat Y_k=\widehat Y_{k-1}+\frac{\operatorname{Cov}(Y,v_k)}{\operatorname{Var}(v_k)}v_k.
$$

The error variance falls by $\operatorname{Cov}(Y,v_k)^2/\operatorname{Var}(v_k)$. If the new observation is predicted exactly it adds no information to the linear span, and the zero-variance term is skipped. Finite-record innovations can differ from the model shocks because earlier unrecorded inputs are unavailable.

::: compute Follow finite-history errors towards the shock variance
For the MA(1) example, $X_{k+1}$ is uncorrelated with every observation up to $k-1$. The only useful new direction is $v_k$, with covariance $1/2$ with the target. Write $V_k=\operatorname{Var}(v_k)$, so $V_1=5/4$. The next error variance satisfies $V_{k+1}=5/4-(1/2)^2/V_k$. Print the coefficient on each new innovation and the next mean squared error.
```python
from fractions import Fraction as F

V = F(5, 4)
for k in range(1, 9):
    gain = F(1, 2)/V
    V = F(5, 4) - gain/2
    print(k, gain, V, round(float(V), 6))
```
```output
1 2/5 21/20 1.05
2 10/21 85/84 1.011905
3 42/85 341/340 1.002941
4 170/341 1365/1364 1.000733
5 682/1365 5461/5460 1.000183
6 2730/5461 21845/21844 1.000046
7 10922/21845 87381/87380 1.000011
8 43690/87381 349525/349524 1.000003
```
The first two steps reproduce the finite forecasts above. The linear forecast error variance approaches one. The next shock has variance one and is orthogonal to all linear combinations of past observations. In fact $V_{k+1}-1=(V_k-1)/(4V_k)$, so while $V_k\ge1$ the excess contracts by at least a factor of four per step.
:::

## More than one step ahead {#horizon}

For a causal stationary AR(1) model with mean $\mu$, $X_t-\mu=\phi(X_{t-1}-\mu)+\varepsilon_t$ and $\lvert\phi\rvert<1$. Iterating forward gives

$$
X_{t+h}=\mu+\phi^h(X_t-\mu)+\sum_{j=0}^{h-1}\phi^j\varepsilon_{t+h-j}.
$$

The last sum is orthogonal to the observed past. Hence the first two terms are the best linear forecast when the present is observed. If the shocks are independent over time and we have only past and current observations, the sum has conditional mean zero and we have the full conditional mean. The forecast error variance is

$$
V(h)=\sigma^2\sum_{j=0}^{h-1}\phi^{2j}=\sigma^2\frac{1-\phi^{2h}}{1-\phi^2}.
$$

The variance approaches the unconditional variance as the forecast returns towards the mean. For a general causal invertible ARMA model with all past observations available, write the impulse response as $\psi_j$ with $\psi_0=1$. Terms with $j\ge h$ in $X_{t+h}$ use recoverable past shocks. The error is the sum over $0\le j<h$, with variance $\sigma^2\sum_{j=0}^{h-1}\psi_j^2$. With a finite record that idealised variance can understate uncertainty.

::: example A three-hour prediction interval
Suppose $X_t=14$, $\mu=10$, $\phi=0.8$ and the shocks are independent Gaussian with standard deviation three. With known parameters the three-hour forecast is $10+0.8^3(14-10)=12.048$. The variance is $9(1+0.8^2+0.8^4)=18.4464$. An approximate 95% conditional prediction interval, using the rounded standard normal quantile 1.96, is $12.048\pm1.96\sqrt{18.4464}$ or approximately $[3.630,20.466]$.
```check
coef_=Rational(4,5)
mean_=10+4*coef_**3
var_=9*sum(coef_**(2*j_) for j_ in range(3))
same(mean_,Rational(12048,1000))
same(var_,Rational(184464,10000))
rounds(mean_-Rational(196,100)*sqrt(var_),"3.630")
rounds(mean_+Rational(196,100)*sqrt(var_),"20.466")
```
:::

With the exact normal quantile the Gaussian model gives exact coverage at this fixed origin and horizon for known parameters. Estimated coefficients, a changing mean or heavy-tailed shocks can change coverage. A set of pointwise intervals for several future hours does not automatically cover the whole future path with that same probability.

## Exercises {#exercises}

:::: exercise Reconstruct the older coefficient {#ex-4-1} ★
Use the first two innovations to recover the two-observation prediction of $X_3$ for the MA example.
::: solution
Here $v_1=X_1$ and $v_2=X_2-(2/5)X_1$. Only the latter has nonzero target covariance. Its gain is $(1/2)/(21/20)=10/21$, giving $(10/21)X_2-(4/21)X_1$.
```check
same(Rational(1,2)/Rational(21,20),a_[1])
same(-a_[1]*Rational(2,5),a_[0])
```
:::
::::

:::: exercise Errors at neighbouring horizons {#ex-4-2} ★★
For the three-hour example, compute the covariance of the one-step and two-step forecast errors made at the same origin.
::: solution
The errors are $\varepsilon_{t+1}$ and $0.8\varepsilon_{t+1}+\varepsilon_{t+2}$. Their covariance is $0.8(9)=7.2$. Different horizons share the early shocks.
```check
same(9*coef_,Rational(72,10))
```
:::
::::

:::: exercise Linear and nonlinear forecasting {#ex-4-3} ★★★
Let $Z$ be standard normal and $Y=Z^2-1$. Quantify the improvement from allowing nonlinear predictors given $Z$.
::: solution
The best affine prediction is zero by symmetry and centring. Its error has second moment $E[Z^4]-2E[Z^2]+1=3-2+1=2$. The nonlinear prediction $Z^2-1$ has error zero, removing all of the mean squared error.
```check
same(integrate((x**2-1)**2*exp(-x**2/2)/sqrt(2*pi),(x,-oo,oo)),2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the defining property of a linear innovation?
- [ ] It equals the underlying model shock for any history.
- [x] It is orthogonal to all earlier observations used in the fit.
- [ ] It must be independent of the full path.
> It is the residual after projection on the observed past.

? When does the best linear forecast equal the conditional mean for centred observations?
- [x] When the target and observations are jointly Gaussian
- [ ] Whenever the observations have equal means
- [ ] Whenever the horizon is one
> Joint normality turns orthogonality of the residual into independence.

? For a stable AR(1), where does the best linear forecast error variance tend as the horizon grows?
- [ ] To zero
- [ ] To infinity
- [x] To the unconditional variance
> The geometric series includes increasingly many future shocks.
```
