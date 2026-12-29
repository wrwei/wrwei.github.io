---
title: Formula sheet
lead: Here a lag is measured in observation intervals, shocks have mean zero and constant variance, and the moving average polynomial uses plus signs.
---

## Dependence and averages {#dependence}

For real [weakly stationary observations](module_01_EN.html#stationary), $\gamma(h)=\operatorname{Cov}(X_{t+h},X_t)=\gamma(-h)$. For $\gamma(0)>0$, $\rho(h)=\gamma(h)/\gamma(0)$. With $n$ observations,

$$
\operatorname{Var}(\bar X_n)=\frac{n\gamma(0)+2\sum_{h=1}^{n-1}(n-h)\gamma(h)}{n^2}.
$$

For sample values and $0\le h<n$, set $\widehat\gamma(h)=n^{-1}\sum_{t=h+1}^n (x_t-\bar x)(x_{t-h}-\bar x)$. Dividing by the number of pairs instead gives a different estimator.

## Linear filters and autoregressions {#filters}

For the [finite moving average](module_02_EN.html#filter) $X_t=\sum_{j=0}^q b_j\varepsilon_{t-j}$ with white-noise inputs of variance $\sigma^2$,

$$
\gamma(h)=\sigma^2\sum_{j=0}^{q-h} b_j b_{j+h}\quad(0\le h\le q),\qquad \sum_{h=-q}^q\gamma(h)=\sigma^2\left(\sum_{j=0}^q b_j\right)^2.
$$

Autocovariances vanish for $\lvert h\rvert>q$. In a causal [AR(1)](module_03_EN.html#first) $X_t=c+\phi X_{t-1}+\varepsilon_t$ with $\lvert\phi\rvert<1$, the mean is $c/(1-\phi)$ and $\gamma(h)=\sigma^2\phi^{\lvert h\rvert}/(1-\phi^2)$.

For coprime $\Phi(B)X_t=\Theta(B)\varepsilon_t$ using $BX_t=X_{t-1}$, require roots of $\Phi$ outside the closed unit disk for a stable causal filter and roots of $\Theta$ outside it for a stable causal inverse. The impulse response coefficients expand $\Theta(z)/\Phi(z)=\sum_{j\ge0}\psi_j z^j$ around zero.

## Prediction and fitting {#fit}

For a centred target $Y$ and centred history vector $Z$, take $\Gamma=E[ZZ^\top]$ and $c=E[ZY]$. With nonsingular $\Gamma$, the [best linear prediction](module_04_EN.html#projection) is $c^\top\Gamma^{-1}Z$ with mean squared error $\operatorname{Var}(Y)-c^\top\Gamma^{-1}c$.

For a causal AR(1) with known mean $\mu$ and current observation $X_t$, the best linear forecast and error variance are

$$
\widehat X_{t+h\mid t}=\mu+\phi^h(X_t-\mu),\qquad V(h)=\sigma^2\frac{1-\phi^{2h}}{1-\phi^2}.
$$

For a causal invertible ARMA model and the full observed past, $V(h)=\sigma^2\sum_{j=0}^{h-1}\psi_j^2$. Known parameters and independent Gaussian shocks permit exact pointwise normal intervals. Parameter estimation and finite histories require care.

For [conditional AR(1) fitting](module_05_EN.html#fit), form pairs $(u_i,v_i)=(x_i,x_{i+1})$. With nonconstant predictors, $\widehat\phi=\sum_i(u_i-\bar u)(v_i-\bar v)/\sum_i(u_i-\bar u)^2$ and $\widehat c=\bar v-\widehat\phi\bar u$.

## Frequencies and change {#frequency}

For [absolutely summable autocovariances](module_06_EN.html#spectrum) and an absolutely summable filter with frequency response $H(\omega)=\sum_j b_je^{-ij\omega}$,

$$
f_X(\omega)=\frac1{2\pi}\sum_h\gamma_X(h)e^{-ih\omega},\quad f_Y(\omega)=\lvert H(\omega)\rvert^2 f_X(\omega),\quad \int_{-\pi}^\pi f_X(\omega)\,d\omega=\gamma_X(0).
$$

For [seasonal differences](module_07_EN.html#seasonal) use $\Delta_s=1-B^s$. A seasonal random walk with independent centred shocks of variance $\sigma^2$ has forecast $Y_{t+h-s\lceil h/s\rceil}$ with variance of the error $\lceil h/s\rceil\sigma^2$. When summing forecast errors, include all covariance terms.

## Time-ordered evaluation {#scores}

For a zero-based series, history length $n$ at a [forecast origin](module_08_EN.html#origins) permits using indices $0,\ldots,n-1$ and targets $n+h-1$ at horizon $h$. With $m$ errors $e_i$ defined as actual minus predicted,

$$
\mathrm{RMSE}=\sqrt{\frac1m\sum_i e_i^2},\qquad \mathrm{MAE}=\frac1m\sum_i\lvert e_i\rvert,\qquad \mathrm{ME}=\frac1m\sum_i e_i.
$$
