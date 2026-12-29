---
title: Trust regions and PPO in practice
part: 4
minutes: 85
needs: Module 9; PPO's clipped objective and KL estimators
lead: Measure a policy step by its effect on behaviour and assemble the PPO algorithm used in language-model training.
goals:
  - Explain why policy updates are limited by a trust region, and what a natural gradient does
  - Assemble PPO from rollouts, GAE, several epochs of clipped updates, a value loss and an entropy bonus
  - Read the clip fraction, approximate KL and explained variance that diagnose a PPO run
---

## Too large a step {#trust}

A policy gradient describes the local slope. The same change in one logit can move the action probabilities appreciably near a uniform policy yet barely change them near a saturated softmax. A large step can make an action so rare that the agent gets almost no further evidence about it. Recall the stalled REINFORCE runs in [Module 9](module_09_EN.html#actor-critic). How much does one step change the policy?

Write $\pi_{\rm old}$ for the policy that collected the data and $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$ for the importance ratio, as in [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#ratio). The **surrogate objective** $L(\theta)=\mathbb E_{\pi_{\rm old}}[\rho_t\hat A_t]$ reweights actions at the states visited by the old policy. Hold the advantages fixed. At $\theta=\theta_{\rm old}$ the ratio is one and its gradient is the policy score. With true advantages and the same time weighting and summation as in Module 9, this recovers the policy gradient. Using estimated advantages and averaging the sampled steps gives a practical approximation. Further away, the state distribution itself can change.

Practical [**TRPO**](https://proceedings.mlr.press/v37/schulman15.html) (trust-region policy optimisation) seeks a surrogate improvement within a **trust region**. It limits the mean of $D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$ over sampled states to a small budget $\delta$.

Near $\theta_{\rm old}$ that divergence is about $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$, where $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ is the **Fisher information matrix**. Evaluate this expectation at the old policy over its states and actions. Suppose $F$ is positive definite, $g\ne 0$ and $\delta>0$. The steepest ascent direction under this measure is the **natural gradient** $F^{-1}g$, where $g$ is the policy gradient; under the quadratic approximation the step maximising the linearised objective is $\Delta\theta=\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}\,F^{-1}g$. The matrix can be singular. Adding a constant to all logits at one state has no effect. We can fix one logit or use a damped matrix $F+\eta I$ with $\eta>0$.

::: example A step measured in behaviour
A policy chooses right with probability $p=\sigma(\theta)$ for one logit $\theta$. Then $\nabla\ln\pi$ is $1-p$ for right and $-p$ for left, so $F=p(1-p)$. With a KL budget of $\delta=0.01$, the quadratic model allows a change of $\sqrt{2\delta/F}$: about $0.283$ when $p=0.5$, but about $1.42$ when $p=0.99$, where the policy is almost certain and hardly changes.
```check
p = symbols('p', positive=True)
F = p*(1 - p)**2 + (1 - p)*p**2
same(simplify(F - p*(1 - p)), 0)
rounds(sqrt(2*Rational(1, 100)/(Rational(1, 2)*Rational(1, 2))), "0.283")
rounds(sqrt(2*Rational(1, 100)/(Rational(99, 100)*Rational(1, 100))), "1.42")
th, th0 = symbols('th th0', real=True)
sg = lambda x_: 1/(1 + exp(-x_))
KL = sg(th0)*log(sg(th0)/sg(th)) + (1 - sg(th0))*log((1 - sg(th0))/(1 - sg(th)))
same(simplify(diff(KL, th, 2).subs(th, th0) - sg(th0)*(1 - sg(th0))), 0)
p0 = Rational(99, 100)
p1 = sg(log(99) - sqrt(2*Rational(1, 100)/(p0*(1 - p0))))
rounds(p0*log(p0/p1) + (1 - p0)*log((1 - p0)/(1 - p1)), "0.017")
```
:::

TRPO uses conjugate gradients to approximate the direction, then tests successively shorter steps against the surrogate and sampled mean KL. This matters at $p=0.99$. Lowering the logit by the predicted amount actually costs about 0.017 in KL, over budget.

[**PPO**](https://arxiv.org/abs/1707.06347) (proximal policy optimisation) has a simpler clipped variant. Each sample contributes a term to the objective we maximise, $\min(\rho_t\hat A_t,\operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\hat A_t)$. With a positive advantage, the contribution goes flat above $1+\epsilon$. With a negative advantage it goes flat below $1-\epsilon$. In the other direction the penalty remains. Wherever the original term is active, its gradient is $\hat A_t\rho_t\nabla\ln\pi_\theta(a_t\mid s_t)$ because the denominator of the ratio is fixed. At a kink, the code takes this same one-sided slope. Other samples can still move the ratio, so there is no hard bound on ratios or KL. Here $\epsilon$ is the clip range.

::: widget name=ppo-clip
Set $A=1$ and move ρ beyond $1+\epsilon$, then set $A=-1$ and move ρ below $1-\epsilon$. In both cases the objective goes flat: what does that do to the gradient in the later epochs on the same batch?
:::

## PPO as an algorithm {#ppo}

PPO repeats four steps:

1. Collect a batch of experience with the current policy, which becomes $\pi_{\rm old}$, and record $\pi_{\rm old}(a_t\mid s_t)$ for every step.
2. Compute advantages with GAE ([Module 9](module_09_EN.html#gae)) and form the value targets $\hat A_t+V(s_t)$, the λ-returns, using the rollout critic. Freeze these targets. Only then optionally centre and scale the actor advantages by their batch standard deviation, with a small numerical safeguard. This reduces sensitivity to reward scale.
3. For several epochs, often 3 to 10, take gradient steps on minibatches to maximise the clipped objective, minus a weighted value loss (the squared error of the critic against its targets), plus a small bonus for the policy's entropy $-\sum_a\pi_\theta(a\mid s)\ln\pi_\theta(a\mid s)$, which encourages exploration. Hold the recorded probabilities and advantages fixed across epochs.
4. Repeat with the updated policy.

Several epochs extract more updates from the same data. Clipping can help limit the resulting policy drift.

::: compute PPO on the corridor
Use the six-cell corridor and the 100-move deadline of Module 9. Each iteration collects 10 episodes and computes GAE with $\gamma=1$ and $\lambda=0.95$. Here the critic gets one pass over the fixed targets, and each actor epoch uses the whole batch. We omit the entropy bonus. Compare one plain step with four clipped epochs at the same step size. Then compare ten epochs with and without clipping at ten times the step size. Each setup uses one seeded stream for 50 runs of 40 iterations. Count a run as solved if the mean return in its last 10 iterations is at least $-8$, against an optimum of $-5$.
```python
import math
import random

LENGTH, MAX_STEPS, CLIP = 6, 100, 0.2


def probs(theta, s):
    m = max(theta[s])
    e = [math.exp(z - m) for z in theta[s]]
    return [v / sum(e) for v in e]


def step(s, a):
    s = max(0, s - 1) if a == 0 else s + 1
    return s, -1.0, s == LENGTH - 1


def collect(theta, episodes, rng):
    batch, returns = [], []
    for _ in range(episodes):
        s, trajectory, total = 0, [], 0.0
        for t in range(MAX_STEPS):
            p = probs(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, goal = step(s, a)
            done = goal or t + 1 == MAX_STEPS      # the same deadline as in Module 9
            trajectory.append((s, a, r, p[a], done, nxt))
            total += r
            s = nxt
            if done:
                break
        batch.append(trajectory)
        returns.append(total)
    return batch, sum(returns) / len(returns)


def train(rng, step_size, epochs, clip, iterations=40, lam=0.95):
    theta = [[0.0, 0.0] for _ in range(LENGTH)]
    V = [0.0] * LENGTH
    history, diagnostics = [], []
    for _ in range(iterations):
        batch, mean_return = collect(theta, 10, rng)
        history.append(mean_return)
        samples = []
        for trajectory in batch:                         # GAE, computed backwards
            A = 0.0
            for s, a, r, p_old, done, nxt in reversed(trajectory):
                A = r + (0.0 if done else V[nxt]) - V[s] + lam * A
                samples.append([s, a, p_old, A, A + V[s]])
        mean = sum(x[3] for x in samples) / len(samples)
        std = (sum((x[3] - mean) ** 2 for x in samples) / len(samples)) ** 0.5 + 1e-8
        for x in samples:
            x[3] = (x[3] - mean) / std                   # normalised advantages
        for s, a, p_old, A, target in samples:
            V[s] += 0.1 * (target - V[s])                # the critic
        outside = 0
        for _ in range(epochs):
            grads = [[0.0, 0.0] for _ in range(LENGTH)]
            for s, a, p_old, A, target in samples:
                p = probs(theta, s)
                rho = p[a] / p_old
                outside += not (1 - CLIP <= rho <= 1 + CLIP)               # counted for the clip fraction
                if clip and ((A > 0 and rho > 1 + CLIP) or (A < 0 and rho < 1 - CLIP)):
                    continue                             # clipped: this sample has no gradient
                for b in (0, 1):
                    grads[s][b] += A * rho * ((b == a) - p[b])
            for s in range(LENGTH):
                for b in (0, 1):
                    theta[s][b] += step_size * grads[s][b] / len(samples)
        rhos = [probs(theta, s)[a] / p_old for s, a, p_old, A, target in samples]
        diagnostics.append((outside / (epochs * len(samples)),
                            sum(r - 1 - math.log(r) for r in rhos) / len(rhos)))
    return history, diagnostics


setups = (("one step per batch, step 1", 1.0, 1, False),
          ("4 clipped epochs, step 1", 1.0, 4, True),
          ("10 epochs, no clipping, step 10", 10.0, 10, False),
          ("10 clipped epochs, step 10", 10.0, 10, True))
for name, step_size, epochs, clip in setups:
    rng = random.Random(12)
    runs = [train(rng, step_size, epochs, clip) for _ in range(50)]
    curve = [sum(h[i] for h, d in runs) / len(runs) for i in range(40)]
    finals = [sum(h[-10:]) / 10 for h, d in runs]
    early = [x for h, d in runs for x in d[:10]]                  # the first 10 iterations
    print(f"{name:32s} return per 10 iterations {[round(sum(curve[i:i + 10]) / 10, 1) for i in range(0, 40, 10)]}"
          f"  runs not solved: {sum(f < -8 for f in finals)}, worst {min(finals):.1f}")
    print(f"{'':32s} first 10 iterations: clip fraction {sum(c for c, k in early) / len(early):.2f},"
          f" approximate KL after each update {sum(k for c, k in early) / len(early):.3f}")
```
```output
one step per batch, step 1       return per 10 iterations [-20.0, -9.6, -6.7, -5.8]  runs not solved: 0, worst -6.1
                                 first 10 iterations: clip fraction 0.00, approximate KL after each update 0.001
4 clipped epochs, step 1         return per 10 iterations [-12.4, -5.6, -5.2, -5.1]  runs not solved: 0, worst -5.3
                                 first 10 iterations: clip fraction 0.02, approximate KL after each update 0.007
10 epochs, no clipping, step 10  return per 10 iterations [-11.7, -8.2, -7.6, -7.4]  runs not solved: 3, worst -100.0
                                 first 10 iterations: clip fraction 0.17, approximate KL after each update 0.448
10 clipped epochs, step 10       return per 10 iterations [-10.1, -5.3, -5.2, -5.1]  runs not solved: 0, worst -5.5
                                 first 10 iterations: clip fraction 0.25, approximate KL after each update 0.052
```
:::

Four clipped epochs reach higher mean returns earlier than one step per batch. Both the number of steps and clipping changed, so this comparison alone cannot isolate the effect of clipping. At step size 10 with ten epochs, 3 of 50 unclipped runs miss our criterion, with the worst averaging $-100$ over the final block. All 50 clipped runs meet it. These counts describe this experiment.

The diagnostics average the first ten iterations across runs. The code measures the fraction outside the band **before** each actor step. With just one epoch this must be zero because every ratio starts at one. It estimates KL **after** the final step on each batch. At step size 10, clipping gives a higher mean outside fraction (25% versus 17%) but a much smaller mean KL (0.052 versus 0.448). Counting crossings says nothing about how far a ratio goes beyond the boundary.

## Diagnostics {#diagnostics}

The **clip fraction** counts all sampled ratios outside $[1-\epsilon,1+\epsilon]$, regardless of advantage sign. Only the crossings in the favoured direction flatten that sample’s objective. Compare like measurement times. A high fraction warrants checking KL, returns and the step size. There is no universal safe percentage.

The **approximate KL** uses the estimator $k_3=u-1-\ln u$ from [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#kl) with $u=\rho$. For two fixed positive policies, averaging over actions drawn from $\pi_{\rm old}$ gives $\mathbb E_{\rm old}[\rho]=1$ at each state, leaving $\mathbb E_{\rm old}[-\ln\rho]=D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$. Averaging on the same batch used to fit the new policy is a diagnostic. It need not be unbiased. Some implementations [stop further updates](https://spinningup.openai.com/en/latest/algorithms/ppo.html) when estimated KL exceeds a chosen threshold.

The critic’s **explained variance** is $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$ for returns $G$ with nonzero variance. A score near one means the errors vary little relative to the returns. A negative score means they vary more. It ignores constant offsets. The critic of Exercise 10.2 predicts 0.5 too high on average and still scores 0.75.

::: example Reading a batch
Before a proposed gradient step, eight samples have ratios 0.7, 0.95, 1.0, 1.1, 1.25, 1.3, 0.85 and 1.15. With $\epsilon=0.2$, three lie outside the band, a clip fraction of $3/8=0.375$. If all eight advantages are positive, only the two high ratios give flat contributions. The low ratio 0.7 retains its slope. The approximate KL is the mean of $\rho-1-\ln\rho$, about 0.019. With a pre-set stopping threshold of 0.015, skip this and any remaining steps on the batch.
```check
rho = [Rational(7, 10), Rational(95, 100), 1, Rational(11, 10), Rational(5, 4), Rational(13, 10), Rational(85, 100), Rational(115, 100)]
same(Rational(sum(1 for r_ in rho if abs(r_ - 1) > Rational(1, 5)), len(rho)), Rational(3, 8))
same([r_ for r_ in rho if r_ > Rational(6, 5)], [Rational(5, 4), Rational(13, 10)])
kl = sum(r_ - 1 - log(r_) for r_ in rho)/len(rho)
rounds(kl, "0.019")
holds(kl > Rational(15, 1000))
old, new = [Rational(1, 4), Rational(3, 4)], [Rational(1, 2)]*2
ratios = [n_/o_ for n_, o_ in zip(new, old)]
same(sum(o_*u_ for o_, u_ in zip(old, ratios)), 1)
same(sum(o_*(u_-1-log(u_)) for o_, u_ in zip(old, ratios)), sum(o_*log(o_/n_) for o_, n_ in zip(old, new)))
```
:::

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#ratio) works through the clipped objective and derives the $k_3$ estimator. AI Module 9 runs PPO on a language model, with a reward model and a KL penalty to a reference model, in ["RLHF with PPO"](../ai/module_09_EN.html#s6).

## Exercises {#exercises}

:::: exercise A clip fraction {#ex-10-1} ★
With $\epsilon=0.2$, eight ratios are 1.05, 0.9, 1.3, 0.95, 1.0, 1.21, 0.95 and 1.1. What is the clip fraction?
::: solution
Two ratios, 1.3 and 1.21, lie outside $[0.8,1.2]$, so the clip fraction is $2/8=0.25$.
```check
rho = [Rational(105, 100), Rational(9, 10), Rational(13, 10), Rational(95, 100), 1, Rational(121, 100), Rational(95, 100), Rational(11, 10)]
same(Rational(sum(1 for r_ in rho if abs(r_ - 1) > Rational(1, 5)), len(rho)), Rational(1, 4))
```
:::
::::

:::: exercise Explained variance {#ex-10-2} ★★
Four returns are $-5$, $-7$, $-6$ and $-10$, and the critic predicted $-5.5$, $-6.5$, $-6$ and $-8$. Compute the explained variance.
::: solution
The returns have mean $-7$ and variance $(4+0+1+9)/4=3.5$. The errors $G-V$ are $0.5$, $-0.5$, $0$ and $-2$, with mean $-0.5$ and variance $(1+0+0.25+2.25)/4=0.875$. The explained variance is $1-0.875/3.5=0.75$: the critic accounts for three quarters of the spread of the returns.
```check
G, V = [-5, -7, -6, -10], [-Rational(11, 2), -Rational(13, 2), -6, -8]
def var(x):
    m = sum(x)/Integer(len(x))
    return sum((xi - m)**2 for xi in x)/len(x)
res = [g_ - v_ for g_, v_ in zip(G, V)]
same([var(G), var(res)], [Rational(7, 2), Rational(7, 8)])
same(1 - var(res)/var(G), Rational(3, 4))
```
:::
::::

:::: exercise Why normalise the advantages {#ex-10-3} ★★★
Multiply all rewards and critic values by 100 on a fixed batch. What happens to a plain policy-gradient step with and without advantage normalisation? Assume positive advantage variance and ignore the numerical safeguard. For $N$ independent, identically distributed samples, what is the effect of subtracting the batch mean alone?
::: solution
Multiplying every advantage by 100 also multiplies the unnormalised step by 100. Centring and dividing by the standard deviation cancels this factor. It can amplify noise when the advantages barely differ. For centring alone write $z_i$ for a score and $A_i$ for its advantage estimate. Since $\mathbb E[z_i]=0$, independence gives $\mathbb E[z_i A_j]=0$ for $i\ne j$. Only the sample’s own share of the mean remains, so $\mathbb E[z_i(A_i-\bar A)]=(1-1/N)\mathbb E[z_i A_i]$. This factor is close to one for large independent batches. Steps from one trajectory can be correlated. Dividing by a random standard deviation also changes the argument.
```check
A = [Rational(3), Rational(-1), Rational(4), Rational(-2)]
def normalise(x):
    m = sum(x)/Integer(len(x))
    sd = sqrt(sum((xi - m)**2 for xi in x)/len(x))
    return [(xi - m)/sd for xi in x]
same(normalise([100*a_ for a_ in A]), normalise(A))
# Two independent fair binary actions, reward = action, score = action - 1/2.
pairs = [(Rational(i), Rational(j)) for i in (0, 1) for j in (0, 1)]
raw = sum((i-Rational(1, 2))*i for i, j in pairs)/4
centred = sum((i-Rational(1, 2))*(i-(i+j)/2) for i, j in pairs)/4
same([raw, centred], [Rational(1, 4), raw/2])
t1, t2 = symbols('t1 t2')
pi1 = exp(t1)/(exp(t1) + exp(t2))
pi2 = exp(t2)/(exp(t1) + exp(t2))
same(simplify(pi1*diff(log(pi1), t1) + pi2*diff(log(pi2), t1)), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does PPO's clipping stand in for?
- [x] TRPO's limit on the KL divergence between the old and new policies
- [ ] The discount factor
- [ ] The entropy bonus
> Both aim to limit policy drift. Clipping alone does not enforce a KL budget.

? During an update, the clip fraction is 0.4. What does that suggest?
- [ ] The critic is accurate
- [x] Many ratios are outside the band. Check KL and consider smaller steps or fewer epochs
- [ ] The policy has converged
> The fraction counts ratios on both sides. It does not measure how far they moved.

? What does an explained variance near 0 mean?
- [ ] The returns have no variance
- [x] Prediction errors have about the same variance as returns
- [ ] The advantages are normalised
> $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)\approx0$ when the errors vary as much as the returns.
```
