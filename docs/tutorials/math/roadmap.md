# Mathematical Foundations Curriculum Roadmap

This series connects mathematical reasoning to programs, algorithms, data and learning systems. Start with notation and proofs, then follow the computer science (CS) or artificial intelligence (AI) route.

All 32 modules, the optional algebra refresher, the entry diagnostic, the Python and NumPy primers and the optional sequence lab are available in [English](index.html) and [Simplified Chinese](index_ZH.html).

[Read the detailed series plan](PLAN.md) · [View the roadmap metadata](plan.json)

## Scope and study routes

Allow **328 hours** for the full route, including required practice, assessment and both capstones. The optional six-hour algebra refresher brings the total to **334 hours**. Allow extra time for setup and optional extensions. The other routes focus on particular goals.

| Route | Modules | Estimated hours |
|---|---|---|
| Full foundation | 01–32 | 328 |
| CS core | 01–08, 21–24, 31 | 120 |
| AI foundation | 01–06, 09–19, 21–30, 32 | 286 |
| Preparation for the existing AI series | 01–05, 09–13, 15–19, 21–25 | 192 |

The CS route uses discrete probability in Modules 22–24. Both AI routes cover integration before continuous probability. In Module 30, the optional dual derivation for support vector machines requires Module 20. The detailed plan lists all prerequisites and branches.

## Before starting

Try the [entry diagnostic](diagnostic_EN.html) first. Use [Module 00](module_00_EN.html) to review fractions, equations, exponents, logarithms and graphs. You can study the theory with pencil and paper. The [Python primer](python_primer_EN.html) introduces loops and functions for the labs. Follow the [NumPy primer](numpy_primer_EN.html) before Module 09. After Module 10, allow an extra hour for the optional [sequence lab](numpy_batches_EN.html) ([中文](numpy_batches_ZH.html)). All labs run on a CPU without paid services.

## Module roadmap

The links below open the English lessons. Use the language switch in a lesson to change editions.

| Module | Topic | 中文标题 | Hours |
|---|---|---|---|
| 00 optional | [Optional algebra refresher](module_00_EN.html) | 可选代数复习 | 6 plus optional setup |
| 01 | [Mathematical language, numbers, and functions](module_01_EN.html) | 数学语言、数与函数 | 6 |
| 02 | [Logic, quantifiers, and specifications](module_02_EN.html) | 逻辑、量词与规格说明 | 8 |
| 03 | [Sets, relations, and discrete structures](module_03_EN.html) | 集合、关系与离散结构 | 8 |
| 04 | [Proof methods, induction, and invariants](module_04_EN.html) | 证明方法、归纳法与不变式 | 10 |
| 05 | [Counting, combinatorics, and finite probability](module_05_EN.html) | 计数、组合数学与有限概率 | 8 |
| 06 | [Sequences, sums, asymptotics, and recurrences](module_06_EN.html) | 数列、求和、渐近分析与递推关系 | 10 |
| 07 | [Graphs, trees, and state transitions](module_07_EN.html) | 图、树与状态转移 | 8 |
| 08 | [Modular arithmetic and algebra for computing](module_08_EN.html) | 模运算与计算中的代数 | 8 |
| 09 | [Vectors, geometry, and array notation](module_09_EN.html) | 向量、几何与数组记法 | 8 |
| 10 | [Matrices, linear maps, and linear systems](module_10_EN.html) | 矩阵、线性映射与线性方程组 | 10 |
| 11 | [Vector spaces, bases, rank, and identifiability](module_11_EN.html) | 向量空间、基、秩与可辨识性 | 10 |
| 12 | [Orthogonality, projections, and least squares](module_12_EN.html) | 正交性、投影与最小二乘 | 10 |
| 13 | [Eigenvalues, spectral geometry, and quadratic forms](module_13_EN.html) | 特征值、谱几何与二次型 | 10 |
| 14 | [SVD, low-rank approximation, and PCA](module_14_EN.html) | 奇异值分解、低秩近似与主成分分析 | 10 |
| 15 | [Limits, continuity, and convergence](module_15_EN.html) | 极限、连续性与收敛 | 8 |
| 16 | [Derivatives, Taylor approximation, and sensitivity](module_16_EN.html) | 导数、泰勒近似与敏感性 | 10 |
| 17 | [Integration, accumulation, and simple differential equations](module_17_EN.html) | 积分、累积与简单微分方程 | 10 |
| 18 | [Multivariable derivatives, matrix calculus, and automatic differentiation](module_18_EN.html) | 多元微分、矩阵微积分与自动微分 | 12 |
| 19 | [Convexity, gradient methods, and unconstrained optimisation](module_19_EN.html) | 凸性、梯度方法与无约束优化 | 12 |
| 20 | [Constrained optimisation, Lagrange multipliers, and duality](module_20_EN.html) | 约束优化、拉格朗日乘子与对偶性 | 12 |
| 21 | [Probability models, conditioning, and Bayes' rule](module_21_EN.html) | 概率模型、条件概率与贝叶斯法则 | 10 |
| 22 | [Random variables, distributions, and transformations](module_22_EN.html) | 随机变量、分布与变换 | 10 |
| 23 | [Expectation, joint distributions, covariance, and dependence](module_23_EN.html) | 期望、联合分布、协方差与依赖关系 | 10 |
| 24 | [Limit theorems, concentration, and Monte Carlo](module_24_EN.html) | 极限定理、集中不等式与蒙特卡洛方法 | 10 |
| 25 | [Estimation, likelihood, and Bayesian updating](module_25_EN.html) | 参数估计、似然与贝叶斯更新 | 12 |
| 26 | [Statistical inference, experiments, and regression](module_26_EN.html) | 统计推断、实验设计与回归 | 12 |
| 27 | [Information theory, entropy, and probabilistic objectives](module_27_EN.html) | 信息论、熵与概率目标函数 | 10 |
| 28 | [Stochastic optimisation and regularisation](module_28_EN.html) | 随机优化、正则化与训练动态 | 12 |
| 29 | [Numerical computation, conditioning, and reliable experiments](module_29_EN.html) | 数值计算、条件数与可靠实验 | 12 |
| 30 | [Generalisation, kernels, and mathematical learning theory](module_30_EN.html) | 泛化、核方法与数学学习理论 | 12 |
| 31 | [CS capstone: a verified dependency planner](module_31_EN.html) | 计算机科学综合项目：可验证的依赖规划器 | 14 |
| 32 | [AI capstone: a learning pipeline with mathematical checks](module_32_EN.html) | 人工智能综合项目：用数学方法检验机器学习流程 | 16 |

## What the modules contain

Each of Modules 01–30 includes six main sections, at least six worked examples, three CPU labs, twelve required exercises, two optional extensions, four original figures and an interactive demonstration. Each quiz has nine multiple-choice questions and one written response. The study plans divide the work into four sessions. Written answers and project defences are saved in the same browser across language editions.

In the CS capstone, build a dependency planner, prove its correctness, detect cycles and compare exact and simulated completion times. In the AI capstone, derive and test a classifier on synthetic data, fit transformations on training data, select a model on validation data and evaluate it on a separate test set. Each project includes three reference scripts with results, four figures and a weighted assessment rubric.

The [detailed plan](PLAN.md) gives the lesson sequence, worked examples, lab tasks, assessment guidance, dependency map, reading catalogue, bilingual terminology and production checklist.

## Related tutorials

[Computer Science Fundamentals](../cs/index.html) introduces computation and the systems around it. [AI from Machine Learning to Large Language Models](../ai/index.html) applies the continuous mathematics this series develops.
