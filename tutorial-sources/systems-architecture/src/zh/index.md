---
title: 系统架构与接口
lead: 六台终端共用预约服务。判断放行决定应由谁作出、设备之间必须传递什么信息，以及共享链路可以占用多少时间。
---

## 从一次刷卡开始 {#start}

需要[集合](../math/module_03_ZH.html#s1)、分数和 [Python 字典](../cs/module_03_ZH.html#s3)基础。[需求工程](../requirements-engineering/index_ZH.html)介绍了录音套件服务与验收目标。这里研究的系统范围从读卡器登记到屏幕显示完整指引。我们考察一种内部截止时刻为 1,600 毫秒的候选设计。时间、载荷与负载均为教学假设。

<!-- modules -->

## 保持视图一致 {#workshop}

下载[七个实验](systems-architecture-code.zip)，解压后用 Python 3.10 或更高版本运行 `python module_01.py`，保留断言。仅需标准库。分别记录逻辑依赖、设备分配与时序估算。移动一项功能时，标出所有受影响的消息与预算。

设计评审时可使用[速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。接着学习[系统集成](../systems-integration/index_ZH.html)，为实际接口安排测试，或学习[模型驱动工程](../mde/index_ZH.html)，探索模型表示的转换方式。
