---
title: 公式表
lead: 比较同一组三个测量值，每次固定不同的两个量。
---

## 树的约定 {#range}

对于顶点数为 $n\ge3$ 的有限简单无权树，叶子数 $f$ 和以边数计算的直径 $d$ 都在 $2$ 与 $n-1$ 之间。令 $d=2h+s$，其中 $h=\lfloor d/2\rfloor$ 且 $s\in\{0,1\}$。

| 固定量 | 可行值 |
| --- | --- |
| $d,f$ | $d+f-1\le n\le1+s+fh$ |
| $n,d$ | $\lceil(n-1-s)/h\rceil\le f\le n-d+1$ |
| $n,f$ | $2q+\min(r,2)\le d\le n-f+1$ |

最后一行中 $n-1=qf+r$ 且 $0\le r<f$。[第 6 课的构造](module_06_ZH.html#classification)给出每个允许的顶点数。对直径区间，注意 $C(d)=fh+s$ 随 $d$ 增大，另一个方向由 $d\le n-f+1$ 限制。故两端点之间的每个直径都满足同一个准则。

这两个最小值对应 [Qiao 与 Zhan（2022）的定理 2 和定理 3](https://doi.org/10.21136/CMJ.2021.0492-20)。本课程的推导见[第 6 课](module_06_ZH.html#corollary)与[第 8 课](module_08_ZH.html#solution)。

## 交叉检查 {#checks}

对固定的 $n$ 个标号，当 $n\ge2$ 时共有 $n^{n-2}$ 棵树。标号 $i$ 在普吕弗字中出现 $\deg(i)-1$ 次。没有出现的标号对应叶子。若各臂只在中心点相交且臂长为 $a_1\ge a_2\ge\cdots\ge a_f\ge1$，则用

$$
n=1+\sum_{i=1}^f a_i,\qquad d=a_1+a_2.
$$
