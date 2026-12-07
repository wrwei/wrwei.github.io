---
title: Formula sheet
lead: Keep the conditions and units beside each equation.
---

## Probability and estimation {#probability}

| Quantity | Formula | Conditions |
|---|---|---|
| Conditional probability | $P(A\mid B)=P(A\cap B)/P(B)$ | $P(B)>0$ |
| Sequence probability | $\prod_{i=1}^T P(t_i\mid t_{<i})$ | Condition on the prompt if given. Include stop for a completed sequence. |
| Bayes' rule | $P(B\mid A)=P(A\mid B)P(B)/P(A)$ | $P(A)>0$ and the stated right-hand conditional is defined. |
| Bernoulli maximum-likelihood estimate | $\hat p=k/n$ | $n>0$ independent trials share the same probability. |
| Estimated standard error | $s/\sqrt n$ | Independent observations with common distribution and $n\ge 2$. |

## Information and loss {#information}

| Quantity | Formula | Conditions |
|---|---|---|
| Entropy | $H(p)=-\sum_i p_i\ln p_i$ | Sum over positive $p_i$. |
| Cross-entropy | $H(p,q)=-\sum_i p_i\ln q_i$ | Average over positive $p_i$. Infinite if any such $q_i$ is zero. |
| KL divergence | $D_{\rm KL}(p\|q)=H(p,q)-H(p)$ | Nonnegative. Zero exactly for equal distributions. |
| Token negative log-likelihood | $\ell=-\sum_i\ln q(t_i\mid t_{<i})/N$ | Use the same mask for the sum and count $N>0$. |
| Perplexity | $e^\ell$ | Use natural logarithms in $\ell$. |
| Temperature odds | $e^{(z_i-z_j)/T}$ | $T>0$. |

## Optimisation and arithmetic {#computation}

| Quantity | Formula | Conditions |
|---|---|---|
| Mean half-squared-loss gradient | $X^\mathsf T(Xw-y)/n$ | One example per row of $X$. |
| Quadratic stability | $0<\eta<2/\lambda_{\max}(H)$ | Positive definite Hessian $H$ of a quadratic loss, fixed step. |
| Mini-batch gradient covariance | $\Sigma/b$ | $b$ independent uniform samples with replacement, fixed parameters. |
| Log softmax | $(z_j-m)-\ln\sum_i e^{z_i-m}$ | $m=\max_i z_i$, finite logits and nonempty input. |
| Dot-product quantisation error bound | $\tfrac{s}{2}\lVert x\rVert_1$ | Unchanged input $x$, common scale $s$, no clipping, exact arithmetic. |

## Generative and representation learning {#generative}

| Quantity | Formula | Conditions |
|---|---|---|
| Evidence lower bound | $\mathrm{ELBO}(q)=\mathbb E_q[\ln p(x\mid z)]-D_{\rm KL}(q\|p(z))$ | Any $q$ that is positive wherever $p(z)\,p(x\mid z)$ is. $\ln p(x)-\mathrm{ELBO}(q)=D_{\rm KL}(q\|p(z\mid x))\ge0$. |
| Gaussian KL divergence | $\ln\frac{\sigma_2}{\sigma_1}+\frac{\sigma_1^2+(\mu_1-\mu_2)^2}{2\sigma_2^2}-\frac12$ | From $\mathcal N(\mu_1,\sigma_1^2)$ to $\mathcal N(\mu_2,\sigma_2^2)$; independent coordinates add. |
| Reparameterised sample | $z=\mu+\sigma\varepsilon$ | $\varepsilon\sim\mathcal N(0,1)$, independent of the parameters. |
| Diffusion forward process | $x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon$ | $\bar\alpha_t=\prod_{s\le t}(1-\beta_s)$, $\varepsilon\sim\mathcal N(0,1)$. |
| Score of the forward process | $\nabla_{x_t}\ln q(x_t\mid x_0)=-\varepsilon/\sqrt{1-\bar\alpha_t}$ | The $\varepsilon$ that produced $x_t$. |
| InfoNCE loss of row $i$ | $-\ln\big(e^{s_{ii}/\tau}/\sum_j e^{s_{ij}/\tau}\big)$ | Cosine similarities $s_{ij}$, temperature $\tau>0$. |
| InfoNCE bound | $I(X;Y)\ge\ln N-\mathcal L$ | Expected loss over batches of $N$ pairs drawn independently from the joint distribution; never above $\ln N$. |

## Learning from feedback {#feedback}

| Quantity | Formula | Conditions |
|---|---|---|
| Policy gradient | $\nabla J=\mathbb E\big[(R(y)-b)\,\nabla\ln\pi_\theta(y)\big]$ | Samples from $\pi_\theta$; $b$ does not depend on the sampled $y$. |
| Softmax log-probability gradient | $\nabla_\theta\ln\pi_\theta(a)=e_a-\pi_\theta$ | Logits $\theta$. |
| Group advantage | $A_i=(r_i-\bar r)/s_r$ | Sample standard deviation $s_r>0$; zero advantage when all rewards are equal. |
| Importance sampling | $\mathbb E_{\pi_\theta}[f]=\mathbb E_{\pi_{\rm old}}[\rho f]$ | $\rho=\pi_\theta/\pi_{\rm old}$; $\pi_{\rm old}>0$ wherever $\pi_\theta>0$. |
| PPO clipped objective | $\min\big(\rho A,\operatorname{clip}(\rho,1-\epsilon,1+\epsilon)A\big)$ | Usually $\epsilon=0.2$. |
| KL estimator $k_3$ | $u-\ln u-1$ | $u=\pi_{\rm ref}/\pi_\theta$; samples from $\pi_\theta$; common support. |
| Bradley–Terry model | $P(y_w\succ y_l)=\sigma(r_w-r_l)$ | Rewards identified up to a common shift. |
| KL-regularised optimum | $\pi^*(y)\propto\pi_{\rm ref}(y)\,e^{r(y)/\beta}$ | Finite set of answers, $\beta>0$. |
| DPO loss | $-\ln\sigma\big(\beta[\ln\tfrac{\pi_\theta(y_w)}{\pi_{\rm ref}(y_w)}-\ln\tfrac{\pi_\theta(y_l)}{\pi_{\rm ref}(y_l)}]\big)$ | Both answers to the same prompt. |

## Structure inside networks {#structure}

| Quantity | Formula | Conditions |
|---|---|---|
| Dot-product variance | $\operatorname{Var}(q\cdot k)=d_k$ | Independent entries with mean 0 and variance 1. |
| Scaled dot-product attention | $\operatorname{softmax}(QK^{\mathsf T}/\sqrt{d_k})V$ | Softmax over the keys, row by row. |
| RoPE frequencies | $\theta_i=b^{-2i/d_k}$, wavelength $2\pi/\theta_i$ | $i=0,\dots,d_k/2-1$; base $b$, often 10,000. |
| RoPE score of pair $i$ | $\operatorname{Re}\big(z_q\bar z_k\,e^{\mathrm i(t-s)\theta_i}\big)$ | Query at position $t$, key at position $s$. |
| Backward pass of $y=Mx$ | $\partial\mathcal L/\partial x=M^{\mathsf T}g$ | $g=\partial\mathcal L/\partial y$. |
| Discrete Fourier transform | $X_k=\sum_{n=0}^{N-1}x_n\,e^{-2\pi\mathrm i\,kn/N}$ | $k=0,\dots,N-1$. |
| Convolution theorem | $\mathcal F(w\circledast x)_k=W_kX_k$ | Circular convolution of length $N$. |
| Bound on a product | $\lVert W^k\rVert\le\sigma_{\max}(W)^k$ | Spectral norm; eigenvalues decide the long run. |
| Clipping by norm | $g\mapsto c\,g/\lVert g\rVert$ | Only when $\lVert g\rVert>c$. |
| Normalised adjacency | $\hat A=\tilde D^{-1/2}(A+I)\tilde D^{-1/2}$ | $\tilde D$ holds the degrees including self-loops. |

## Measuring and costing models {#costing}

| Quantity | Formula | Conditions |
|---|---|---|
| Standard error of an accuracy | $\sqrt{p(1-p)/n}$ | Independent cases; at least about ten successes and ten failures. |
| Test-set size | $n=1.96^2\,p(1-p)/h^2$ | Half-width $h$ of a 95% interval. |
| McNemar exact p-value | $\min\big(1,2P(X\le\min(n_{10},n_{01}))\big)$ | $X\sim\operatorname{Binomial}(n_{10}+n_{01},\tfrac12)$. |
| Holm's procedure | $p_{(j)}\le\alpha/(m-j+1)$ | Sorted p-values; reject every hypothesis before the first that fails, and none after. |
| Relative spacing | $2^{-m}$ | $m$ mantissa bits, normal numbers. |
| Matrix product | $2mnk$ FLOPs | $(m\times k)$ times $(k\times n)$. |
| Training compute | $C\approx6ND$ | $N$ weights in matrix products, $D$ tokens; excludes attention's context-length term. |
| KV cache | $2\,L\,n_{\rm kv}\,d_{\rm head}\,b$ bytes per token | Times $T$ tokens and $B$ sequences. |
| Roofline | $P(I)=\min(P_{\rm peak},\,I\cdot\mathrm{BW})$ | Ridge point $I^*=P_{\rm peak}/\mathrm{BW}$. |
