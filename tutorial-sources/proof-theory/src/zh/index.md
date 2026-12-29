---
title: 证明论
lead: 把证明当作数学对象来研究。跟踪假设，化简推理中的绕路，重构无切证明，并在推理失败时检查反例。
---

## 考察证明的三种方式 {#start}

第 1 至 2 课将证明写成带有具名假设的表达式。第 3 至 5 课在经典相继式演算中逆向推理，证明每个有效的命题相继式都能用有限搜索找到证明。第 6 至 7 课考察改变逻辑或引入量词时发生的变化。第 8 课回到经典命题逻辑，在不依赖搜索过程正确性的前提下检查提交的证明。

先复习[归纳法与反证法](../mathematical-proof/index_ZH.html)和[可推导性的含义](../set-theory-logic/module_07_ZH.html#consequence)。本课程会用到真值表、有限树与少量 Python。第 7 课还要用到[一阶语义](../set-theory-logic/module_06_ZH.html)。

<!-- modules -->

## 实验说明什么？ {#resources}

[八个 Python 实验](proof-theory-code.zip)只用标准库。最后的检查器使用本课程建立的相继式规则，有限测试对数学证明起补充作用。完备性和消切论证适用于第 3 课规定的经典命题演算。后面的直觉主义演绎和量词课程分别证明了所给规则的可靠性。

可以查阅[规则表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。若想学习证明助手怎样检查形式化论证，可继续学习[用 Isabelle 学形式化方法](../formal-methods/index_ZH.html)。
