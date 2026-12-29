---
title: 公式表
lead: 使用右侧关系之前，先核对左侧的条件。
---

## 三角形 {#triangles}

| 已知条件 | 结论 |
| --- | --- |
| 平面三角形的[三个内角](module_01_ZH.html#parallel) | $A+B+C=180^\circ$ |
| [三个正数作为边长](module_02_ZH.html#rigid) $a,b,c$ | 三角形存在当且仅当 $\lvert a-b\rvert<c<a+b$ |
| 底 $b$ 与[垂直高度](module_03_ZH.html#height) $h$ | 面积为 $bh/2$ |
| $c$ 所对的角为[直角](module_03_ZH.html#pythagoras) | $c^2=a^2+b^2$，反之也成立 |
| [相似三角形](module_04_ZH.html#scale)的对应边长之比为 $k$ | 面积比为 $k^2$ |

全等可由 SSS、SAS 或 ASA 判定。两对对应角相等即可判定相似。设 $C$ 为边 $c$ 的对角，则 $c^2-a^2-b^2$ 为负、零、正分别对应 $C$ 为锐角、直角、钝角。

## 圆 {#circles}

设圆心为 $O$，半径为 $r$。点 $P$ 的[幂](module_06_ZH.html#power)为 $K=OP^2-r^2$。若过 $P$ 的割线交圆于 $A,B$，则普通距离满足

$$
PA\cdot PB=|K|.
$$

若 $K>0$，则[切线长](module_06_ZH.html#tangent)为 $\sqrt K$。圆上三个不同的点 $A,B,C$ 满足 $\angle ACB$ 等于[不含 $C$ 的弧 $AB$](module_05_ZH.html#arc)的度数的一半。直径所对的圆周角是直角。

## 最优化 {#optimisation}

* [河岸](module_07_ZH.html#reflection)。两点在同侧，离岸垂直距离为 $u,v>0$，两垂足相距 $d$。经整条岸线上的一点，最短路程为 $\sqrt{d^2+(u+v)^2}$。
* [三座城镇](module_08_ZH.html#diameter)。若最长边长为 $d$，中点为 $M$，第三个点距 $M$ 至多 $d/2$，则取圆心 $M$ 和半径 $d/2$。否则取外心和外接圆半径。
