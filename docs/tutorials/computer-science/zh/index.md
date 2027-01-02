---
icon: material/code-tags
template: formal-methods-zh.html
---

# 计算机科学

[English](../index.md){ hreflang=en } · [教程目录](../../zh/index.md) · [计算机科学学习路线](../study-path/zh/index.md)

初次编程可以从《计算机科学基础》开始，写第一个程序时就用 Git 记录修改。已经能独立写出小程序的读者，可以先试做学习路线中的问题，再选择感兴趣的方向。

## 程序设计与软件设计

### 计算机科学基础

**14 个模块** · [English](../../cs/index.html) · [中文](../../cs/index_ZH.html)

用 Python 编写第一个算法，[跟踪一次搜索](../../cs/module_01_ZH.html#experiment)，观察数据如何在计算机中流动，再尝试[在响应丢失后重新发送借阅请求](../../cs/module_14_ZH.html#experiment)。课程包含 [14 个浏览器演示和 29 个实验](../../cs/index_ZH.html#labs)、112 道带解答的练习和一个能持久保存数据的图书目录项目。[下载全部实验](../../cs/cs-labs.zip)。

### 一步一步学 Git 与 GitHub

**11 课** · [English](../../git/index.html) · [中文](../../git/index_ZH.html)

制作一个网页，[练习暂存](../../git/lesson_03_ZH.html#areas)并[合并两个分支](../../git/lesson_05_ZH.html#try)。通过 GitHub Pages 发布网页，再用拉取请求协作。遇到问题时，可以查看[撤销指南](../../git/lesson_11_ZH.html#which)或[查找错误信息](../../git/troubleshooting_ZH.html)。每课约 15 至 45 分钟，适用于 Windows、macOS 和 Linux。

### Python 实践编程

**7 个模块** · [English](../../practical-python/index.html) · [中文](../../practical-python/index_ZH.html)

用 Python 编写并测试一个命令行工具，处理天文社的 CSV 观测日志。[跟踪预览读走的记录](../../practical-python/module_03_ZH.html#pull)，按站名核对汇总结果，再试着[中断文件写入](../../practical-python/module_07_ZH.html#stage)。[Skylog 项目](../../practical-python/skylog.zip)附带示例文件和测试套件。

### Web 编程基础

**7 个模块** · [English](../../web-programming/index.html) · [中文](../../web-programming/index_ZH.html)

用 HTML、CSS 和 JavaScript 为天文社制作观测报告查看器。试着[筛选表格](../../web-programming/module_05_ZH.html#filter)并保留全部原始数据，再[测试文件载入失败时的行为](../../web-programming/module_07_ZH.html#acceptance)。[离线项目和练习文件](../../web-programming/web-programming-code.zip)附带示例报告，有文本编辑器和浏览器就能开始。

在选做的 [Python 与 Web 综合实验](../../web-programming/handoff_ZH.html)中，两份不同的日志生成了相同的报告。试着找出汇总时丢失的信息。

### 面向对象设计

**9 个模块** · [English](../../ood/index.html) · [中文](../../ood/index_ZH.html)

借助 Python 示例和 UML 图，判断数据该由哪个对象保存，每个操作该由哪个对象负责，进而学习封装、继承和多态。

### 软件工程

**12 个模块** · [English](../../software-engineering/index.html) · [中文](../../software-engineering/index_ZH.html)

把预约需求写成验收测试，规划数据迁移和版本发布，再检验排练室预约服务在崩溃或应答丢失后如何处理重试。到了最后一部分，服务已经在运行，由别人来修改。[从 200 次改动中找出](../../software-engineering/module_08_ZH.html#bisect)弄坏服务的那一次，[评审同事的代码](../../software-engineering/module_10_ZH.html#read)，并为[一个糟糕的夜晚](../../software-engineering/module_12_ZH.html#friday)写出复盘，让下一次短一些。

## 算法与计算理论

### 数据结构与算法

**7 个模块** · [English](../../data-structures-algorithms/index.html) · [中文](../../data-structures-algorithms/index_ZH.html)

分析表的扩容代价，在平衡树中维护排名，求图中的最短路径。最后把场馆间的步行时间纳入动态规划，选出能准时赶到的报告组合。

### 形式语言与自动机

**7 个模块** · [English](../../formal-languages/index.html) · [中文](../../formal-languages/index_ZH.html)

研究有限自动机能识别哪些模式，何时需要栈。构建语法分析器，展示文法如何生成一个串，或分析为何未能找到推导。

再学数学类的[可计算性理论](../../computability/index_ZH.html)，用图灵机、停机问题和归约研究算法能解决哪些问题。

### 计算复杂性

**7 个模块** · [English](../../computational-complexity/index.html) · [中文](../../computational-complexity/index_ZH.html)

比较求解和验证解答的代价。学习多项式时间归约，利用上下界判断能否用更少的测试覆盖相同的需求。

## 程序设计语言与验证

### 程序设计语言理论

**7 个模块** · [English](../../programming-languages/index.html) · [中文](../../programming-languages/index_ZH.html)

跟踪表达式的替换、求值和类型检查过程。为一门小型语言加入有序对，并证明新规则仍能保证类型安全。

### 编译原理

**7 个模块** · [English](../../compilers/index.html) · [中文](../../compilers/index_ZH.html)

把源代码翻译成指令，跟踪名字绑定、分支和寄存器的使用。最后用独立的求值器核对栈机的执行结果。

### 用 Isabelle 学形式化方法

**14 个模块** · [English](../../formal-methods/index.html) · [中文](../../formal-methods/index_ZH.html)

从逻辑、集合与归纳法开始，在 Isabelle/HOL 中编写能由机器检查的证明。验证函数式程序，证明状态机的不变式，并构建经过验证的编译器。课程提供 117 道带解答的练习。还可以[搜索双语术语表](../../formal-methods/glossary_ZH.html)或[查找 Isabelle 消息](../../formal-methods/troubleshooting_ZH.html)。

### 用 Isabelle 验证模型

**应用项目** · [English](../../formal-methods/model-verification/index.md) · [中文](../../formal-methods/model-verification/zh/index.md)

为开启角度受限的盖子建模。试用守卫条件，证明不变式，并检查模型转换是否保持角度约束。完成八道练习后，试试[轨迹实验](../../formal-methods/model-verification/zh/exercises.md#trace-lab)。两次运行的角度读数完全相同，被拒绝的请求却不同。两个下载包都可用 Isabelle2026 检查。

## 计算机系统

### 计算机体系结构

**7 个模块** · [English](../../computer-architecture/index.html) · [中文](../../computer-architecture/index_ZH.html)

跟踪循环中的指令执行、流水线和缓存访问。记录访问过的地址，解释两种遍历矩阵的顺序为什么可能耗时不同。

### 操作系统

**7 个模块** · [English](../../operating-systems/index.html) · [中文](../../operating-systems/index_ZH.html)

研究进程怎样共享处理器核心、虚拟地址如何映射到物理内存，以及崩溃后如何恢复文件。模拟一个进程等待调页时调度器能做些什么。

### 并发与并行计算

**7 个模块** · [English](../../concurrency/index.html) · [中文](../../concurrency/index_ZH.html)

找出丢失的更新，检查队列操作是否遵守实时先后关系，比较不同的并行调度方案。利用前缀和滤掉损坏的视频帧，保持其余帧的顺序。

### 嵌入式与实时系统

**7 个模块** · [English](../../embedded-systems/index.html) · [中文](../../embedded-systems/index_ZH.html)

编写一个模拟的温室控制器，每秒采样十次，并在十毫秒内停下电机。[在触点闭合五次时只计一次到达](../../embedded-systems/module_03_ZH.html#choose)，弄清[九成时间都空闲的处理器](../../embedded-systems/module_05_ZH.html#policies)为什么仍会超时，再[重放四个夜晚](../../embedded-systems/module_07_ZH.html#replay)，看看哪些缺陷逃过了测试。全程不需要硬件。

## 数据与网络

### 数据库

**7 个模块** · [English](../../databases/index.html) · [中文](../../databases/index_ZH.html)

为相机借用服务台设计数据库。用键、SQL 连接和索引维护、查询记录。中途打断一次借出操作，检查服务台重新开放后留下了哪些记录。

### 计算机网络

**7 个模块** · [English](../../computer-networks/index.html) · [中文](../../computer-networks/index_ZH.html)

跟踪数据包穿过链路、交换机和路由器的过程。分析丢包、窗口和缓存的作用，逐次还原多次加载同一网页的时间线。

### 分布式系统

**7 个模块** · [English](../../distributed-systems/index.html) · [中文](../../distributed-systems/index_ZH.html)

分析应答丢失、事件顺序、副本一致性和原子提交。为两个售票点分配售票额度，使它们在断网时仍能各自售票，且总销量不会超过可售票数。

## 信息安全

### 网络安全防御基础

**7 个模块** · [English](../../cybersecurity/index.html) · [中文](../../cybersecurity/index_ZH.html)

照看一家维修咖啡馆的网站，那里有十名志愿者，时间却不多。[用五个小时](../../cybersecurity/module_01_ZH.html#measures)关上最便宜的入口，[妥善存放密码](../../cybersecurity/module_02_ZH.html#hash)，让偷走密码表的人也看不出多少东西，再看看[访客的名字怎样变成了命令](../../cybersecurity/module_04_ZH.html#quote)。在项目中，查明[倒霉的星期一发生了什么](../../cybersecurity/module_07_ZH.html#monday)，并把每种攻击变成一个测试。人物和数据都是虚构的，也没有任何脚本会连接别的机器。
