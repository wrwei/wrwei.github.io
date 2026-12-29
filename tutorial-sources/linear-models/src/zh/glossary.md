---
title: 术语表
lead: 点击术语查看应用实例。
---

## 拟合与精度 {#fit}

- **[设计矩阵](module_01_ZH.html#coding) · Design matrix**　每行指定一个响应所用的预测变量。
- **[可估目标](module_01_ZH.html#estimable) · Estimable target**　存在无偏线性估计量的系数线性函数。
- **[混杂](module_01_ZH.html#confounding) · Confounding**　设计使多个因素的贡献在拟合模型中无法分开。
- **[帽子矩阵](module_01_ZH.html#projection) · Hat matrix**　将响应映为最小二乘拟合值的正交投影。
- **[偏回归系数](module_02_ZH.html#partial) · Partial slope**　从响应和预测变量中分别减去它们在其余设计列所张成空间上的投影，再用所得残差计算的斜率。
- **[残差自由度](module_03_ZH.html#noise) · Residual degrees of freedom**　设计矩阵列空间的正交补的维数。
- **[预测区间](module_03_ZH.html#prediction) · Prediction interval**　在重复抽样中按给定概率覆盖新响应的区间。
- **[方差分析](module_04_ZH.html#anova) · Analysis of variance**　比较不同拟合方向解释的变异与残差变异。
- **[对比](module_04_ZH.html#contrasts) · Contrast**　系数和为零的组均值线性组合。
- **[杠杆值](module_05_ZH.html#leverage) · Leverage**　某个响应增加一个单位对自身拟合值的影响。
- **[库克距离](module_05_ZH.html#influence) · Cook's distance**　删去一个观测后全部拟合值变化的标准化度量。
- **[纯误差](module_05_ZH.html#replication) · Pure error**　相同预测变量设置下独立重复之间的变异。

## 试验设计 {#plan}

- **[试验单位](module_06_ZH.html#units) · Experimental unit**　可以单独分配处理的最小单位。
- **[潜在结果](module_06_ZH.html#potential) · Potential outcome**　一个单位在指定分配下会给出的响应。
- **[区组](module_06_ZH.html#blocks) · Block**　在内部进行随机分配的一组相似单位。
- **[尖锐零假设](module_06_ZH.html#blocks) · Sharp null**　足以还原相关缺失潜在结果的具体假设。
- **[主效应](module_07_ZH.html#four) · Main effect**　在另一因素各水平上取平均的比较。
- **[交互作用](module_07_ZH.html#coding) · Interaction**　一个因素的效应随另一因素水平而变化。
- **[效应混杂](module_07_ZH.html#fraction) · Aliasing**　在选定设计行上多个效应的列相同或仅差一个符号。
- **[实际意义门槛](module_08_ZH.html#brief) · Practical margin**　查看结果前选定的有实际价值的最小增益。
