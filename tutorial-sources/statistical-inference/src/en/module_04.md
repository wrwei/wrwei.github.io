---
title: Estimation and risk
part: 2
minutes: 110
needs: Modules 1–3, conditional expectation and squared error
lead: What is the probability of recording no faults tomorrow? Use conditioning and completeness to build a best unbiased estimator, then ask how allowing bias changes the choice.
goals:
  - Compare estimators by risk over a model
  - Construct a uniformly minimum variance unbiased estimator by conditioning
  - Prove a minimax claim by matching a Bayes lower bound
---

## Choose a criterion before choosing a formula {#loss}

An operator tracks independent daily fault counts $X_i\sim\operatorname{Poisson}(\lambda)$ with the same unknown $\lambda>0$. The operator wants the probability of a quiet day, $g(\lambda)=e^{-\lambda}$. Two proposals look natural. Report the fraction of quiet days in the sample. Or estimate the mean count and substitute it into the exponential. They can disagree even when the model is exactly right.

An estimator $D=D(X)$ is a rule specified without access to the unknown parameter. Under **squared error loss** the risk at $\theta$ is the expected loss over repeated samples from $P_\theta$. With finite second moments, subtract and add $E_\theta[D]$ and expand. The cross term vanishes, giving

$$
R(\theta,D)=E_\theta[(D-g(\theta))^2]=\operatorname{Var}_\theta(D)+\big(E_\theta[D]-g(\theta)\big)^2.
$$

An **unbiased** rule has zero bias at every parameter, so its risk equals its variance. We can compare unbiased rules at every point, minimise a worst-case risk or average the risks against a probability law on parameters. These are different criteria. A rule tuned to a particular point can perform badly elsewhere.

## Average away a source of error {#improve}

Let $T$ be sufficient for the model. For any square-integrable estimator $D$, take a version $D^*=E_\theta[D\mid T]$ that is the same function of $T$ for all $\theta$. Sufficiency supplies this common version by integrating the rule against the parameter-free conditional distribution. The common version matters. If the average requires the unknown parameter, there may be no way to compute it from the data.

::: theorem Rao–Blackwell improvement under squared error
Conditioning as above preserves the mean at every parameter, and

$$
R(\theta,D)=R(\theta,D^*)+E_\theta[(D-D^*)^2].
$$

The improvement is strict at precisely those parameters where the two rules differ with positive probability.
:::

**Proof.** The tower property gives the mean. In the expansion $D-g(\theta)=(D-D^*)+(D^*-g(\theta))$, the first summand has conditional mean zero given $T$ and the second is known given $T$. Their product has mean zero by [conditional orthogonality](../measure-probability/module_04_EN.html#prediction). Squaring and averaging proves the identity. This argument also improves biased estimators while preserving their bias.

Now suppose $T$ is also [complete](module_03_EN.html#complete) and an unbiased square-integrable function $U(T)$ of it estimates $g(\theta)$. For **any** other unbiased square-integrable rule $D$, its conditional average $D^*$ is another such function. Completeness applied to $D^*-U(T)$ makes the two agree almost surely under every law. The risk identity therefore compares $U(T)$ with all unbiased competitors at once.

This is the **Lehmann–Scheffé theorem**. The resulting rule is the uniformly minimum variance unbiased estimator, abbreviated UMVU. The equality condition above gives uniqueness up to null sets. Neither completeness nor sufficiency alone promises that an unbiased rule exists.

## Estimate the probability of no faults {#quiet}

::: example Condition even a very crude rule
Observe $n\ge2$ counts. The indicator $D=\mathbf1\{X_1=0\}$ is unbiased for the quiet-day probability. It discards all but one day. The total $T=\sum_i X_i$ is sufficient by [factorisation](module_02_EN.html#counts) and complete because it has a Poisson distribution with mean $n\lambda$ ranging over all positive values. Given $T=t$, each of the $t$ faults is allocated uniformly and independently to one of the $n$ days in the conditional multinomial model. Thus

$$
U(T)=P_\lambda(X_1=0\mid T)=\left(1-\frac1n\right)^T.
$$

Conditioning the empirical fraction of quiet days produces exactly the same answer by symmetry. For counts $(0,1,3,0)$ the empirical fraction is $1/2$, the conditional estimate is $81/256$ and the plug-in estimate is $e^{-1}$. Allocations $(1,1,1,1)$ and $(4,0,0,0)$ have the same total but give very different empirical fractions. The conditional estimate averages over all such allocations with their correct weights.
```check
same((1-Rational(1,4))**4,Rational(81,256))
same(exp(-Rational(4,4)),exp(-1))
same(sum(binomial(4,k_)*(Rational(1,4))**k_*(Rational(3,4))**(4-k_) for k_ in [0]),Rational(81,256))
```
:::

To compare risks, use the probability generating function $E_\lambda[z^T]=\exp(n\lambda(z-1))$. Put $q=1-1/n$. Inserting $q$ and $q^2$ gives the first two moments of the conditional estimate, hence

$$
E_\lambda[U]=e^{-\lambda},\qquad R(\lambda,U)=e^{-2\lambda}\big(e^{\lambda/n}-1\big).
$$

The empirical fraction has risk $e^{-\lambda}(1-e^{-\lambda})/n$ by independence. The plug-in rule $V=e^{-T/n}$ has mean $\exp(n\lambda(e^{-1/n}-1))>e^{-\lambda}$ since $e^x>1+x$ for nonzero $x$. For its risk we need both moments. A smaller variance can compensate for a nonzero bias.

::: compute Calculate risks without sampling
Use the exact generating function for the plug-in moments as well. Find a pair of rates where the ranking reverses for four observed days.
```python
from math import exp, expm1

n = 4
for rate in (0.1, 0.5, 1, 2, 4):
    target = exp(-rate)
    empirical = target*(1-target)/n
    umvu = target**2*expm1(rate/n)
    first = exp(n*rate*expm1(-1/n))
    second = exp(n*rate*expm1(-2/n))
    plugin = second-2*target*first+target**2
    print(f"{rate:3.1f} {empirical:.6f} {umvu:.6f} {plugin:.6f}")
```
```output
0.1 0.021527 0.020726 0.016669
0.5 0.059663 0.048983 0.043732
1.0 0.058136 0.038439 0.038856
2.0 0.029255 0.011882 0.015141
4.0 0.004495 0.000576 0.001116
```
The columns give the rate, risk of the empirical fraction, risk of the UMVU rule and risk of the plug-in rule. At low rates the plug-in rule can win. At higher rates its bias and variation together can cost more. The optimality statement concerns the entire class of unbiased rules only.
:::

## What can be guaranteed without unbiasedness? {#minimax}

Consider $K\sim\operatorname{Binomial}(n,p)$ with $0\le p\le1$. We want to minimise $\sup_p R(p,D)$ for estimating $p$. This is the **minimax** criterion. Any probability distribution $\pi$ on parameters gives a lower bound on the worst risk of every candidate, since

$$
\sup_p R(p,D)\ \ge\ \int R(p,D)\,\pi(dp)\ \ge\ \inf_F\int R(p,F)\,\pi(dp).
$$

A rule attaining the rightmost infimum is a **Bayes rule** for this prior. If it has constant risk, the inequalities become equalities for that rule. No competitor can improve its worst risk. We can search for a prior to make the proof work without claiming the physical parameter was actually drawn from it.

::: example Construct a constant-risk Bayes rule
Choose a prior density proportional to $p^{a-1}(1-p)^{a-1}$ for $a>0$. Multiplying by the binomial likelihood gives a posterior density proportional to $p^{k+a-1}(1-p)^{n-k+a-1}$ given $K=k$. Under squared error the posterior mean minimises expected loss given the data by the same square expansion used above. For this beta density it gives

$$
D_a(K)=\frac{K+a}{n+2a}.
$$

To see the mean formula, integrate the derivative of $p^{k+a}(1-p)^{n-k+a}$ from zero to one. The boundary values vanish, leaving the posterior expectation of $(k+a)-(n+2a)p$ equal to zero. Now compute variance and bias directly from the binomial moments.

$$
R(p,D_a)=\frac{np(1-p)+a^2(1-2p)^2}{(n+2a)^2}.
$$

Choosing $a=\sqrt n/2$ cancels both varying terms. Risk becomes $1/(4(1+\sqrt n)^2)$ at every parameter. For $n=9$ this is $1/64$ versus the worst risk $1/36$ of the sample proportion. At $p=0$ the proportion wins with zero risk. Minimax optimality need not give optimality point by point.
```check
nn_,aa_,pp_=symbols('nn_ aa_ pp_', positive=True)
risk_=(nn_*pp_*(1-pp_)+aa_**2*(1-2*pp_)**2)/(nn_+2*aa_)**2
same((nn_*pp_+aa_)/(nn_+2*aa_)-pp_,aa_*(1-2*pp_)/(nn_+2*aa_))
same(risk_.subs(aa_,sqrt(nn_)/2),1/(4*(1+sqrt(nn_))**2))
same(risk_.subs({nn_:9,aa_:Rational(3,2)}),Rational(1,64))
same(risk_.subs({nn_:9,aa_:0,pp_:Rational(1,2)}),Rational(1,36))
same(nn_*(1-1/nn_)**2-nn_, -2+1/nn_)
```
:::

## Exercises {#exercises}

:::: exercise A risk reduction in numbers {#ex-4-1} ★
At $\lambda=1$ with $n=4$ days, find the reduction in risk from the first-day indicator to the conditional rule.
::: solution
Subtracting the conditional risk from the variance of the Bernoulli indicator gives $e^{-1}-e^{-7/4}\approx0.1941$. This is also the mean squared distance between the two rules.
```check
same(exp(-1)*(1-exp(-1))-exp(-2)*(exp(Rational(1,4))-1),exp(-1)-exp(-Rational(7,4)))
rounds(exp(-1)-exp(-Rational(7,4)),"0.1941")
```
:::
::::

:::: exercise Estimate the probability of exactly one fault {#ex-4-2} ★★
Use the first day to construct a UMVU estimator for $\lambda e^{-\lambda}$ from $n\ge2$ independent days. Evaluate at $n=4,T=4$.
::: solution
Condition the indicator of $X_1=1$ on the total. Given $T=t$, the first count is binomial with $t$ trials and probability $1/n$. For $t\ge1$ the estimate is $(t/n)(1-1/n)^{t-1}$, with value zero for zero faults. It equals $27/64$ at the requested data. Completeness and sufficiency give optimality.
```check
same(binomial(4,1)*Rational(1,4)*(1-Rational(1,4))**3,Rational(27,64))
```
:::
::::

:::: exercise Can a finite binomial experiment estimate every target without bias? {#ex-4-3} ★★★
For fixed $n$ and all $0<p<1$, can an unbiased rule based on $K$ estimate $1/p$?
::: solution nocheck
Every finite-valued function of the count has an expectation polynomial in $p$ of degree at most $n$. This polynomial stays bounded near zero while $1/p$ diverges. There is no such rule, even though the count is complete and sufficient.
:::
::::

## Check yourself {#quiz}

```quiz
? Why must a conditional improvement be expressible without the unknown parameter?
- [ ] To make the conditional law continuous
- [x] To give a computable rule on the observed sample
- [ ] To ensure zero bias for every initial rule
> Sufficiency supplies a common conditional law. The initial bias is preserved.

? Which rule is UMVU for the quiet-day probability?
- [ ] $e^{-T/n}$
- [ ] The first-day indicator
- [x] $(1-1/n)^T$
> Conditioning the indicator on the complete sufficient total gives this formula.

? What property makes the Bayes lower bound exact for the minimax problem above?
- [x] The chosen Bayes rule has constant risk
- [ ] The prior is always uniform
- [ ] The sample proportion is unbiased
> The maximum and the prior average of a constant coincide.
```
