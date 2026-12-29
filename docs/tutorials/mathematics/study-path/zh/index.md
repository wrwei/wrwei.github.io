---
template: formal-methods-zh.html
---

# 数学学习路线

[数学](../../zh/index.md) · [数学主题索引](../../../maths-topics/zh/index.md) · [English](../index.md){ hreflang=en }

先选一道能用纸笔解答的题。暂时别看答案，做完后记下最费思量的一步。如果你已经能独立写证明，可以从后面的[选方向](#directions)开始，挑一道感兴趣的题试试。

**从哪里起步？** 一位同学把 x² = x 两边同除以 x，得到 x = 1。这是全部实数解吗？若把题目改成 x² ≤ x，答案又是什么？

<details class="rw-path-check" markdown="1">
<summary>核对推理，选择起点</summary>

除法要求 x ≠ 0。分解因式得到 x(x − 1) = 0，故 0 和 1 都是解。对于不等式，乘积必须非正。它在两个端点为零，在两点之间为负，在区间外为正。解集是闭区间 [0, 1]。

- 如果漏了解，先练习[方程与不等式](../../../precalculus/module_01_ZH.html)。
- 如果能写出解集，却说不清为什么没有其他解，从[证明方法](../../../mathematical-proof/module_01_ZH.html)开始。
- 如果你已逐一论证各种情形，试着把题目推广到任意实数 a 下的 x² ≤ ax。端点是 0 和 a，哪个在左边？练习证明的同时，可以开始学[微积分](../../../calculus/index_ZH.html)和[线性代数](../../../linear-algebra/index_ZH.html)。

</details>

## 1. 从定义出发，学会推理

- **中学数学。** 通过[微积分预备知识](../../../precalculus/index_ZH.html)复习代数、不等式、函数、解析几何、三角函数、指数与对数。可以先做[入门诊断](../../../math/diagnostic_ZH.html)，找出需要补习的内容。
- **平面几何。** 在[欧氏几何](../../../euclidean-geometry/index_ZH.html)中证明三角形内角和与勾股定理，再利用相似测量树高。
- **数学语言。** 学习使用[量词](../../../math/module_02_ZH.html)，理解[集合、关系与函数](../../../math/module_03_ZH.html)。练习准确地写出一个命题的否定。
- **证明方法。** 在[数学推理与证明](../../../mathematical-proof/index_ZH.html)中练习直接证明和数学归纳法。遇到错误的命题时，试着构造反例。
- **寻找思路。** 如果能读懂证明却不知从哪里下手，试试[数学解题方法](../../../problem-solving/index_ZH.html)。研究灯阵中哪些图案不可能出现，找出能说明原因的四盏灯。
- **数学基础。** 在[集合论与数理逻辑](../../../set-theory-logic/index_ZH.html)中比较无穷集合的大小，并解释有效推理为什么能保持真值。

**写证明笔记。** 每学完一课，合上页面，写出一个结论及其所有假设。画个简单例子，重构证明，记下第一个无法说明理由的步骤。只查这一步。隔天再换个例子，独立重做一次。

## 2. 打好各分支的基础

- **微积分。** 从[微积分](../../../calculus/index_ZH.html)中的极限、导数、积分与级数入手，再学习多元函数和向量场。
- **线性代数。** 学习向量空间、基、线性映射、特征值和内积。学习[线性代数](../../../linear-algebra/index_ZH.html)时，思考同一个线性变换在不同的基下如何用矩阵表示。
- **离散数学。** 在[离散数学与组合数学](../../../discrete-mathematics/index_ZH.html)中学习计数、求解递推关系并证明图的性质。
- **数论。** 在[初等数论](../../../number-theory/index_ZH.html)中学习整除、素数与同余，尝试从基本原理出发对[整数直角三角形](../../../number-theory/module_08_ZH.html)进行分类。
- **概率论与统计学。** 从[条件概率](../../../probability-statistics/module_01_ZH.html)出发，依次学习随机变量、数学期望、极限定理与[统计推断](../../../probability-statistics/module_06_ZH.html)。
- **应用数学。** 用[微分方程](../../../differential-equations/index_ZH.html)描述系统的变化，学习[梯度下降](../../../math/module_19_ZH.html)，在[最优化](../../../optimisation/index_ZH.html)中证明解的最优性，并学习估计[数值误差](../../../numerical-analysis/index_ZH.html)。

## 3. 系统学习以证明为主的课程

下面两门课程可以并行学习。每学一个定理，试着解释为什么需要各项假设，去掉一个假设后证明的哪一步会失效。

- [**实分析**](../../../real-analysis/index_ZH.html)以微积分为基础。证明有关实数完备性、收敛性、连续性、微分和积分的定理。思考一列连续函数的极限函数在什么条件下仍然连续。
- [**抽象代数**](../../../abstract-algebra/index_ZH.html)以线性代数和模运算为基础。学习群、环、域、同态和商结构。找出正方形的所有对称变换，并证明它们在复合运算下构成一个群。

接下来，通过变换、曲线、度量空间与曲面学习[几何与拓扑](../../../geometry-topology/index_ZH.html)。实分析之后，可以学习[测度论](../../../measure-theory/index_ZH.html)，了解勒贝格积分，也可以学习[复分析](../../../complex-analysis/index_ZH.html)中的全纯函数、路径积分和留数。结合实分析与线性代数，在[泛函分析](../../../functional-analysis/index_ZH.html)中研究无穷维空间。

在[多元分析](../../../multivariable-analysis/index_ZH.html)中研究坐标变换何时局部可逆。用反函数定理解释为什么即使远处还有另一个解，[两个距离读数](../../../multivariable-analysis/module_08_ZH.html#model)仍能在局部唯一确定一个点。

<span id="directions"></span>

## 4. 选择研究方向

一次选一个方向。先尝试解题，再展开解答。沿着课程链接完成一个项目，然后试着给没读过这些课的人讲清楚其中一个结论。

- **证明与结构** · [逻辑](#logic) · [图论](#graphs) · [整数](#integers) · [对称](#symmetry) · [代数几何](#structure)
- **空间与变化** · [几何](#space) · [分析](#limits) · [方程](#fields) · [运动](#motion)
- **数据与计算** · [概率](#randomness) · [统计](#inference) · [计算](#computation) · [最优化](#learning)

### 逻辑与可计算性 { #logic }

学过[集合论与数理逻辑](../../../set-theory-logic/index_ZH.html)后，到[证明论](../../../proof-theory/index_ZH.html)中比较证明和检查证明的程序。再用[可计算性理论](../../../computability/index_ZH.html)编写一个[能解释何时可停止模拟的程序](../../../computability/module_08_ZH.html)。

一台确定性机器两次进入同一个内部状态。能否由此断定它会永远运行？

<details class="rw-path-check" markdown="1">
<summary>什么必须重复出现？</summary>

扫描程序可以保持同一状态，向右读过五个记号，遇到空格就停机。每步的读写头位置都变了。如果经过正数步后，连纸带内容和读写头位置在内的整个配置再次出现，那么由确定性可知，中间这段过程会无限重复。

</details>

### 组合数学与图论 { #graphs }

在[离散数学与组合数学](../../../discrete-mathematics/index_ZH.html)中学习双计数法。用[图论](../../../graph-theory/index_ZH.html)规划一条[巡查每条街道并返回原点的最短路线](../../../graph-theory/module_08_ZH.html)。

在一个有限无向路网中，能否恰有三个路口各自连接奇数个街道端点？

<details class="rw-path-check" markdown="1">
<summary>用两种方法数端点</summary>

每条街都有两个端点，即使两个端点在同一路口也是如此。所以各路口连接的端点总数是街道数的两倍。三个奇数加上任意多个偶数仍是奇数，矛盾。闭合巡查路线中的进出次数配对，因此每个奇度路口都得靠重复通行至少多出一个端点。

</details>

### 整数与因式分解 { #integers }

先学[初等数论](../../../number-theory/index_ZH.html)中的素数、整除和[抽象代数](../../../abstract-algebra/index_ZH.html)中的环。[代数数论](../../../algebraic-number-theory/index_ZH.html)研究扩充数系后唯一分解性会发生什么变化。最后亲手[计算类数](../../../algebraic-number-theory/module_08_ZH.html#classnumber)。

在所有形如 a + b√(−5) 的数构成的环中，a、b 都是整数。怎样证明 2 无法分解为两个非单位元的乘积？

<details class="rw-path-check" markdown="1">
<summary>乘以共轭数</summary>

范数 a² + 5b² 具有乘法性，因为共轭保持乘法。范数为 1 时共轭数就是逆元。若 2 有两个非单位元因子，它们的范数是大于 1 的整数，乘积为 4，只能都是 2。可是 b ≠ 0 时范数至少为 5，而 a² 不可能等于 2。对范数为 6 的 1 + √(−5) 也试试这个方法。

</details>

### 对称与方程 { #symmetry }

学完[抽象代数](../../../abstract-algebra/index_ZH.html)中的群作用后，用[有限群表示论](../../../group-representations/index_ZH.html)研究对称怎样作用在线性空间上。再学[域扩张与伽罗瓦理论](../../../galois-theory/index_ZH.html)，判断[哪些图形可以用尺规作出](../../../galois-theory/module_08_ZH.html)。

正方形的八个对称变换会置换四个顶点。其中有几个保持某个指定顶点不动？

<details class="rw-path-check" markdown="1">
<summary>按顶点的去向分组</summary>

恒等变换和关于经过该顶点的对角线的反射都保持它不动。把变换再与适当的旋转复合，就在不同去向的变换集合之间建立了双射。因此每个去向有相同多的变换，8 = 4 × 2。这是轨道与稳定子公式的一个几何例子。

</details>

### 代数几何与结构 { #structure }

从[交换代数](../../../commutative-algebra/index_ZH.html)中的理想出发，学[代数几何](../../../algebraic-geometry/index_ZH.html)，再[计算二次曲线上的交点数](../../../algebraic-geometry/module_08_ZH.html)。想换个角度比较数学结构，可以学习[范畴论](../../../category-theory/index_ZH.html)，并[检验一次博物馆目录迁移](../../../category-theory/module_08_ZH.html#comparison)。

方程 y = 0 和 y² = 0 描述相同的实点集。在第二个方程对应的商环中，什么东西在第一个商环里已经消失了？

<details class="rw-path-check" markdown="1">
<summary>考察 y 的剩余类</summary>

在 ℝ[x, y] 模 (y) 的商环中，y 的类为零。模 (y²) 时它非零，因为 y 不可能是 y² 的多项式倍数。可是它的平方为零。只看公共点集，无法发现这个非零幂零元。

</details>

### 弯曲的空间与孔洞 { #space }

先学[几何与拓扑](../../../geometry-topology/index_ZH.html)。若关注距离与曲率，到[微分几何](../../../differential-geometry/index_ZH.html)中比较[球面三角形](../../../differential-geometry/module_08_ZH.html)与平面三角形。若关注空间之间的映射，先学[光滑流形](../../../smooth-manifolds/index_ZH.html)，再学[矩阵李群](../../../lie-groups/index_ZH.html)。若想研究孔洞，就把[代数拓扑](../../../algebraic-topology/index_ZH.html)和[微分形式与积分](../../../differential-forms/index_ZH.html)结合起来学。

沿一条经线从北极走到赤道，沿赤道走四分之一圈，再沿另一条经线回到北极。这个三角形的三个内角各有多大？

<details class="rw-path-check" markdown="1">
<summary>比较各顶点处的切线方向</summary>

两条经线都与赤道垂直。它们的经度相差 90°，所以北极处的切线方向也成直角。内角和为 270°。在球面上，三条边都在大圆上。沿这三个大圆切分球面，就能看出这个三角形占球面面积的八分之一。

</details>

### 极限与积分 { #limits }

在[实分析](../../../real-analysis/index_ZH.html)中学习一致控制误差，在[测度论](../../../measure-theory/index_ZH.html)中研究可积的控制函数，在[泛函分析](../../../functional-analysis/index_ZH.html)中研究范数。然后用[傅里叶分析](../../../fourier-analysis/index_ZH.html)判断哪种收敛方式能描述信号的重建过程。若对沿路径积分感兴趣，可以接着学[复分析](../../../complex-analysis/index_ZH.html)。

在 [0, 1] 上，对每个正整数 n，令 fₙ 在 (0, 1/n) 内取值 n，在其余各点取零。固定一点时 fₙ 如何变化？它的积分又如何变化？

<details class="rw-path-check" markdown="1">
<summary>固定观察点，让尖峰变窄</summary>

在 0 处函数值始终为零。固定 x &gt; 0 后，只要 n &gt; 1/x，函数值就是零。但每个矩形的面积都是 n × (1/n) = 1。逐点极限的积分为零。因此不存在一个同时控制整列函数的可积函数，否则由控制收敛定理可知这两个极限相同。

</details>

### 场、能量与微分方程 { #fields }

以[微分方程](../../../differential-equations/index_ZH.html)与多元微积分为基础学习[偏微分方程](../../../partial-differential-equations/index_ZH.html)。掌握泛函分析后，用[变分法](../../../calculus-of-variations/index_ZH.html)估算弦的振动频率。再学[广义函数与索伯列夫空间](../../../distributions-sobolev/index_ZH.html)，看看[点热源](../../../distributions-sobolev/module_08_ZH.html#exact)如何影响解。

一条金属丝的两端高度分别为 0 和 1，水平距离为 1。以斜率平方的积分作为代价。有没有代价比直线更小的连续可微曲线？

<details class="rw-path-check" markdown="1">
<summary>减去直线的斜率</summary>

由微积分基本定理，斜率 s 的积分是 1。展开 (s − 1)² 后积分，得到的正是代价减 1。平方非负，由连续性可知它的积分仅在 s 处处等于 1 时为零。因此只有直线达到最小代价 1。

</details>

### 随机性与等待时间 { #randomness }

先学[概率论与数理统计](../../../probability-statistics/index_ZH.html)。在[随机过程](../../../stochastic-processes/index_ZH.html)中[选择排队系统的容量](../../../stochastic-processes/module_08_ZH.html)。学过测度论后，通过[测度概率论](../../../measure-probability/index_ZH.html)理解极限定理与条件期望的依据。

独立抛掷一枚均匀硬币，直到连续两次出现正面。平均要抛多少次？

<details class="rw-path-check" markdown="1">
<summary>记住上一次是否为正面</summary>

用 A 表示从头开始还需抛掷的期望次数，B 表示刚出现一次正面后还需抛掷的期望次数。两者都有限。即使只检查互不重叠的两次一组，每组成功概率也是 1/4，平均只需四组。按下一次的结果分类，得到 A = 1 + (A + B)/2 和 B = 1 + A/2。因此 A = 2 + B，解得 A = 6。只检查互不重叠的组平均需要抛八次，而逐次检查平均只需六次，因为连续两次正面也可能分属相邻的两组。

</details>

### 推断与预测 { #inference }

在[统计推断](../../../statistical-inference/index_ZH.html)中，先还原观测规则，再分析失效时间。在[线性模型与试验设计](../../../linear-models/index_ZH.html)中，在同一卷材料上比较[不同压制条件](../../../linear-models/module_08_ZH.html#brief)的效果，区分处理差异与不同卷之间的波动。用[贝叶斯统计](../../../bayesian-statistics/index_ZH.html)[预测新批次的缺陷](../../../bayesian-statistics/module_08_ZH.html)。面对按时间排列的数据，到[时间序列](../../../time-series/index_ZH.html)中学习如何在不使用未来观测值的前提下[比较预测效果](../../../time-series/module_08_ZH.html)。

两台机器的观测结果分别是 10 件中有 1 件次品，30 件中有 9 件次品。合并后次品占多少？两个比例的算术平均值又对应什么问题？

<details class="rw-path-check" markdown="1">
<summary>说明先抽什么</summary>

从 40 件中等概率抽一件，抽到次品的概率为 10/40 = 25%。若先等概率选一台机器，再从它的产品中等概率抽一件，概率则为 (10% + 30%)/2 = 20%。按第二种规则，小批次中每件产品的权重都是大批次中每件产品的三倍。先弄清要预测的问题对应哪种抽样方式。

</details>

### 运动与反馈 { #motion }

学过微分方程后，在[经典力学](../../../classical-mechanics/index_ZH.html)中追踪一条轨道，比较[守恒量误差与时间误差](../../../classical-mechanics/module_08_ZH.html)。用[动力系统](../../../dynamical-systems/index_ZH.html)研究稳定性，再学[控制理论](../../../control/index_ZH.html)，用反馈改变稳定性。

一台机器每一步都把当前误差 x 放大一倍。你可以从新值中减去 kx。哪些增益 k 能让任意初始误差趋于零？

<details class="rw-path-check" markdown="1">
<summary>检查区间的两个端点</summary>

每次更新都把旧误差乘以 2 − k。其幂趋于零的充要条件是 −1 &lt; 2 − k &lt; 1，即 1 &lt; k &lt; 3。k = 1 时误差保持不变，k = 3 时非零误差的符号永远交替。在这个精确模型中，k = 2 时一步就能消除误差。

</details>

### 模型与数值误差 { #computation }

在[数学建模](../../../mathematical-modelling/index_ZH.html)中确定该测量什么。在[数值分析](../../../numerical-analysis/index_ZH.html)中区分算法不稳定与问题本身对扰动敏感。最后在[科学计算](../../../scientific-computing/index_ZH.html)中，根据有噪声的温度读数[反推热源](../../../scientific-computing/module_08_ZH.html)。

两个未知数满足 x + y = 2 和 x + 1.01y = 2.01。保持第一个读数不变，第二个读数增加 0.01，解会移动多远？

<details class="rw-path-check" markdown="1">
<summary>先把两个方程相减，再考虑舍入</summary>

两式相减，起初有 0.01y = 0.01，后来变成 0.01y = 0.02。解从 (1, 1) 移到 (0, 2)，欧氏距离为 √2。两组解都完全符合各自的读数。这里仅凭残差小，很难判断反推出的变量有多准确。

</details>

### 最优化与机器学习 { #learning }

把[计算机科学与人工智能的数学基础](../../../math/index_ZH.html)和[最优化](../../../optimisation/index_ZH.html)结合起来学。先[证明运输方案最优](../../../optimisation/module_08_ZH.html)，再到 [AI 与大语言模型的数学基础](../../../ai-maths/index_ZH.html)中研究[学习率](../../../ai-maths/module_05_ZH.html)，并用[配对测试数据比较两个模型](../../../ai-maths/module_18_ZH.html)。

模型必须用同一个数预测三个观测值 0、0、9。使用平方误差和绝对误差时，你会选同一个数吗？

<details class="rw-path-check" markdown="1">
<summary>分别求两种损失下的最优常数</summary>

平方误差之和为 2x² + (x − 9)² = 3(x − 3)² + 54，在 3 处最小。对于绝对误差，由三角不等式有 |x| + |x − 9| ≥ 9。再加一项 |x|，总和至少为 9，且只有在 0 处取到 9。训练目标改变了预测值的含义。

</details>

## 5. 练习做研究

读懂一个证明后，试着用自己的话重写一遍，再去掉一个假设，看看结论是否仍然成立。例如，一棵有 *n* 个顶点的有限树有 *n* − 1 条边。反过来，一个有 *n* 个顶点和 *n* − 1 条边的简单无向图一定是树吗？试着画一个三角形，再加一个孤立的顶点。如果要求图是连通的，答案会怎样变化？

先把你的证明与[网络项目](../../../mathematical-proof/module_08_ZH.html)中的论证作比较。然后在[数学研究与写作](../../../mathematical-research/index_ZH.html)中研究叶子数怎样限制树的直径。检验小规模情形，读一篇已发表的论文，再构造证明。完成[短论文与研讨班报告](../../../mathematical-research/module_08_ZH.html#project)后，根据读者的问题修改论证。

想了解大学如何安排这些课程，可以对照[剑桥大学本科数学课程](https://www.maths.cam.ac.uk/undergrad/full-list-undergraduate-courses)和[麻省理工学院数学学习路线](https://math.mit.edu/academics/undergrad/roadmaps.html)。
