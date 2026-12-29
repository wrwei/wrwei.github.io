---
title: Project — recovering a heat source
part: 4
minutes: 130
needs: Modules 1, 3 and 7, sine identities and least squares
lead: Infer a source from noisy temperatures. Compare two independent calculations of the fitted coefficients and discover why predicting temperatures can be easier than locating the heat.
goals:
  - Explain loss of resolution using the eigenvalues of a heat operator
  - Derive a regularised estimator and verify it with an adjoint gradient
  - Select regularisation on validation sensors and report a separate test error
---

## Plan the experiment {#setup}

Return to the steady rod $-u''=f$ on $(0,1)$, with zero temperatures at both ends. In the forward problem, the source determines the temperature. In the inverse problem, sensors provide noisy temperatures and we try to infer the source. With finitely many sensors, an arbitrary function has far more freedom than the data can resolve. Restrict the unknown to $D$ amplitudes,
$$
f_\theta(x)=\sum_{j=1}^D\theta_j\sin(j\pi x),\qquad
u_\theta(x)=\sum_{j=1}^D\frac{\theta_j}{(j\pi)^2}\sin(j\pi x).
$$
Differentiating twice verifies the exact temperature. The eighth source mode produces only $1/64$ as much temperature amplitude as the first for equal source amplitude. Inversion must amplify that weak signal and any noise projected onto it.

Choose $N=64$ grid intervals and $D=8$. Generate synthetic observations from the **continuous** formula with true coefficients $(1,-0.45,0.25,0,\ldots,0)$, adding independent uniform perturbations between $-0.0007$ and $0.0007$. Fit with the **discrete** operator from Module 1. This deliberately includes a small model discrepancy. Use interior node indices as follows.

| Role | Indices | Use |
| --- | --- | --- |
| Training | $4,8,\ldots,60$ | Fit the coefficients for each penalty |
| Validation | $2,6,\ldots,62$ | Select the penalty by prediction error |
| Test | $1,3,\ldots,63$ | Evaluate the selected model once |

The known true coefficients are reserved for diagnosis. A real experiment would usually have no access to them.

## A direct solution in mode coordinates {#modes}

Let $B_{ij}=\sin(j\pi i/N)$ for $1\le i<N$, and let $C$ select the training rows. The grid state solves $A_hu=B\theta$. The sine addition identity in the three-point stencil gives
$$
A_h B_{\cdot j}=\lambda_j B_{\cdot j},\qquad
\lambda_j=4N^2\sin^2\!\left(\frac{j\pi}{2N}\right).
$$
The predicted training temperatures are $H\theta$ for $H=CA_h^{-1}B$. Its $j$th column equals $s_j/\lambda_j$, where $s_j$ contains $\sin(j\pi k/m)$ for $k=1,\ldots,m-1$ and $m=16$. These sampled sine vectors are orthogonal when $1\le j<m$. They are eigenvectors of the symmetric coarse tridiagonal operator with distinct eigenvalues. Moreover
$$
\norm{s_j}^2=\tfrac12\sum_{k=1}^{m-1}[1-\cos(2j\pi k/m)]=m/2.
$$
The cosine sum is $-1$ because adding the $k=0$ term completes a geometric sum of roots of unity equal to zero. At $j=m$ the entire sampled vector would vanish. Sensor placement can make a mode completely invisible.

For observations $y$ and $\alpha\ge0$ minimise the regularised least-squares loss
$$
\mathcal L(\theta)=\tfrac12\norm{H\theta-y}^2+\tfrac\alpha2\norm\theta^2 .
$$
Setting the gradient to zero gives $(H^\mathsf T H+\alpha I)\widehat\theta=H^\mathsf T y$. The training columns are orthogonal and nonzero here, so the Hessian is positive definite even for $\alpha=0$. Each component has the unique solution
$$
\widehat\theta_j=\frac{s_j^\mathsf T y/\lambda_j}{m/(2\lambda_j^2)+\alpha}.
$$
Compared with the unpenalised estimate, each coefficient is multiplied by $1/(1+2\alpha\lambda_j^2/m)$. A positive penalty shrinks the poorly observed high modes most. It can also bias a genuine high-frequency source towards zero.

::: widget name=source-mode
Isolate one mode with true coefficient $1$. Replace the random noise by a controlled perturbation $\delta s_j$ at the training sensors. For $\alpha=0$ and $\delta=0.0007$, compare $j=1$ and $j=8$. If both give zero training residuals, how close are the source estimates? Increase the penalty, then try $j=16$. The fitted curve uses sine interpolation of the predicted grid temperatures.

For $j<16$ the data are $y=((j\pi)^{-2}+\delta)s_j$. With no penalty the estimate is $\lambda_j/(j\pi)^2+\lambda_j\delta$. At $j=8$ the first term is about $0.987$ and the second about $0.437$. Perfect agreement on these sensor data can conceal a source error over $40\%$. Regularisation shrinks both terms. At $j=16$, $s_j=0$ makes the data term independent of the coefficient. A zero estimate selected by a positive penalty now has an entirely different explanation.
:::

## An independent verification route {#adjoint}

Implement the tridiagonal solve independently of the sine response formula. For each fitted vector solve the forward system, scatter the training residual onto the grid and solve
$$
A_h^\mathsf T z=C^\mathsf T(Cu-y),\qquad
\nabla\mathcal L=B^\mathsf T z+\alpha\theta.
$$
The forward solver can be reused because $A_h$ is symmetric. Check the gradient by a directional finite difference at a point away from the solution. Then test the stationarity of every fitted vector against this implementation. Since the loss is quadratic, a centred directional difference is exact in real arithmetic for every nonzero step.

::: compute Fit, validate and test
Each candidate row prints $\alpha$, training and validation root mean square temperature errors and the Euclidean coefficient error against the synthetic truth. The final two rows print the selected penalty and test error, then the selected coefficients.
```python
from math import pi, sin, sqrt, fsum
from random import Random

N, m, D = 64, 16, 8
interior = range(1,N)
train = list(range(4,N,4))
valid = list(range(2,N,4))
test = list(range(1,N,2))
truth = [1.0, -0.45, 0.25]+[0.0]*(D-3)
rng = Random(681)

def dot(a,b):
    return fsum(x*y for x,y in zip(a,b))

def modes(i):
    return [sin(pi*j*i/N) for j in range(1,D+1)]

def solve(f):
    d = [2.0]*(N-1)
    b = [v/N**2 for v in f]
    for i in range(1,N-1):
        d[i] -= 1/d[i-1]
        b[i] += b[i-1]/d[i-1]
    u = [0.0]*(N+1)
    for i in reversed(range(N-1)):
        u[i+1] = (b[i]+u[i+2])/d[i]
    return u

def state(t):
    return solve([dot(modes(i),t) for i in interior])

continuous = [v/(pi*j)**2 for j,v in enumerate(truth,1)]
data = [0.0]+[dot(modes(i),continuous)+rng.uniform(-0.0007,0.0007)
              for i in interior]+[0.0]
lam = [4*N**2*sin(pi*j/(2*N))**2 for j in range(1,D+1)]

def fit(alpha):
    return [fsum(modes(i)[j]*data[i] for i in train)/l /
            (m/(2*l*l)+alpha) for j,l in enumerate(lam)]

def loss_grad(t, alpha):
    u = state(t)
    r = [0.0]*(N+1)
    for i in train:
        r[i] = u[i]-data[i]
    adj = solve(r[1:-1])
    grad = [fsum(modes(i)[j]*adj[i] for i in interior)+alpha*t[j]
            for j in range(D)]
    return (dot(r,r)+alpha*dot(t,t))/2, grad

def rmse(t, which):
    u = state(t)
    return sqrt(fsum((u[i]-data[i])**2 for i in which)/len(which))

direction = [(-1)**j/(j+1) for j in range(D)]
base, delta, reg = [0.1]*D, 1e-4, 1e-5
plus = [v+delta*w for v,w in zip(base,direction)]
minus = [v-delta*w for v,w in zip(base,direction)]
fd = (loss_grad(plus,reg)[0]-loss_grad(minus,reg)[0])/(2*delta)
assert abs(fd-dot(loss_grad(base,reg)[1],direction)) < 1e-9

results = []
for alpha in (0,1e-8,1e-6,1e-5,1e-4,1e-3,1e-2):
    t = fit(alpha)
    assert max(map(abs,loss_grad(t,alpha)[1])) < 1e-11
    valid_error = rmse(t,valid)
    results.append((valid_error,alpha,t))
    source_error = sqrt(fsum((x-y)**2 for x,y in zip(t,truth)))
    print(alpha, f"{rmse(t,train):.7f}", f"{valid_error:.7f}",
          f"{source_error:.5f}")
_, alpha, t = min(results)
print(alpha, f"{rmse(t,test):.7f}")
print(*(f"{v:.4f}" for v in t))
```
```output
0 0.0002436 0.0004924 0.19298
1e-08 0.0002436 0.0004924 0.19291
1e-06 0.0002438 0.0004878 0.18603
1e-05 0.0002545 0.0004621 0.14275
0.0001 0.0004130 0.0005110 0.05518
0.001 0.0019564 0.0019889 0.14430
0.01 0.0098797 0.0096388 0.39092
1e-05 0.0005351
1.0009 -0.4399 0.2579 -0.0058 0.0424 0.0565 0.0721 -0.1000
```
:::

## What the experiment establishes {#interpret}

For this noise realisation, validation chooses $\alpha=10^{-5}$. The prediction error on the unused test sensors is about $0.000535$. The first three fitted coefficients are close to the three nonzero inputs. The eighth coefficient is near $-0.10$ even though the true value is zero. Its effect on temperature is small.

The smallest coefficient error among the tested candidates occurs at $10^{-4}$. Selecting by temperature prediction and recovering a source accurately are different objectives. To study reliability, repeat the entire selection procedure on fresh simulated observations and report the distribution of both errors. Keep test values out of all tuning decisions.

## Exercises {#exercises}

:::: exercise An invisible mode {#ex-8-1} ★
Add mode $j=16$ while keeping the training locations. What can be inferred about its coefficient from those data, with and without positive regularisation?
::: solution nocheck
Its training samples are $\sin(\pi k)=0$. The unpenalised loss is constant in that coefficient, so no value is identified. A positive squared-norm penalty selects zero purely through the penalty. The sensors supply no evidence that the true value is zero.
:::
::::

:::: exercise A coefficient’s noise variance {#ex-8-2} ★★
Return to $1\le j\le8$. Assume independent mean-zero sensor noise of common variance $\sigma^2$. Find the variance of $\widehat\theta_j$ at $\alpha=0$ and the effect of a positive penalty.
::: solution
Without a penalty the noise contribution is $(2\lambda_j/m)s_j^\mathsf T\eta$, where $\eta$ is the noise vector. Its variance is $(2\lambda_j/m)^2\sigma^2 m/2=2\lambda_j^2\sigma^2/m$. A positive penalty multiplies this by $(1+2\alpha\lambda_j^2/m)^{-2}$ and also scales the mean estimate by the unsquared shrinkage factor.
```check
ell,alpha = symbols("ell alpha", positive=True)
same((2*ell/m)**2*s**2*m/2,2*ell**2*s**2/m)
same((m/(2*ell**2))/(m/(2*ell**2)+alpha),1/(1+2*alpha*ell**2/m))
```
:::
::::

:::: exercise Even perfect sensors can give a bias {#ex-8-3} ★★★
Suppose the observations are noiseless and come from the continuous formula, while the fit uses the discrete operator with $\alpha=0$. Find the recovered coefficient for a true single mode $1\le j\le8$ and its leading relative bias as $N$ grows at fixed $j$ with the same training positions.
::: solution
The training values equal $s_j\theta_j/(j\pi)^2$, giving $\widehat\theta_j/\theta_j=\lambda_j/(j\pi)^2$ for nonzero $\theta_j$. With $z=j\pi/(2N)$ this is $(\sin z/z)^2=1-z^2/3+O(z^4)$. The leading relative bias is $-(j\pi)^2/(12N^2)$. Refining through multiples of $16$ keeps the sensor positions on the grid.
```check
same(series((sin(z)/z)**2,z,0,4).removeO(),1-z**2/3)
same(-(x*pi/(2*n))**2/3,-(x*pi)**2/(12*n**2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why are high source modes difficult to recover?
- [x] Mapping the source to temperature with $A_h^{-1}$ attenuates high modes.
- [ ] Their temperature amplitude grows quadratically.
- [ ] All high modes are exactly zero in nature.
> An inverse estimate can amplify the corresponding measurement noise.

? Which data select the penalty in this project?
- [ ] The test sensors
- [ ] The true source coefficients
- [x] The validation sensors
> The final test uses a separate set of locations.

? Why can the adjoint calculation reuse the state solver?
- [ ] There are exactly eight coefficients.
- [x] The discrete state operator is symmetric.
- [ ] The measurements contain noise.
> The transpose equals the forward matrix.
```
