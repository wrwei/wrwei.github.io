---
title: Scientific computing formulas
lead: State the norm, scaling and independence assumptions before comparing two error estimates.
---

## A steady heat equation {#heat}

For $N$ equal intervals on $[0,1]$, $h=1/N$, $n=N-1$ interior nodes and homogeneous Dirichlet conditions, the [difference operator](module_03_EN.html#energy) satisfies
$$
(A_hx)_i=\frac{2x_i-x_{i-1}-x_{i+1}}{h^2},\qquad
x^\mathsf T A_hx=\sum_{i=0}^{n}\frac{(x_{i+1}-x_i)^2}{h^2}.
$$
For $A_hU=f_h$ and residual $r=f_h-A_h\widehat U$ the [discrete minimum principle](module_01_EN.html#bound) gives $\norm{U-\widehat U}_\infty\le\norm r_\infty/8$. A measured error $E(h)$ with a nonzero leading power gives the observed order
$$
p_{\rm obs}=\log_2\!\left(\frac{E(h)}{E(h/2)}\right).
$$

## Storage and reductions {#storage}

A two-dimensional [array view](module_02_EN.html#array-layout) with element strides $s_0,s_1$ uses offset $b+is_0+js_1$. With zero-based [CSR pointers](module_03_EN.html#csr) the matrix product is
$$
(Ax)_i=\sum_{k=p_i}^{p_{i+1}-1}a_kx_{c_k}.
$$
For a [summation tree](module_05_EN.html#rounding) of depth $D$ and unit roundoff $u$ with $Du<1$, exact inputs and the usual relative rounding model,
$$
\abs{\widehat S-S}\le\frac{Du}{1-Du}\sum_i\abs{x_i}.
$$

## Preconditioned conjugate gradients {#cg}

For real symmetric positive definite $A,M$ use $r=b-Ax$, $Mz=r$, $\rho=r^\mathsf T z$. Start with $p=z$ and stop for zero residual. A [step](module_04_EN.html#pcg) uses primes for new quantities.
$$
\begin{aligned}
\alpha&=\rho/(p^\mathsf T Ap),&
x'&=x+\alpha p,& r'&=r-\alpha Ap,\\
Mz'&=r',&\rho'&=(r')^\mathsf T z',& p'&=z'+(\rho'/\rho)p .
\end{aligned}
$$

## Sampling error {#sampling}

For $k$ independent observations with a common finite variance $\sigma^2$, the standard error of their mean is $\sigma/\sqrt k$. For independent [antithetic pairs](module_06_EN.html#antithetic), count pairs and use the variance of a pair average. For $X,Y$ with the same variance and for a [control](module_06_EN.html#control) $C$ with known mean and positive finite variance,
$$
\operatorname{Var}\!\left(\frac{X+Y}{2}\right)
=\frac{\sigma^2+\operatorname{Cov}(X,Y)}2,\qquad
\beta_*=\frac{\operatorname{Cov}(X,C)}{\operatorname{Var}(C)} .
$$

## An adjoint for a regularised fit {#adjoint}

For the [inverse heat project](module_08_EN.html#adjoint) let $A$ be invertible, $A,B,C$ fixed, $Au=B\theta$ and $\mathcal L=\norm{Cu-y}^2/2+\alpha\norm\theta^2/2$. The [adjoint](module_07_EN.html#implicit) and gradient satisfy
$$
A^\mathsf T z=C^\mathsf T(Cu-y),\qquad
\nabla\mathcal L=B^\mathsf T z+\alpha\theta .
$$
