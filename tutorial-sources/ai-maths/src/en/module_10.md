---
title: Noise, scores and diffusion
part: 5
minutes: 85
needs: Module 9, and the variance of a sum of independent variables
lead: Add Gaussian noise one step at a time, then learn to take it away.
goals:
  - Derive the distribution of $x_t$ given $x_0$ from the one-step noising rule
  - Recover $x_0$ from $x_t$ and its noise, and explain why predicting the noise is enough
  - Relate a noise prediction to the score of a Gaussian
---

## Adding noise step by step {#forward}

A diffusion model starts from a data value $x_0$ and adds Gaussian noise in $T$ small steps. With a schedule $\beta_1,\dots,\beta_T$ of numbers between 0 and 1, step $t$ is
$$
x_t=\sqrt{1-\beta_t}\,x_{t-1}+\sqrt{\beta_t}\,\varepsilon_t,\qquad \varepsilon_t\sim\mathcal N(0,1)\ \text{independent}.
$$
Each step depends only on the value before it, so the steps form a **Markov chain**. If $x_{t-1}$ has variance 1, so does $x_t$, since $(1-\beta_t)+\beta_t=1$. At each step the signal shrinks and the noise grows.

Two steps give $x_2=\sqrt{(1-\beta_2)(1-\beta_1)}\,x_0+\sqrt{1-\beta_2}\sqrt{\beta_1}\,\varepsilon_1+\sqrt{\beta_2}\,\varepsilon_2$. A sum of independent Gaussian variables is Gaussian, and the variances add: $(1-\beta_2)\beta_1+\beta_2=1-(1-\beta_1)(1-\beta_2)$. In general, write $\alpha_t=1-\beta_t$ and $\bar\alpha_t=\alpha_1\alpha_2\cdots\alpha_t$. If $x_{t-1}$ has signal factor $\sqrt{\bar\alpha_{t-1}}$ and noise variance $1-\bar\alpha_{t-1}$, one more step gives the factor $\sqrt{\bar\alpha_t}$ and the variance $\alpha_t(1-\bar\alpha_{t-1})+\beta_t=1-\bar\alpha_t$. By induction,
$$
x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon,\qquad \varepsilon\sim\mathcal N(0,1),
$$
so any step can be sampled from $x_0$ directly, without running the chain. Once $\bar\alpha_t$ is close to zero, $x_t$ is close to $\mathcal N(0,1)$ whatever the data were. For vectors the same holds in each coordinate.

::: example Two steps
With $\beta_1=0.1$ and $\beta_2=0.2$, $\bar\alpha_2=0.9\times0.8=0.72$. From $x_0=2$, the value $x_2$ has mean $2\sqrt{0.72}\approx1.697$ and variance $0.28$.
```check
ab = Rational(9,10)*Rational(4,5)
same(ab, Rational(18,25))
rounds(2*sqrt(ab), "1.697")
same((1 - Rational(1,5))*Rational(1,10) + Rational(1,5), 1 - ab)
```
:::

## Undoing a step {#reverse}

Rearranging the closed form gives the data value from a noisy value and the noise in it:
$$
x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon}{\sqrt{\bar\alpha_t}}.
$$
The network sees $x_t$ and $t$, so the noise is the only unknown. A network $\varepsilon_\theta(x_t,t)$ is therefore trained to predict it, with the loss $\lVert\varepsilon-\varepsilon_\theta(x_t,t)\rVert^2$ on pairs that the forward rule makes, and its estimate of the data is $\hat x_0=\big(x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon_\theta\big)/\sqrt{\bar\alpha_t}$. Up to constants, the negative ELBO of [Module 9](module_09_EN.html#elbo) for the whole chain is a weighted sum of such squared errors, one for each step. This loss drops the weights, so it is no longer a bound.

To go back one step, the sampler needs the distribution of $x_{t-1}$ given both ends, the **posterior** of the step:
$$
q(x_{t-1}\mid x_t,x_0)=\mathcal N\big(\tilde\mu_t,\tilde\beta_t\big),\qquad
\tilde\mu_t=\frac{\sqrt{\bar\alpha_{t-1}}\,\beta_t}{1-\bar\alpha_t}\,x_0+\frac{\sqrt{\alpha_t}\,(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}\,x_t,\qquad
\tilde\beta_t=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\,\beta_t,
$$
with $\bar\alpha_0=1$. By Bayes' rule, $q(x_{t-1}\mid x_t,x_0)\propto q(x_t\mid x_{t-1})\,q(x_{t-1}\mid x_0)$; the first factor does not involve $x_0$ because the chain is Markov. The second factor has mean $\sqrt{\bar\alpha_{t-1}}\,x_0$ and variance $1-\bar\alpha_{t-1}$. As a function of $x_{t-1}$, the first is $q(x_t\mid x_{t-1})\propto\exp\big(-\alpha_t(x_{t-1}-x_t/\sqrt{\alpha_t})^2/2\beta_t\big)$, a Gaussian shape with mean $x_t/\sqrt{\alpha_t}$ and variance $\beta_t/\alpha_t$. Multiplying the two densities adds their precisions (inverse variances), and the mean is the precision-weighted average. At sampling time $\hat x_0$ replaces the unknown $x_0$.

::: example One step back
With the schedule above, $x_0=2$ and $x_2=1.5$. Seen from $x_0$, $x_1$ has mean $2\sqrt{0.9}\approx1.897$ and variance $0.1$; seen from $x_2$, it has mean $1.5/\sqrt{0.8}\approx1.677$ and variance $0.2/0.8$. The precisions are $10$ and $4$, so $\tilde\beta_2=1/14\approx0.0714$, and $\tilde\mu_2\approx1.834$ from the formula and from the weighted average alike.
```check
bt = (1 - Rational(9,10))*Rational(1,5)/(1 - Rational(18,25))
same(bt, Rational(1,14))
mt = sqrt(Rational(9,10))*Rational(1,5)/(1 - Rational(18,25))*2 + sqrt(Rational(4,5))*(1 - Rational(9,10))/(1 - Rational(18,25))*Rational(3,2)
rounds(mt, "1.834")
rounds(2*sqrt(Rational(9,10)), "1.897")
rounds(Rational(3,2)/sqrt(Rational(4,5)), "1.677")
precision = 1/(1 - Rational(9,10)) + Rational(4,5)/Rational(1,5)
same(precision, 14)
same(mt, (10*sqrt(Rational(9,10))*2 + 4*Rational(3,2)/sqrt(Rational(4,5)))/precision)
```
:::

## The same loss as score estimation {#score}

The **score** of a density is the gradient of its logarithm with respect to the variable, $\nabla_x\ln p(x)$. It points towards higher density. Statistics also uses the word for the gradient with respect to the parameters, which is what [Module 12](module_12_EN.html#log-derivative) differentiates; here the gradient is with respect to $x$. For $\mathcal N(\mu,\sigma^2)$ it is $-(x-\mu)/\sigma^2$. For the forward distribution $q(x_t\mid x_0)=\mathcal N\big(\sqrt{\bar\alpha_t}\,x_0,\,1-\bar\alpha_t\big)$, substitute $x_t-\sqrt{\bar\alpha_t}\,x_0=\sqrt{1-\bar\alpha_t}\,\varepsilon$:
$$
\nabla_{x_t}\ln q(x_t\mid x_0)=-\frac{\varepsilon}{\sqrt{1-\bar\alpha_t}}.
$$
A network that predicts the noise is therefore, up to the factor $-1/\sqrt{1-\bar\alpha_t}$, a network that predicts the score. The network sees $x_t$ but not $x_0$, so its best squared-error prediction averages its target over the $x_0$ that could have produced $x_t$. Differentiating $p_t(x_t)=\int p(x_0)\,q(x_t\mid x_0)\,dx_0$ shows that this average is $\nabla\ln p_t(x_t)$, the score of the noisy data: the direction a sampler follows from noise back towards data.

::: example A score in numbers
With $\bar\alpha_2=0.72$, $x_0=2$ and $x_2=1.5$, the noise is $\varepsilon=(1.5-2\sqrt{0.72})/\sqrt{0.28}\approx-0.372$. The score $-(1.5-2\sqrt{0.72})/0.28\approx0.704$ equals $-\varepsilon/\sqrt{0.28}$. It is positive: higher density lies towards larger values.
```check
ab = Rational(18,25)
noise = (Rational(3,2) - 2*sqrt(ab))/sqrt(1 - ab)
rounds(noise, "-0.372")
score = -(Rational(3,2) - 2*sqrt(ab))/(1 - ab)
rounds(score, "0.704")
same(score, -noise/sqrt(1 - ab))
```
:::

::: compute Run the chain
Simulate the two-step chain ten thousand times from $x_0=2$. Then print the mean and variance of the closed form.
```python
import random
from math import sqrt

random.seed(1)
betas = (0.1, 0.2)
samples = []
for _ in range(10_000):
    x = 2.0
    for beta in betas:
        x = sqrt(1 - beta) * x + sqrt(beta) * random.gauss(0, 1)
    samples.append(x)
mean = sum(samples) / len(samples)
var = sum((v - mean) ** 2 for v in samples) / (len(samples) - 1)
print(f"{mean:.3f} {var:.3f}")
print(f"{2 * sqrt(0.72):.3f} {1 - 0.72:.3f}")
```
```output
1.695 0.278
1.697 0.280
```
:::

## In the AI series {#ai}

[Module 5](../ai/module_05_EN.html#s5) of the AI series builds the forward process and its closed form, derives the noise-prediction loss in "From the ELBO to predicting the noise", and reads it as score estimation in "The same loss, seen as score estimation". [Its next section](../ai/module_05_EN.html#s6) turns the trained network into a sampler.

## Exercises {#exercises}

:::: exercise A three-step schedule {#ex-10-1} ★
For $\beta=(0.1,0.2,0.3)$, compute $\bar\alpha_3$ and the coefficients of $x_0$ and of the noise in $x_3$.
::: solution
$\bar\alpha_3=0.9\times0.8\times0.7=0.504$. The signal coefficient is $\sqrt{0.504}\approx0.710$ and the noise coefficient $\sqrt{0.496}\approx0.704$.
```check
ab3 = Rational(9,10)*Rational(4,5)*Rational(7,10)
same(ab3, Rational(63,125))
rounds(sqrt(ab3), "0.710")
rounds(sqrt(1 - ab3), "0.704")
```
:::
::::

:::: exercise Recover the data {#ex-10-2} ★★
With $\bar\alpha_t=0.64$, a noisy value $x_t=1$ was made with noise $\varepsilon=0.5$. Find $x_0$.
::: solution
$x_0=(1-\sqrt{0.36}\times0.5)/\sqrt{0.64}=(1-0.3)/0.8=0.875$.
```check
same((1 - sqrt(1 - Rational(16,25))*Rational(1,2))/sqrt(Rational(16,25)), Rational(7,8))
```
:::
::::

:::: exercise The first step back {#ex-10-3} ★★★
Show that for $t=1$ the posterior is a point: $\tilde\beta_1=0$ and $\tilde\mu_1=x_0$.
::: solution
With $\bar\alpha_0=1$ and $\bar\alpha_1=\alpha_1$, the variance is $\tilde\beta_1=(1-1)\beta_1/(1-\alpha_1)=0$. In the mean, the weight of $x_0$ is $\sqrt{1}\,\beta_1/(1-\alpha_1)=1$ and the weight of $x_1$ is $\sqrt{\alpha_1}\,(1-1)/(1-\alpha_1)=0$. Given $x_0$, the value before the first step is $x_0$ itself.
```check
a1 = symbols('a1', positive=True)
same((1 - 1)*(1 - a1)/(1 - a1), 0)
same(sqrt(1)*(1 - a1)/(1 - a1), 1)
same(sqrt(a1)*(1 - 1)/(1 - a1), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can $x_t$ be sampled from $x_0$ in one step?
- [x] A sum of independent Gaussian terms is Gaussian, and the variances add
- [ ] The schedule is constant
- [ ] The network predicts $x_t$
> The noise terms combine into one with variance $1-\bar\alpha_t$.

? What does a noise-prediction network learn, up to a scale?
- [ ] The prior
- [x] The score of the noisy data
- [ ] The KL divergence to the prior
> The target $-\varepsilon/\sqrt{1-\bar\alpha_t}$ is the score of $q(x_t\mid x_0)$. Averaged over the possible $x_0$, it is the score of the noisy data.

? When $\bar\alpha_t$ is close to zero, what is $x_t$ close to?
- [ ] $x_0$
- [x] Pure noise, distributed as $\mathcal N(0,1)$
- [ ] Exactly zero
> The signal coefficient $\sqrt{\bar\alpha_t}$ vanishes and the noise variance approaches one.
```
