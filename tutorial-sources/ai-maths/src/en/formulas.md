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
| Estimated standard error | $s/\sqrt n$ | Independent observations with a common distribution, finite variance and $n\ge 2$. |

## Information and loss {#information}

| Quantity | Formula | Conditions |
|---|---|---|
| Entropy | $H(p)=-\sum_i p_i\ln p_i$ | Sum over positive $p_i$. |
| Cross-entropy | $H(p,q)=-\sum_i p_i\ln q_i$ | Average over positive $p_i$. Infinite if any such $q_i$ is zero. |
| KL divergence | $D_{\rm KL}(p\Vert q)=H(p,q)-H(p)$ | Finite alphabet. Nonnegative. Zero exactly for equal distributions. |
| Mean token negative log-likelihood | $\ell=-\sum_{i\in S}\ln q(t_i\mid t_{<i})/N$ | $S$ contains the scored positions and $N>0$ is their count. |
| Perplexity | $e^\ell$ | Use natural logarithms in $\ell$. |
| Temperature odds | $e^{(z_i-z_j)/T}$ | $T>0$. |

## Optimisation and arithmetic {#computation}

| Quantity | Formula | Conditions |
|---|---|---|
| Mean half-squared-loss gradient | $X^\mathsf T(Xw-y)/n$ | One example per row of $X$. |
| Gradient descent on a quadratic | $0<\eta<2/\lambda_{\max}(H)$ | Positive definite Hessian $H$ of a quadratic loss, fixed step. |
| Mini-batch gradient covariance | $\Sigma/b$ | $b$ independent uniform samples with replacement, fixed parameters. |
| Log softmax | $(z_j-m)-\ln\sum_i e^{z_i-m}$ | $m=\max_i z_i$, finite logits and nonempty input. |
| Dot-product quantisation error bound | $\tfrac{s}{2}\lVert x\rVert_1$ | Unchanged input $x$, common scale $s>0$, round to nearest without clipping, exact arithmetic. |

## Generative and representation learning {#generative}

| Quantity | Formula | Conditions |
|---|---|---|
| Evidence lower bound | $\mathrm{ELBO}(q)=\mathbb E_q[\ln p(x\mid z)]-D_{\rm KL}(q\Vert p(z))$ | Assume $0<p(x)<\infty$, common support of $q$ and $p(z\mid x)$ and finite log expectations as in Module 9. The gap is $D_{\rm KL}(q\Vert p(z\mid x))$. |
| Gaussian KL divergence | $\ln\frac{\sigma_2}{\sigma_1}+\frac{\sigma_1^2+(\mu_1-\mu_2)^2}{2\sigma_2^2}-\frac12$ | From $\mathcal N(\mu_1,\sigma_1^2)$ to $\mathcal N(\mu_2,\sigma_2^2)$ with $\sigma_1,\sigma_2>0$. If both laws factor across coordinates, the coordinate divergences add. |
| Reparameterised sample | $z=\mu+\sigma\varepsilon$ | $\varepsilon\sim\mathcal N(0,1)$, independent of the parameters. |
| Diffusion forward process | $x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon$ | $0<\beta_s<1$, $\bar\alpha_t=\prod_{s\le t}(1-\beta_s)$, $\varepsilon\sim\mathcal N(0,1)$ independent of $x_0$. |
| Score of the forward process | $\nabla_{x_t}\ln q(x_t\mid x_0)=-\varepsilon/\sqrt{1-\bar\alpha_t}$ | The $\varepsilon$ that produced $x_t$. |
| InfoNCE loss of row $i$ | $-\ln\big(e^{s_{ii}/\tau}/\sum_j e^{s_{ij}/\tau}\big)$ | Cosine similarities $s_{ij}$, temperature $\tau>0$. |
| InfoNCE bound | $I(X;Y)\ge\ln N-\mathcal L$ | Fixed pairwise score. Expected loss over batches of $N$ pairs drawn independently from the joint distribution. The lower bound cannot exceed $\ln N$. |

## Learning from feedback {#feedback}

| Quantity | Formula | Conditions |
|---|---|---|
| Policy gradient | $\nabla J=\mathbb E\big[(R(y)-b)\,\nabla\ln\pi_\theta(y)\big]$ | Fixed rewards, finite support and positive differentiable $\pi_\theta$. Sample from $\pi_\theta$ and ensure $b$ does not depend on the sampled $y$. |
| Softmax log-probability gradient | $\nabla_\theta\ln\pi_\theta(a)=e_a-\pi_\theta$ | Logits $\theta$. |
| Group advantage | $A_i=(r_i-\bar r)/s_r$ | Group size $G\ge2$. Sample standard deviation $s_r>0$; zero advantage when all rewards are equal. |
| Importance sampling | $\mathbb E_{\pi_\theta}[f]=\mathbb E_{\pi_{\rm old}}[\rho f]$ | $\rho=\pi_\theta/\pi_{\rm old}$; $\pi_{\rm old}>0$ wherever $\pi_\theta>0$. |
| PPO clipped objective | $\min\big(\rho A,\operatorname{clip}(\rho,1-\epsilon,1+\epsilon)A\big)$ | $0<\epsilon<1$. At a corner the two one-sided slopes differ. |
| KL estimator $k_3$ | $u-\ln u-1$ | $u=\pi_{\rm ref}/\pi_\theta$; samples from $\pi_\theta$; common support. |
| Bradley–Terry model | $P(y_w\succ y_l)=\sigma(r_w-r_l)$ | Rewards identified up to one shift per connected component of the comparison graph. |
| KL-regularised optimum | $\pi^*(y)\propto\pi_{\rm ref}(y)\,e^{r(y)/\beta}$ | Finite set of answers, $\beta>0$. |
| DPO loss | $-\ln\sigma\big(\beta[\ln\tfrac{\pi_\theta(y_w)}{\pi_{\rm ref}(y_w)}-\ln\tfrac{\pi_\theta(y_l)}{\pi_{\rm ref}(y_l)}]\big)$ | Both answers to the same prompt have positive probability under both policies. |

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
| Bound on a product | $\lVert W^k\rVert\le\sigma_{\max}(W)^k$ | Spectral norm. The spectral radius gives the asymptotic exponential rate. |
| Clipping by norm | $g\mapsto c\,g/\lVert g\rVert$ | For $c>0$, only when $\lVert g\rVert>c$. |
| Normalised adjacency | $\hat A=\tilde D^{-1/2}(A+I)\tilde D^{-1/2}$ | Undirected graph. $\tilde D$ has the row sums of $A+I$ on its diagonal. |

## Measuring and costing models {#costing}

| Quantity | Formula | Conditions |
|---|---|---|
| Standard error of an accuracy | $\sqrt{p(1-p)/n}$ | Independent cases with the same success probability. No normal approximation needed for the standard error. |
| Test-set size | $n\approx1.96^2\,p(1-p)/h^2$ | Half-width $h$ of an approximate 95% normal interval. Round up. |
| McNemar exact p-value | $\min\big(1,2P(X\le\min(n_{10},n_{01}))\big)$ | For independent, identically distributed pairs under equal population accuracies, $X\sim\operatorname{Binomial}(n_{10}+n_{01},\tfrac12)$. |
| Holm's procedure | $p_{(j)}\le\alpha/(m-j+1)$ | Check in ascending order. Reject while the inequality holds and stop at the first failure. |
| Gap above 1 | $2^{-m}$ | $m$ mantissa bits. |
| Matrix product | $2mnk$ FLOPs | $(m\times k)$ times $(k\times n)$. |
| Training compute | $C\approx6ND$ | $N$ weights in matrix products, $D$ tokens; excludes attention's context-length term. |
| KV cache | $2\,L\,n_{\rm kv}\,d_{\rm head}\,b$ bytes per token | Times $T$ tokens and $B$ sequences. |
| Roofline | $P(I)=\min(P_{\rm peak},\,I\cdot\mathrm{BW})$ | Ridge point $I^*=P_{\rm peak}/\mathrm{BW}$. |
