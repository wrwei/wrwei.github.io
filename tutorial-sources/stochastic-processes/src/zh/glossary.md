---
title: 术语表
lead: 许多术语取决于具体的观测方式。请注意所用的信息或时钟。
---

## 路径与状态 {#states}

- **[样本路径](module_01_ZH.html#paths) · Sample path**　固定一次试验结果后，随机过程随时间取得的全部值。
- **[马尔可夫性](module_01_ZH.html#markov) · Markov property**　给定当前状态后，更早的历史不再提供预测下一状态的信息。
- **[强可合并性](module_01_ZH.html#state) · Strong lumpability**　一组内各状态到达每个目标组的总概率分别相等，使合并后的过程对任意初始分布都具有马尔可夫性。
- **[首达时间](module_02_ZH.html#clocks) · Hitting time**　首次进入指定集合的时刻，零时刻也计入。
- **[首返时间](module_02_ZH.html#clocks) · First return time**　链首次回到起始状态的正时刻。
- **[零常返](module_02_ZH.html#recurrence) · Null recurrence**　几乎必然返回，但平均首返时间无穷大。
- **[不可约性](module_03_ZH.html#cycles) · Irreducibility**　任意状态都能在有限步内以正概率到达其他任意状态。
- **[不变分布](module_03_ZH.html#balance) · Invariant distribution**　随时间推进保持不变的概率分布。
- **[可逆性](module_03_ZH.html#balance) · Reversibility**　平稳时，每条有限路径与其时间反向路径概率相等。
- **[全变差距离](module_03_ZH.html#mixing) · Total variation distance**　同一有限空间上两个分布对各事件所赋概率之差的绝对值的最大值。

## 事件与等待时间 {#time}

- **[独立增量](module_04_ZH.html#counts) · Independent increments**　不相交时间区间上的变化量相互独立。
- **[爱尔朗分布](module_04_ZH.html#arrivals) · Erlang distribution**　正整数个速率相同的独立指数等待时间之和的分布。
- **[稀释](module_04_ZH.html#split) · Thinning**　按固定概率独立保留各个事件。泊松流的速率会乘以该保留概率。
- **[生成元](module_05_ZH.html#generator) · Generator**　连续时间转移矩阵在零时刻的右导数。
- **[嵌入跳链](module_05_ZH.html#clocks) · Embedded jump chain**　只在状态真正改变时记录所得的链，省去各次停留时间。
- **[均匀化](module_05_ZH.html#uniformisation) · Uniformisation**　用允许自环的统一泊松时钟表示马尔可夫链。

## 信息与观测 {#observation}

- **[滤过](module_06_ZH.html#information) · Filtration**　描述各时刻可用信息的递增 σ 代数族。
- **[鞅](module_06_ZH.html#information) · Martingale**　可积的适应过程，给定当前信息后，下一时刻取值的条件期望几乎必然等于当前值。
- **[停时](module_06_ZH.html#stopping) · Stopping time**　对任意期限，只用截至该期限的信息就能判断是否已停止的随机时间。
- **[二次变差](module_07_ZH.html#variation) · Quadratic variation**　沿逐渐细化的时间划分，对增量平方求和并按指定方式取极限得到的量。
- **[布朗桥](module_07_ZH.html#bridge) · Brownian bridge**　给定两个端点后的一段布朗路径。
- **[阻塞概率](module_08_ZH.html#arrivals) · Blocking probability**　平衡时尝试到达的包中被拒绝的比例。
- **[停留时间](module_08_ZH.html#delay) · Sojourn time**　从获准进入到离开的时间，包括服务时间。
