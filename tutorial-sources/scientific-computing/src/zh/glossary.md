---
title: 术语表
lead: 借助链接中的实验，区分计算不同阶段所用的术语。
---

## 实验与存储 {#experiments}

**[制造解](module_01_ZH.html#manufactured)**。事先选择一个精确场，用它推导检验实现所需的源项和边界数据。

**[残差](module_01_ZH.html#bound)**。对方程 $Ax=b$ 与计算向量 $\widehat x$，按方程单位表示的差值 $b-A\widehat x$。

**[步幅](module_02_ZH.html#array-layout)**。其他下标固定时，某一下标增加一导致的存储偏移变化。需说明按字节还是按元素计量。

**[算术强度](module_02_ZH.html#stencil)**。跨指定存储层次边界每传输一个字节所执行的运算次数。

**[CSR](module_03_ZH.html#csr)**。压缩稀疏行存储用紧密排列的数值、对应的列下标和划分各行的偏移量表示矩阵。

## 求解器与并行 {#solvers}

**[无矩阵运算](module_03_ZH.html#energy)**。通过局部差分等规则计算矩阵乘积，无需预先组装矩阵元素。

**[共轭方向](module_04_ZH.html#quadratic)**。对给定的对称正定矩阵 $A$，满足 $p^\mathsf T Aq=0$ 的非零方向。

**[预条件子](module_04_ZH.html#pcg)**。用于改善变换后系统收敛性质、应用成本可接受的辅助算子。

**[归约](module_05_ZH.html#reduction)**。把一组贡献合并为一个结果。分布式内积就包含对各部分内积的求和。

**[依赖深度](module_05_ZH.html#reduction)**。相互依赖的运算构成的最长链长度，这里按加法次数计算。

## 估计与灵敏度 {#estimates}

**[标准误](module_06_ZH.html#uncertainty)**。估计量在重复采样中的标准差。标准误的估计依赖采样设计。

**[控制变量](module_06_ZH.html#control)**。已知期望的随机量，中心化后可抵消部分目标观测的波动。

**[伴随](module_07_ZH.html#implicit)**。在欧氏内积下，线性映射的伴随就是其转置。伴随状态是相应转置灵敏度方程的解。

**[正则化](module_08_ZH.html#modes)**。通过添加信息或惩罚来稳定估计问题。平方范数正则化会抑制过大的系数。
