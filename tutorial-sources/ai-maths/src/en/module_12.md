---
title: The gradient of a sampling policy
part: 6
minutes: 80
needs: Modules 1, 4, 5 and 6
lead: Differentiate an expected reward when the model itself chooses what to sample.
goals:
  - Derive $\nabla_\theta\mathbb E_{y\sim\pi_\theta}[R(y)]=\mathbb E[R(y)\nabla_\theta\ln\pi_\theta(y)]$ and compute it exactly for a softmax over three answers
  - Show that subtracting a baseline preserves the expected gradient when the baseline is independent of the sampled answer, and measure how much it cuts the variance in an example
  - Compute group-relative advantages, and say what a group with equal rewards teaches
---

## Differentiate an expectation you sample {#log-derivative}

For one prompt, a language model is a **policy** $\pi_\theta$: it samples an answer $y$, and a checker or a reward model scores the answer with $R(y)$. Training should raise the expected reward
$$
J(\theta)=\mathbb E_{y\sim\pi_\theta}[R(y)]=\sum_y\pi_\theta(y)\,R(y).
$$
Assume a fixed finite answer set, differentiable positive probabilities and rewards independent of $\theta$ once $y$ is fixed. For infinitely many answers, interchanging the sum and derivative needs separate justification. Answers are discrete and a checker need not be differentiable, so there is no derivative through the sample. Differentiate the probabilities instead. Since $\nabla\pi=\pi\,\nabla\ln\pi$,
$$
\nabla_\theta J=\sum_y R(y)\,\nabla_\theta\pi_\theta(y)=\mathbb E_{y\sim\pi_\theta}\big[R(y)\,\nabla_\theta\ln\pi_\theta(y)\big].
$$
This **log-derivative trick** turns the gradient into an average over sampled answers, each contributing the gradient of its log-probability, weighted by its reward. One sample gives the REINFORCE estimate $R(y)\,\nabla_\theta\ln\pi_\theta(y)$. For a softmax policy with logits $\theta$, $\ln\pi_\theta(a)=\theta_a-\ln\sum_je^{\theta_j}$, so $\partial\ln\pi_\theta(a)/\partial\theta_j=[j=a]-\pi_j$, where $[j=a]$ is 1 if $j=a$ and 0 otherwise. That is, $\nabla_\theta\ln\pi_\theta(a)=e_a-\pi_\theta$, where $e_a$ is the indicator vector of answer $a$: an ascent step for a positive reward raises the sampled answer's logit and lowers the others in proportion to their probabilities. For a sequence, $\ln\pi_\theta(y)$ is the sum of its token log-probabilities, so one reward weights the gradient of every token in the answer.

::: example Three answers
Logits $\theta=(0,0,0)$ give $\pi=(1/3,1/3,1/3)$, and the rewards are $R=(1,0,0)$: only the first answer is right. The exact gradient is $\sum_a\pi_aR_a(e_a-\pi)=\tfrac13(e_1-\pi)=(2/9,-1/9,-1/9)$. Differentiating $J$ directly gives the same vector.
```check
pi_ = Matrix([Rational(1,3)]*3)
same(Rational(1,3)*(Matrix([1, 0, 0]) - pi_), Matrix([Rational(2,9), -Rational(1,9), -Rational(1,9)]))
t1, t2, t3 = symbols('t1 t2 t3')
J = exp(t1)/(exp(t1) + exp(t2) + exp(t3))
same([diff(J, v).subs({t1: 0, t2: 0, t3: 0}) for v in (t1, t2, t3)], [Rational(2,9), -Rational(1,9), -Rational(1,9)])
```
:::

## Baselines and advantages {#baseline}

Probabilities sum to one, so $\mathbb E_{y\sim\pi_\theta}[\nabla\ln\pi_\theta(y)]=\sum_y\nabla\pi_\theta(y)=\nabla1=0$. A **baseline** $b$ that does not depend on the sampled answer can therefore be subtracted without changing the expected gradient:
$$
\mathbb E\big[(R(y)-b)\,\nabla\ln\pi_\theta(y)\big]=\nabla_\theta J.
$$
Treat $b$ as fixed in this gradient estimate, even if a separate model computes it. The mean stays the same, but the variance can change a great deal. The centred reward $A=R(y)-b$ is the **advantage**: a positive advantage pushes its answer up, a negative one pushes it down. The expected reward of the prompt is a common baseline, though it need not reduce the variance. PPO learns one with a value model; GRPO uses the mean reward of a group of answers to the same prompt.

::: example Variance with and without a baseline
In the three-answer example, the first coordinate of a single-sample estimate is $R(a)(e_a-\pi)_1$: $2/3$ for answer 1 and $0$ for the others. Its mean is $2/9$ and its variance $\tfrac13(2/3)^2-(2/9)^2=8/81\approx0.099$. With $b=\mathbb E[R]=1/3$ the estimate is $(R(a)-1/3)(e_a-\pi)_1$: $4/9$ for answer 1 and $1/9$ for each of the others. The mean is still $2/9$, and the variance falls to $2/81\approx0.025$. The other two coordinates keep variance $2/81$, so the total variance $\mathbb E\lVert\hat g-g\rVert^2$ halves, from $12/81$ to $6/81$.
```check
without = [Rational(2,3), 0, 0]
with_b = [(1 - Rational(1,3))*Rational(2,3), (0 - Rational(1,3))*(0 - Rational(1,3)), (0 - Rational(1,3))*(0 - Rational(1,3))]
same(with_b, [Rational(4,9), Rational(1,9), Rational(1,9)])
for v in (without, with_b):
    same(sum(v)/3, Rational(2,9))
same(sum(w**2 for w in without)/3 - Rational(2,9)**2, Rational(8,81))
same(sum(w**2 for w in with_b)/3 - Rational(2,9)**2, Rational(2,81))
for v in ([-Rational(1,3), 0, 0], [-Rational(2,9), -Rational(2,9), Rational(1,9)]):
    same(sum(v)/3, -Rational(1,9))
    same(sum(w**2 for w in v)/3 - Rational(1,81), Rational(2,81))
same(Rational(8,81) + 2*Rational(2,81), Rational(12,81))
same(3*Rational(2,81), Rational(6,81))
```
:::

## Advantages within a group {#groups}

In this version of GRPO, we independently sample $G\ge2$ answers to the same prompt, assign rewards $r_1,\dots,r_G$, and standardise within the group when the sample standard deviation $s_r$ is positive.
$$
A_i=\frac{r_i-\bar r}{s_r}.
$$
Here $\bar r$ is the group mean and $s_r^2=\sum_i(r_i-\bar r)^2/(G-1)$ is the sample variance. The group mean $\bar r$ estimates the prompt's expected reward without a separate value model. When $s_r=0$, define all task advantages to be zero. Then $\sum_i A_i=0$ in every group. Only groups with different rewards contribute a task gradient.

The group mean includes answer $i$ itself. However, $r_i-\bar r=\tfrac{G-1}{G}(r_i-\bar r_{-i})$, where $\bar r_{-i}$ is the mean of the other answers and is independent of answer $i$ for a fixed prompt. Before standardisation, this centring scales the expected REINFORCE gradient by $(G-1)/G$. Dividing by $s_r$ can change its direction as well. A smaller spread gives a larger multiplier, but every nonconstant group has $\sum_i A_i^2=G-1$.

::: example Four answers, two right
Rewards $(1,0,0,1)$ have mean $0.5$ and sample standard deviation $\sqrt{1/3}\approx0.577$, so the advantages are approximately $\pm0.866$. Rewards $(1,1,1,1)$ have $s_r=0$ and every $r_i-\bar r$ is zero; implementations give such a group zero advantage instead of dividing by zero.
```check
r = [1, 0, 0, 1]
mean_r = Rational(sum(r), 4)
var_r = sum((ri - mean_r)**2 for ri in r)/3
same(var_r, Rational(1,3))
rounds(sqrt(var_r), "0.577")
rounds((1 - mean_r)/sqrt(var_r), "0.866")
same(sum((ri - mean_r)/sqrt(var_r) for ri in r), 0)
```
:::

::: compute REINFORCE by sampling
Estimate the first coordinate of the gradient from ten thousand sampled answers, without and with the baseline. Both means approach $2/9\approx0.222$; the variances approach $8/81$ and $2/81$.
```python
import random

random.seed(2)
pi = [1 / 3, 1 / 3, 1 / 3]
R = [1.0, 0.0, 0.0]
baseline = sum(p * r for p, r in zip(pi, R))

def first_coordinate(a, b):
    indicator = 1.0 if a == 0 else 0.0
    return (R[a] - b) * (indicator - pi[0])

for b in (0.0, baseline):
    values = [first_coordinate(random.choices(range(3), pi)[0], b) for _ in range(10_000)]
    mean = sum(values) / len(values)
    var = sum((v - mean) ** 2 for v in values) / (len(values) - 1)
    print(f"baseline {b:.3f}: mean {mean:.4f}, variance {var:.4f}")
```
```output
baseline 0.000: mean 0.2233, variance 0.0990
baseline 0.333: mean 0.2221, variance 0.0247
```
:::

## In the AI series {#ai}

[Module 9](../ai/module_09_EN.html#s6) of the AI series derives the same gradient in "The gradient of a sampling policy" before PPO. [Its GRPO section](../ai/module_09_EN.html#s9) analyses the group baseline in "A group baseline and its limits" and "Which groups teach, and what normalisation changes", and [Lab 5](../ai/module_09_EN.html#lab5) implements group-relative updates. [Module 13](module_13_EN.html) of this series lets the samples come from an older policy.

The [Reinforcement Learning series](../rl/index.html) extends this gradient from one answer to whole trajectories in [its Module 9](../rl/module_09_EN.html#theorem), with rewards-to-go, a learned critic and GAE.

## Exercises {#exercises}

:::: exercise The gradient of one log-probability {#ex-12-1} ★
Logits $\theta=(\ln2,0,0)$. Find $\pi_\theta$ and $\nabla_\theta\ln\pi_\theta(2)$, the gradient of the second answer's log-probability.
::: solution
The weights are $(2,1,1)$, so $\pi=(1/2,1/4,1/4)$ and $\nabla_\theta\ln\pi_\theta(2)=e_2-\pi=(-1/2,3/4,-1/4)$.
```check
t1, t2, t3 = symbols('t1 t2 t3')
logp2 = t2 - log(exp(t1) + exp(t2) + exp(t3))
point = {t1: log(2), t2: 0, t3: 0}
same([diff(logp2, v).subs(point) for v in (t1, t2, t3)], [-Rational(1,2), Rational(3,4), -Rational(1,4)])
```
:::
::::

:::: exercise A baseline that silences one coordinate {#ex-12-2} ★★
For $\pi=(1/2,1/4,1/4)$ and $R=(1,0,0)$, compute the mean and variance of the first coordinate of the single-sample estimate, without a baseline and with $b=\mathbb E[R]$.
::: solution
The exact first coordinate is $\pi_1R_1(1-\pi_1)=1/4$. Without a baseline the estimate is $1/2$ with probability $1/2$ and $0$ otherwise: variance $1/8-1/16=1/16$. With $b=1/2$ every answer gives $1/4$: answer 1 gives $(1-\tfrac12)\cdot\tfrac12$, and the others give $(0-\tfrac12)(0-\tfrac12)$. The variance of this coordinate falls to zero. This needs $\pi_1=1/2$, where $(1-\pi_1)^2=\pi_1^2$. The other two coordinates' variances rise from $1/64$ to $1/32$, so the total falls only from $3/32$ to $1/16$.
```check
same(Rational(1,2)*Rational(1,2), Rational(1,4))
same(Rational(1,2)*Rational(1,2)**2 - Rational(1,4)**2, Rational(1,16))
same([(1 - Rational(1,2))*Rational(1,2), (0 - Rational(1,2))*(0 - Rational(1,2))], [Rational(1,4), Rational(1,4)])
prob = [Rational(1,2), Rational(1,4), Rational(1,4)]
def variance(v):
    return sum(p_*v_**2 for p_, v_ in zip(prob, v)) - sum(p_*v_ for p_, v_ in zip(prob, v))**2
same(variance([-Rational(1,4), 0, 0]), Rational(1,64))
same(variance([(1 - Rational(1,2))*(-Rational(1,4)), (0 - Rational(1,2))*Rational(3,4), (0 - Rational(1,2))*(-Rational(1,4))]), Rational(1,32))
same(Rational(1,16) + 2*Rational(1,64), Rational(3,32))
same(2*Rational(1,32), Rational(1,16))
```
:::
::::

:::: exercise One success among eight {#ex-12-3} ★★★
A group of eight answers has rewards $(1,0,0,0,0,0,0,0)$. Compute the standardised advantages, check that they sum to zero, and verify $r_1-\bar r=\tfrac{G-1}{G}(r_1-\bar r_{-1})$, where $\bar r_{-1}$ is the mean of the other seven rewards.
::: solution
The mean is $0.125$ and the sample variance $(0.875^2+7\times0.125^2)/7=0.125$, so $s_r\approx0.354$. The success has advantage $0.875/\sqrt{0.125}\approx2.475$ and each failure $-0.125/\sqrt{0.125}\approx-0.354$; the sum is $(0.875-7\times0.125)/s_r=0$. With $\bar r_{-1}=0$, $\tfrac78(1-0)=0.875=r_1-\bar r$.
```check
r = [1] + [0]*7
mean_r = Rational(1,8)
var_r = sum((ri - mean_r)**2 for ri in r)/7
same(var_r, Rational(1,8))
rounds((1 - mean_r)/sqrt(var_r), "2.475")
rounds((0 - mean_r)/sqrt(var_r), "-0.354")
same(sum((ri - mean_r)/sqrt(var_r) for ri in r), 0)
same(Rational(7,8)*(1 - 0), 1 - mean_r)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can REINFORCE learn from a checker that is not differentiable?
- [x] It differentiates the log-probabilities of the sampled answers, not the reward
- [ ] It replaces the checker by a smooth approximation
- [ ] It backpropagates through the sampling step
> The reward only weights $\nabla_\theta\ln\pi_\theta(y)$.

? Which baseline can bias the gradient?
- [ ] The expected reward of the prompt
- [ ] A constant
- [x] One that depends on the sampled answer itself
> For an answer-independent baseline the term $\mathbb E[b\,\nabla\ln\pi]$ vanishes. Taking $b=R(y)$ would erase the entire gradient estimate even when $\nabla J\ne0$.

? A group of eight answers all receive the same failure score. What do their task advantages contribute?
- [x] Nothing: every advantage is zero
- [ ] A push away from all eight answers
- [ ] A push towards the reference model
> Advantages compare an answer with its group; equal rewards leave nothing to compare.
```
