---
title: 公式表
lead: 按主题查找公式、适用条件与单位。
---

## 概率与估计 {#probability}

|量|公式|条件|
|---|---|---|
|条件概率|$P(A\mid B)=P(A\cap B)/P(B)$|$P(B)>0$|
|序列概率|$\prod_{i=1}^T P(t_i\mid t_{<i})$|给定提示时，各项都以提示为条件。完整序列还要乘上停止词元的概率。|
|贝叶斯定理|$P(B\mid A)=P(A\mid B)P(B)/P(A)$|$P(A)>0$ ，且等式右侧的条件概率有定义。|
|伯努利最大似然估计|$\hat p=k/n$|共进行 $n>0$ 次独立试验，每次的成功概率相同。|
|估计标准误差|$s/\sqrt n$|观测值独立同分布，方差有限，且 $n\ge 2$。|

## 信息与损失 {#information}

|量|公式|条件|
|---|---|---|
|熵|$H(p)=-\sum_i p_i\ln p_i$|只对 $p_i>0$ 的项求和。|
|交叉熵|$H(p,q)=-\sum_i p_i\ln q_i$|只对 $p_i>0$ 的项加权求和。若其中有一项对应的 $q_i=0$，交叉熵就为无穷大。|
|KL 散度|$D_{\rm KL}(p\Vert q)=H(p,q)-H(p)$|有限字母表上非负。仅当分布相等时为零。|
|平均词元负对数似然|$\ell=-\sum_{i\in S}\ln q(t_i\mid t_{<i})/N$|$S$ 是计分位置的集合，$N>0$ 是计分位置的个数。|
|困惑度|$e^\ell$|在 $\ell$ 中使用自然对数。|
|温度缩放后的概率比|$e^{(z_i-z_j)/T}$|$T>0$。|

## 优化与算术 {#computation}

|量|公式|条件|
|---|---|---|
|平均半平方损失的梯度|$X^\mathsf T(Xw-y)/n$|$X$ 的每一行对应一个样本。|
|二次损失的梯度下降收敛条件|$0<\eta<2/\lambda_{\max}(H)$|二次损失的 Hessian 矩阵 $H$ 正定，步长固定。|
|小批量梯度协方差|$\Sigma/b$|参数固定，独立均匀、有放回地抽取 $b$ 个样本。|
|对数 softmax|$(z_j-m)-\ln\sum_i e^{z_i-m}$|$m=\max_i z_i$，输入非空且所有 logit 均有限。|
|点积量化误差界|$\tfrac{s}{2}\lVert x\rVert_1$|输入 $x$ 不变，公共尺度 $s>0$，就近舍入且无裁剪，精确算术。|

## 生成与表示学习 {#generative}

|量|公式|条件|
|---|---|---|
|证据下界|$\mathrm{ELBO}(q)=\mathbb E_q[\ln p(x\mid z)]-D_{\rm KL}(q\Vert p(z))$|如模块 9，假设 $0<p(x)<\infty$，$q$ 与 $p(z\mid x)$ 的支撑集相同，各对数期望有限。对数证据减去下界为 $D_{\rm KL}(q\Vert p(z\mid x))$。|
|高斯分布的 KL 散度|$\ln\frac{\sigma_2}{\sigma_1}+\frac{\sigma_1^2+(\mu_1-\mu_2)^2}{2\sigma_2^2}-\frac12$|从 $\mathcal N(\mu_1,\sigma_1^2)$ 到 $\mathcal N(\mu_2,\sigma_2^2)$，其中 $\sigma_1,\sigma_2>0$。若两个分布都能按坐标分解为乘积，则总散度是各坐标散度之和。|
|重参数化样本|$z=\mu+\sigma\varepsilon$|$\varepsilon\sim\mathcal N(0,1)$，与参数无关。|
|扩散前向过程|$x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon$|$0<\beta_s<1$，$\bar\alpha_t=\prod_{s\le t}(1-\beta_s)$，$\varepsilon\sim\mathcal N(0,1)$ 且与 $x_0$ 独立。|
|前向过程的得分函数|$\nabla_{x_t}\ln q(x_t\mid x_0)=-\varepsilon/\sqrt{1-\bar\alpha_t}$|这里用到的是生成 $x_t$ 时所用的噪声 $\varepsilon$。|
|第 $i$ 行的 InfoNCE 损失|$-\ln\big(e^{s_{ii}/\tau}/\sum_j e^{s_{ij}/\tau}\big)$|余弦相似度 $s_{ij}$，温度 $\tau>0$。|
|InfoNCE 下界|$I(X;Y)\ge\ln N-\mathcal L$|固定逐对打分的函数。每批从联合分布中独立抽取 $N$ 个样本对，损失对这样的批次取期望。下界不超过 $\ln N$。|

## 从反馈中学习 {#feedback}

|量|公式|条件|
|---|---|---|
|策略梯度|$\nabla J=\mathbb E\big[(R(y)-b)\,\nabla\ln\pi_\theta(y)\big]$|奖励固定，支撑集有限，$\pi_\theta$ 为正且可微。样本来自 $\pi_\theta$，$b$ 不依赖于所采样的 $y$。|
|softmax 对数概率的梯度|$\nabla_\theta\ln\pi_\theta(a)=e_a-\pi_\theta$|logit 为 $\theta$。|
|组内优势|$A_i=(r_i-\bar r)/s_r$|组大小 $G\ge2$。样本标准差 $s_r>0$；奖励全相同时优势为零。|
|重要性采样|$\mathbb E_{\pi_\theta}[f]=\mathbb E_{\pi_{\rm old}}[\rho f]$|$\rho=\pi_\theta/\pi_{\rm old}$；凡 $\pi_\theta>0$ 处 $\pi_{\rm old}>0$。|
|PPO 裁剪目标|$\min\big(\rho A,\operatorname{clip}(\rho,1-\epsilon,1+\epsilon)A\big)$|$0<\epsilon<1$。在折点处，左右斜率不同。|
|KL 估计量 $k_3$|$u-\ln u-1$|$u=\pi_{\rm ref}/\pi_\theta$；样本来自 $\pi_\theta$；支撑集相同。|
|Bradley–Terry 模型|$P(y_w\succ y_l)=\sigma(r_w-r_l)$|比较图的每个连通分量内，奖励只能确定到相差一个常数。|
|KL 正则化最优策略|$\pi^*(y)\propto\pi_{\rm ref}(y)\,e^{r(y)/\beta}$|有限个答案，$\beta>0$。|
|DPO 损失|$-\ln\sigma\big(\beta[\ln\tfrac{\pi_\theta(y_w)}{\pi_{\rm ref}(y_w)}-\ln\tfrac{\pi_\theta(y_l)}{\pi_{\rm ref}(y_l)}]\big)$|两个答案对应同一个提示，且在两个策略下概率都为正。|

## 网络内部的结构 {#structure}

|量|公式|条件|
|---|---|---|
|点积方差|$\operatorname{Var}(q\cdot k)=d_k$|各分量独立，均值 0，方差 1。|
|缩放点积注意力|$\operatorname{softmax}(QK^{\mathsf T}/\sqrt{d_k})V$|逐行对键做 softmax。|
|RoPE 频率|$\theta_i=b^{-2i/d_k}$，波长 $2\pi/\theta_i$|$i=0,\dots,d_k/2-1$；底数 $b$，常取 10,000。|
|第 $i$ 对的 RoPE 分数|$\operatorname{Re}\big(z_q\bar z_k\,e^{\mathrm i(t-s)\theta_i}\big)$|查询在位置 $t$，键在位置 $s$。|
|$y=Mx$ 的反向传播|$\partial\mathcal L/\partial x=M^{\mathsf T}g$|$g=\partial\mathcal L/\partial y$。|
|离散傅里叶变换|$X_k=\sum_{n=0}^{N-1}x_n\,e^{-2\pi\mathrm i\,kn/N}$|$k=0,\dots,N-1$。|
|卷积定理|$\mathcal F(w\circledast x)_k=W_kX_k$|长度为 $N$ 的循环卷积。|
|乘积的界|$\lVert W^k\rVert\le\sigma_{\max}(W)^k$|谱范数。谱半径决定渐近指数增长率。|
|按范数裁剪|$g\mapsto c\,g/\lVert g\rVert$|取 $c>0$，仅当 $\lVert g\rVert>c$ 时裁剪。|
|归一化邻接矩阵|$\hat A=\tilde D^{-1/2}(A+I)\tilde D^{-1/2}$|无向图。$\tilde D$ 为由 $A+I$ 的各行之和组成的对角矩阵。|

## 模型的度量与成本 {#costing}

|量|公式|条件|
|---|---|---|
|准确率的标准误|$\sqrt{p(1-p)/n}$|样例相互独立，成功概率相同。此标准误公式无需正态近似。|
|测试集大小|$n\approx1.96^2\,p(1-p)/h^2$|95% 正态近似区间的半宽为 $h$，向上取整。|
|McNemar 精确 p 值|$\min\big(1,2P(X\le\min(n_{10},n_{01}))\big)$|配对观测独立同分布，原假设为总体准确率相同。$X\sim\operatorname{Binomial}(n_{10}+n_{01},\tfrac12)$。|
|Holm 校正|$p_{(j)}\le\alpha/(m-j+1)$|按 p 值升序逐个检验，满足不等式就拒绝对应的原假设，首次不满足时停止。|
|1 上方的间距|$2^{-m}$|$m$ 个尾数位。|
|矩阵乘积|$2mnk$ 次 FLOPs|$(m\times k)$ 乘以 $(k\times n)$。|
|训练计算量|$C\approx6ND$|$N$ 为矩阵乘法中的权重数，$D$ 为词元数；不含注意力随上下文长度增长的项。|
|KV 缓存|每个词元 $2\,L\,n_{\rm kv}\,d_{\rm head}\,b$ 字节|再乘以 $T$ 个词元和 $B$ 个序列。|
|屋顶线|$P(I)=\min(P_{\rm peak},\,I\cdot\mathrm{BW})$|脊点 $I^*=P_{\rm peak}/\mathrm{BW}$。|
