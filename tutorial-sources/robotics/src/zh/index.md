---
title: 机器人学
lead: 一辆小车夜里在温室中给花盆浇水。算出它在哪里，控制它的方向，为它规划路线，并学会判断什么时候不该相信它的话。
---

## 小车到底在哪里？ {#start}

温室社团造了一辆小车，夜里给花盆浇水。花盆放在台子上，也就是摆放植物的长桌。小车数着车轮转过的圈数，以为自己笔直行驶了 20 米，实际上却偏到一侧将近五米。它的手臂有两种姿势能够到同一盆花，其中一种会穿过台面。第一个测试之夜，它给三盆花都浇得分毫不差。如果这样的夜晚有一千个，它会搞砸 23 个。

在七节课中，你将弄清其中的原因，并造出一个更值得信任的版本。一切都用普通的 Python 模拟，不需要机器人。距离以米为单位，示意图都是从上方看到的地面。每次运行，在任何计算机上都得到同样的结果。最后一课要问：这样的模拟究竟能证明多少？

你需要会用[坐标与距离](../precalculus/module_04_ZH.html#distance)和[正弦与余弦](../precalculus/module_05_ZH.html#unit)，并掌握[计算机科学基础模块 3](../cs/module_03_ZH.html) 中的 Python 函数、列表和元组。后面的脚本还用到字典、集合和 Python 的几种简便写法，注释会说明它们各自的作用。模块 5 用到[贝叶斯公式](../probabilistic-reasoning/module_01_ZH.html#update)，模块 6 用到 [A* 搜索](../ai-search/module_03_ZH.html#estimate)。模块 4 有两段用到[控制理论](../control/module_06_ZH.html#delay)，文中都有标明，可以跳过。

<!-- modules -->

## 运行实验 {#resources}

下载[七份 Python 脚本](robotics-code.zip)并解压，用 Python 3.10 或更高版本运行 `python module_01.py`。所有示例只用标准库。每次运行前，先写下你的预测。如果预测不对，就画一张地面草图，找出你和程序从哪一步开始不一致。

学习时可以随时查阅[小车参数与公式](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。

## 接下来学什么 {#next}

- 谁来保证小车及时刹车？[嵌入式与实时系统](../embedded-systems/index_ZH.html)为同一座温室造出了这样的控制器。
- 怎样有依据地选择控制器，而不是一个个去试？[控制理论](../control/index_ZH.html)从反馈讲起，一直讲到每一步都重新规划的方法。
- 如果机器人得自己学会该做什么呢？继续学习[强化学习](../rl/index_ZH.html)。
- 位姿在三维空间中怎样运算？[矩阵李群模块 8](../lie-groups/module_08_ZH.html#group) 给出了一般规则。
- 什么情况可能伤到人？让机器与人共用一块地面之前，请先读[系统安全与安全保障](../system-safety/index_ZH.html)。
