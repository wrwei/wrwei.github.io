---
title: Credible sets and decisions under loss
part: 2
minutes: 105
needs: Modules 1–3, quantiles, conditional expectation and differentiation
lead: A posterior can justify several reports and several actions. Compare credible sets, derive a decision from a specified loss and calculate the most one more observation is worth.
goals:
  - Construct equal-tail and highest-density sets and compare their interpretations
  - Derive optimal actions for squared, absolute and asymmetric loss
  - Use a predictive distribution to price an inspection and an extra observation
---

## What does a probability interval claim? {#sets}

A posterior **credible set** $C(x)$ at probability $1-\alpha$ satisfies $\Pi(C(x)\mid x)\ge1-\alpha$. It describes uncertainty about the parameter conditional on the observed record and the specified joint model. Many sets can satisfy the same requirement. For a continuous posterior with strictly increasing CDF on its support, the **equal-tail interval** leaves probability $\alpha/2$ below its lower endpoint and the same amount above its upper endpoint.

::: example After an inspection with zero defects
A $\operatorname{Beta}(1,9)$ prior becomes $\operatorname{Beta}(1,19)$ after ten independent items conditional on the batch probability, with zero defects. The posterior CDF is $F(p)=1-(1-p)^{19}$ on $[0,1]$. Its quantile at $u$ is $1-(1-u)^{1/19}$. Thus the 95 percent equal-tail interval is approximately $[0.00133,0.17647]$.

The density decreases on the interval, so the leftmost interval of a given length has the greatest probability. A shortest interval of mass 95 percent is $[0,1-0.05^{1/19}]\approx[0,0.14587]$. Endpoints of zero probability may be included or excluded. Concentrating on the highest-density part of the probability scale leads to a different report.
```check
quant_=lambda z_: 1-(1-z_)**Rational(1,19)
rounds(quant_(Rational(1,40)),"0.00133")
rounds(quant_(Rational(39,40)),"0.17647")
rounds(quant_(Rational(19,20)),"0.14587")
same(integrate(19*(1-x)**18,(x,0,1)),1)
```
:::

More generally, let a **highest posterior density set** $H$ have posterior mass $1-\alpha$, with density at least $c>0$ on $H$ and at most $c$ outside. It may include part of a flat level set. For any competing set $C$ of at least that mass and finite length,

$$
0\le\Pi(C\mid x)-\Pi(H\mid x)\le c\big(\lvert C\setminus H\rvert-\lvert H\setminus C\rvert\big)=c(\lvert C\rvert-\lvert H\rvert).
$$

The inequality bounds the density on the parts belonging to just one set. Hence $H$ has minimum length on this scale. A multimodal density can give several disconnected pieces. An invertible smooth change of coordinates preserves the probability of the transformed set, but the [Jacobian](module_03_EN.html#scale) can change the ordering by density. Equal-tail intervals transform as intervals under continuous strictly monotone coordinate changes.

## Does a credible interval cover on repeated sampling? {#coverage}

For a proper prior and a measurable set rule, the tower property gives a useful identity. Take expectation under the joint model, conditioning first on the parameter and then separately on the data.

$$
\int P_\theta\{\theta\in C(X)\}\,\Pi(d\theta)=P\{\Theta\in C(X)\}=E\big[\Pi(C(X)\mid X)\big].
$$

If the credible set has posterior probability exactly 95 percent almost surely, frequentist coverage **averaged over this prior** is 95 percent. At an individual fixed parameter it may differ greatly. For example, with the same positive beta prior every ten-item equal-tail interval has a strictly positive lower endpoint. There are eleven possible counts. For a true defect probability below the smallest such endpoint, repeated-sample coverage is zero. A [confidence interval](../statistical-inference/module_07_EN.html#invert) guarantee asks for coverage at each parameter in its scope.

## Which number should be reported? {#actions}

For a target $Y$, possibly a parameter or a future outcome, let $L(a,Y)$ be the loss from action $a$. Choose a measurable action minimising the posterior expected loss $\rho(a\mid x)=E[L(a,Y)\mid X=x]$. With integrable losses, averaging these conditional minima gives the minimum joint expected loss. This connects the posterior calculation with the [Bayes risk criterion](../statistical-inference/module_04_EN.html#minimax).

For squared loss and finite second moment, writing $m=E[Y\mid x]$ gives $E[(a-Y)^2\mid x]=(a-m)^2+\operatorname{Var}(Y\mid x)$. The unique optimum over the real line is the posterior mean. For absolute loss with finite first moment, the optimum is any posterior median. To derive the latter and generalise it, consider the asymmetric loss

$$
L(a,Y)=c_u(Y-a)_++c_o(a-Y)_+,\qquad c_u,c_o>0,\qquad z_+=\max(z,0).
$$

Each unit of underestimation costs $c_u$ and each unit of overestimation costs $c_o$. Each loss is convex in the action. Its right derivative equals $c_o$ for $Y\le a$ and $-c_u$ otherwise. Its left derivative uses $Y<a$ instead. The slopes are bounded, so differentiating inside the expectation is valid by domination. The optimality condition that the left derivative be nonpositive and the right nonnegative becomes

$$
P(Y<a\mid x)\le\frac{c_u}{c_u+c_o}\le P(Y\le a\mid x).
$$

This condition handles discrete counts and ties as well. Equal costs yield a median. If shortages cost four times as much as excess stock, choose an 80th percentile of the predictive demand.

## A decision about five new items {#inspect}

Suppose screening costs one unit and prevents a loss of thirty units incurred if at least three of the next five items have defects. No other costs apply in this synthetic model. Denote the predictive event probability by $q$. Screen when $30q>1$, skip when $30q<1$ and allow either action at equality. The threshold came from comparing losses. No credibility level was needed.

::: compute A decision reversed by using a fixed probability
Use the $\operatorname{Beta}(3,17)$ posterior from [Module 2](module_02_EN.html#prediction). Compare the predictive count distribution and the binomial law with the same mean probability. Also find the optimal stock of replacement units under asymmetric loss.
```python
from fractions import Fraction as F
from math import comb, prod

def rising(a, m):
    return prod(range(a, a+m))

n, a, b = 5, 3, 17
u = F(a, a+b)
mixed = [F(comb(n,j)*rising(a,j)*rising(b,n-j), rising(a+b,n))
         for j in range(n+1)]
fixed = [comb(n,j)*u**j*(1-u)**(n-j) for j in range(n+1)]
for name, law in (("mixed", mixed), ("fixed", fixed)):
    q = sum(law[3:])
    action = "screen" if 30*q > 1 else "skip"
    print(name, f"{float(q):.6f} {float(30*q):.6f}", action)
cost = [sum(w*(4*max(j-s,0)+max(s-j,0)) for j, w in enumerate(mixed))
        for s in range(n+1)]
print(" ".join(f"{float(x):.4f}" for x in cost))
print("stock", min(range(n+1), key=cost.__getitem__))
```
```output
mixed 0.042490 1.274704 screen
fixed 0.026612 0.798356 skip
3.0000 1.3938 1.4974 2.2849 3.2525 4.2500
stock 1
```
The first two lines give the event probability and expected loss if screening is skipped. Treating the common probability as fixed puts that loss below one, while the posterior predictive calculation puts it above one. The remaining lines list expected stock losses for quantities zero through five and identify the minimum. These are separate decisions with different losses.
:::

## How much should one extra observation cost? {#information}

If $Z$ is an optional observation before acting, compare optimal conditional losses with and without using it. For a fixed existing record $x$, define the **expected value of sample information** by

$$
V=\min_a E[L(a,Y)\mid x]-E\big[\min_a E[L(a,Y)\mid x,Z]\mid x\big].
$$

Assume minima exist with measurable choices and finite expectations. The second strategy could always ignore the observation, so $V\ge0$. If acquiring the observation incurs a fixed cost and has no other effect on the problem, compare that cost with $V$.

::: example An optional pilot item
Let the current law of $p$ be $\operatorname{Beta}(1,9)$. For one target item, protection costs $0.1$ and prevents a unit loss if it is defective. The current optimal loss is $0.1$, a tie. A separate pilot item sharing the same $p$ has probability $1/10$ of being defective. If it is, the posterior mean becomes $2/11$ and we protect the target. Otherwise the mean becomes $1/11$ and we skip protection. The optimal expected loss after observing the pilot, before paying for it, is

$$
\frac1{10}\frac1{10}+\frac9{10}\frac1{11}=\frac{101}{1100}.
$$

Thus the pilot is worth at most $9/1100$ loss units in this decision. A pilot from an independent batch with unrelated probability and fixed known population law would convey no information about the target item.
```check
after_=Rational(1,10)**2+Rational(9,10)/11
same(after_,Rational(101,1100))
same(Rational(1,10)-after_,Rational(9,1100))
```
:::

## Exercises {#exercises}

:::: exercise Report the posterior mode on two scales {#ex-4-1} ★
For a $\operatorname{Beta}(3,17)$ posterior, find the probability-scale mode and the probability corresponding to the log-odds density mode.
::: solution
The original density is proportional to $p^2(1-p)^{16}$, maximised at $2/18=1/9$. Transforming multiplies it by $p(1-p)$, yielding $p^3(1-p)^{17}$ at the corresponding coordinate, maximised at $3/20$. Thus the density mode depends on the chosen coordinate.
```check
same(diff(2*log(x)+16*log(1-x),x).subs(x,Rational(1,9)),0)
same(diff(3*log(x)+17*log(1-x),x).subs(x,Rational(3,20)),0)
```
:::
::::

:::: exercise A posterior interval for the complementary probability {#ex-4-2} ★★
For the zero-defect data above, transform the equal-tail interval $[l,u]$ for defect probability into an equal-tail interval for the chance of an acceptable item.
::: solution
The map $p\mapsto1-p$ reverses order, exchanging the two tails. The interval becomes $[1-u,1-l]\approx[0.82353,0.99867]$. Each tail still has probability $0.025$.
```check
rounds(1-quant_(Rational(39,40)),"0.82353")
rounds(1-quant_(Rational(1,40)),"0.99867")
```
:::
::::

:::: exercise A quantile decision with ties {#ex-4-3} ★★★
A demand is zero with probability $0.8$ and two with probability $0.2$. Under shortage cost four and excess cost one per unit, which nonnegative real stock levels are optimal?
::: solution
Every $a\in[0,2]$ satisfies the quantile condition at $0.8$. Directly, the expected loss on that interval is $0.8a+0.2\cdot4(2-a)=1.6$. Above two both outcomes incur excess cost and the loss increases. The smallest optimal stock is zero.
```check
same(Rational(4,5)*a+Rational(1,5)*4*(2-a),Rational(8,5))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can an equal-tail set and a shortest set differ?
- [x] The posterior density may be asymmetric
- [ ] A quantile always loses posterior probability
- [ ] A highest-density set must be unbounded
> Equal tails and minimum length impose different conditions.

? Which summary minimises posterior expected absolute error for a real-valued target with finite first moment?
- [ ] The posterior variance
- [ ] The mode on any scale
- [x] A posterior median
> The asymmetric quantile condition reduces to a median for equal costs.

? Why is the expected value of free sample information nonnegative when the action set stays fixed?
- [ ] Every new observation changes the action
- [x] One can always keep the previous action
- [ ] The posterior variance must decrease for every outcome
> The informed strategy may ignore the extra observation.
```
