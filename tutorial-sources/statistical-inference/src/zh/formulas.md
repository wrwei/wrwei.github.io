---
title: 公式表
lead: 使用下界、似然比或枢轴量前，先写出观测分布与目标。
---

## 可识别性与数据简化 {#reduction}

**[可识别性](module_01_ZH.html#model)。** 若 $P_\theta=P_\eta$ 蕴含 $g(\theta)=g(\eta)$，则目标可识别。对相差 $\Delta$ 的两个目标值，记 $d=\sup_A\lvert P_0(A)-P_1(A)\rvert$。两点中较大的平方误差风险至少为 $\Delta^2(1-d)/8$。若分布相同，中点论证将下界提高到 $\Delta^2/4$。

**[充分性](module_02_ZH.html#sufficient)。** 可数模型中，$T$ 充分当且仅当 $f_\theta(x)=h(x)g_\theta(T(x))$，其中各因子非负。在一个原像上归一化时，含参数的因子被约去。密度情形请使用[条件期望论证](module_02_ZH.html#continuous)，并核对支配条件。

**[指数族](module_03_ZH.html#form)。** 对 $f_\eta=h\exp(\eta T-A(\eta))$ 及内部自然参数，有 $E_\eta T=A'(\eta)$ 和 $\operatorname{Var}_\eta T=A''(\eta)$。允许的自然参数集合若包含开区间，这个标量分布族的自然统计量就完备。对独立同分布样本，用 $\sum_i T_i$ 替换 $T$，用 $nA$ 替换 $A$。

## 风险与信息量 {#errors}

**[条件化](module_04_ZH.html#improve)。** 对平方可积估计量和充分统计量 $T$，选取共同版本 $D^*=E_\theta[D\mid T]$。在平方误差下

$$
R(\theta,D)=\operatorname{Var}_\theta D+(E_\theta D-g(\theta))^2=R(\theta,D^*)+E_\theta[(D-D^*)^2].
$$

若 $T$ 还完备且 $D$ 无偏，则 $D^*$ 为 UMVU 估计量。对极小极大风险，任意先验平均风险都给相应规则的最坏风险提供下界。因此相对于概率先验的常风险[贝叶斯规则](module_04_ZH.html#minimax)就达到极小极大风险。

**[信息下界](module_05_ZH.html#bound)。** 在共同正值支集、模块 5 的求导和可积条件及正有限信息量下，记 $m(\theta)=E_\theta D$。对完整数据密度 $f_\theta$，

$$
S=\partial_\theta\log f_\theta,\qquad E_\theta S=0,\qquad I=E_\theta S^2=-E_\theta[\partial_\theta^2\log f_\theta],\qquad \operatorname{Var}_\theta D\ge m'(\theta)^2/I.
$$

独立样本的信息量相加。若参数为向量且 $I=E_\theta[SS^\top]$ 正定，标量规则的下界变为 $\nabla m^\top I^{-1}\nabla m$。

**[似然极限](module_06_ZH.html#local)。** 对正则独立同分布标量模型中的相合内部最大化点，假设模块 6 的局部光滑性界成立，记 $I_0$ 为真值处的单次观测信息量。则

$$
\sqrt n(\widehat\theta_n-\theta_0)\xrightarrow{d}N(0,I_0^{-1}),\qquad 2(\ell_n(\widehat\theta_n)-\ell_n(\theta_0))\xrightarrow{d}\chi_1^2.
$$

对可微变换，将极限方差乘以 $g'(\theta_0)^2$。若导数为零，可能需要另一种尺度。

## 决策与重复抽样覆盖率 {#tests}

**[简单假设](module_07_ZH.html#np)。** 取阈值 $c\ge0$，在 $f_1>cf_0$ 时拒绝，$f_1<cf_0$ 时不拒绝。在等号集合上分配剩余水平。此种大小为 $\alpha$ 的规则在水平 $\alpha$ 的检验中使对 $f_1$ 的功效最大。反演一族水平 $\alpha$ 的点检验，所得覆盖率至少为 $1-\alpha$。

**[指数寿命](module_08_ZH.html#stopping)。** 对独立且服从同一指数分布的寿命，用 $D$ 表示失效数，$W$ 表示总暴露时间。模块 8 的两种设计均给出 $L(\lambda)\propto\lambda^D e^{-\lambda W}$。在 $D>0$ 时拟合值为 $D/W$。

- 固定时间 $c$ 时，$D\sim\operatorname{Binomial}(n,1-e^{-\lambda c})$。反演二项尾概率，再把概率 $q$ 映为 $-\log(1-q)/c$。
- 在预设的第 $r$ 次失效停止，$\lambda W\sim\operatorname{Gamma}(r,1)$。将等尾分位数除以 $W$ 得精确区间。完整寿命对应 $r=n$。
