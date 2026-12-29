---
title: 强化学习
lead: 如果下一步有可能走错，你还会选紧贴悬崖的最短路线吗？通过十二个 Python 实验，学习智能体如何选择动作、从经验中学习并进行规划。
---

## 从这里开始 {#start}

拉动三根拉杆中的一根，你就能看到它给出的奖励。另外两根这次能给多少？这一轮你无从得知。第一次实验会比较几种分配有限尝试次数的方法，让你一边获取奖励，一边判断哪根拉杆的平均回报最高。

在悬崖漫步中，动作还会改变你的位置。一个严格执行时表现很好的策略，在探索过程中可能代价高昂。接下来的实验会逐步揭示这种差异。先根据已知模型计算价值，再从经验中学习价值，最后训练神经网络、直接调整策略，并研究如何从示范中学习。

可以先复习[条件概率](../math/module_21_ZH.html)、[概率分布](../math/module_22_ZH.html)和[期望](../math/module_23_ZH.html)，也可以阅读[概率基础回顾](../ai-maths/module_01_ZH.html)。从模块 7 起还需要了解梯度和[小型神经网络](../ai/module_02_ZH.html)。每个模块都包含例题、三道附解答的练习和一组自测题。

下载[十二个 NumPy 实验](rl-code.zip)，解压后在 `rl-code` 目录中打开终端。激活 Python 3 虚拟环境，执行 `python -m pip install numpy`，然后执行 `python module_01.py`。先把输出与课文对照，再改变随机种子。

| 试做实验 | 先预测结果 |
|---|---|
| [三臂老虎机](module_01_ZH.html#thompson) | 哪种规则会在较差的臂上花费最多的尝试次数？ |
| [湿滑的网格](module_03_ZH.html#contraction) | 打滑概率增大后，坑边的最优动作会怎么变？ |
| [悬崖漫步](module_06_ZH.html#cliff) | 如果动作有时会被替换，哪条路线表现更好？[评估训练好的固定策略](module_06_ZH.html#frozen)。 |
| [PPO 裁剪](module_10_ZH.html#trust) | 优势变号后，曲线的哪一侧会变平？ |

<!-- modules -->

## 参考资料 {#reference}

做题时可以查阅[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误指南](mistakes_ZH.html)。想系统学习基础理论，可参阅 Sutton 和 Barto 的 [Reinforcement Learning 第二版](https://mitpress.mit.edu/9780262039246/reinforcement-learning/)。

接下来可以学习[搜索与规划](../ai-search/index_ZH.html)、[推荐系统中的策略评估](../recommender-systems/module_06_ZH.html#decision)或[语言模型后训练](../ai/module_09_ZH.html)。如需查看推导，请依次阅读[策略梯度](../ai-maths/module_12_ZH.html)、[似然比与 KL 散度](../ai-maths/module_13_ZH.html#kl)和[从偏好中学习](../ai-maths/module_14_ZH.html)。也可以返回 [AI 学习路线](../artificial-intelligence/study-path/zh/#act)。
