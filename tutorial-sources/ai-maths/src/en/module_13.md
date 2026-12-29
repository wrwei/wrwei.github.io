---
title: "Importance ratios: PPO's clipped update and estimating KL"
part: 6
minutes: 80
needs: Modules 3 and 12
lead: Reuse answers sampled from an older policy, and measure how far the new policy has moved.
goals:
  - Reweight samples from $\pi_{\rm old}$ with $\rho=\pi_\theta/\pi_{\rm old}$, and compute PPO's clipped objective in each of its four cases
  - Estimate $D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$ from samples with $k_1=-\ln u$ and $k_3=u-\ln u-1$, where $u=\pi_{\rm ref}/\pi_\theta$
  - Explain why $k_3$ is never negative, and what changes when the samples come from an older policy
---

## Reuse samples from an older policy {#ratio}

As in Module 12, take a finite set of answers with differentiable positive policy probabilities. Generating answers can be expensive when training on rewards. PPO therefore samples a batch, freezes the policy that produced it as $\pi_{\rm old}$, and takes several gradient steps on the same batch. After the first step the answers no longer come from the policy being trained, $\pi_\theta$. An expectation under one distribution can be computed from samples of another by reweighting:
$$
\mathbb E_{y\sim\pi_\theta}[f(y)]=\sum_{y:\,\pi_{\rm old}(y)>0}\pi_{\rm old}(y)\,\frac{\pi_\theta(y)}{\pi_{\rm old}(y)}\,f(y)=\mathbb E_{y\sim\pi_{\rm old}}\big[\rho(y)\,f(y)\big],\qquad \rho=\frac{\pi_\theta}{\pi_{\rm old}},
$$
provided $\pi_{\rm old}$ is positive wherever $\pi_\theta$ is. This is **importance sampling**, and $\rho$ is the **importance ratio**. Here $\pi_{\rm old}(y)$ and the advantage $A=R(y)-b$ with an answer-independent baseline are numbers recorded with the batch; only $\pi_\theta(y)$, in the numerator of $\rho$, carries a gradient. At $\theta=\theta_{\rm old}$ every ratio is 1, and the gradient of the surrogate $\mathbb E_{\pi_{\rm old}}[\rho A]$ is the policy gradient of [Module 12](module_12_EN.html#baseline). Large changes in answer probabilities can produce widely dispersed ratios and noisy estimates.

PPO clips the objective to discourage large updates. For an answer with advantage $A$, its contribution to the objective being maximised is given below. For a single token use the conditional probability ratio at the recorded prefix. That ratio alone leaves the distribution of prefixes unchanged.
$$
L=\min\big(\rho A,\ \operatorname{clip}(\rho,1-\epsilon,1+\epsilon)\,A\big),
$$
with $0<\epsilon<1$, for example $\epsilon=0.2$. When $A>0$ the objective stops rewarding increases of $\rho$ beyond $1+\epsilon$; when $A<0$ it stops rewarding decreases below $1-\epsilon$. Taking the minimum makes the objective pessimistic: clipping can remove an incentive to move further, never a penalty. Clipping is not a hard limit either: other samples and shared parameters can still move a clipped ratio.

::: example The four cases
With $\epsilon=0.2$: $\rho=1.5$ and $A=+1$ give $\min(1.5,1.2)=1.2$, flat in $\rho$. $\rho=0.5$ and $A=-1$ give $\min(-0.5,-0.8)=-0.8$, also flat. $\rho=0.5$ and $A=+1$ give $\min(0.5,0.8)=0.5$, not flat: an answer the policy has made less likely despite a positive advantage keeps the full slope. And $\rho=1.5$ with $A=-1$ gives $\min(-1.5,-1.2)=-1.5$: an answer the policy has already over-promoted still pays the full, unclipped penalty.
```check
def L(rho, A, e=Rational(1,5)):
    return Min(rho*A, Max(Min(rho, 1 + e), 1 - e)*A)
same(L(Rational(3,2), 1), Rational(6,5))
same(L(Rational(1,2), -1), -Rational(4,5))
same(L(Rational(1,2), 1), Rational(1,2))
same(L(Rational(3,2), -1), -Rational(3,2))
```
:::

::: widget name=ppo-clip
With $\epsilon=0.2$, compare the left and right slopes at $\rho=1.2$ for $A=1$ and at $\rho=0.8$ for $A=-1$. At each of these corners the slopes differ, so there is no derivative there. Keep $A=1$ and move $\rho$ beyond $1+\epsilon$: the orange curve goes flat. Set $A=-1$ and move $\rho$ below $1-\epsilon$. Then, still with $A=-1$, move $\rho$ above $1+\epsilon$. Which side of the band keeps the full slope, and why?
:::

## Estimate KL from samples {#kl}

Post-training also keeps the policy near a reference model with a penalty $\beta D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$. The sum over all possible answers is out of reach, so the divergence is estimated from the sampled answers. With $u=\pi_{\rm ref}(y)/\pi_\theta(y)$ for a sample $y\sim\pi_\theta$, two estimators are common:
$$
k_1=-\ln u=\ln\frac{\pi_\theta(y)}{\pi_{\rm ref}(y)},\qquad k_3=u-\ln u-1.
$$
Suppose the two policies give positive probability to the same answers. Then $\mathbb E[k_1]=D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$ by definition, and $\mathbb E[u]=\sum_{y:\,\pi_\theta(y)>0}\pi_{\rm ref}(y)=1$, so $\mathbb E[k_3]=\mathbb E[k_1]$: both are unbiased. A single $k_1$ can be negative, although the divergence never is. A single $k_3$ cannot, because $\ln u\le u-1$ for every $u>0$. At a fixed prefix, substituting next-token probabilities estimates the conditional KL divergence. To recover the full answer KL in expectation, sum these contributions along a current-policy answer, including the stopping decision when it is part of the model. This follows by expanding the log probability ratio with the chain rule.

These expectations use the current policy. Unweighted answers reused from $\pi_{\rm old}$ estimate $\mathbb E_{\pi_{\rm old}}[k]$ instead. Weighting each whole answer by $\rho$ restores $\mathbb E_{\pi_\theta}[k]$ under the support condition above.

An unbiased value estimate need not give an unbiased gradient when samples are held fixed. For one answer, $\nabla_\theta k_3=(1-u)\nabla_\theta\ln\pi_\theta(y)$. Averaging under the current policy gives
$$
\mathbb E_{\pi_\theta}[\nabla_\theta k_3]=-\mathbb E_{\pi_{\rm ref}}[\nabla_\theta\ln\pi_\theta(y)]=\nabla_\theta D_{\rm KL}(\pi_{\rm ref}\|\pi_\theta).
$$
The KL arguments are reversed. Differentiating the original expectation would also account for how the sampling probabilities change. The same calculation for a token concerns the conditional distributions at a fixed prefix.

::: example Three answers
$\pi_\theta=(0.5,0.3,0.2)$ and $\pi_{\rm ref}=(0.4,0.4,0.2)$ give $D_{\rm KL}\approx0.0253$. The ratios are $u=(0.8,4/3,1)$, so $k_1$ takes the values $0.223$, $-0.288$ and $0$, and $k_3$ the values $0.023$, $0.046$ and $0$. Weighted by $\pi_\theta$, both average $0.0253$. If $\pi_\theta$ is a softmax of three logits, the gradient of $k_3$ averages $\pi_\theta-\pi_{\rm ref}=(0.1,-0.1,0)$, while the gradient of the divergence itself, $\pi_\theta(a)\big(\ln\frac{\pi_\theta(a)}{\pi_{\rm ref}(a)}-D_{\rm KL}\big)$ in coordinate $a$, is about $(0.099,-0.094,-0.005)$.
```check
pt = [Rational(1,2), Rational(3,10), Rational(1,5)]
pr = [Rational(2,5), Rational(2,5), Rational(1,5)]
kl = sum(p*log(p/q) for p, q in zip(pt, pr))
rounds(kl, "0.0253")
u = [q/p for p, q in zip(pt, pr)]
k1 = [-log(v) for v in u]
k3 = [v - log(v) - 1 for v in u]
rounds(k1[0], "0.223")
rounds(k1[1], "-0.288")
rounds(k3[0], "0.023")
rounds(k3[1], "0.046")
same(sum(p*k for p, k in zip(pt, k1)), kl)
same(sum(p*k for p, k in zip(pt, k3)), kl)
g3 = [sum(pt[j]*(1 - u[j])*((1 if i == j else 0) - pt[i]) for j in range(3)) for i in range(3)]
same(g3, [Rational(1,10), -Rational(1,10), 0])
same(g3, [p - q for p, q in zip(pt, pr)])
g = [p*(log(p/q) - kl) for p, q in zip(pt, pr)]
rounds(g[0], "0.099")
rounds(g[1], "-0.094")
rounds(g[2], "-0.005")
t1, t2, t3 = symbols('t1 t2 t3')
Zs = exp(t1) + exp(t2) + exp(t3)
D = sum(exp(ti)/Zs*log(exp(ti)/Zs/q) for ti, q in zip((t1, t2, t3), pr))
point = {t1: log(pt[0]), t2: log(pt[1]), t3: log(pt[2])}
same([diff(D, ti).subs(point) for ti in (t1, t2, t3)], g)
```
:::

::: compute Clip, then compare the estimators
Print the clipped objective at several ratios, then the mean and variance of $k_1$ and $k_3$ under $\pi_\theta$ for the example above.
```python
from math import log

def clipped(rho, A, eps=0.2):
    return min(rho * A, max(min(rho, 1 + eps), 1 - eps) * A)

for rho in (0.5, 0.8, 1.0, 1.2, 1.5):
    print(f"rho={rho}: A=+1 -> {clipped(rho, 1):+.2f}, A=-1 -> {clipped(rho, -1):+.2f}")

p_theta, p_ref = (0.5, 0.3, 0.2), (0.4, 0.4, 0.2)
estimators = (("k1", lambda u: -log(u)), ("k3", lambda u: u - log(u) - 1))
for name, k in estimators:
    values = [k(q / p) for p, q in zip(p_theta, p_ref)]
    mean = sum(p * v for p, v in zip(p_theta, values))
    var = sum(p * (v - mean) ** 2 for p, v in zip(p_theta, values))
    print(f"{name}: mean {mean:.4f}, variance {var:.5f}")
```
```output
rho=0.5: A=+1 -> +0.50, A=-1 -> -0.80
rho=0.8: A=+1 -> +0.80, A=-1 -> -0.80
rho=1.0: A=+1 -> +1.00, A=-1 -> -1.00
rho=1.2: A=+1 -> +1.20, A=-1 -> -1.20
rho=1.5: A=+1 -> +1.20, A=-1 -> -1.50
k1: mean 0.0253, variance 0.04909
k3: mean 0.0253, variance 0.00025
```
:::

In this example the variance of $k_3$ is about 0.5% of the variance of $k_1$. For $u$ near 1 the linear term in $-\ln u$ cancels in $k_3$. The variance reduction depends on how the ratios are distributed.

## In the AI series {#ai}

[Module 9](../ai/module_09_EN.html#s6) of the AI series applies the clipped update token by token in "PPO's clipped update" and runs it in "Four models and a generation loop". Its [GRPO section](../ai/module_09_EN.html#s9) uses $k_3$ in "Estimate reference KL carefully" and discusses the old-policy approximation.

[Module 10 of the Reinforcement Learning series](../rl/module_10_EN.html#ppo) runs PPO as a complete algorithm on a small problem, with and without clipping, and explains its diagnostics.

## Exercises {#exercises}

:::: exercise Four clipped values {#ex-13-1} ★
With $\epsilon=0.2$, compute $L$ for $(\rho,A)=(0.7,2)$, $(0.7,-2)$, $(1.3,0.5)$ and $(1.3,-0.5)$. Which are flat in $\rho$?
::: solution
$\min(1.4,1.6)=1.4$; $\min(-1.4,-1.6)=-1.6$; $\min(0.65,0.6)=0.6$; $\min(-0.65,-0.6)=-0.65$. The second and third use the clipped term outside the band, so they are flat.
```check
def L(rho, A, e=Rational(1,5)):
    return Min(rho*A, Max(Min(rho, 1 + e), 1 - e)*A)
same([L(Rational(7,10), 2), L(Rational(7,10), -2), L(Rational(13,10), Rational(1,2)), L(Rational(13,10), -Rational(1,2))],
     [Rational(7,5), -Rational(8,5), Rational(3,5), -Rational(13,20)])
```
:::
::::

:::: exercise One sample {#ex-13-2} ★★
A sampled answer has $\pi_\theta(y)=0.2$ and $\pi_{\rm ref}(y)=0.5$. Compute $k_1$ and $k_3$.
::: solution
$u=2.5$, so $k_1=-\ln2.5\approx-0.916$ and $k_3=2.5-\ln2.5-1\approx0.584$. The sample is one the reference prefers, and $k_1$ alone would lower the KL estimate.
```check
rounds(-log(Rational(5,2)), "-0.916")
rounds(Rational(5,2) - log(Rational(5,2)) - 1, "0.584")
```
:::
::::

:::: exercise Why $k_3$ works {#ex-13-3} ★★★
Take $0<p,q<1$. For two answers with $\pi_\theta=(p,1-p)$ and $\pi_{\rm ref}=(q,1-q)$, show that $\mathbb E_{\pi_\theta}[k_3]=D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$. Then show that $g(u)=u-\ln u-1$ is never negative.
::: solution
The terms $p\cdot q/p+(1-p)(1-q)/(1-p)=1$ cancel the two $-1$ terms weighted by $p$ and $1-p$, leaving $-p\ln(q/p)-(1-p)\ln\big((1-q)/(1-p)\big)$, which is the divergence. For $g$: $g(1)=0$, $g'(u)=1-1/u$ is zero only at $u=1$, and $g''(u)=1/u^2>0$, so $u=1$ is the minimum.
```check
p_, q_, u_ = symbols('p_ q_ u_', positive=True)
Ek3 = p_*(q_/p_ - log(q_/p_) - 1) + (1 - p_)*((1 - q_)/(1 - p_) - log((1 - q_)/(1 - p_)) - 1)
KL2 = p_*log(p_/q_) + (1 - p_)*log((1 - p_)/(1 - q_))
same(Ek3.subs({p_: Rational(3,10), q_: Rational(1,2)}), KL2.subs({p_: Rational(3,10), q_: Rational(1,2)}))
same(expand_log(Ek3 - KL2, force=True), 0)
g = u_ - log(u_) - 1
same(g.subs(u_, 1), 0)
same(diff(g, u_), 1 - 1/u_)
same(diff(g, u_, 2), 1/u_**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does PPO need importance ratios?
- [ ] To clip the rewards
- [x] Its later gradient steps reuse answers sampled from an older policy
- [ ] To normalise the advantages within a group
> $\mathbb E_{\pi_\theta}[f]=\mathbb E_{\pi_{\rm old}}[\rho f]$.

? With $\epsilon=0.2$, $A>0$ and $\rho=1.5$, what does the clipped objective do?
- [x] It stays at $1.2A$, so it gives no reason to raise $\rho$ further
- [ ] It penalises the answer
- [ ] It uses $1.5A$
> Above $1+\epsilon$ the minimum is the clipped term, which does not depend on $\rho$.

? Why is $k_3$ never negative?
- [ ] Because $u\le1$
- [x] Because $\ln u\le u-1$ for every $u>0$
- [ ] Because the samples come from the reference policy
> $k_3=u-\ln u-1\ge0$, with equality only at $u=1$.
```
