---
title: 公式表
lead: 先检查响应模型、设计的秩和分配机制，再选公式。
---

## 线性估计 {#model}

**[可估性](module_01_ZH.html#estimable)**　在 $E[Y\mid X]=X\beta$ 下，$c^\mathsf T\beta$ 存在线性无偏估计量 $w^\mathsf TY$ 的充要条件是 $X^\mathsf Tw=c$ 有解。

**[满列秩](module_02_ZH.html#variance)**　记 $G=X^\mathsf TX$。条件协方差为 $\sigma^2 I_n$ 时，

$$
\hat\beta=G^{-1}X^\mathsf TY,\quad H=XG^{-1}X^\mathsf T,\quad\operatorname{Cov}(\hat\beta\mid X)=\sigma^2G^{-1}.
$$

当 $n>p=\operatorname{rank}(X)$ 时使用 $s^2=\|(I-H)Y\|^2/(n-p)$。若已知协方差形状 $\Omega=LL^\mathsf T$ 且正定，先用 $L^{-1}$ 变换响应与设计，再做[广义最小二乘](module_05_ZH.html#weights)。

## 正态误差 {#normal}

**[区间](module_03_ZH.html#prediction)**　在独立同方差正态模型下，固定非零设计行 $x^\mathsf T$，令 $h=x^\mathsf TG^{-1}x$。取 $t_*=t_{n-p,1-\alpha/2}$，得到以下逐点区间。

| 目标 | 中心 | 半宽 |
|---|---|---|
| 平均响应 | $x^\mathsf T\hat\beta$ | $t_*s\sqrt h$ |
| 独立新响应 | $x^\mathsf T\hat\beta$ | $t_*s\sqrt{1+h}$ |

**[嵌套模型检验](module_04_ZH.html#nested)**　秩为 $p_0<p_1<n$，误差独立同方差且正态，较小模型成立时，

$$
\frac{(\mathrm{RSS}_0-\mathrm{RSS}_1)/(p_1-p_0)}{\mathrm{RSS}_1/(n-p_1)}\sim F_{p_1-p_0,n-p_1}.
$$

## 影响度 {#checks}

**[删除一个观测](module_05_ZH.html#delete)**　若杠杆值 $h_i=H_{ii}<1$，原始残差为 $e_i$，则删除残差为 $e_i/(1-h_i)$。若 $s>0$，库克距离为 $D_i=e_i^2 h_i/[p s^2(1-h_i)^2]$。

## 分配与对比 {#design}

**[完全随机化](module_06_ZH.html#precision)**　固定潜在结果，从 $N=n_1+n_0$ 个单位中均匀随机选出 $n_1$ 个接受处理，有限总体方差分母为 $N-1$。

$$
\operatorname{Var}(\hat\tau)=S_1^2/n_1+S_0^2/n_0-S_\tau^2/N.
$$

**[两个因素](module_07_ZH.html#coding)**　设 $\mu_{ab}=\beta_0+a\beta_A+b\beta_B+ab\beta_{AB}$，$a,b\in\{-1,1\}$，则 A 的平均主效应 $=2\beta_A$，析因交互效应 $=2\beta_{AB}$，差中之差 $=4\beta_{AB}$。

**[配对研究](module_08_ZH.html#interval)**　对 $b>1$ 个独立同分布正态差值，用 $\bar D\pm t_{b-1,1-\alpha/2}s_D/\sqrt b$ 估计其均值区间。[尖锐零假设随机化检验](module_08_ZH.html#randomisation)则枚举设计允许的分配。
