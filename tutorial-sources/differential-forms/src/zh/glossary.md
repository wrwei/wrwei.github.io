---
title: 术语表
lead: 区分测量方向的形式、承载积分的链，以及存放所得数值的上链。
---

## 局部测量 {#forms}

**[微分形式](module_01_ZH.html#wedge)**在每点光滑地赋予一个交替 $k$ 重线性泛函，次数 $k$ 表示输入向量数。

**[楔积](module_01_ZH.html#wedge)**（外积）是按交替规则将形式相乘的运算。一形式的楔积可用行列式求值。

**[霍奇星算子](module_01_ZH.html#star)**是由内积和定向决定的互补次数映射。在这里它将欧氏环流形式转换为对应的通量形式。

**[拉回](module_02_ZH.html#pullback)**是定义在映射出发空间上的形式 $F^*\omega$。先用 $DF$ 变换输入向量，再代入 $\omega$。

**[外微分](module_03_ZH.html#exterior)**是使次数升一的运算 $d$，满足 $d^2=0$ 和分次乘积法则。

## 积分与拓扑 {#topology}

**[链](module_03_ZH.html#boundary)**是有向单元的有限线性组合。其边界是这些单元各面的带符号之和。

**[闭链与周期](module_04_ZH.html#closed)**。闭链是边界为零的链。把形式沿相应维数的闭链积分得到周期。

**[闭形式与恰当形式](module_04_ZH.html#closed)**。若 $d\omega=0$ 就称为闭形式。若存在全局原形式 $\eta$ 使 $\omega=d\eta$，就称为恰当形式。

**[同伦算子](module_04_ZH.html#homotopy)**是沿光滑同伦对拉回形式的时间分量积分得到的降次映射。

**[德拉姆上同调](module_05_ZH.html#class)**是给定次数的闭形式空间对恰当形式子空间的商空间。

## 网格测量 {#discrete}

**[上链](module_06_ZH.html#cochain)**是链上的线性泛函，由每个有向基元素上的一个带符号测量值决定。

**[上边界](module_06_ZH.html#coboundary)**是由 $(\delta A)(C)=A(\partial C)$ 定义的运算 $\delta$。作用于顶点值时得到边差。

**[惠特尼形式](module_07_ZH.html#barycentric)**是用重心坐标构造的分片多项式微分形式，在单纯网格上重建积分数据。

**[面残差](module_08_ZH.html#uncertainty)**是绕面边界的有向和减去预测的外微分在该面上的积分。
