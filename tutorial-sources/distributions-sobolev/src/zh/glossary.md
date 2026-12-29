---
title: 术语表
lead: 按术语查找相应的构造或证明。
---

## 广义函数 {#distributions}

**[检验函数](module_01_ZH.html#test)**是光滑函数，其支撑是开集 $\Omega$ 内的紧集。其空间记为 $\mathcal D(\Omega)$。

**[广义函数](module_01_ZH.html#distribution)**是检验函数上的线性泛函，在每个固定紧支撑上满足有限阶导数估计。其空间记为 $\mathcal D'(\Omega)$。

**[正则广义函数](module_01_ZH.html#distribution)**将检验函数与局部可积密度相乘后积分。狄拉克质量 $\delta_c$ 是奇异的，它读取检验函数在 $c$ 处的值。

**[广义导数](module_02_ZH.html#derivative)**通过将求导转移给检验函数来定义，每转移一阶带来一个负号。

**[磨光核](module_03_ZH.html#mollifier)**是非负、积分为一的光滑紧支撑平均权重，可缩放到越来越小的邻域中。

## 能量空间 {#energy}

**[弱导数](module_04_ZH.html#weak)**是广义导数的局部可积函数表示。

**[索伯列夫空间](module_04_ZH.html#space)** $W^{k,p}$ 要求函数及其到 $k$ 阶为止的各阶弱导数均属于 $L^p$。当 $p=2$ 时记为 $H^k$。

**[迹](module_05_ZH.html#trace)**是连续赋予边界数据的方式。对有界区间上的 $H^1$ 函数，它给出连续代表元的端点值。

**[负阶索伯列夫空间](module_06_ZH.html#dual)**。本课定义 $H^{-1}$ 为 $H_0^1$ 的连续对偶空间，后者是紧支撑光滑函数在 $H^1$ 中的闭包。

**[强制性](module_06_ZH.html#lax)**是指 $a(v,v)$ 有范数平方乘以正常数的下界，且该常数对所有 $v$ 一致。

## 项目 {#project}

**[通量跳跃](module_07_ZH.html#model)**是带符号热流的右极限减左极限。在稳态杆模型中它等于点源功率。

**[伽辽金正交性](module_08_ZH.html#galerkin)**指对每个离散检验函数 $v_h$，误差都满足 $a(u-u_h,v_h)=0$。若双线性型对称且具有强制性，就得到能量范数下的最佳逼近。

**[帽函数](module_08_ZH.html#matrix)**是连续分段仿射基函数，在自己的节点上取一，在其余节点上取零。
