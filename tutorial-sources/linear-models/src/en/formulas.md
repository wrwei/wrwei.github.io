---
title: Formula sheet
lead: Check the response model, design rank and assignment mechanism before choosing a formula.
---

## Linear estimates {#model}

**[Estimability](module_01_EN.html#estimable).** For $E[Y\mid X]=X\beta$, $c^\mathsf T\beta$ has an unbiased linear estimate $w^\mathsf TY$ exactly when $X^\mathsf Tw=c$ is solvable.

**[Full column rank](module_02_EN.html#variance).** Put $G=X^\mathsf TX$. With conditional covariance $\sigma^2 I_n$,

$$
\hat\beta=G^{-1}X^\mathsf TY,\quad H=XG^{-1}X^\mathsf T,\quad\operatorname{Cov}(\hat\beta\mid X)=\sigma^2G^{-1}.
$$

For $n>p=\operatorname{rank}(X)$ use $s^2=\|(I-H)Y\|^2/(n-p)$. With known covariance shape $\Omega=LL^\mathsf T$ positive definite, first transform the response and design by $L^{-1}$ for [generalised least squares](module_05_EN.html#weights).

## Gaussian errors {#normal}

**[Intervals](module_03_EN.html#prediction).** Under the independent Gaussian model with common variance, let $h=x^\mathsf TG^{-1}x$ for a fixed nonzero design row $x^\mathsf T$. With $t_*=t_{n-p,1-\alpha/2}$ use these pointwise intervals.

| Target | Centre | Half-width |
|---|---|---|
| Mean response | $x^\mathsf T\hat\beta$ | $t_*s\sqrt h$ |
| Independent new response | $x^\mathsf T\hat\beta$ | $t_*s\sqrt{1+h}$ |

**[Nested-model test](module_04_EN.html#nested).** For ranks $p_0<p_1<n$ and independent equal-variance normal errors, under the smaller model

$$
\frac{(\mathrm{RSS}_0-\mathrm{RSS}_1)/(p_1-p_0)}{\mathrm{RSS}_1/(n-p_1)}\sim F_{p_1-p_0,n-p_1}.
$$

## Influence {#checks}

**[Delete one observation](module_05_EN.html#delete).** With leverage $h_i=H_{ii}<1$ and raw residual $e_i$, the deleted residual is $e_i/(1-h_i)$. For $s>0$, Cook's distance is $D_i=e_i^2 h_i/[p s^2(1-h_i)^2]$.

## Assignment and contrasts {#design}

**[Complete randomisation](module_06_EN.html#precision).** For fixed potential outcomes and uniform allocation of $n_1$ treated among $N=n_1+n_0$ units, finite-population variances have divisor $N-1$.

$$
\operatorname{Var}(\hat\tau)=S_1^2/n_1+S_0^2/n_0-S_\tau^2/N.
$$

**[Two factors](module_07_EN.html#coding).** For $\mu_{ab}=\beta_0+a\beta_A+b\beta_B+ab\beta_{AB}$ with $a,b\in\{-1,1\}$, average A effect $=2\beta_A$, factorial interaction effect $=2\beta_{AB}$ and difference of differences $=4\beta_{AB}$.

**[Paired study](module_08_EN.html#interval).** For $b>1$ independent identically distributed normal differences use $\bar D\pm t_{b-1,1-\alpha/2}s_D/\sqrt b$ for their mean. A [sharp-null randomisation test](module_08_EN.html#randomisation) instead enumerates the assignments permitted by the design.
