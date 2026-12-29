---
title: 微分形式与积分
lead: 一组线积分能告诉我们场的哪些性质？从功和通量出发，沿斯托克斯公式追踪边界符号，最后恢复网格孔洞所隐藏的环流。
---

## 从这里开始 {#start}

绕网格中的每个三角形走一圈，累加测得的边积分。即使每个和都是零，一条较长的闭路仍可能测到环流。本课从光滑微分形式到离散测量，一路研究这个问题。最后的项目将场分解为均匀旋转项、涡旋项和势函数的微分，并检验一个仪器读数出错会产生什么后果。

请先复习[行列式](../linear-algebra/module_06_ZH.html#determinant)、[余切向量与对偶基](../smooth-manifolds/module_05_ZH.html#covector)，再到[向量微积分](../calculus/module_20_ZH.html)复习线积分与通量。这里使用欧氏坐标并在参数化单元上积分。[光滑流形](../smooth-manifolds/index_ZH.html)说明怎样组合一般坐标图，[代数拓扑](../algebraic-topology/index_ZH.html)则从另一个角度讨论闭路、链与同调。本课使用实系数，全程跟踪定向。

模块 1–3 建立积分规则与边界公式。模块 4–5 说明势函数或原形式何时存在。模块 6–8 通过带符号的关联矩阵与惠特尼形式，从网格数据重建场。每课都有带解答的练习与自测。八个 [Python 实验](differential-forms-code.zip)仅使用标准库。

<!-- modules -->

## 参考资料 {#reference}

用[公式表](formulas_ZH.html)核对符号与归一化，用[术语表](glossary_ZH.html)查找定义，用[常见错误](mistakes_ZH.html)检查重建结果。
