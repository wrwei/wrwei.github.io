---
title: Formula sheet
lead: Write down the observation law and target before using a bound, a likelihood ratio or a pivot.
---

## Identifiability and reduction {#reduction}

**[Identifiability](module_01_EN.html#model).** A target is identifiable when $P_\theta=P_\eta$ implies $g(\theta)=g(\eta)$. For two target values separated by $\Delta$, write $d=\sup_A\lvert P_0(A)-P_1(A)\rvert$. The worst of the two squared error risks is at least $\Delta^2(1-d)/8$. If the laws coincide the midpoint argument strengthens the bound to $\Delta^2/4$.

**[Sufficiency](module_02_EN.html#sufficient).** In the countable model, $T$ is sufficient exactly when $f_\theta(x)=h(x)g_\theta(T(x))$ with nonnegative factors. The parameter-dependent factor cancels when normalising over a fibre. For densities use the [conditional expectation argument](module_02_EN.html#continuous) and check domination.

**[Exponential family](module_03_EN.html#form).** For $f_\eta=h\exp(\eta T-A(\eta))$ and an interior natural parameter, $E_\eta T=A'(\eta)$ and $\operatorname{Var}_\eta T=A''(\eta)$. An allowed natural parameter set containing an open interval ensures completeness for this scalar family. For independent copies, replace $T$ by $\sum_i T_i$ and $A$ by $nA$.

## Risk and information {#errors}

**[Conditioning](module_04_EN.html#improve).** For square-integrable estimators and sufficient $T$, choose a common $D^*=E_\theta[D\mid T]$. Under squared error

$$
R(\theta,D)=\operatorname{Var}_\theta D+(E_\theta D-g(\theta))^2=R(\theta,D^*)+E_\theta[(D-D^*)^2].
$$

If $T$ is also complete and $D$ unbiased, $D^*$ is UMVU. For minimax risk, every prior average of risk bounds the corresponding worst risk from below. A constant-risk [Bayes rule](module_04_EN.html#minimax) for a probability prior therefore achieves minimax risk.

**[Information bound](module_05_EN.html#bound).** With common positive support, the derivative and integrability conditions of Module 5 and positive finite information, put $m(\theta)=E_\theta D$. For the full data density $f_\theta$,

$$
S=\partial_\theta\log f_\theta,\qquad E_\theta S=0,\qquad I=E_\theta S^2=-E_\theta[\partial_\theta^2\log f_\theta],\qquad \operatorname{Var}_\theta D\ge m'(\theta)^2/I.
$$

Information adds for independent samples. With a vector parameter and positive definite $I=E_\theta[SS^\top]$, the lower bound for a scalar rule becomes $\nabla m^\top I^{-1}\nabla m$.

**[Likelihood limits](module_06_EN.html#local).** For a consistent interior maximum in the regular independent identically distributed scalar model with the local smoothness bounds in Module 6, let $I_0$ be one-observation information at the truth. Then

$$
\sqrt n(\widehat\theta_n-\theta_0)\xrightarrow{d}N(0,I_0^{-1}),\qquad 2(\ell_n(\widehat\theta_n)-\ell_n(\theta_0))\xrightarrow{d}\chi_1^2.
$$

For a differentiable transform, multiply the limiting variance by $g'(\theta_0)^2$. A zero derivative may require another scale.

## Decisions and repeated coverage {#tests}

**[Simple hypotheses](module_07_EN.html#np).** For a threshold $c\ge0$, reject at $f_1>cf_0$ and do not reject at $f_1<cf_0$. Allocate any remaining level on the equality set. A size $\alpha$ rule of this form maximises power against $f_1$ among tests of level $\alpha$. Inverting a family of level $\alpha$ point tests gives coverage at least $1-\alpha$.

**[Exponential lifetimes](module_08_EN.html#stopping).** For independent common-rate lifetimes, write $D$ for failures and $W$ for total time at risk. Under either design in Module 8, $L(\lambda)\propto\lambda^D e^{-\lambda W}$. For $D>0$ the fit is $D/W$.

- At fixed time $c$, $D\sim\operatorname{Binomial}(n,1-e^{-\lambda c})$. Invert binomial tails and map a probability $q$ to $-\log(1-q)/c$.
- At the planned failure number $r$, $\lambda W\sim\operatorname{Gamma}(r,1)$. Divide equal-tail quantiles by $W$ for the exact interval. Complete lifetimes are the case $r=n$.
