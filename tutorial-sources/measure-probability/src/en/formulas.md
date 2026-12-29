---
title: Formula sheet
lead: Read each limit together with its hypotheses. A bound proved for one time index may have no uniform version.
---

## Distributions and infinite sequences {#laws}

**[Pushforward and quantiles](module_01_EN.html#quantile).** For nonnegative Borel or integrable $g$, $E[g(X)]=\int g\,dP_X$, where $P_X(B)=P(X\in B)$. For $0<u<1$, $Q_F(u)=\inf\{x:F(x)\ge u\}$ satisfies $Q_F(u)\le x$ exactly when $u\le F(x)$. Hence $Q_F(U)$ has distribution function $F$ for uniform $U$ on $(0,1)$.

**[Borel–Cantelli](module_02_EN.html#infinitely).** The event $A_n$ occurs infinitely often on $\bigcap_m\bigcup_{n\ge m} A_n$. This set has probability zero if $\sum_n P(A_n)<\infty$. For independent events it has probability one if the sum diverges. For independent variables, the [tail sigma-algebra](module_02_EN.html#tail) contains only events of probability zero or one.

## Convergence and integration {#limits}

**[Implications](module_03_EN.html#implications).** Almost sure convergence and $L^p$ convergence for $p\ge1$ each imply convergence in probability. Convergence in probability implies convergence in distribution. For integrable $X_n$ converging in probability to a finite $X$, convergence in $L^1$ is equivalent to uniform integrability,

$$
\lim_{K\to\infty}\sup_n E[\lvert X_n\rvert\mathbf1\{\lvert X_n\rvert>K\}]=0.
$$

**[Conditional expectation](module_04_EN.html#tools).** For $X\in L^1$, $Y=E[X\mid\mathcal G]$ is integrable and $\mathcal G$-measurable with $\int_A Y\,dP=\int_A X\,dP$ for every $A\in\mathcal G$. For $\mathcal H\subseteq\mathcal G$, $E[Y\mid\mathcal H]=E[X\mid\mathcal H]$. If $X\in L^2$ and $Z$ is a square-integrable $\mathcal G$-measurable prediction,

$$
E[(X-Z)^2]=E[(X-Y)^2]+E[(Y-Z)^2].
$$

## Martingales and independent sums {#sums}

**[Martingale convergence](module_05_EN.html#maximal).** For a martingale $M_n$, a uniform $L^1$ bound yields an almost sure finite limit. Uniform integrability adds convergence in $L^1$. A uniform second moment bound yields convergence in $L^2$ as well. For square-integrable martingales, $m>n$ and $\varepsilon>0$,

$$
P\!\left(\max_{n\le k\le m}\lvert M_k-M_n\rvert\ge\varepsilon\right)\le\frac{E[M_m^2]-E[M_n^2]}{\varepsilon^2}.
$$

**[Strong law](module_06_EN.html#truncate).** For independent identically distributed $X_i$, almost sure convergence of the averages to a finite value is equivalent to $E[\lvert X_1\rvert]<\infty$. In that case the limit is $E[X_1]$. For independent square-integrable observations with possibly different laws, $\sum_i\operatorname{Var}(X_i)/i^2<\infty$ suffices for the centred averages to converge almost surely to zero.

**[Characteristic functions](module_07_EN.html#clt).** Define $\varphi_X(t)=E[e^{itX}]$. For independent $X,Y$, $\varphi_{X+Y}=\varphi_X\varphi_Y$. Standardising the sum of independent and identically distributed observations with mean $\mu$ and finite positive variance $\sigma^2$ gives

$$
\frac{\sum_{i=1}^n(X_i-\mu)}{\sigma\sqrt n}\Rightarrow N(0,1),\qquad\varphi_{N(0,1)}(t)=e^{-t^2/2}.
$$

## Reweighting {#density}

**[Changing a law](module_08_EN.html#conditional).** For $P\ll Q$, $L=dP/dQ$ and $P$-integrable $X$, $E_P[X]=E_Q[LX]$. Where the denominator is positive,

$$
E_P[X\mid\mathcal G]=\frac{E_Q[LX\mid\mathcal G]}{E_Q[L\mid\mathcal G]}\quad P\text{-a.s.}
$$

For $N$ independent draws under $Q$, the average of $L\mathbf1_A$ estimates $P(A)$ with variance $(E_Q[L^2\mathbf1_A]-P(A)^2)/N$ when the second moment is finite.
