---
title: Glossary
lead: Many terms refer to a particular observation rule. Check which information or clock is being used.
---

## Paths and states {#states}

- **[Sample path](module_01_EN.html#paths) · 样本路径.** All values of a stochastic process for one outcome, indexed by time.
- **[Markov property](module_01_EN.html#markov) · 马尔可夫性.** Given the present state, the earlier history adds no information about the next state.
- **[Strong lumpability](module_01_EN.html#state) · 强可合并性.** States in one group assign identical probabilities to each destination group. This makes the grouped process Markov for all initial laws.
- **[Hitting time](module_02_EN.html#clocks) · 初达时间.** First visit to a set, counting time zero.
- **[First return time](module_02_EN.html#clocks) · 首返时间.** First positive time at which a chain revisits its starting state.
- **[Null recurrence](module_02_EN.html#recurrence) · 零常返.** Eventual return is certain, but the mean return time is infinite.
- **[Irreducibility](module_03_EN.html#cycles) · 不可约性.** Every state can reach every other with positive probability in finitely many steps.
- **[Invariant distribution](module_03_EN.html#balance) · 不变分布.** A probability law preserved by time evolution.
- **[Reversibility](module_03_EN.html#balance) · 可逆性.** In stationarity each finite path has the same probability as its time reversal.
- **[Total variation distance](module_03_EN.html#mixing) · 全变差距离.** Largest discrepancy in event probabilities between two laws on the same finite space.

## Events and waiting times {#time}

- **[Independent increments](module_04_EN.html#counts) · 独立增量.** Changes in disjoint time intervals are independent.
- **[Erlang distribution](module_04_EN.html#arrivals) · 爱尔朗分布.** The law of a sum of a positive integer number of independent exponential waits with a common rate.
- **[Thinning](module_04_EN.html#split) · 稀释.** Keeping each event independently with a fixed probability. In a Poisson stream this multiplies the rate by the retention probability.
- **[Generator](module_05_EN.html#generator) · 生成元.** The right derivative at zero of a continuous-time transition matrix.
- **[Embedded jump chain](module_05_EN.html#clocks) · 嵌入跳链.** States recorded at actual changes, omitting the holding times.
- **[Uniformisation](module_05_EN.html#uniformisation) · 均匀化.** Representing a chain using a common Poisson clock with possible self-loops.

## Information and observation {#observation}

- **[Filtration](module_06_EN.html#information) · 滤过.** Increasing family of sigma-algebras describing information available over time.
- **[Martingale](module_06_EN.html#information) · 鞅.** Integrable adapted process whose next conditional mean is its current value.
- **[Stopping time](module_06_EN.html#stopping) · 停时.** A time for which the decision to stop by each deadline uses only the information then available.
- **[Quadratic variation](module_07_EN.html#variation) · 二次变差.** Limit of sums of squared increments along refining time partitions, with the mode of convergence specified.
- **[Brownian bridge](module_07_EN.html#bridge) · 布朗桥.** Brownian path segment conditioned on its endpoints.
- **[Blocking probability](module_08_EN.html#arrivals) · 阻塞概率.** Fraction of attempted arrivals rejected in equilibrium.
- **[Sojourn time](module_08_EN.html#delay) · 逗留时间.** Time between admission and departure, including service.
