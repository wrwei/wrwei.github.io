---
title: 搜索与规划
lead: 巡演皮影戏要让放映机在舞台上准时运转。为小车选路线，安排准备步骤，并判断是否值得先扫描再选择抽屉。
---

## 从彩排开始 {#start}

需要[集合](../math/module_03_ZH.html#s1)、[简单不等式](../precalculus/module_01_ZH.html#sign)以及 Python [循环](../cs/module_03_ZH.html#s2)、[元组和字典](../cs/module_03_ZH.html#s3)基础。[图论](../graph-theory/module_01_ZH.html)介绍路径和边的概念。每个房间可写在一张卡片上。若两次来到同一房间的经历会改变小车接下来能做的事，就把两次到访分开记录。

彩排按动作次数计，正式场地按分钟计。先在固定地图上追踪搜索过程，再推导下界、根据动作规则生成新状态，最后围绕一张位置未知的幻灯片规划。演出规则和时长均为教学设定。

<!-- modules -->

## 动手推演 {#workshop}

解压[七个脚本](ai-search-code.zip)，用开启断言的 Python 3.10 或更高版本运行 `python module_01.py`，仅需标准库。每次修改规则前，先预测运行记录从哪一项开始变化。用 [A* 实验](module_03_ZH.html#reopen)单独考察一处变化。

用[速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)审查[最终计划](module_07_ZH.html#project)。若要比较给出结果概率时的另一种情形，可参阅[强化学习](../rl/index_ZH.html)。要为一个占据空间的物体规划路线，可以继续学习[机器人学模块 6](../robotics/module_06_ZH.html#grow)。
