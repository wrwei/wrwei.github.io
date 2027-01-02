---
title: 术语表
lead: 从释放时刻到写入日志，跟着一个读数走一遍，并区分两个都叫“抖动”却含义不同的词。链接指向每组词首次出现的地方。
---

## 时间 {#time}

在[同一条时间线](module_01_ZH.html#words)上查看释放、开始和完成。

| English | 中文 | 含义 |
| --- | --- | --- |
| Embedded system | 嵌入式系统 | 装在某个东西里面、负责测量或控制这个东西的计算机 |
| Microcontroller | 微控制器 | 做在一块芯片上的完整小型计算机 |
| Real-time system | 实时系统 | 正确的答案来得太晚也不算数的系统 |
| Release | 释放 | 任务该开始的时刻，从这时起就可以执行 |
| Sample period | 采样周期 | 计划中相邻两次采样的间隔，本课程为 100 毫秒 |
| Start delay | 启动延迟 | 开始时刻减释放时刻 |
| Response time | 响应时间 | 完成时刻减释放时刻 |
| Deadline | 截止期限 | 从释放算起，允许开始或完成的最晚时间 |
| Hard deadline | 硬截止期限 | 错过即视为失败的截止期限 |
| Jitter | 时间抖动 | 启动延迟的变化幅度，与触点抖动不是一回事 |
| Drift | 漂移 | 同方向的小误差不断累积 |
| Device time | 设备时间 | 闪存之类的设备忙碌的时长 |

## 外部世界 {#inputs}

解读[一个读数](module_02_ZH.html#scale)，再数清[一次到达](module_03_ZH.html#bounce)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Analogue-to-digital converter (ADC) | 模数转换器 | 把电压变成整数的器件 |
| Code | 码值 | 转换器返回的整数 |
| Quantisation | 量化 | 用一个码值代替一段数值 |
| Resolution | 分辨率 | 转换器一个台阶的宽度 |
| Accuracy | 准确度 | 读数与真值的接近程度 |
| Edge | 边沿 | 输入从断开变为闭合，或反过来 |
| Polling | 轮询 | 反复查看一个输入 |
| Alignment | 对齐方式 | 查看、释放或触点闭合等时刻彼此怎样错开 |
| Interrupt | 中断 | 让处理器放下当前工作、转去运行处理程序的信号 |
| Interrupt handler | 中断处理程序 | 发生中断时运行的简短函数 |
| Flag | 标志 | 表示某件事已经发生的变量 |
| Torn read | 撕裂读取 | 在数值变化时分几次读取，得到一半旧、一半新的结果 |
| Contact bounce | 触点抖动 | 触点相碰时多次断开又闭合 |
| Debouncing | 消抖 | 把抖动触点的多个边沿合并成一个事件 |
| Counter wrap | 计数器回绕 | 计数器到达最大值后回到零 |

## 共享处理器 {#sharing}

比较[一次慢写入](module_04_ZH.html#blocking)和[五种调度规则](module_05_ZH.html#policies)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Blocking call | 阻塞调用 | 操作完成后才返回的调用 |
| State machine | 状态机 | 一组状态、在各状态下查看的内容以及接下来的动作 |
| Step | 步骤 | 状态表的一行，一小段从不等待的工作 |
| Timeout | 超时 | 等待的上限，超过后改做别的事 |
| Pass | 一轮循环 | 主循环转一圈，每个任务最多走一步 |
| Superloop | 超级循环 | 各任务主动让出处理器的主循环 |
| Execution time | 执行时间 | 任务所需的处理器时间，本课程中总是指上限 |
| Utilisation | 利用率 | 所有任务合起来平均占用处理器时间的比例 |
| Priority | 优先级 | 决定哪个就绪任务运行的次序 |
| Pre-emption | 抢占 | 在任务完成之前夺走处理器 |
| Run to completion | 运行到完成 | 已开始的任务不会被其他任务打断的规则 |
| Priority inversion | 优先级反转 | 紧急的任务等待不那么紧急的任务 |
| Priority inheritance | 优先级继承 | 让持锁者以等待该锁的最紧急任务的优先级运行 |
| Response-time analysis | 响应时间分析 | 用迭代计算响应时间的上界 |
| Earliest deadline first | 最早截止期限优先 | 总是运行截止期限最近的任务的规则 |

## 过载与证据 {#evidence}

推导[环的大小](module_06_ZH.html#size)，再问[重放能说明什么](module_07_ZH.html#limits)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Event record | 事件记录 | 记下触点报告的某件事，例如天窗到达限位 |
| Ring buffer | 环形缓冲区 | 循环使用的定长列表，两端各有一个计数器 |
| Producer | 生产者 | 程序中向缓冲区放入记录的部分 |
| Consumer | 消费者 | 程序中从缓冲区取出记录的部分 |
| Burst | 突发 | 短时间内大量到达 |
| Busy spell | 忙碌期 | 始终有记录在等待或正在写入的一段时间 |
| Sequence number | 序号 | 记录产生时就分配的编号 |
| Timing trace | 时序轨迹 | 一串事件及其发生时刻 |
| Test oracle | 测试判据 | 预期结果的来源 |
| Mutant | 变异体 | 故意带有一处缺陷、用来检验测试的程序 |
| Hardware-in-the-loop test | 硬件在环测试 | 在真实处理器上运行真实程序，面对模拟的环境 |
