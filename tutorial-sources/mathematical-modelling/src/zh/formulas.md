---
title: 收支、拟合与误差界
lead: 选用与实验相符的公式。检查单位、操作顺序，以及得到有限答案的条件。
---

## 存量与浓度 {#state}

体积为 $V$、浓度均匀且为 $C$ 时，质量为 $M=VC$。若进出流量均为 $q$，入口浓度为 $B$，内部没有生成或消耗，[守恒](module_02_ZH.html#balance)给出 $M'=q(B-C_{\rm out})$。完全混合时 $C_{\rm out}=C$。

当 $V,q,B$ 均恒定且 $k=q/V>0$ 时，解为 $C(t)=B+(C_0-B)e^{-kt}$。特征时间为 $1/k=V/q$。进水为清水且体积不变时，用水 $W$ 后的剩余比例为 $e^{-W/V}$。

若[先排后补](module_03_ZH.html#batch)，依次更换比例 $u_j\in[0,1]$ 并在每次补水后混匀，则

$$
C_n-B=(C_0-B)\prod_{j=1}^n(1-u_j).
$$

若 $s=W/V$ 且 $n>s>0$，等分为 $n$ 批的剩余因子为 $(1-s/n)^n$。与 $e^{-s}$ 相比，相对减少量至多为 $s^2/[2(n-s)]$。

## 估计与比较 {#data}

若 $C_0>0$ 已知，入口浓度为零且读数 $Y_i$ 均为正，令 $z_i=-\log(Y_i/C_0)$。对数尺度上的[无约束最小二乘拟合](module_04_ZH.html#fit)满足

$$
\hat k=\frac{\sum_i t_i z_i}{\sum_i t_i^2},\qquad \sum_i t_i^2>0.
$$

对于[存在褪色的两次实验](module_05_ZH.html#contrast)，假设 $k_i=q_i/V+d$，且已知的 $q_i$ 不同。则 $1/V=(k_2-k_1)/(q_2-q_1)$，$d=k_1-q_1/V$。要求 $V>0$ 且 $d\ge0$。

针对[留出时刻](module_06_ZH.html#validation)，$e_i=Y_i-\hat C(t_i)$，平均绝对误差为 $n^{-1}\sum_i|e_i|$。另行检查阈值决策的分歧。

## 不确定条件下的决策 {#decision}

若 $B<C_*<C_0$ 且 $k>0$，[连续冲洗的达标时间](module_07_ZH.html#corners)为

$$
T=\frac1k\log\frac{C_0-B}{C_*-B}.
$$

矩形上的最大值在 $B$ 最大且 $k$ 最小时取得。当 $C_0>C_*$ 时，若允许 $B\ge C_*$，便不能保证有限时间达标。当 $C_0\le C_*$ 时，首次达标时间为零。

在[项目](module_08_ZH.html#exchange)中，须满足 $R=\prod_j(1-w_j/120)$ 至多为 $1/19$。若总用水量为 $W$ 升、批次数为 $n$，耗时为 $W/6+2n$ 分钟。这些常数取决于题目指定的设备。
