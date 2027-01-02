---
title: 系统安全与安全保障
lead: 拼图社团既要给每位玩家空棋盘，又要保住上一幅图案。研究两项看似合理的检查为何仍可能放行错误动作。
---

## 保护虚拟拼图 {#start}

虚构练习只涉及图案丢失和错过回合。学习从损失逆推危险状态，顺着系统追踪失效的影响，并在各部件都按预期工作时寻找有害交互。建立简短的保障论证，用可执行轨迹提出质疑。

需要[集合](../math/module_03_ZH.html#s1)、[布尔逻辑](../math/module_02_ZH.html#s1)、[条件概率](../math/module_21_ZH.html#s3)与 [Python 循环](../cs/module_03_ZH.html#s2)基础。示例仅涉及桌面模型，不能用于评估实际设备或判定合规性。

<!-- modules -->

## 尝试反驳论证 {#lab}

解压[七个程序](system-safety-code.zip)，用开启断言的 Python 3.10 或更高版本运行 `python module_01.py`。只需标准库。一次改变一个假设，保留能找到的最短反例。

评审控制措施时可查阅[分析速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)与[常见错误](mistakes_ZH.html)。
