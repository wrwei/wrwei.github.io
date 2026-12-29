---
title: 形式语言与自动机
lead: 把模式变成机器，把文法变成分析器。证明构造能接受哪些输入，以及何时必须增加记忆能力。
---

## 计算理论学习路线 {#start}

先学习[计算机科学基础第 13 模块](../cs/module_13_ZH.html)，再复习可计算性理论中的[有限自动机](../computability/module_01_ZH.html)和[区分后缀](../computability/module_02_ZH.html)。你应能跟踪确定性自动机的运行，编写遍历字符串的循环，并用归纳法证明命题。这里研究同一语言的不同描述方式之间有何联系。学习时留意输入长度没有上限，而扫描器的记忆却可能有限。

学完本课程后可接着学习[可计算性理论](../computability/index_ZH.html)中的图灵机、通用模拟与不可判定性。[计算复杂性](../computational-complexity/index_ZH.html)则研究作出判定需要多少时间和空间。

<!-- modules -->

## 检验边界 {#resources}

使用 Python 3.10 或更新版本和标准库运行[七个 Python 实验](formal-languages-code.zip)。为每个识别器测试空字、一个合法例子和一个差一点就合法的例子。然后证明结论为什么可以推广。

编写语法分析器时可查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)与[常见错误](mistakes_ZH.html)。
