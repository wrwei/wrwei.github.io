---
title: 术语表
lead: 从观测时刻出发，逐步了解拟合模型与预测评估中的术语。
---

## 观测与依赖 {#observations}

- **[滞后](module_01_ZH.html#order) · Lag**　两个观测时刻相距的采样间隔数。
- **[弱平稳](module_01_ZH.html#stationary) · Weak stationarity**　二阶矩有限、均值恒定，协方差只由时间差决定。
- **[严平稳](module_01_ZH.html#stationary) · Strict stationarity**　将全部观测时刻平移相同长度，所有有限维联合分布都不变。
- **[自协方差](module_01_ZH.html#stationary) · Autocovariance**　过程与其滞后版本之间的协方差。
- **[样本自相关函数](module_01_ZH.html#estimate) · Sample ACF**　以零滞后的自协方差估计值为分母，将各滞后样本自协方差归一化，要求分母为正。
- **[长期方差](module_01_ZH.html#average) · Long-run variance**　在绝对可求和条件下，所有自协方差之和，也是$n\operatorname{Var}(\bar X_n)$ 的极限。
- **[白噪声](module_02_ZH.html#noise) · White noise**　均值为零、方差恒定且不同时刻不相关的观测。独立性是额外假设。

## 线性模型 {#models}

- **[移动平均模型](module_02_ZH.html#filter) · Moving average model**　当前及过去冲击的有限线性组合，也可再加上非零均值。
- **[可逆性](module_02_ZH.html#invert) · Invertibility**　存在稳定线性滤波器，可从当前及更早的观测还原冲击。
- **[自回归](module_03_ZH.html#first) · Autoregression**　利用同一序列的过去取值、新冲击和可选常数项构造的模型。
- **[因果性](module_03_ZH.html#first) · Causality**　这里指当前值可由当前及过去冲击滤波得到，强调表示中的时间顺序。
- **[后移算子](module_03_ZH.html#polynomials) · Backshift operator**　将每个观测替换为上一观测的算子。
- **[脉冲响应](module_03_ZH.html#covariance) · Impulse response**　固定其余冲击后，某一单位冲击对当期及随后各期取值的贡献。
- **[新息](module_04_ZH.html#innovations) · Innovation**　当前观测减去由已有历史作出的最佳一步线性预测后所剩的部分。
- **[条件似然](module_05_ZH.html#likelihood) · Conditional likelihood**　本课中，给定首个观测后，其余所有观测的联合条件密度。由链式法则，它等于各步条件密度的乘积。
- **[参数自助法](module_05_ZH.html#calibration) · Parametric bootstrap**　从拟合模型模拟数据，再重复估计过程以近似抽样分布。

## 频率与变化 {#frequencies}

- **[谱密度](module_06_ZH.html#spectrum) · Spectral density**　方差在频率上的分配密度，在完整频率范围积分可还原边缘方差。
- **[周期图](module_06_ZH.html#periodogram) · Periodogram**　有限记录傅里叶变换的模平方经缩放得到的量。
- **[频谱泄漏](module_06_ZH.html#lines) · Spectral leakage**　有限观测窗口使一个分量的功率扩散到多个傅里叶格点。
- **[差分](module_07_ZH.html#difference) · Differencing**　减去一个滞后观测以处理水平变化，同时也会改变残余噪声的依赖关系。
- **[季节随机游走](module_07_ZH.html#seasonal) · Seasonal random walk**　每个季节位置分别累积自身冲击的模型。

## 评估 {#evaluation}

- **[预测起点](module_08_ZH.html#origins) · Forecast origin**　某个预测所能使用信息的最后时刻。
- **[预测步长](module_08_ZH.html#origins) · Forecast horizon**　起点与预测目标之间的采样间隔数。
- **[季节朴素预测](module_08_ZH.html#methods) · Seasonal naive forecast**　与目标季节位置相同的最近一次已观测值。
- **[扩展窗口](module_08_ZH.html#origins) · Expanding window**　从固定起始日到各个相继预测起点，使用全部已获得观测。
