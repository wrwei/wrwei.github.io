---
title: Autoregression and ARMA models
part: 1
minutes: 105
needs: Modules 1–2, polynomial roots and geometric series
lead: A shock can disappear after two observations or leave a long tail. Read that response from a recurrence, and learn when the recurrence can be run using only past information.
goals:
  - Construct a causal stationary autoregression and distinguish it from a forward simulation with a fixed start
  - Test causality and invertibility using the correct polynomial roots
  - Compute autocovariances and impulse responses for AR and ARMA models
---

## A recurrence needs an initial law {#first}

Every hour a storage system measures the deviation $X_t$ of its load from a stable baseline. A deviation can persist. A simple **autoregressive model of order one**, or AR(1), is

$$
X_t=\phi X_{t-1}+\varepsilon_t,
$$

where $\varepsilon_t$ is zero-mean white noise with variance $\sigma^2>0$. If $\phi=0.8$, a shock of size ten contributes eight units one hour later and $10(0.8)^4=4.096$ four hours later. These contributions describe what changes between two runs receiving the same later shocks.

Start at $X_0=0$ and iterate forward. Then $X_t=\sum_{j=0}^{t-1}\phi^j\varepsilon_{t-j}$ and the variance at $t\ge1$ is $\sigma^2\sum_{j=0}^{t-1}\phi^{2j}$. Except for degenerate special cases the early variances change with time. To model a system that has been running for a very long time, we want a stationary solution on all integer times.

If $\lvert\phi\rvert<1$, the [infinite filter](module_02_EN.html#invert) with coefficients $\phi^j$ converges in mean square. Set

$$
X_t=\sum_{j=0}^\infty\phi^j\varepsilon_{t-j},\qquad \gamma(0)=\frac{\sigma^2}{1-\phi^2}.
$$

Shifting the series one step and multiplying by $\phi$ verifies the equation. Matching common inputs gives $\gamma(h)=\phi^{\lvert h\rvert}\gamma(0)$. This solution is **causal**, expressed in terms of current and earlier shocks. For independent Gaussian shocks, sampling $X_0$ from the centred normal law with this variance independently of future noise gives a stationary forward simulation. For independent, identically distributed non-Gaussian shocks, strict stationarity generally requires matching the entire initial law. With dependent shocks, the initial state may also need to depend on future shocks.

For a series with nonzero mean, writing $Y_t=c+\phi Y_{t-1}+\varepsilon_t$ gives the stationary mean $\mu=c/(1-\phi)$ when $\lvert\phi\rvert<1$. Subtracting $\mu$ recovers the centred equation. Confusing the intercept with the mean can move every long-horizon forecast.

## Can a stationary solution depend on tomorrow? {#future}

A stationary solution with finite variance must have the causal expansion above when $\lvert\phi\rvert<1$. Iterating back $m$ steps leaves $\phi^m X_{t-m}$, whose mean-square norm tends to zero since the second moment is constant. This proves uniqueness for a given driving noise.

If $\lvert\phi\rvert>1$, solve in the other direction. Then $X_t=\phi^{-1}X_{t+1}-\phi^{-1}\varepsilon_{t+1}$, and iteration now gives

$$
X_t=-\sum_{j=1}^\infty \phi^{-j}\varepsilon_{t+j}.
$$

The sum is mean-square convergent and stationary in the weak sense. It uses **future** shocks. Its covariance with $\varepsilon_{t+1}$ is $-\sigma^2/\phi$, whereas any linear filter using only present and past white noise has zero such covariance. The recurrence has a stationary solution, but its noise cannot be interpreted as fresh prediction errors driving the system forward.

When $\phi=1$ or $\phi=-1$, the variance of $X_t-\phi^m X_{t-m}$ must equal $m\sigma^2$ by iteration and whiteness. Under weak stationarity that variance is bounded above by $4\gamma(0)$ for all $m$, a contradiction. This separates the boundary from both stable and anticipative cases.

## Backshift polynomials {#polynomials}

Define $BX_t=X_{t-1}$ and let $B^j$ shift back $j$ times. A centred **ARMA(p,q)** model combines autoregressive and moving average terms. We use the sign convention

$$
\Phi(B)X_t=\Theta(B)\varepsilon_t,\qquad \Phi(z)=1-\sum_{j=1}^p\phi_jz^j,\quad\Theta(z)=1+\sum_{j=1}^q\theta_jz^j.
$$

Assume the polynomials have no common factor and the model uses white noise of positive variance. For stable one-sided filters with absolutely summable coefficients, the rules are

| Question | Required zeros | Filter |
|---|---|---|
| Can current and past shocks produce the series? | All roots of $\Phi$ outside the closed unit disk | $\Theta/\Phi$ |
| Can current and past observations recover the shocks in the causal model? | All roots of $\Theta$ outside the closed unit disk | $\Phi/\Theta$ |

**Why these tests work.** Factor a denominator with constant term one as $\prod_j(1-\lambda_j z)$. Its roots are $1/\lambda_j$. Each factor has reciprocal series $\sum_{k\ge0}\lambda_j^k z^k$ with absolutely summable coefficients when $\lvert\lambda_j\rvert<1$. Finite products remain absolutely summable by bounding the convolution with the product of the coefficient sums in absolute value. Multiplying by the numerator gives the desired filter.

Conversely, a stable causal filter $\Psi(z)=\sum_{j\ge0}\psi_jz^j$ must satisfy $\Phi\Psi=\Theta$. The coefficients must agree because a white-noise combination of zero variance has every coefficient zero. The series is continuous throughout the closed unit disk by absolute summability. A denominator root there would force a common numerator root. Apply the same argument to the inverse filter in the causal representation. A common factor requires separate care. Cancelling a unit-root factor from a recurrence can discard a random constant component.

## Derive covariance from a recurrence {#covariance}

For a causal AR(p), multiply the centred recurrence by $X_{t-h}$ and take expectations. The driving shock is uncorrelated with earlier observations, while its covariance with $X_t$ is $\sigma^2$. We obtain the **Yule–Walker equations**

$$
\gamma(h)=\sum_{j=1}^p\phi_j\gamma(h-j)+\sigma^2\mathbf1\{h=0\},\qquad h\ge0.
$$

::: example A second-order model with two decay rates
Take $\phi_1=3/4$, $\phi_2=-1/8$ and $\sigma^2=1$. The polynomial is $(1-z/2)(1-z/4)$, so its roots are two and four. The lag-one equation uses $\gamma(-1)=\gamma(1)$ and gives $\rho(1)=(3/4)/(1+1/8)=2/3$. Next $\rho(2)=(3/4)(2/3)-1/8=3/8$. The zero-lag equation gives $\gamma(0)=1/[1-(3/4)(2/3)+(1/8)(3/8)]=64/35$.
```check
f_,g_=Rational(3,4),-Rational(1,8)
same(expand((1-z/2)*(1-z/4)),1-f_*z-g_*z**2)
rho1_=f_/(1-g_)
rho2_=f_*rho1_+g_
same(rho1_,Rational(2,3))
same(rho2_,Rational(3,8))
same(1/(1-f_*rho1_-g_*rho2_),Rational(64,35))
```
:::

For a causal ARMA(1,1) the coefficients of $(1+\theta z)/(1-\phi z)$ are $\psi_0=1$ and $\psi_j=(\phi+\theta)\phi^{j-1}$ for $j\ge1$. The variance equals the sum of their squares multiplied by the shock variance $\sigma^2$. The lag-one equation also includes a moving average term, since $\varepsilon_{t-1}$ is correlated with $X_{t-1}$.

$$
\gamma(0)=\sigma^2\left(1+\frac{(\phi+\theta)^2}{1-\phi^2}\right),\qquad \gamma(1)=\phi\gamma(0)+\theta\sigma^2.
$$

For $h\ge2$ the moving average inputs are uncorrelated with $X_{t-h}$ and $\gamma(h)=\phi\gamma(h-1)$. The shock response has a geometric tail unless the numerator cancels the autoregressive factor.

::: compute Truncate the impulse response and account for the residual
For $\phi=3/5$, $\theta=1/5$ and unit shock variance, the variance is two. Generate the impulse response by matching coefficients in $\Phi\Psi=\Theta$. Add the exact tail variance after the last retained coefficient.
```python
from fractions import Fraction as F

phi, theta = F(3, 5), F(1, 5)
psi = F(1)
partial = psi**2
for j in range(1, 21):
    psi = phi*psi + (theta if j == 1 else 0)
    partial += psi**2
    tail = (phi*psi)**2/(1-phi**2)
    assert partial + tail == 2
    if j in (1, 2, 4, 10, 20):
        print(j, *(f"{float(u):.7g}" for u in (psi, partial, tail)))
```
```output
1 0.8 1.64 0.36
2 0.48 1.8704 0.1296
4 0.1728 1.983204 0.01679616
10 0.008062157 1.999963 3.656158e-05
20 4.874878e-05 2 1.336749e-09
```
The columns show lag, response, variance so far and omitted variance. Replacing $\phi$ by a value near one slows the decay. When experimenting, update the assertion using the new analytic variance as well.
:::

## Exercises {#exercises}

:::: exercise Recover a mean and a variance {#ex-3-1} ★
For $Y_t=3+0.75Y_{t-1}+\varepsilon_t$ with $\sigma^2=7$, find the causal stationary mean and variance.
::: solution
The mean is $3/(1-0.75)=12$. After centring, use the geometric sum to obtain variance $7/(1-0.75^2)=16$.
```check
same(3/(1-f_),12)
same(7/(1-f_**2),16)
```
:::
::::

:::: exercise Read a damped oscillation {#ex-3-2} ★★
Take $X_t=-X_{t-2}/4+\varepsilon_t$. Find the autoregressive roots, the lag-one correlation and the lag-two correlation.
::: solution
The roots of $1+z^2/4$ are $\pm2i$, both outside the unit disk. The lag-one equation is $\rho(1)=-\rho(1)/4$, so $\rho(1)=0$. Then $\rho(2)=-1/4$. Odd and even times have separate shock histories.
```check
same_set(solve(1+z**2/4,z),[-2*I,2*I])
same(solve(Eq(x,-x/4),x),[0])
```
:::
::::

:::: exercise A cancellation that loses a component {#ex-3-3} ★★★
Consider $(1-B)X_t=(1-B)\varepsilon_t$. Is $X_t=\varepsilon_t$ the only weakly stationary solution? Explain what cancellation might discard.
::: solution nocheck
The recurrence says $X_t-\varepsilon_t$ is constant in time. For example take $X_t=\varepsilon_t+C$ with a single independent, nonconstant, centred square-integrable $C$. This solves the equation and is weakly stationary, with covariance $\operatorname{Var}(C)$ at every nonzero lag. Cancelling the factor would force the common component to vanish.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the root of $1-0.8z$?
- [x] $1.25$
- [ ] $0.8$
- [ ] $-0.8$
> The root is the reciprocal of the recurrence coefficient.

? What can happen when $\lvert\phi\rvert>1$ in an AR(1) equation?
- [ ] A stable causal solution always exists.
- [ ] No stationary solution of any kind exists.
- [x] A stationary solution can use future shocks.
> Solving backwards yields a convergent series in future noise.

? Which polynomial controls stable recovery of the shocks in a causal coprime ARMA model?
- [ ] The autoregressive polynomial
- [x] The moving average polynomial
- [ ] Only the intercept
> The inverse filter divides by the moving average polynomial.
```
