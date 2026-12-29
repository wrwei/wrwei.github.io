---
title: The ELBO and the reparameterisation trick
part: 5
minutes: 80
needs: Modules 2 and 3, and Gaussian distributions
lead: Turn a log-likelihood you cannot compute into a bound you can maximise, and differentiate through a random sample.
goals:
  - Derive the evidence lower bound with Jensen's inequality and from an exact identity
  - Compute the KL divergence between two Gaussians and the bound of a two-state latent model
  - Explain why writing a sample as $z=\mu+\sigma\varepsilon$ gives a gradient through it
---

## A bound on the log of a sum {#elbo}

A latent-variable model explains an observation $x$ through an unobserved value $z$. For discrete $z$, $p(x)=\sum_z p(z)\,p(x\mid z)$. For continuous $z$ use an integral of densities. In a large model, computing this marginal exactly can be impractical. Fix $x$ with $0<p(x)<\infty$. For the derivation below, assume $q(z)$ and $p(z)p(x\mid z)$ have the same positive support up to null sets and all displayed logarithmic expectations are finite. We can then rewrite the marginal as an average under $q$.
$$
\ln p(x)=\ln\mathbb E_q\!\left[\frac{p(z)\,p(x\mid z)}{q(z)}\right]\ \ge\ \mathbb E_q\!\left[\ln\frac{p(z)\,p(x\mid z)}{q(z)}\right]=\mathrm{ELBO}(q).
$$
The inequality is Jensen's: the logarithm is concave, so the logarithm of an average is at least the average of the logarithms. This is the **evidence lower bound**. Splitting the logarithm as $\ln p(x\mid z)-\ln\frac{q(z)}{p(z)}$ gives the form used in practice,
$$
\mathrm{ELBO}(q)=\mathbb E_q[\ln p(x\mid z)]-D_{\rm KL}\big(q\,\|\,p(z)\big),
$$
a reconstruction term minus a charge for moving away from the prior. Bayes' rule, $p(z)\,p(x\mid z)=p(x)\,p(z\mid x)$, turns the bound into an identity. Substituting it, $\mathrm{ELBO}(q)=\ln p(x)-\mathbb E_q\big[\ln\frac{q(z)}{p(z\mid x)}\big]$, so
$$
\ln p(x)=\mathrm{ELBO}(q)+D_{\rm KL}\big(q\,\|\,p(z\mid x)\big).
$$
The gap is the KL divergence from $q$ to the posterior. It is never negative, and it is zero exactly when $q$ equals the posterior almost everywhere. If $q$ puts positive mass where the posterior is zero, the KL divergence is infinite and the displayed sum would involve subtracting infinities.

::: example Two latent states
Let $p(z=0)=p(z=1)=1/2$, $p(x\mid z=0)=0.2$ and $p(x\mid z=1)=0.6$. Then $p(x)=0.4$ and $\ln p(x)\approx-0.916$. With $q=(1/2,1/2)$, the prior itself, the KL term is zero and the bound is the reconstruction term: $\tfrac12\ln0.2+\tfrac12\ln0.6\approx-1.060$. The posterior is $p(z\mid x)=(0.25,0.75)$, and the KL divergence from $q$ to it, about $0.144$, is exactly the gap.
```check
px = Rational(1,2)*Rational(1,5) + Rational(1,2)*Rational(3,5)
same(px, Rational(2,5))
rounds(log(px), "-0.916")
elbo = Rational(1,2)*log(Rational(1,5)) + Rational(1,2)*log(Rational(3,5))
rounds(elbo, "-1.060")
post = (Rational(1,2)*Rational(1,5)/px, Rational(1,2)*Rational(3,5)/px)
same(post, (Rational(1,4), Rational(3,4)))
gap = Rational(1,2)*log(Rational(1,2)/post[0]) + Rational(1,2)*log(Rational(1,2)/post[1])
rounds(gap, "0.144")
same(log(px), elbo + gap)
```
:::

## Gaussians {#gaussians}

In a common variational autoencoder the prior of each latent coordinate is $\mathcal N(0,1)$, and the encoder specifies a Gaussian $q=\mathcal N(\mu,\sigma^2)$ with $\sigma>0$ for that coordinate. The KL term then has a closed form. For one coordinate,
$$
D_{\rm KL}\big(\mathcal N(\mu_1,\sigma_1^2)\,\|\,\mathcal N(\mu_2,\sigma_2^2)\big)=\ln\frac{\sigma_2}{\sigma_1}+\frac{\sigma_1^2+(\mu_1-\mu_2)^2}{2\sigma_2^2}-\frac12,
$$
for $\sigma_1,\sigma_2>0$. When both distributions factor across coordinates, these KL terms add. To derive the formula, take the expectation of the log density ratio under the first Gaussian. The expected squared distances from $\mu_1$ and $\mu_2$ are $\sigma_1^2$ and $\sigma_1^2+(\mu_1-\mu_2)^2$, respectively. The ratio of the normalising constants gives the logarithmic term.

::: example A shifted, narrow distribution
For $q=\mathcal N(1,0.5^2)$ against $\mathcal N(0,1)$ the formula gives $\ln2+(0.25+1)/2-1/2\approx0.818$ nats. Integrating $q\ln(q/p)$ directly gives the same value.
```check
kl = log(2) + (Rational(1,4) + 1)/2 - Rational(1,2)
rounds(kl, "0.818")
q = exp(-(x - 1)**2/(2*Rational(1,4)))/(sqrt(2*pi)*Rational(1,2))
same(integrate(q*(log(2) - 2*(x - 1)**2 + x**2/2), (x, -oo, oo)), kl)
```
:::

## A gradient through the sample {#reparameterisation}

With a neural-network decoder the reconstruction term $\mathbb E_q[\ln p(x\mid z)]$ often has no convenient closed form, so training estimates it from samples. Write $f(z)=\ln p(x\mid z)$. To differentiate the average with respect to $\mu$ and $\sigma$, we need to specify how the sampled $z$ changes as those parameters vary. Draw noise independently of the parameters and hold it fixed while differentiating.
$$
z=\mu+\sigma\varepsilon,\qquad \varepsilon\sim\mathcal N(0,1).
$$
Now $\mathbb E_q[f(z)]=\mathbb E_\varepsilon[f(\mu+\sigma\varepsilon)]$. Suppose $f$ is differentiable and both partial derivatives of $f(\mu+\sigma\varepsilon)$ with respect to $\mu$ and $\sigma$ in a neighbourhood of the parameter values are bounded in magnitude by an integrable function of $\varepsilon$. Then dominated convergence applied to the difference quotients lets us differentiate inside the average. The derivatives with respect to $\mu$ and $\sigma$ are $\mathbb E[f'(z)]$ and $\mathbb E[f'(z)\varepsilon]$. The **reparameterisation trick** estimates these averages using sampled noise. [Module 12](module_12_EN.html) develops an alternative that differentiates the probabilities and also works for discrete choices.

::: example A case with an exact answer
For $f(z)=z^2$, $\mathbb E[z^2]=\mu^2+\sigma^2$, so the gradients are $2\mu$ and $2\sigma$. The reparameterised averages agree: $\mathbb E[2(\mu+\sigma\varepsilon)]=2\mu$ and $\mathbb E[2(\mu+\sigma\varepsilon)\varepsilon]=2\sigma$, because $\mathbb E[\varepsilon]=0$ and $\mathbb E[\varepsilon^2]=1$.
```check
eps = symbols('eps')
phi = exp(-eps**2/2)/sqrt(2*pi)
same(integrate((m + s*eps)**2*phi, (eps, -oo, oo)), m**2 + s**2)
same(integrate(2*(m + s*eps)*phi, (eps, -oo, oo)), 2*m)
same(integrate(2*(m + s*eps)*eps*phi, (eps, -oo, oo)), 2*s)
```
:::

::: compute Estimate the gradients by sampling
Average the reparameterised gradients over ten thousand draws, then print the exact values $2\mu$ and $2\sigma$.
```python
import random

random.seed(0)
mu, sigma = 1.0, 0.5
draws = [random.gauss(0, 1) for _ in range(10_000)]
grad_mu = sum(2 * (mu + sigma * e) for e in draws) / len(draws)
grad_sigma = sum(2 * (mu + sigma * e) * e for e in draws) / len(draws)
print(f"{grad_mu:.3f} {grad_sigma:.3f}")
print(f"{2 * mu:.3f} {2 * sigma:.3f}")
```
```output
1.999 0.993
2.000 1.000
```
:::

## In the AI series {#ai}

[Module 5](../ai/module_05_EN.html#s3) of the AI series derives the bound both ways in "The evidence lower bound, two ways", uses the Gaussian KL term to train a variational autoencoder, and compares the reparameterisation trick with the score-function estimator in "Getting a gradient through the sample". [Module 10](module_10_EN.html) applies the same bound to diffusion.

## Exercises {#exercises}

:::: exercise Another choice of $q$ {#ex-9-1} ★
For the two-state model of Example 9.1, compute the bound and the gap for $q=(0.4,0.6)$.
::: solution
The joint values $p(z)\,p(x\mid z)$ are $0.1$ and $0.3$, so the bound is $0.4\ln(0.1/0.4)+0.6\ln(0.3/0.6)=0.4\ln0.25+0.6\ln0.5\approx-0.970$. Using the unrounded bound, the gap is $0.4\ln(0.4/0.25)+0.6\ln(0.6/0.75)\approx0.054$, the KL divergence from $q$ to the posterior.
```check
q0, q1 = Rational(2,5), Rational(3,5)
elbo = q0*log(Rational(1,10)/q0) + q1*log(Rational(3,10)/q1)
rounds(elbo, "-0.970")
gap = q0*log(q0/Rational(1,4)) + q1*log(q1/Rational(3,4))
rounds(gap, "0.054")
same(log(Rational(2,5)), elbo + gap)
```
:::
::::

:::: exercise A wider distribution {#ex-9-2} ★★
Compute $D_{\rm KL}\big(\mathcal N(0,2^2)\,\|\,\mathcal N(0,1)\big)$. Which term of the formula makes it positive?
::: solution
$\ln(1/2)+(4+0)/2-1/2\approx-0.693+1.5=0.807$ nats. The logarithm is negative here; the variance term $\sigma_1^2/(2\sigma_2^2)=2$ charges the extra spread.
```check
rounds(log(Rational(1,2)) + Integer(4)/2 - Rational(1,2), "0.807")
holds(log(Rational(1,2)) < 0)
```
:::
::::

:::: exercise The best $q$ {#ex-9-3} ★★★
Assuming the posterior is an allowed choice of $q$, show that the bound is largest when $q$ is the posterior, and that its largest value is $\ln p(x)$. Check it on the two-state model.
::: solution
By the identity, $\mathrm{ELBO}(q)=\ln p(x)-D_{\rm KL}(q\,\|\,p(z\mid x))$. The first term does not depend on $q$, and the KL divergence is nonnegative and zero only at the posterior. For the two-state model, $q=(1/4,3/4)$ gives $\tfrac14\ln(0.1/0.25)+\tfrac34\ln(0.3/0.75)=\ln0.4$.
```check
elbo = Rational(1,4)*log(Rational(1,10)/Rational(1,4)) + Rational(3,4)*log(Rational(3,10)/Rational(3,4))
same(elbo, log(Rational(2,5)))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the gap between $\ln p(x)$ and the ELBO?
- [ ] The KL divergence from $q$ to the prior
- [x] The KL divergence from $q$ to the posterior
- [ ] The reconstruction term
> $\ln p(x)=\mathrm{ELBO}(q)+D_{\rm KL}(q\,\|\,p(z\mid x))$.

? Which property of the logarithm gives the bound?
- [x] It is concave
- [ ] It is increasing
- [ ] It turns products into sums
> By Jensen's inequality, the logarithm of an average is at least the average of the logarithms.

? Why write $z=\mu+\sigma\varepsilon$?
- [ ] To make the samples independent of each other
- [x] So that the parameters enter through a differentiable function and the noise does not depend on them
- [ ] To make the KL term zero
> With the stated integrability bound, we can differentiate the sample function inside the expectation over $\varepsilon$.
```
