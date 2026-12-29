---
title: 图的不变量与常用界
lead: 使用各项结论之前，先检查是否要求图连通、简单、可平面化或为树。
---

## 距离、圈与割 {#structure}

在无向无权图中，从根出发的[距离分层](module_01_ZH.html#layers)对每条可达边均满足 $|d(u)-d(v)|\le1$。对不是二分图的简单图，遍历所有根及满足 $d(u)=d(v)$ 的可达边，$2d(u)+1$ 的最小值就是最短奇圈长度。

对直径路端点为 $a,b$ 的[树](module_02_ZH.html#diameter)，有

$$
e(v)=\max\{d(v,a),d(v,b)\},\qquad
\operatorname{rad}(G)=\lceil d(a,b)/2\rceil.
$$

设有 $n$ 个顶点、$m$ 条边和 $c$ 个连通分支。在 $\mathbb F_2$ 上，[圈空间和割空间的维数](module_03_ZH.html#basis)依次为 $m-n+c$ 和 $n-c$。生成森林有 $n-c$ 条边，每条森林外的边都闭合一个基本圈。

## 割、平面嵌入与着色 {#bounds}

对不同的 $s,t$，[边不交路](module_04_ZH.html#edges)的最大条数等于分离它们所需的最少边数。若两端不相邻，相应的[顶点形式](module_04_ZH.html#vertices)计算内部顶点不交的路数，且分离集排除 $s,t$。

对于有 $f$ 个面且计入外部面的[平面嵌入](module_05_ZH.html#euler)，有 $n-m+f=1+c$ 与 $\sum_F\ell(F)=2m$。若简单连通平面图满足 $n\ge3$，则 $m\le3n-6$。若还是二分图，可加强为 $m\le2n-4$。

大小为 $k$ 的团要求 $\chi(G)\ge k$。若某种[删除顺序](module_06_ZH.html#degeneracy)使每个被删顶点的剩余邻点至多为 $d$ 个，则 $\chi(G)\le d+1$。[五色定理的证明](module_06_ZH.html#swap)利用了平面性与一次连通分支换色。

## 计数与最优化 {#count}

设邻接矩阵为 $A$，令 $L=\operatorname{diag}(\deg v)-A$。对至少有两个顶点的连通图，删除第 $i$ 行与第 $i$ 列。[矩阵树定理](module_07_ZH.html#trees)给出生成树数目为 $\det L_{\widehat i,\widehat i}$。特别地，$K_n$ 有 $n^{n-2}$ 棵生成树。

对边长非负的连通无向图，记其奇度顶点集为 $O$。最优的[闭合巡检长度](module_08_ZH.html#pairing)为

$$
\sum_{e\in E} w(e)+\min_{P}\sum_{\{u,v\}\in P}d(u,v),
$$

其中 $P$ 遍历 $O$ 的配对，$d$ 使用加权最短路距离。
