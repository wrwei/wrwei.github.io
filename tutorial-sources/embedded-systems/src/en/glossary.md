---
title: Glossary
lead: Follow a reading from its release to the log. The links lead to the place where each group of words is first used.
---

## Time {#time}

See release, start and finish on [one timeline](module_01_EN.html#words).

| English | 中文 | Meaning |
| --- | --- | --- |
| Embedded system | 嵌入式系统 | A computer built into something else that it measures or controls |
| Microcontroller | 微控制器 | A complete small computer on one chip |
| Real-time system | 实时系统 | A system in which the right answer can come too late to count |
| Release | 释放 | The moment at which a job becomes due |
| Sample period | 采样周期 | The planned time between two samples, 100 ms here |
| Start delay | 启动延迟 | Start minus release |
| Response time | 响应时间 | Finish minus release |
| Deadline | 截止期限 | The latest allowed time for a start or finish, measured from the release |
| Hard deadline | 硬截止期限 | A deadline whose miss counts as a failure |
| Jitter | 时间抖动 | How much the start delay varies |
| Drift | 漂移 | Small errors in the same direction that add up |
| Device time | 设备时间 | How long a device such as the flash memory is busy |

## The outside world {#inputs}

Decode [one reading](module_02_EN.html#scale) and count [one arrival](module_03_EN.html#bounce).

| English | 中文 | Meaning |
| --- | --- | --- |
| Analogue-to-digital converter (ADC) | 模数转换器 | A device that turns a voltage into a whole number |
| Code | 码值 | The whole number a converter returns |
| Quantisation | 量化 | Replacing a range of values by one code |
| Resolution | 分辨率 | The size of one step of the converter |
| Accuracy | 准确度 | How close a reading is to the true value |
| Edge | 边沿 | A change of an input from open to closed or back |
| Polling | 轮询 | Looking at an input again and again |
| Alignment | 对齐方式 | How looks, releases and contact closures fall in time relative to one another |
| Interrupt | 中断 | A signal that makes the processor leave its current work and run a handler |
| Interrupt handler | 中断处理程序 | The short function that runs on an interrupt |
| Flag | 标志 | A variable that says that something has happened |
| Torn read | 撕裂读取 | Reading a value in parts while it changes, half old and half new |
| Contact bounce | 触点抖动 | A contact opening and closing several times as it meets |
| Debouncing | 消抖 | Turning the edges of a bouncing contact into one event |
| Counter wrap | 计数器回绕 | A counter going back to zero after its largest value |

## Sharing the processor {#sharing}

Compare [one slow write](module_04_EN.html#blocking) with [five scheduling rules](module_05_EN.html#policies).

| English | 中文 | Meaning |
| --- | --- | --- |
| Blocking call | 阻塞调用 | A call that returns only when the operation is complete |
| State machine | 状态机 | States, what is looked for in each one and what happens next |
| Step | 步骤 | One row of a state table, a short piece of work that never waits |
| Timeout | 超时 | A limit on waiting, after which something else is done |
| Pass | 一轮循环 | One trip round the main loop, with at most one step per job |
| Superloop | 超级循环 | A main loop whose jobs give up the processor of their own accord |
| Execution time | 执行时间 | Processor time a job needs, here always an upper limit |
| Utilisation | 利用率 | The fraction of processor time that the jobs need on average |
| Priority | 优先级 | The rank that decides which ready job runs |
| Pre-emption | 抢占 | Taking the processor from a job before it has finished |
| Run to completion | 运行到完成 | A rule by which a started job is never interrupted by another job |
| Priority inversion | 优先级反转 | An urgent job waiting for a less urgent one |
| Priority inheritance | 优先级继承 | Running the holder of a lock at the priority of the most urgent job waiting for it |
| Response-time analysis | 响应时间分析 | Computing an upper limit on a response time by iteration |
| Earliest deadline first | 最早截止期限优先 | A rule that always runs the job with the nearest deadline |

## Overload and evidence {#evidence}

Derive [the size of a ring](module_06_EN.html#size), then ask [what a replay can show](module_07_EN.html#limits).

| English | 中文 | Meaning |
| --- | --- | --- |
| Event record | 事件记录 | A record of something a contact reported, such as the vent arriving |
| Ring buffer | 环形缓冲区 | A list of fixed size used in a circle, with one counter for each end |
| Producer | 生产者 | The part of a program that puts records into a buffer |
| Consumer | 消费者 | The part of a program that takes records out of a buffer |
| Burst | 突发 | Many arrivals in a short time |
| Busy spell | 忙碌期 | A stretch of time in which records are always waiting or being written |
| Sequence number | 序号 | A number given to each record when it is made |
| Timing trace | 时序轨迹 | A list of events with the time of each |
| Test oracle | 测试判据 | The source of the expected result |
| Mutant | 变异体 | A program with one deliberate fault, used to test the tests |
| Hardware-in-the-loop test | 硬件在环测试 | Running the real program on the real processor against a simulated environment |
