---
title: 图论
lead: 两条路线能否彼此独立？保持网络连通有多少种办法？在可以自己画出的地图上寻找证明、算法与反例。
---

## 什么证据能让你信服？ {#start}

要证明一个图是二分图，可以给顶点用两种颜色着色并检查每条边。要证明它不是二分图，可以画出一个奇圈。第一课将证明这两种证据必有一种存在。同样的思路贯穿全课，从限制交通的瓶颈一直到[最省路程的巡检路线](module_08_ZH.html#project)。

先复习[图的遍历](../math/module_07_ZH.html#s4)、[树的刻画](../mathematical-proof/module_08_ZH.html)、[欧拉回路](../discrete-mathematics/module_06_ZH.html#euler)与[最大流最小割定理](../discrete-mathematics/module_08_ZH.html#cut)。第 3、7 课也用到[线性代数](../linear-algebra/index_ZH.html)中的基与行列式。第 5 课列出了所引用而未证明的平面分离定理。

<!-- modules -->

## 两条学习路线 {#resources}

若关注路线与可靠性，可按第 1、2、4、8 课的顺序学习。若关注结构与计数，可学习第 1 至 3 课和第 5 至 7 课。无论选择哪条路线，试着修改每个例子中的一条边，判断证明中哪一步会受影响。

每课包括三道附解答的练习、一次自测与一个 Python 示例。[下载的脚本](graph-theory-code.zip)只使用 Python 3.11 或以上版本的标准库。可以查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。
