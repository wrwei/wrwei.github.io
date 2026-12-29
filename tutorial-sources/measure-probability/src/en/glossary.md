---
title: Glossary
lead: Use these terms to identify the sample space, the available information and the strength of a convergence claim.
---

## Outcomes and information {#laws}

- **[Probability space](module_01_EN.html#space) · 概率空间.** A set of outcomes with a sigma-algebra of events and a probability measure of total mass one.
- **[Random variable](module_01_EN.html#space) · 随机变量.** A measurable map from outcomes to a value space, usually the real line here.
- **[Pushforward law](module_01_EN.html#space) · 推前分布.** The probability measure on observed values obtained by taking preimages of measurable sets.
- **[Atom of a real law](module_01_EN.html#cdf) · 实值分布的原子.** A point receiving positive probability, detected by a jump of the distribution function.
- **[Quantile function](module_01_EN.html#quantile) · 分位数函数.** The first threshold where the distribution function reaches or exceeds a specified probability strictly between zero and one.
- **[Cylinder event](module_02_EN.html#blocks) · 柱集事件.** An event specified by finitely many coordinates of a sequence.
- **[Tail event](module_02_EN.html#tail) · 尾事件.** An event measurable from the remaining observations after deleting any finite prefix.

## Limits {#convergence}

- **[Almost sure convergence](module_03_EN.html#modes) · 几乎必然收敛.** Pointwise convergence away from one exceptional event of probability zero.
- **[Convergence in probability](module_03_EN.html#modes) · 依概率收敛.** At every fixed positive tolerance, the chance of exceeding that error tends to zero.
- **[Convergence in distribution](module_03_EN.html#modes) · 依分布收敛.** For real laws, convergence of distribution functions at every continuity point of the limiting distribution function.
- **[Uniform integrability](module_03_EN.html#tails) · 一致可积性.** Expected absolute contributions beyond a growing cutoff vanish uniformly over the family.
- **[Version](module_04_EN.html#existence) · 版本.** A measurable representative of a conditional expectation, specified only up to almost sure equality.
- **[Orthogonal projection](module_04_EN.html#prediction) · 正交投影.** In square-integrable prediction the residual is orthogonal to every square-integrable variable measurable from the available information.
- **[Filtration](module_05_EN.html#forecasts) · 滤过.** Increasing family of sigma-algebras recording information through time.
- **[Martingale](module_05_EN.html#forecasts) · 鞅.** An integrable adapted process whose current value predicts the next value in conditional mean.
- **[Upcrossing](module_05_EN.html#upcrossings) · 上穿.** A completed traversal from at or below a lower level to at or above a higher one.

## Sums and changes of law {#applications}

- **[Truncation](module_06_EN.html#truncate) · 截断.** Here, replacing observations above a specified absolute size by zero to control large contributions.
- **[Characteristic function](module_07_EN.html#transform) · 特征函数.** The mean complex exponential as a function of frequency. It determines the probability law.
- **[Gaussian smoothing](module_07_EN.html#continuity) · 高斯平滑.** Adding an independent Gaussian perturbation to obtain a density before taking a limit.
- **[Absolute continuity](module_08_EN.html#direction) · 绝对连续性.** The target gives zero probability to every event given zero probability by the reference law.
- **[Mutual singularity](module_08_EN.html#infinity) · 相互奇异.** Two laws concentrate on disjoint measurable sets.
- **[Importance sampling](module_08_EN.html#sample) · 重要性抽样.** Drawing under a proposal distribution and reweighting contributions to estimate a target integral.
