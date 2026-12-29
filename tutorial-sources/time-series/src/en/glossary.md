---
title: Glossary
lead: Follow a reading from its observation time through a fitted model to an evaluated forecast.
---

## Observations and dependence {#observations}

- **[Lag](module_01_EN.html#order) · 滞后.** Separation between observation times, measured in units of the sampling interval.
- **[Weak stationarity](module_01_EN.html#stationary) · 弱平稳.** Finite second moments, a constant mean and covariance determined by lag alone.
- **[Strict stationarity](module_01_EN.html#stationary) · 严平稳.** All finite joint distributions are unchanged by shifting every observation time equally.
- **[Autocovariance](module_01_EN.html#stationary) · 自协方差.** Covariance between a process and a lagged version of itself.
- **[Sample ACF](module_01_EN.html#estimate) · 样本自相关函数.** Sample autocovariances divided by the lag-zero estimate, provided it is positive.
- **[Long-run variance](module_01_EN.html#average) · 长期方差.** Under absolute summability, the sum of all autocovariances and the limit of $n\operatorname{Var}(\bar X_n)$.
- **[White noise](module_02_EN.html#noise) · 白噪声.** Zero-mean, constant-variance observations with no correlation at distinct times. Independence is a further assumption.

## Linear models {#models}

- **[Moving average model](module_02_EN.html#filter) · 移动平均模型.** Finite linear combination of the current and previous shocks, possibly with a nonzero mean added.
- **[Invertibility](module_02_EN.html#invert) · 可逆性.** A stable linear filter recovers shocks from current and earlier observations.
- **[Autoregression](module_03_EN.html#first) · 自回归.** A model using previous values of the same series, a new shock and possibly a constant.
- **[Causality](module_03_EN.html#first) · 因果性.** Here the present value is a filter of current and earlier shocks. This use of the term concerns time ordering of the representation.
- **[Backshift operator](module_03_EN.html#polynomials) · 后移算子.** An operator replacing each observation by the preceding one.
- **[Impulse response](module_03_EN.html#covariance) · 脉冲响应.** Contribution of a unit shock to the current and each subsequent value with other shocks fixed.
- **[Innovation](module_04_EN.html#innovations) · 新息.** The part of a new observation left after subtracting its best one-step linear prediction from available history.
- **[Conditional likelihood](module_05_EN.html#likelihood) · 条件似然.** Here the joint density of all observations after the first, given the first. It factors into one-step conditional densities.
- **[Parametric bootstrap](module_05_EN.html#calibration) · 参数自助法.** Simulating from a fitted model and repeating the estimation procedure to approximate a sampling distribution.

## Frequencies and changes {#frequencies}

- **[Spectral density](module_06_EN.html#spectrum) · 谱密度.** A frequency allocation of variance, integrated over the full frequency range to recover the marginal variance.
- **[Periodogram](module_06_EN.html#periodogram) · 周期图.** Scaled squared magnitude of the Fourier transform of a finite record.
- **[Spectral leakage](module_06_EN.html#lines) · 频谱泄漏.** A finite observation window spreads a component across several Fourier bins.
- **[Differencing](module_07_EN.html#difference) · 差分.** Subtracting a lagged observation to account for changes in level, also modifying the dependence of the residual noise.
- **[Seasonal random walk](module_07_EN.html#seasonal) · 季节随机游走.** A model in which each calendar position accumulates its own successive shocks.

## Evaluation {#evaluation}

- **[Forecast origin](module_08_EN.html#origins) · 预测起点.** The last time at which information can enter a particular forecast.
- **[Forecast horizon](module_08_EN.html#origins) · 预测步长.** The number of sampling intervals from the origin to the target.
- **[Seasonal naive forecast](module_08_EN.html#methods) · 季节朴素预测.** The last observed value in the target's seasonal position.
- **[Expanding window](module_08_EN.html#origins) · 扩展窗口.** Using all observations from a fixed first date to each successive origin.
