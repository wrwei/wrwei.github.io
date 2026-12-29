---
title: 术语表
lead: 同一幅图可以描述函数、序中的比较或图中的路径。先核对箭头来自哪个范畴。
---

## 对象与态射 {#objects}

**[态射集](module_01_ZH.html#category)**。$\mathcal C(A,B)$ 是以 $A$ 为源、$B$ 为目标的所有态射组成的集合。对象不同时，它可能为空集。

**[对偶范畴](module_01_ZH.html#paths)**。$\mathcal C^{\mathrm{op}}$ 保留对象，反转箭头和复合次序。由此反转得到的命题称为对偶命题。

**[同构](module_02_ZH.html#inverse)**。具有双侧逆的态射。从一个对象到它自身的同构叫作自同构。

**[始对象与终对象](module_02_ZH.html#terminal)**。从始对象到每个对象恰有一个态射。从每个对象到终对象恰有一个态射。

## 图与泛性质 {#diagrams}

**[函子](module_03_ZH.html#functor)**。保持恒等态射和复合的范畴间映射。$\mathcal C$ 中形状为 $J$ 的图就是函子 $J\to\mathcal C$。

**[自然变换](module_03_ZH.html#natural)**。两个函子之间的一族分量态射，与源范畴的每个态射相容。

**[极限](module_05_ZH.html#limits)**。给定图的极限是这样的一个锥，从该图的任意锥到它都恰有一个相容映射。反转箭头得到余极限。

**[可表函子](module_06_ZH.html#hom)**。按协变约定，与某个 $\mathcal C(A,-)$ 自然同构的函子。它的泛元素对应 $1_A$。

**[伴随](module_07_ZH.html#adjunction)**。方向相反的一对函子，配有关于两个变元均自然的态射集双射。
