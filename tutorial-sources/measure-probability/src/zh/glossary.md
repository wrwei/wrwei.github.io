---
title: 术语表
lead: 利用这些术语确定样本空间、可用信息与收敛结论的强弱。
---

## 结果与信息 {#laws}

- **[概率空间](module_01_ZH.html#space) · Probability space** 带有事件 σ 代数和总质量为一的概率测度的样本空间。
- **[随机变量](module_01_ZH.html#space) · Random variable** 从样本空间到取值空间的可测映射，本课的值通常在实线上。
- **[推前分布](module_01_ZH.html#space) · Pushforward law** 通过可测集的原像在观测值空间上定义的概率测度。
- **[实值分布的原子](module_01_ZH.html#cdf) · Atom of a real law** 具有正概率的点，在分布函数中表现为跳跃。
- **[分位数函数](module_01_ZH.html#quantile) · Quantile function** 分布函数首次达到或超过给定概率的阈值，该概率严格介于零与一之间。
- **[柱集事件](module_02_ZH.html#blocks) · Cylinder event** 只由序列的有限多个坐标决定的事件。
- **[尾事件](module_02_ZH.html#tail) · Tail event** 去掉任意有限前缀后，仍可由余下观测判断的事件。

## 极限 {#convergence}

- **[几乎必然收敛](module_03_ZH.html#modes) · Almost sure convergence** 除一个概率为零的例外事件外逐点收敛。
- **[依概率收敛](module_03_ZH.html#modes) · Convergence in probability** 对每个固定正容差，误差超过容差的概率趋于零。
- **[依分布收敛](module_03_ZH.html#modes) · Convergence in distribution** 对实值分布，分布函数在极限分布函数的每个连续点收敛。
- **[一致可积性](module_03_ZH.html#tails) · Uniform integrability** 随着阈值增大，各随机变量的绝对值在超过阈值的区域上的积分一致趋于零。
- **[版本](module_04_ZH.html#existence) · Version** 条件期望的可测代表，只在相差零测集的意义下唯一。
- **[正交投影](module_04_ZH.html#prediction) · Orthogonal projection** 在平方可积预测中，残差与所有基于已有信息的平方可积可测变量正交。
- **[滤过](module_05_ZH.html#forecasts) · Filtration** 记录各时刻可用信息的递增 σ 代数族。
- **[鞅](module_05_ZH.html#forecasts) · Martingale** 可积的适应过程，给定当前信息后，下一时刻取值的条件期望几乎必然等于当前值。
- **[上穿](module_05_ZH.html#upcrossings) · Upcrossing** 从不高于下水平的位置到达不低于上水平的位置，完成一次穿越。

## 求和与换测度 {#applications}

- **[截断](module_06_ZH.html#truncate) · Truncation** 在本课中，将绝对值过大的观测替换为零，以控制大值贡献。
- **[特征函数](module_07_ZH.html#transform) · Characteristic function** 复指数的期望关于频率的函数，能确定概率分布。
- **[高斯平滑](module_07_ZH.html#continuity) · Gaussian smoothing** 加入独立的高斯扰动，在取极限之前得到密度。
- **[绝对连续性](module_08_ZH.html#direction) · Absolute continuity** 参考分布赋予零概率的每个事件，在目标分布下概率也为零。
- **[相互奇异](module_08_ZH.html#infinity) · Mutual singularity** 两个分布分别集中在互不相交的可测集上。
- **[重要性抽样](module_08_ZH.html#sample) · Importance sampling** 按提议分布抽样并重新加权各项贡献，估计目标积分。
