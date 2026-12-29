---
title: 数值分析
lead: 从一次算术运算到整张温度网格，学习近似、舍入与模型敏感性怎样影响计算结果。
---

## 运行程序前先预测误差 {#start}

显示十位小数的结果究竟有多准确？从计算所用的量出发，找出误差在哪些步骤进入，再研究这些误差可能放大多少。每课都有可以用[示例脚本](numerical-analysis-code.zip)复现的 Python 实验。使用 Python 3.8 或更新版本及其标准库。示例假设采用通常的 binary64 浮点运算。

建议先复习[求导](../calculus/module_04_ZH.html)、[泰勒展开](../calculus/module_15_ZH.html)和[线性方程组](../linear-algebra/module_02_ZH.html)。最后两课会用到[微分方程](../differential-equations/index_ZH.html)。已经使用过矩阵求解器的读者，也可以从[选主元实验](module_04_ZH.html#pivoting)开始。

每组有三道练习，请先独立尝试再打开解答。每课都含自测和交互实验。试着[改变舍入精度](module_01_ZH.html#grid)、[移动插值节点](module_05_ZH.html#noise)或[放大网格微扰](module_08_ZH.html#modes)。

<!-- modules -->

## 使用参考页 {#resources}

在[公式表](formulas_ZH.html)中查找误差界，在[术语表](glossary_ZH.html)中查阅概念，用[常见错误](mistakes_ZH.html)中的例子排查问题。最后完成[热方程求解器课题](module_08_ZH.html#project)，对比模态放大倍数的理论值和实测值，并解释差异。
