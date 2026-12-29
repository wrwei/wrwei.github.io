---
title: 科学计算公式
lead: 比较两个误差估计前先说明范数、尺度与独立性假设。
---

## 稳态热传导方程 {#heat}

对 $[0,1]$ 上的 $N$ 个等长区间，$h=1/N$，内部节点数 $n=N-1$。在齐次狄利克雷边界条件下，[差分算子](module_03_ZH.html#energy)满足
$$
(A_hx)_i=\frac{2x_i-x_{i-1}-x_{i+1}}{h^2},\qquad
x^\mathsf T A_hx=\sum_{i=0}^{n}\frac{(x_{i+1}-x_i)^2}{h^2}.
$$
对 $A_hU=f_h$ 及残差 $r=f_h-A_h\widehat U$，[离散极小值原理](module_01_ZH.html#bound)给出 $\norm{U-\widehat U}_\infty\le\norm r_\infty/8$。若测得的误差 $E(h)$ 的首项是步长的幂且系数非零，则观测阶为
$$
p_{\rm obs}=\log_2\!\left(\frac{E(h)}{E(h/2)}\right).
$$

## 存储与归约 {#storage}

具有元素步幅 $s_0,s_1$ 的二维[数组视图](module_02_ZH.html#array-layout)使用偏移量 $b+is_0+js_1$。对零起始的 [CSR 行指针](module_03_ZH.html#csr)，矩阵乘积为
$$
(Ax)_i=\sum_{k=p_i}^{p_{i+1}-1}a_kx_{c_k}.
$$
对深度为 $D$ 的[求和树](module_05_ZH.html#rounding)，若单位舍入误差为 $u$、$Du<1$ 且输入精确，采用通常的相对舍入模型，则
$$
\abs{\widehat S-S}\le\frac{Du}{1-Du}\sum_i\abs{x_i}.
$$

## 预条件共轭梯度法 {#cg}

对实对称正定的 $A,M$，取 $r=b-Ax$、$Mz=r$、$\rho=r^\mathsf T z$。以 $p=z$ 开始，残差为零时停止。下列[迭代](module_04_ZH.html#pcg)用撇号表示新值。
$$
\begin{aligned}
\alpha&=\rho/(p^\mathsf T Ap),&
x'&=x+\alpha p,& r'&=r-\alpha Ap,\\
Mz'&=r',&\rho'&=(r')^\mathsf T z',& p'&=z'+(\rho'/\rho)p .
\end{aligned}
$$

## 采样误差 {#sampling}

对 $k$ 个独立且具有共同有限方差 $\sigma^2$ 的观测，均值的标准误为 $\sigma/\sqrt k$。对独立的[对偶样本对](module_06_ZH.html#antithetic)，应计算样本对的个数并使用每对平均值的方差。若 $X,Y$ 具有相同方差，[控制变量](module_06_ZH.html#control) $C$ 的均值已知且方差为正而有限，则
$$
\operatorname{Var}\!\left(\frac{X+Y}{2}\right)
=\frac{\sigma^2+\operatorname{Cov}(X,Y)}2,\qquad
\beta_*=\frac{\operatorname{Cov}(X,C)}{\operatorname{Var}(C)} .
$$

## 正则化拟合的伴随方程 {#adjoint}

在[热源反演项目](module_08_ZH.html#adjoint)中，设 $A$ 可逆，$A,B,C$ 固定，$Au=B\theta$ 且 $\mathcal L=\norm{Cu-y}^2/2+\alpha\norm\theta^2/2$。[伴随方程](module_07_ZH.html#implicit)及梯度满足
$$
A^\mathsf T z=C^\mathsf T(Cu-y),\qquad
\nabla\mathcal L=B^\mathsf T z+\alpha\theta .
$$
