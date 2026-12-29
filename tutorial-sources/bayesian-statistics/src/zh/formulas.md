---
title: 公式表
lead: 选择分布前，核对条件变量和预测单位。
---

## 从联合分布到预测分布 {#laws}

**[贝叶斯公式](module_01_ZH.html#conditioning)。** 若概率先验为 $\Pi$、相对于固定测度的抽样密度为 $f_\theta(x)$、边缘密度 $m(x)=\int f_\theta(x)\Pi(d\theta)$ 有限且为正，则

$$
\Pi(d\theta\mid x)=\frac{f_\theta(x)}{m(x)}\Pi(d\theta),\qquad P(Y\in C\mid x)=\int P(Y\in C\mid x,\theta)\Pi(d\theta\mid x).
$$

只有在相应的条件独立性成立时，才能从内层预测概率中去掉 $x$。后验赔率等于先验赔率乘以同一模型顺序下的边缘数据密度比。

**[贝塔–二项](module_02_ZH.html#prediction)。** 对共享概率 $p\sim\operatorname{Beta}(a,b)$、给定该概率后条件独立的 $n$ 件产品，若有 $k$ 件缺陷品，取 $A=a+k$、$B=b+n-k$、$S=A+B$、$u=A/S$。后验为 $\operatorname{Beta}(A,B)$。对共享这一概率的另外 $m$ 件产品，

$$
P(J=j\mid k)=\binom mj\frac{(A)_j(B)_{m-j}}{(S)_m},\qquad E[J\mid k]=m u,\qquad\operatorname{Var}(J\mid k)=m u(1-u)\frac{S+m}{S+1}.
$$

这里 $(a)_j=\prod_{i=0}^{j-1}(a+i)$，空乘积为一。先验预测分布使用原先的形状参数。

**[伽马–泊松](module_02_ZH.html#rate)。** 采用形状–速率先验 $\operatorname{Gamma}(a,b)$，在共同泊松强度下，暴露时间 $t$ 内观察到 $k$ 次事件，后验为 $\operatorname{Gamma}(a+k,b+t)$。对未来暴露时间 $v$，令 $A=a+k,B=b+t$。预测均值为 $vA/B$，方差为 $vA/B+v^2A/B^2$。

## 先验、损失与敏感性 {#choices}

**[坐标](module_03_ZH.html#scale)。** 对数赔率 $z=\log(p/(1-p))$ 下，参数密度变为 $\pi_Z(z)=\pi_P(p(z))p(z)(1-p(z))$。似然与逆变换复合即可。整条对数赔率轴上的常数正密度质量无穷。

**[混合先验](module_03_ZH.html#mixture)。** 若先验分量权重为 $w_h$，分量预测密度为 $m_h(x)$，则后验分量权重正比于 $w_hm_h(x)$。应按新权重对各分量更新后的分布取平均。

**[行动](module_04_ZH.html#actions)。** 最小化 $E[L(a,Y)\mid x]$。若相应矩有限，平方损失选择均值，绝对损失选择中位数。若每单位低估与高估成本分别为 $c_u>0$ 与 $c_o>0$，选 $c_u/(c_u+c_o)$ 分位数。一个事件发生时损失为 $D>0$，后验预测概率为 $q$，若 $C<Dq$，就应支付 $C$ 完全避免损失。

## 复制、汇聚与模拟 {#evaluation}

**[预测检验](module_05_ZH.html#replicate)。** 对关注大值的统计量，计算 $P(T(Y^{\mathrm{rep}})\ge T(y)\mid y)$。应保留抽样方案。后验尾概率不自动具有均匀校准性质。

**[部分汇聚](module_06_ZH.html#shrink)。** 固定 $h=(\mu,\kappa)$，若 $p_i\mid h\sim\operatorname{Beta}(\mu\kappa,(1-\mu)\kappa)$，在批次 $i$ 内做条件独立二项检查，后验均值为 $(\kappa\mu+y_i)/(\kappa+n_i)$。全新批次的条件均值为 $\mu$。两式都需对超参数后验取平均。

**[梅特罗波利斯–黑斯廷斯](module_07_ZH.html#mh)。** 对正目标权重 $w$ 与满足 $Q(i,j)>0$ 的提议移动，接受概率为 $\min(1,w(j)Q(j,i)/(w(i)Q(i,j)))$。每一步都要记录当前状态，提议被拒绝后也要记录。对自协方差为 $\gamma_k$ 的平稳运行，

$$
\operatorname{Var}(\bar f_N)=\frac1N\left(\gamma_0+2\sum_{k=1}^{N-1}(1-k/N)\gamma_k\right).
$$

**[预测评分](module_08_ZH.html#score)。** 对在观察 $j$ 之前给出的计数分布 $s$，对数损失为 $-\log s_j$。真实预测分布唯一最小化期望损失。一个批次上较低的实际损失只是一次观测。
