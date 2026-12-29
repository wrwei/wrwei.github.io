---
title: Formula sheet
lead: Check the conditioning variables and prediction unit before choosing a distribution.
---

## From a joint law to a predictive law {#laws}

**[Bayes' rule](module_01_EN.html#conditioning).** With probability prior $\Pi$, sampling density $f_\theta(x)$ relative to a fixed measure and finite positive marginal density $m(x)=\int f_\theta(x)\Pi(d\theta)$,

$$
\Pi(d\theta\mid x)=\frac{f_\theta(x)}{m(x)}\Pi(d\theta),\qquad P(Y\in C\mid x)=\int P(Y\in C\mid x,\theta)\Pi(d\theta\mid x).
$$

Drop $x$ from the inner predictive probability only under the corresponding conditional independence. Posterior odds equal prior odds multiplied by the ratio of marginal data densities in the same model order.

**[Beta–binomial](module_02_EN.html#prediction).** For $k$ defects among $n$ conditionally independent items with common probability $p\sim\operatorname{Beta}(a,b)$, let $A=a+k$, $B=b+n-k$, $S=A+B$, $u=A/S$. The posterior is $\operatorname{Beta}(A,B)$. For $m$ more items with this same probability,

$$
P(J=j\mid k)=\binom mj\frac{(A)_j(B)_{m-j}}{(S)_m},\qquad E[J\mid k]=m u,\qquad\operatorname{Var}(J\mid k)=m u(1-u)\frac{S+m}{S+1}.
$$

Here $(a)_j=\prod_{i=0}^{j-1}(a+i)$ and the empty product equals one. The prior predictive law uses the original shapes.

**[Gamma–Poisson](module_02_EN.html#rate).** With a shape–rate prior $\operatorname{Gamma}(a,b)$, observing $k$ events over exposure $t$ at common Poisson intensity gives $\operatorname{Gamma}(a+k,b+t)$. For future exposure $v$, set $A=a+k,B=b+t$. The predictive mean is $vA/B$ and variance is $vA/B+v^2A/B^2$.

## Prior, loss and sensitivity {#choices}

**[Coordinates](module_03_EN.html#scale).** For log odds $z=\log(p/(1-p))$, the parameter density becomes $\pi_Z(z)=\pi_P(p(z))p(z)(1-p(z))$. The likelihood is composed with the inverse map. A constant density on all log odds has infinite mass.

**[Mixture prior](module_03_EN.html#mixture).** With prior component weights $w_h$ and component predictive densities $m_h(x)$, the posterior component weights are proportional to $w_hm_h(x)$. Average updated component laws using these new weights.

**[Actions](module_04_EN.html#actions).** Minimise $E[L(a,Y)\mid x]$. With appropriate finite moments, squared loss selects the mean and absolute loss a median. Underestimation cost $c_u>0$ and overestimation cost $c_o>0$ per unit select a quantile at $c_u/(c_u+c_o)$. To avoid a loss $D>0$ on an event with posterior predictive probability $q$, paying $C$ for complete prevention is preferred if $C<Dq$.

## Replication, pooling and simulation {#evaluation}

**[Predictive check](module_05_EN.html#replicate).** For a statistic where high values are a concern, calculate $P(T(Y^{\mathrm{rep}})\ge T(y)\mid y)$. Preserve the sampling plan. A posterior tail area has no automatic uniform calibration.

**[Partial pooling](module_06_EN.html#shrink).** For fixed $h=(\mu,\kappa)$ and $p_i\mid h\sim\operatorname{Beta}(\mu\kappa,(1-\mu)\kappa)$, independent binomial inspection within batch $i$ yields posterior mean $(\kappa\mu+y_i)/(\kappa+n_i)$. A fresh batch has conditional mean $\mu$. Average either expression over the hyperparameter posterior.

**[Metropolis–Hastings](module_07_EN.html#mh).** For positive target weights $w$ and a proposed move with $Q(i,j)>0$, accept with probability $\min(1,w(j)Q(j,i)/(w(i)Q(i,j)))$. Record the current state at every step, including after a rejection. For a stationary run with autocovariances $\gamma_k$,

$$
\operatorname{Var}(\bar f_N)=\frac1N\left(\gamma_0+2\sum_{k=1}^{N-1}(1-k/N)\gamma_k\right).
$$

**[Predictive scoring](module_08_EN.html#score).** For a count distribution $s$ issued before observing $j$, the logarithmic loss is $-\log s_j$. Expected loss is uniquely minimised by the true predictive distribution. Lower realised loss on one batch is only one observation.
