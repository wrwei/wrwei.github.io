---
title: 术语表
lead: 在概率模型与数据分析之间切换时，准确区分各个术语。
---

## 结果与分布 {#models}

- **[事件](module_01_ZH.html#events) · event**　模型赋予概率的一组试验结果。
- **条件独立 · conditional independence**　在给定条件下，联合条件概率等于相同条件下各事件的条件概率之积。混合不同组后独立性可能消失。
- **[分布函数](module_02_ZH.html#cdf) · distribution function**　把概率 $P(X\le x)$ 看作阈值 $x$ 的函数。
- **概率质量点 · atom**　概率严格为正的单点，对应分布函数上的跳跃。
- **生存函数 · survival function**　等待时间超过 $t$ 的概率 $P(T>t)$。
- **[边缘分布](module_03_ZH.html#joint) · marginal law**　对其他分量求和或积分后得到的某个分量的分布。
- **协方差 · covariance**　两个变量与各自均值之差的乘积的期望，单位为两个测量单位之积。

## 重复观测 {#repetition}

- **[平稳分布](module_04_ZH.html#stationarity) · stationary distribution**　经过一次状态转移仍保持不变的分布。
- **首达时间 · hitting time**　轨迹首次到达目标集合的时间，包括时刻零。
- **[抽样分布](module_05_ZH.html#sampling) · sampling distribution**　重复整个数据采集过程时，统计量所遵循的分布。
- **标准误 · standard error**　估计量抽样分布的标准差。
- **序列相关 · serial correlation**　同一序列在不同时刻的观测之间的相关性。

## 统计推断 {#inference}

- **[似然](module_06_ZH.html#mle) · likelihood**　把样本的概率质量或密度在观测值处看成参数的函数。
- **费舍尔信息 · Fisher information**　在伯努利模型中，对数似然导数在真实内部参数处的方差。
- **后验分布 · posterior**　在给定先验与抽样模型下，观察到数据之后参数的条件分布。
- **[功效](module_07_ZH.html#power) · power**　把拒绝原假设的概率看作真实参数的函数。
- **覆盖率 · coverage**　区间构造方法生成的区间包含指定真实参数的概率。
- **[残差](module_08_ZH.html#least-squares) · residual**　观测响应减去拟合响应。模型误差则是观测响应减去未知的真实均值。
