---
title: 无监督学习
lead: 货运自行车维修间该复现哪些行程？使用虚构单车站的借车记录，发现数据结构，检验稳定性，选出两条真实行程。
---

## 在没有目标标签时作选择 {#start}

需要具备基础 [Python](../cs/module_03_ZH.html#s2) 知识，熟悉[坐标](../precalculus/module_04_ZH.html#distance)、均值和平方根。投影一课还会用到[点积](../linear-algebra/module_01_ZH.html#dot)。每课提供一份来自码头单车站的独立小样本。先定义有用的距离，再把基于中心的分组与层次聚类、密度聚类相比较。检验投影掩盖了哪些信息，核查划分，最后用后续行程独立测试，写出建议。

<!-- modules -->

## 动手实验 {#run}

下载[七个脚本](unsupervised-learning-code.zip)，解压后用 Python 3.10 或以上版本运行 `python module_01.py`，保留断言检查。只需标准库。运行前先预测输出，记录单位、哪些记录影响了选择、哪些留作评价，以及什么证据会改变建议。

可随时查阅[公式速查](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见误区](mistakes_ZH.html)。投影的几何原理详见[线性代数](../linear-algebra/module_12_ZH.html#pca)。
