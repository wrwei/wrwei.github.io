---
title: Exploring and exploiting with bandits
part: 1
minutes: 85
needs: Expectation and Bayes' rule; Hoeffding's bound and Beta–Bernoulli updating help
lead: Choose again and again between options whose payoffs you must learn, and measure what exploring costs.
goals:
  - Estimate action values incrementally, and explain why a constant step size tracks a changing problem
  - Compare ε-greedy, UCB and Thompson sampling by their regret
  - Update a Beta posterior and use samples from it to choose an arm
---

## Learning what an action is worth {#values}

A **multi-armed bandit** is a simple model of repeated decisions. At each step $t$ you choose one of $k$ actions, traditionally called arms, and receive a reward drawn afresh from that arm's fixed distribution. This is a stationary bandit. Arm $a$ has an unknown mean reward $q(a)$, its **action value**. The aim is to collect as much reward as possible over many steps. Nothing else changes from step to step: your choice affects the reward, but not the situation you face next. The difficulty is that you only learn about the arms you try.

After $n$ pulls of one arm, a natural estimate of its value is the average of its rewards. The average need not be recomputed from scratch. If $Q_{n-1}$ is the average of the first $n-1$ rewards, then
$$
Q_n=Q_{n-1}+\frac1n\big(r_n-Q_{n-1}\big).
$$
To see why, the first $n-1$ rewards sum to $(n-1)Q_{n-1}$. Add $r_n$ and divide by $n$. The first update gives $Q_1=r_1$ for any starting estimate $Q_0$. The same pattern recurs throughout the series. Start from the old estimate and add a step size times the difference between the target and that estimate.

With a constant step size $0<\alpha\le1$ in place of $1/n$, unrolling the update gives
$$
Q_n=(1-\alpha)^nQ_0+\sum_{i=1}^n\alpha(1-\alpha)^{n-i}r_i .
$$
The weight on a past reward falls by a factor of $1-\alpha$ with each new reward from that arm. With $\alpha=1$ only the latest reward counts. If an arm's mean drifts and we keep trying it, giving more weight to recent rewards can help track the change. Even for a stationary arm, a fixed step size keeps passing reward noise into the estimate. The $1/n$ average gives every observation equal weight and settles at the mean as the number of independent pulls grows.

::: example Four rewards
An arm pays 1, 0, 1 and 1. The incremental update gives $Q_1=1$, $Q_2=1+\tfrac12(0-1)=0.5$, $Q_3=0.5+\tfrac13(1-0.5)\approx0.667$ and $Q_4=\tfrac23+\tfrac14(1-\tfrac23)=0.75$, the average of the four rewards.
```check
r = [1, 0, 1, 1]
Q = [r[0]]
for n in range(2, 5):
    Q.append(Q[-1] + Rational(1, n)*(r[n - 1] - Q[-1]))
same(Q, [1, Rational(1, 2), Rational(2, 3), Rational(3, 4)])
rounds(Q[2], "0.667")
same(Q[3], Rational(sum(r), 4))
```
:::

## Exploration and regret {#regret}

Always pulling the arm with the highest estimate is called **greedy**. If a worse arm happens to pay early and a better one does not, a greedy learner may never try the better one again (Exercise 1.3). Learning requires **exploration**, pulling arms that look worse in order to estimate them, at the cost of **exploitation**, collecting reward from the arm that looks best.

We measure the cost of learning by **expected regret**, the expected reward lost compared with always pulling the best arm, whose value is $q^*=\max_a q(a)$. Write $\Delta_a=q^*-q(a)$ for the gap of arm $a$ and $N_T(a)$ for the number of times it is pulled in $T$ steps. Since each pull of arm $a$ loses $\Delta_a$ on average,
$$
\text{regret after }T\text{ steps}=Tq^*-\mathbb E\Big[\sum_{t=1}^Tr_t\Big]=\sum_a\Delta_a\,\mathbb E[N_T(a)].
$$
Here $r_t$ is the reward at step $t$ of the whole experiment. The expectation includes randomness in the rewards and in the learner's choices. The sum of gaps $\sum_a\Delta_a N_T(a)$ in a single run is its **sample pseudo-regret**. Its expectation is the regret above.

**ε-greedy** explores at random: with probability $\varepsilon$ it pulls an arm chosen uniformly, and otherwise it is greedy. The random branch alone costs $(\varepsilon/k)\sum_a\Delta_a$ in expectation per step. With fixed $\varepsilon>0$ and at least one suboptimal arm, this makes regret grow linearly with $T$, even if the greedy branch always chooses correctly.

**UCB**, for upper confidence bound, explores where it is uncertain. It pulls each arm once, then the arm with the largest
$$
Q(a)+c\sqrt{\frac{\ln t}{N(a)}} .
$$
Here $t$ is the next pull number, $N(a)$ counts earlier pulls of arm $a$ and $Q(a)$ is their average reward. At fixed $t$ the bonus shrinks with $N(a)$. For an arm left untried for a while, it grows with $t$.

For rewards in $[0,1]$, fix the sample size $N$ in advance. By Hoeffding's bound, the probability that the average of the first $N$ independent rewards from one arm underestimates its mean by at least $u>0$ is at most $e^{-2Nu^2}$. Setting this upper bound to $t^{-4}$ gives $u=\sqrt{2\ln t/N}$, the bonus with $c=\sqrt2$. The actual count depends on past rewards. For a given arm at step $t$, summing the bounds over all $1\le N<t$ gives at most $(t-1)t^{-4}$ for any such underestimate. The [UCB1 analysis](https://doi.org/10.1023/A:1013689704352) controls overestimates too. For each fixed stationary bandit of this kind, UCB1's expected regret grows at most logarithmically in $T$. The bound depends on the gaps.

::: example Two arms, two methods
Two arms pay 1 with probabilities 0.4 and 0.6 and otherwise pay 0. While the greedy ranking is correct, ε-greedy with $\varepsilon=0.1$ picks the worse arm with probability $\varepsilon/2=0.05$, losing $0.05\times0.2=0.01$ in expectation per pull. Now apply the UCB rule at $t=100$ with $c=\sqrt2$ to a log of 99 pulls. The worse arm paid 4 times in 10 pulls and the better arm 53 times in 89 pulls. The worse arm scores $0.4+\sqrt{2\ln100/10}\approx0.4+0.960=1.360$ and the better arm $53/89+\sqrt{2\ln100/89}\approx0.917$, so UCB tries the worse arm again.
```check
rounds(Rational(1, 10)/2*(Rational(3, 5) - Rational(2, 5)), "0.01")
rounds(sqrt(2*log(100)/10), "0.960")
rounds(Rational(2, 5) + sqrt(2*log(100)/10), "1.360")
same(10 + 89, 100 - 1)
rounds(Rational(53, 89) + sqrt(2*log(100)/89), "0.917")
holds(Rational(4, 10) + sqrt(2*log(100)/10) > Rational(53, 89) + sqrt(2*log(100)/89))
same(3000*Rational(1, 30)*(Rational(4, 10) + Rational(1, 10)), 50)
```
:::

## Thompson sampling {#thompson}

A third method keeps a whole posterior distribution over each arm's value. For positive shape parameters $\alpha,\beta$, the $\mathrm{Beta}(\alpha,\beta)$ distribution has density proportional to $\theta^{\alpha-1}(1-\theta)^{\beta-1}$ on $[0,1]$, mean $\alpha/(\alpha+\beta)$ and variance $\alpha\beta/\big((\alpha+\beta)^2(\alpha+\beta+1)\big)$. Here $\alpha$ is a shape parameter, distinct from the step size above. Assume independent uniform $\mathrm{Beta}(1,1)$ priors for the arms. Each pull pays 1 with that arm's unknown probability $\theta$ and 0 otherwise. By Bayes' rule the posterior density is proportional to the prior density times the likelihood $\theta^s(1-\theta)^f$ of $s$ successes and $f$ failures, so the posterior is $\mathrm{Beta}(1+s,1+f)$, with mean $(1+s)/(2+s+f)$. **Thompson sampling** in [this Bernoulli model](https://arxiv.org/abs/1707.02038) draws a value independently from each arm's posterior and pulls the arm with the largest draw. An arm is then chosen with its posterior probability of being the best. With little data a wide posterior can produce high draws, so even a low estimated mean need not rule out exploration.

::: example Same mean, different certainty
Arm A has paid 3 times in 4 pulls: its posterior is $\mathrm{Beta}(4,2)$, with mean $2/3$. Arm B has paid once in 1 pull: $\mathrm{Beta}(2,1)$, also with mean $2/3$ but wider, with variance $1/18$ against $2/63$. The draw from B exceeds the draw from A with probability $1-\mathbb E[\theta_A^2]=1-10/21=11/21\approx0.524$, since a $\mathrm{Beta}(2,1)$ draw lies below $x$ with probability $x^2$. For these two posteriors, Thompson sampling is slightly more likely to try the less certain arm.
```check
alpha_A, beta_A = 4, 2
same(Rational(alpha_A, alpha_A + beta_A), Rational(2, 3))
same(Rational(2, 3), Rational(2, 2 + 1))
same(Rational(alpha_A*beta_A, (alpha_A + beta_A)**2*(alpha_A + beta_A + 1)), Rational(2, 63))
same(Rational(2*1, 3**2*4), Rational(1, 18))
theta = symbols('theta')
same(gamma(6)/(gamma(4)*gamma(2)), 20)
pA = 20*theta**3*(1 - theta)
same(integrate(pA, (theta, 0, 1)), 1)
same(integrate(theta**2*pA, (theta, 0, 1)), Rational(10, 21))
same(integrate((1 - theta**2)*pA, (theta, 0, 1)), Rational(11, 21))
rounds(Rational(11, 21), "0.524")
```
:::

::: widget name=bandit
Compare ε-greedy with ε = 0.1, UCB and Thompson sampling on the same three arms. Each curve shows the cumulative sum of gaps in one run. The bars show how many times the selected method pulled each arm. Choosing a new seed reruns all three methods. Try several seeds. Does the same method always finish first? For pure greed, select ε-greedy and set ε to 0. How often does it stick with a worse arm?
:::

::: compute Three methods on three arms
Run each method on arms that pay 1 with probabilities 0.2, 0.5 and 0.6. Average the sum of gaps over 100 simulated runs at each horizon to estimate expected regret. The widget pulls each arm once before applying ε-greedy. Here ε-greedy starts with zero estimates and breaks ties by arm order. For these binary rewards we update the win count and divide by the pull count. This gives the same sample mean as the incremental formula in exact arithmetic and avoids accumulated roundoff that can break a tie.
```python
import math
import random

ARMS = (0.2, 0.5, 0.6)          # the probability that each arm pays 1
BEST = max(ARMS)


def run(choose, steps, rng):
    counts = [0] * len(ARMS)
    wins = [0] * len(ARMS)
    values = [0.0] * len(ARMS)
    regret = 0.0
    for t in range(1, steps + 1):
        a = choose(t, counts, wins, values, rng)
        r = 1 if rng.random() < ARMS[a] else 0
        counts[a] += 1
        wins[a] += r
        values[a] = wins[a] / counts[a]
        regret += BEST - ARMS[a]
    return regret


def epsilon_greedy(t, counts, wins, values, rng, epsilon=0.1):
    if rng.random() < epsilon:
        return rng.randrange(len(ARMS))
    return max(range(len(ARMS)), key=lambda a: values[a])


def ucb(t, counts, wins, values, rng, c=math.sqrt(2)):
    for a in range(len(ARMS)):
        if counts[a] == 0:
            return a
    return max(range(len(ARMS)), key=lambda a: values[a] + c * math.sqrt(math.log(t) / counts[a]))


def thompson(t, counts, wins, values, rng):
    draws = [rng.betavariate(1 + wins[a], 1 + counts[a] - wins[a]) for a in range(len(ARMS))]
    return max(range(len(ARMS)), key=lambda a: draws[a])


print("mean regret      after 1,000   after 4,000")
for name, choose in (("epsilon-greedy", epsilon_greedy), ("UCB", ucb), ("Thompson", thompson)):
    results = []
    for steps in (1000, 4000):
        rng = random.Random(1)
        results.append(sum(run(choose, steps, rng) for _ in range(100)) / 100)
    print(f"{name:14s} {results[0]:12.1f} {results[1]:13.1f}")
```
```output
mean regret      after 1,000   after 4,000
epsilon-greedy         44.9         106.3
UCB                    44.1          87.0
Thompson               18.9          22.8
```
:::

The two ε-greedy estimates differ by about 61. Over 3,000 additional pulls the random branch alone costs $3000(0.1/3)(0.4+0.1)=50$ in expectation. For UCB the difference is about 43 and for Thompson sampling about 4. These are differences between simulated averages from separate batches. A short comparison cannot establish a general ranking.

## Elsewhere on this site {#elsewhere}

[Mathematical Foundations, Module 24](../math/module_24_EN.html#s5) states Hoeffding's bound, and [Module 25](../math/module_25_EN.html#s5) updates a Beta–Bernoulli posterior. A language model answering one prompt is a bandit whose arms are its possible answers: [Maths for AI and LLMs, Module 12](../ai-maths/module_12_EN.html#log-derivative) trains a softmax policy on exactly that problem, with a gradient instead of value estimates.

## Exercises {#exercises}

:::: exercise An incremental mean {#ex-1-1} ★
An arm pays 2, 4 and 3. Compute $Q_1$, $Q_2$ and $Q_3$ with the incremental update.
::: solution
$Q_1=2$, $Q_2=2+\tfrac12(4-2)=3$ and $Q_3=3+\tfrac13(3-3)=3$, the average of the three rewards.
```check
Q1 = 2
Q2 = Q1 + Rational(1, 2)*(4 - Q1)
Q3 = Q2 + Rational(1, 3)*(3 - Q2)
same([Q1, Q2, Q3], [2, 3, 3])
same(Q3, Rational(2 + 4 + 3, 3))
```
:::
::::

:::: exercise Recent rewards count more {#ex-1-2} ★★
With a constant step size $\alpha=0.5$ and starting estimate $Q_0$, write $Q_3$ in terms of $Q_0$ and the rewards $r_1$, $r_2$ and $r_3$. What do the weights add up to?
::: solution
$Q_3=0.125\,Q_0+0.125\,r_1+0.25\,r_2+0.5\,r_3$. The newest reward has the largest weight, and the weights add up to 1, so $Q_3$ is a weighted average of $Q_0$ and the rewards.
```check
Q0, r1, r2, r3 = symbols('Q0 r1 r2 r3')
alpha = Rational(1, 2)
Q = Q0
for rr in (r1, r2, r3):
    Q = Q + alpha*(rr - Q)
same(expand(Q), Rational(1, 8)*Q0 + Rational(1, 8)*r1 + Rational(1, 4)*r2 + Rational(1, 2)*r3)
same(Rational(1, 8) + Rational(1, 8) + Rational(1, 4) + Rational(1, 2), 1)
```
:::
::::

:::: exercise How greed gets stuck {#ex-1-3} ★★★
Arms A and B pay 1 with probabilities 0.4 and 0.6. A greedy learner pulls each once, then always pulls the arm with the higher sample average. Show that if A's first pull pays 1 and B's pays 0, the learner never pulls B again. How likely is that start?
::: solution
After the two pulls $Q_A=1$ and $Q_B=0$, so the learner pulls A. However often A then fails, its average stays positive, because it contains at least one reward of 1, while $Q_B$ stays 0 because B is never pulled to change it. So A is chosen for ever, and the learner loses 0.2 in expectation on each subsequent pull. The start has probability $0.4\times0.4=0.16$, giving a lower bound of 16% on the probability of locking onto the worse arm. Other starts can also lead there, depending on how ties are broken.
```check
same(Rational(2, 5)*(1 - Rational(3, 5)), Rational(4, 25))
rounds(Rational(4, 25), "0.16")
n = symbols('n', positive=True, integer=True)
holds(Rational(1, 1)/n > 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does regret measure?
- [x] The expected reward lost compared with always pulling the best arm
- [ ] The number of exploratory pulls
- [ ] The variance of the rewards
> Regret is $Tq^*$ minus the expected total reward, which is $\sum_a\Delta_a\,\mathbb E[N_T(a)]$.

? Why might UCB pull an arm whose estimate is low?
- [ ] Because it chooses at random with probability ε
- [x] Because the arm has been tried so little that its bonus is large
- [ ] Because its posterior draw happened to be high
> The bonus $c\sqrt{\ln t/N(a)}$ is large when $N(a)$ is small, so a rarely tried arm still looks promising.

? How does Thompson sampling choose an arm?
- [ ] It pulls the arm with the highest posterior mean
- [x] It draws one value from each arm's posterior and pulls the arm with the largest draw
- [ ] It pulls each arm in turn
> Each arm is then pulled with the probability, under the posterior, that it is the best.
```
