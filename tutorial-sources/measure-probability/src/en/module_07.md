---
title: Characteristic functions and the central limit theorem
part: 3
minutes: 110
needs: Modules 1 and 3, complex exponentials, dominated convergence and Fubini's theorem
lead: When does a standardised sum of independent observations have a Gaussian limit? Prove the central limit theorem using characteristic functions and a small independent Gaussian perturbation.
goals:
  - Compute characteristic functions and combine independent terms
  - Prove a continuity theorem using Gaussian smoothing
  - Prove the central limit theorem for independent and identically distributed variables without assuming a finite third moment
---

## A bounded test for every real distribution {#transform}

The [strong law](module_06_EN.html#truncate) says where the average goes. To ask how its fluctuations behave, centre the sum and divide by a scale matching its standard deviation. The difficulty is identifying the shape of the resulting distribution. An independent sum becomes particularly simple after one change of representation.

For a real random variable $X$, define its **characteristic function** at real $t$ by

$$
\varphi_X(t)=E[e^{itX}]=E[\cos(tX)]+iE[\sin(tX)],\qquad i^2=-1.
$$

It always exists because $\lvert e^{itX}\rvert=1$. In particular $\varphi_X(0)=1$, $\lvert\varphi_X(t)\rvert\le1$ and $\varphi_X$ is continuous by dominated convergence. Its value depends only on the law of $X$. For real $a,b$, $\varphi_{aX+b}(t)=e^{itb}\varphi_X(at)$. For independent $X,Y$ the product identity is

$$
\varphi_{X+Y}(t)=E[e^{itX}e^{itY}]=\varphi_X(t)\varphi_Y(t).
$$

The last step follows by integrating a bounded product against the product law. A fair sign has characteristic function $\cos t$, whereas a Poisson variable of mean $\lambda$ has $\exp(\lambda(e^{it}-1))$ by summing its probability series. A sum of independent Poisson variables is Poisson with mean equal to the sum of their means, since the exponents add.

## Compute the Gaussian transform once {#gaussian}

Let $G$ be standard normal with density $g(x)=e^{-x^2/2}/\sqrt{2\pi}$. Differentiate $\psi(t)=E[e^{itG}]$ with respect to $t$. Difference quotients are dominated by $\lvert G\rvert$ because $\lvert e^{iv}-1\rvert\le\lvert v\rvert$. Thus $\psi'(t)=iE[Ge^{itG}]$. Since $g'(x)=-xg(x)$, integration by parts gives

$$
\psi'(t)=-i\int_{\mathbb R} e^{itx}g'(x)\,dx=-t\psi(t).
$$

The boundary terms vanish because $g(x)\to0$ at both ends. Solving with $\psi(0)=1$ gives $\psi(t)=e^{-t^2/2}$. A rescaled version of this same integral will let us recover information about distribution functions. For $s>0$ put $g_s(x)=g(x/s)/s$. Changing variables in the Gaussian transform gives

$$
g_s(x)=\frac1{2\pi}\int_{\mathbb R}e^{-itx}e^{-s^2t^2/2}\,dt.
$$

There is no need for a general inversion theorem in this argument. Substitute $v=st$ and use the characteristic function of $G$ at $-x/s$.

## From transforms back to probability {#continuity}

::: theorem A continuity theorem for a known candidate limit
If $\varphi_{X_n}(t)\to\varphi_X(t)$ for every real $t$, where the right side is the characteristic function of a real random variable $X$, then $X_n\Rightarrow X$.
:::

**Smooth first.** Add independent noise $sG$ to each variable, on a product space if necessary. At a fixed $s>0$ the density of $X_n+sG$ is $f_{n,s}(x)=E[g_s(x-X_n)]$, by conditioning on $X_n$. Insert the integral above. The absolute value of the integrand is bounded by the integrable Gaussian factor, so [Fubini's theorem](../measure-theory/module_07_EN.html#tonelli) gives

$$
f_{n,s}(x)=\frac1{2\pi}\int_{\mathbb R}e^{-itx}\varphi_{X_n}(t)e^{-s^2t^2/2}\,dt.
$$

By dominated convergence in $t$ these densities converge pointwise to the density $f_s$ of $X+sG$. To see why their integrals over half-lines converge, use $\min(f_{n,s},f_s)\to f_s$ pointwise, dominated by $f_s$. Both densities integrate to one. Therefore

$$
\int_{\mathbb R}\lvert f_{n,s}-f_s\rvert\,dx=2-2\int_{\mathbb R}\min(f_{n,s},f_s)\,dx\longrightarrow0.
$$

**Remove the noise.** Fix a continuity point $x$ of the law's distribution function $F$ and $\delta>0$. Write $p_s=P(\lvert sG\rvert>\delta)$. Outside that event smoothing changes a value by at most $\delta$. With $F_{n,s}$ the smoothed distribution function,

$$
F_{n,s}(x-\delta)-p_s\le F_n(x)\le F_{n,s}(x+\delta)+p_s.
$$

Take lower and upper limits in $n$ at fixed $s$. The smoothed functions converge by the integral estimate. Apply the same noise comparison to the limiting variable $X$, once more allowing a shift of $\delta$ and an error $p_s$. This yields

$$
F(x-2\delta)-2p_s\le\liminf_n F_n(x)\le\limsup_n F_n(x)\le F(x+2\delta)+2p_s.
$$

Send $s$ to zero first, making $p_s\to0$ at fixed $\delta$. Then send $\delta$ to zero and use continuity at $x$. This proves the theorem. As a consequence, two variables with identical characteristic functions have the same law. Apply the result to a constant sequence of laws. Equality at the continuity points of the candidate law extends to every point by right continuity, since a distribution function has at most countably many jumps.

## Only the second moment is needed {#clt}

::: theorem Central limit theorem for independent identically distributed data
Let $X_i$ be independent with the same law, finite mean $\mu$ and finite positive variance $\sigma^2$. Then

$$
Z_n=\frac{\sum_{k=1}^n(X_k-\mu)}{\sigma\sqrt n}\ \Rightarrow\ N(0,1).
$$
:::

**Proof.** Write $Y=(X_1-\mu)/\sigma$. Differentiating the characteristic function twice under the expectation is justified by the integrable bounds $\lvert Y\rvert$ and $Y^2$ on the successive difference quotients. The second derivative $-E[Y^2e^{itY}]$ is continuous by dominated convergence. At zero the derivatives are $iE[Y]=0$ and $-E[Y^2]=-1$. Taylor expansion at zero gives

$$
\varphi_Y(u)=1-u^2/2+o(u^2).
$$

For any fixed $t$, independence gives

$$
\varphi_{Z_n}(t)=\left[\varphi_Y(t/\sqrt n)\right]^n=\left[1-\frac{t^2}{2n}+o(1/n)\right]^n\longrightarrow e^{-t^2/2}.
$$

For the complex-valued limit, use the logarithm defined by its power series near one. Since $\log(1+z)=z+O(\lvert z\rvert^2)$, multiplying the logarithm by $n$ gives a limit of $-t^2/2$. Exponentiate and apply the continuity theorem with candidate $G$. No third moment or density of the observations was used.

::: example The lattice survives at every finite size
For independent fair signs, the characteristic function is $\cos(t/\sqrt n)^n$ for the standardised sum. At $n=4$, zero has probability $\binom42/2^4=3/8$. The standard normal assigns zero probability to that singleton. Weak convergence allows this discrepancy to diminish as $n$ increases. It gives no fixed-size error bound.
```check
same(binomial(4,2)/2**4,Rational(3,8))
same(diff(cos(t),t,2).subs(t,0),-1)
same(limit((cos(t)-1)/t**2,t,0),-Rational(1,2))
```
:::

::: compute Check transforms and endpoint masses separately
At $t=1$ compute the characteristic function error. Separately compute the exact probability of a zero sum and the excess of the CDF at zero over the Gaussian value. Symmetry puts exactly half the central atom into that excess.
```python
from math import comb, cos, exp, sqrt

for n in (4, 5, 16, 64, 256, 1024):
    error = abs(cos(1/sqrt(n))**n - exp(-0.5))
    atom = comb(n, n//2)/2**n if n % 2 == 0 else 0
    print(n, *(f"{z:.6f}" for z in (error, atom, atom/2)))
```
```output
4 0.013398 0.375000 0.187500
5 0.010589 0.000000 0.000000
16 0.003204 0.196381 0.098190
64 0.000793 0.099347 0.049673
256 0.000198 0.049819 0.024910
1024 0.000049 0.024928 0.012464
```
For odd sample sizes zero cannot be a sum of the signs. The CDF at zero can agree perfectly with the Gaussian answer even while large errors remain at other thresholds. Checking one threshold or one frequency never proves a distributional limit.
:::

## Exercises {#exercises}

:::: exercise A shift and a reflection {#ex-7-1} ★
If $X$ is a fair sign, compute the characteristic function of $3-2X$ and verify its mean and variance from derivatives at zero.
::: solution
The transform is $e^{3it}\cos(2t)$. Its first derivative at zero is $3i$ and second derivative is $-13$, giving mean three and variance $13-9=4$.
```check
f_=exp(3*I*t)*cos(2*t)
same(diff(f_,t).subs(t,0),3*I)
same(diff(f_,t,2).subs(t,0),-13)
```
:::
::::

:::: exercise A pointwise limit that cannot be a characteristic function {#ex-7-2} ★★
Let $Y_n=nG$ for standard normal $G$. Find the pointwise limit of the characteristic functions. Why can the continuity theorem above not be applied?
::: solution nocheck
We obtain $e^{-n^2t^2/2}$. Its pointwise limit equals one at zero and zero elsewhere. The limit is discontinuous at zero and therefore cannot be the characteristic function of any probability law. The candidate-law hypothesis fails.
:::
::::

:::: exercise A count limit from products {#ex-7-3} ★★★
For fixed $\lambda>0$ and integers $n>\lambda$, use characteristic functions to prove that a binomial count with parameters $n,\lambda/n$ tends in distribution to a Poisson law.
::: solution nocheck
One Bernoulli factor has transform $1+(\lambda/n)(e^{it}-1)$. The product of $n$ independent factors tends to $\exp(\lambda(e^{it}-1))$. This is the Poisson characteristic function derived above. The continuity theorem finishes the proof.
:::
::::

## Check yourself {#quiz}

```quiz
? Why does every real random variable have a characteristic function?
- [x] The complex exponential has modulus one.
- [ ] Every random variable has finite variance.
- [ ] The distribution must have a density.
> Boundedness gives integrability for every probability measure.

? Which condition turns an independent sum into a product of transforms?
- [ ] Identical means alone
- [ ] Zero covariance alone
- [x] Joint independence of the terms
> The product comes from factorising expectations of bounded functions.

? In the smoothing argument, which limit comes first?
- [ ] The noise scale goes to zero at fixed sample size.
- [x] The sequence index grows at a fixed positive noise scale.
- [ ] The second moment tends to zero.
> A fixed Gaussian factor provides the integrable bound for the transform integral.
```
