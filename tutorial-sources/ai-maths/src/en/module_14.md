---
title: Preferences and the best policy near a reference
part: 6
minutes: 80
needs: Modules 2, 3 and 13, and the logistic function
lead: Turn pairwise preferences into a reward, then find the best policy that stays close to a reference model.
goals:
  - Fit the Bradley–Terry model $P(y_w\succ y_l)=\sigma(r_w-r_l)$ and say what it can and cannot identify
  - Solve $\max_\pi\ \mathbb E_\pi[r]-\beta D_{\rm KL}(\pi\|\pi_{\rm ref})$ over a finite set of answers
  - Derive the DPO loss for one preference pair, and how its gradient changes their log-probability difference
---

## From choices to a reward {#bradley-terry}

Suppose we ask people to choose between two answers to the same prompt. The **Bradley–Terry model** gives each answer a reward $r$ and makes the probability that $y_w$ is preferred to $y_l$ a logistic function of the difference:
$$
P(y_w\succ y_l)=\sigma(r_w-r_l),\qquad \sigma(z)=\frac1{1+e^{-z}}.
$$
For independent comparisons we fit the model by maximising the log-likelihood $\sum\ln\sigma(r_w-r_l)$ of the observed choices. Only differences enter. Connect two answers if they are compared. Given the model's comparison probabilities, the log odds determine each edge difference. Adding differences along paths identifies all rewards up to one additive constant per connected component. Finite data need care. If $a$ always beats $b$ in their only comparisons, the two-answer likelihood keeps increasing as $r_a-r_b\to\infty$.

There is also a limitation of the model itself. No single score can make $a$ beat $b$, $b$ beat $c$ and $c$ beat $a$, each more than half the time. Those three probabilities would require $r_a>r_b>r_c>r_a$.

::: example A difference of one
If $r_a-r_b=1$, answer $a$ is preferred with probability $\sigma(1)\approx0.731$. A difference of $\ln3\approx1.099$ gives exactly $3/4$: the odds of preferring $a$ are $e^{r_a-r_b}$.
```check
rounds(1/(1 + exp(-1)), "0.731")
same(1/(1 + exp(-log(3))), Rational(3,4))
rounds(log(3), "1.099")
```
:::

## The best policy near a reference {#optimum}

Maximising a learned reward alone can drive a policy towards the reward model's mistakes. Post-training therefore maximises the reward minus a KL penalty to a reference policy $\pi_{\rm ref}$, usually the supervised model:
$$
J(\pi)=\sum_y\pi(y)\,r(y)-\beta\sum_y\pi(y)\ln\frac{\pi(y)}{\pi_{\rm ref}(y)}.
$$
For one prompt, a finite set of answers and $\beta>0$, the best policy has a closed form. Restrict the sums to answers with $\pi_{\rm ref}(y)>0$, since any policy putting mass elsewhere has infinite KL. Use $0\ln0=0$. Define
$$
Z=\sum_y\pi_{\rm ref}(y)\,e^{r(y)/\beta},\qquad \pi^*(y)=\frac{\pi_{\rm ref}(y)\,e^{r(y)/\beta}}{Z}.
$$
$Z$ depends on the prompt, through $\pi_{\rm ref}$ and $r$. Substituting $\ln\pi_{\rm ref}=\ln\pi^*-r/\beta+\ln Z$ into $J$ gives
$$
J(\pi)=\sum_y\pi r-\beta\sum_y\pi\ln\pi+\beta\sum_y\pi\Big(\ln\pi^*-\frac r\beta+\ln Z\Big)=\beta\ln Z-\beta D_{\rm KL}(\pi\|\pi^*).
$$
The divergence is never negative and is zero only at $\pi^*$, so $\pi^*$ is the maximiser and $J(\pi^*)=\beta\ln Z$. The optimum reweights the reference by $e^{r/\beta}$. A large $\beta$ keeps it close to $\pi_{\rm ref}$, a small $\beta$ concentrates it on the highest-reward answers in the support, and an answer the reference never produces keeps probability zero.

::: example Three answers
For $\pi_{\rm ref}=(0.5,0.3,0.2)$, rewards $r=(1,0,0)$ and $\beta=1$, the weights are $(0.5e,0.3,0.2)$, $Z\approx1.859$ and $\pi^*\approx(0.731,0.161,0.108)$. Its objective, $\ln Z\approx0.620$, beats the $0.5$ that the reference itself scores.
```check
ref = [Rational(1,2), Rational(3,10), Rational(1,5)]
w = [Rational(1,2)*E, Rational(3,10), Rational(1,5)]
Z = sum(w)
rounds(Z, "1.859")
pstar = [v/Z for v in w]
rounds(pstar[0], "0.731")
rounds(pstar[1], "0.161")
rounds(pstar[2], "0.108")
J = pstar[0] - sum(p*log(p/q) for p, q in zip(pstar, ref))
same(J, log(Z))
rounds(log(Z), "0.620")
```
:::

## The reward hidden in a policy {#dpo}

Taking logarithms of the optimum and rearranging gives the reward for which a policy is optimal:
$$
r(y)=\beta\ln\frac{\pi^*(y)}{\pi_{\rm ref}(y)}+\beta\ln Z.
$$
In the difference between two answers to the same prompt, $\beta\ln Z$ cancels. Substitute into Bradley–Terry and replace the unknown optimum by the policy being trained. For pairs assigned positive probability by both policies, we can use existing preference data without training a separate reward model or sampling new answers from $\pi_\theta$.
$$
u_\theta=\beta\left[\ln\frac{\pi_\theta(y_w)}{\pi_{\rm ref}(y_w)}-\ln\frac{\pi_\theta(y_l)}{\pi_{\rm ref}(y_l)}\right],\qquad \mathcal L_{\rm DPO}=-\ln\sigma(u_\theta).
$$
This is **direct preference optimisation**. Since $\tfrac{d}{du}\big(-\ln\sigma(u)\big)=-\sigma(-u)$, the gradient is
$$
\nabla_\theta\mathcal L_{\rm DPO}=-\beta\,\sigma(-u_\theta)\big[\nabla_\theta\ln\pi_\theta(y_w)-\nabla_\theta\ln\pi_\theta(y_l)\big].
$$
For this pair alone, a sufficiently small descent step along a nonzero gradient increases $\ln\pi_\theta(y_w)-\ln\pi_\theta(y_l)$. The multiplier $\beta\sigma(-u_\theta)$ grows as the margin $u_\theta$ falls. The chosen answer's absolute probability can still fall, as Exercise 14.3 shows.

::: example One pair
With $\beta=0.1$, suppose $\ln(\pi_\theta/\pi_{\rm ref})$ is $0.5$ for the chosen answer and $-0.5$ for the rejected one. Then $u_\theta=0.1$, $\sigma(0.1)\approx0.525$ and the loss is about $0.644$. If training starts from $\pi_\theta=\pi_{\rm ref}$, then $u_\theta=0$ and the loss is $\ln2\approx0.693$.
```check
u_ = Rational(1,10)*(Rational(1,2) - (-Rational(1,2)))
same(u_, Rational(1,10))
rounds(1/(1 + exp(-u_)), "0.525")
rounds(-log(1/(1 + exp(-u_))), "0.644")
rounds(log(2), "0.693")
v_ = symbols('v_')
same(diff(-log(1/(1 + exp(-v_))), v_), -1/(1 + exp(v_)))
```
:::

::: compute The optimum and the loss
Compute $\pi^*$ and $J(\pi^*)=\beta\ln Z$ for three values of $\beta$, then the DPO loss of the pair above.
```python
from math import exp, log, log1p

def optimum(p_ref, r, beta):
    m = max(ri for p, ri in zip(p_ref, r) if p > 0)
    w = [p * exp((ri - m) / beta) if p > 0 else 0.0 for p, ri in zip(p_ref, r)]
    z = sum(w)
    return [v / z for v in w], m + beta * log(z)

p_ref, r = (0.5, 0.3, 0.2), (1.0, 0.0, 0.0)
for beta in (0.25, 1.0, 4.0):
    p, value = optimum(p_ref, r, beta)
    print(f"beta={beta}: pi* = {[round(v, 3) for v in p]}, J = {value:.3f}")

def dpo_loss(chosen_log_ratio, rejected_log_ratio, beta):
    u = beta * (chosen_log_ratio - rejected_log_ratio)
    return max(-u, 0.0) + log1p(exp(-abs(u)))

print(f"DPO loss {dpo_loss(0.5, -0.5, 0.1):.4f}")
```
```output
beta=0.25: pi* = [0.982, 0.011, 0.007], J = 0.831
beta=1.0: pi* = [0.731, 0.161, 0.108], J = 0.620
beta=4.0: pi* = [0.562, 0.263, 0.175], J = 0.531
DPO loss 0.6444
```
:::

## In the AI series {#ai}

[Module 9](../ai/module_09_EN.html#s5) of the AI series fits reward models with Bradley–Terry in "From noisy choices to a scalar reward". [Its DPO section](../ai/module_09_EN.html#s7) solves the regularised objective, substitutes the optimum into the preference probabilities, and discusses $\beta$ in "Beta, data and stopping". [Lab 4](../ai/module_09_EN.html#lab4) checks DPO against the closed form, then measures how both answers' probabilities can fall.

[Module 12 of the Reinforcement Learning series](../rl/module_12_EN.html#map) places reward models and DPO among the reinforcement-learning methods of post-training.

## Exercises {#exercises}

:::: exercise Preferences from counts {#ex-14-1} ★
Answer $a$ beat answer $b$ in 30 of 40 comparisons. Find the maximum-likelihood reward difference $r_a-r_b$.
::: solution
As for a Bernoulli probability in [Module 2](module_02_EN.html#likelihood), the fitted $\sigma(r_a-r_b)$ is $30/40=3/4$. So $r_a-r_b=\ln\big(\tfrac{3/4}{1/4}\big)=\ln3\approx1.099$.
```check
same(log(Rational(3,4)/(1 - Rational(3,4))), log(3))
d = symbols('d')
loglik = 30*log(1/(1 + exp(-d))) + 10*log(1 - 1/(1 + exp(-d)))
same(diff(loglik, d).subs(d, log(3)), 0)
```
:::
::::

:::: exercise A smaller $\beta$ {#ex-14-2} ★★
Repeat Example 14.2 with $\beta=0.5$.
::: solution
The weights are $(0.5e^2,0.3,0.2)$, $Z\approx4.195$ and $\pi^*\approx(0.881,0.072,0.048)$. The value is $J(\pi^*)=0.5\ln Z\approx0.717$, compared with $0.5$ at the reference. The smaller penalty lets the optimum move further from the reference.
```check
w = [Rational(1,2)*exp(2), Rational(3,10), Rational(1,5)]
Z = sum(w)
rounds(Z, "4.195")
rounds(w[0]/Z, "0.881")
rounds(w[1]/Z, "0.072")
rounds(w[2]/Z, "0.048")
rounds(log(Z)/2, "0.717")
```
:::
::::

:::: exercise Both probabilities fall {#ex-14-3} ★★★
With at least three supported answers, starting from $\pi_\theta=\pi_{\rm ref}$ with $\beta=0.1$, an update lowers $\ln\pi_\theta(y_w)$ by $0.1$ and $\ln\pi_\theta(y_l)$ by $0.5$. Does the DPO loss fall? Where did the probability go?
::: solution
The margin becomes $u_\theta=0.1\,(-0.1+0.5)=0.04$, so the loss falls from $\ln2\approx0.693$ to $\ln(1+e^{-0.04})\approx0.673$. Both answers became less likely, by factors $e^{-0.1}\approx0.905$ and $e^{-0.5}\approx0.607$. The loss depends on their log-probability difference; the probability moved to other answers.
```check
u_ = Rational(1,10)*(-Rational(1,10) - (-Rational(1,2)))
same(u_, Rational(1,25))
rounds(log(1 + exp(-u_)), "0.673")
holds(log(1 + exp(-u_)) < log(2))
rounds(exp(-Rational(1,10)), "0.905")
rounds(exp(-Rational(1,2)), "0.607")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Given the exact Bradley–Terry comparison probabilities on each edge, what can we identify?
- [ ] Each answer's absolute reward
- [x] Reward differences within each connected component of the comparison graph
- [ ] The probability of each answer
> Adding a constant to every reward leaves every $\sigma(r_w-r_l)$ unchanged.

? In $\pi^*\propto\pi_{\rm ref}\,e^{r/\beta}$, what happens as $\beta$ grows?
- [x] $\pi^*$ approaches $\pi_{\rm ref}$
- [ ] $\pi^*$ puts all its probability on the best answer
- [ ] $\pi^*$ becomes uniform
> The factor $e^{r/\beta}$ tends to one for every answer.

? Why does DPO not need the normaliser $Z$?
- [ ] It is always one
- [x] It cancels in the difference between two answers to the same prompt
- [ ] A reward model computes it
> $r(y_w)-r(y_l)$ contains $\beta\ln Z$ twice, with opposite signs.
```
