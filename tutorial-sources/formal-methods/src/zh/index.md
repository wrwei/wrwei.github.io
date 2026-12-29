---
title: 用 Isabelle 学形式化方法
lead: 排序程序把分数排对了，却漏掉了一名学生的成绩。如何保证任何输入都不会出现这种情况？先精确写出程序应满足的要求，再用 Isabelle/HOL 加以证明。
---

## 本系列适合谁 {#who}

只需会用任意一种语言写一点程序，记得中学代数。逻辑、证明和证明助手都会从头讲起。从[模块 1](module_01_ZH.html)开始，看看给 `[80, 55, 80]` 排序时，为什么只检查顺序还不够。后面你将[证明插入排序的正确性](module_12_ZH.html#isort-theorem)，结论适用于任意长度的列表。

## 你将能够做什么 {#outcomes}

- 用命题逻辑和谓词逻辑写出精确的规约，并运用集合、关系、函数和归纳进行推理。
- 手工构造自然演绎证明，并在 Isabelle 中重现它们。
- 在 Isabelle/HOL 中定义函数和数据类型，借助自动化工具、Isar 结构化证明和归纳法证明它们的性质。
- 验证函数式程序，[证明状态不变式](module_13_ZH.html#invariants)，并[证明一个小型编译器的正确性](module_14_ZH.html#proof)。

## 学习方式 {#how}

全系列共 14 个模块，约需 51 小时。每个模块开头列出预备知识，结尾有三个难度等级的练习、完整解答和自测题。将学完的模块标记为已完成，回到本页就可以用任一语言继续学习。浏览器允许本地存储时，进度会保存在当前浏览器中。

1. **准备。** [安装 Isabelle2026](module_01_ZH.html#install)，[创建第一个理论文件](module_01_ZH.html#first-file)。
2. **预测。** 运行命令前，写下你预计会看到的结果或证明目标。有些例子故意写错了。请将第一条错误消息与下方的讲解对照。
3. **核对。** 先自己动手，再打开解答。遇到困难时，可以[查阅证明方法](cheatsheet_ZH.html)或[搜索错误消息](troubleshooting_ZH.html)。

<!-- modules -->

## 应用项目 {#model-verification}

[Isabelle 模型验证](model-verification/zh/)可以直接使用本系列安装的 Isabelle2026。你将判断是否允许改变盖子角度，证明守卫条件能保证更新保持角度不变式，并检查两种表示之间的转换。[八道练习](model-verification/zh/exercises/)之后还有一个选做的[轨迹实验](model-verification/zh/exercises/#trace-lab)。看看为什么相同的角度读数可能对应不同的判定结果，再证明有限次运行中每个状态都满足的性质。

## 参考资料与下载 {#reference}

- [速查表](cheatsheet_ZH.html)汇集了符号、命令和证明规则。
- [问题排查](troubleshooting_ZH.html)收录了 62 种诊断消息和常见现象。可以用 Output 面板中的关键词搜索。
- [双语术语表](glossary_ZH.html)收录了 368 个术语。可用中文或英文搜索，再按链接查看相关讲解。
- [模块 1 至 14 的理论文件与练习解答](formal-methods-theories.zip)。每个模块都有一个理论文件和一个导入该理论的解答文件。故意出错的例子和未检查的模板只在网页中展示。
- [应用项目与解答](../isabelle/examples/isabelle-tutorial.zip)和[轨迹实验](../isabelle/lid-traces.zip)各自包含一份相同的基础理论，请分别解压到不同目录。

本系列的证明和练习解答均经 Isabelle2026 检查。标为“故意出错的例子”的命令单独运行，以核对预期的错误。标明只展示某一次运行结果的示例，每次运行的输出可能有所不同，尤其是在 Isabelle 搜索证明时。

## 继续深入 {#further}

想多练习第一部分的数学知识，可以学习[数学基础](../math/index_ZH.html)。要比较形式化证明与实际运行记录所提供的证据，可以试试[储物柜计时实验](../mde/locker_ZH.html#experiment)。要从日志推断系统的性质，需要对日志作哪些假设？

Isabelle/jEdit 的 Documentation 面板收录了 Tobias Nipkow 编写的 *Programming and Proving in Isabelle/HOL*。他与 Gerwin Klein 合著的 *Concrete Semantics* 用 Isabelle 讲解程序设计语言的语义。[Archive of Formal Proofs](https://www.isa-afp.org) 汇集了经过机器检查的形式化成果。
