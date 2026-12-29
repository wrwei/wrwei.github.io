---
title: 稳定性判别与公式
lead: 先判断研究的是映射、流还是回归映射。
---

## 局部稳定性 {#local}

下列检验用于相应点附近的可微映射及光滑向量场。严格不等式的临界情形可能无法直接判定。

| 系统 | 吸引判据 | 排斥判据 |
| --- | --- | --- |
| [标量映射](module_02_ZH.html#derivative) $F(p)=p$ | $\abs{F'(p)}<1$ | $\abs{F'(p)}>1$ |
| [标量流](module_03_ZH.html#phase) $\dot x=f(x)$，$f(p)=0$ | $f'(p)<0$ | $f'(p)>0$ |
| [平面线性流](module_04_ZH.html#classification) $\dot x=Ax$ | $\det A>0,\ \operatorname{tr}A<0$ | $\det A>0,\ \operatorname{tr}A>0$ |

平面情形下，$\det A<0$ 给出鞍点，具有一个稳定和一个不稳定的特征方向。对非线性系统，若[李雅普诺夫函数](module_05_ZH.html#criterion)在原点附近正定，则 $\nabla V\cdot f\le0$ 给出稳定性，原点外严格为负则给出渐近稳定性。

## 周期轨道与回归 {#cycles}

对最小周期为 $q$ 的[标量周期轨道](module_02_ZH.html#cycles)，乘子为
$$
(F^q)'(p_0)=\prod_{j=0}^{q-1}F'(p_j),\qquad p_j=F^j(p_0).
$$
对 $F_r(x)=rx(1-x)$，当 $r>1$ 时非零不动点为 $1-1/r$，乘子为 $2-r$。当 $3<r\le4$ 时，[翻转分岔](module_06_ZH.html#flip)产生的二周期轨道乘子为 $4+2r-r^2$。

对[径向例子](module_07_ZH.html#hopf) $\dot r=r(\mu-r^2)$、$\dot\theta=1$、$\mu>0$，周期轨道半径为 $\sqrt\mu$，周期为 $2\pi$，横向乘子为 $e^{-4\pi\mu}$。稳定性由到轨道的距离来度量。

## 精确轨道公式 {#orbits}

[圆周旋转](module_01_ZH.html#rotation)满足 $R_\alpha^n(x)=\{x+n\alpha\}$。既约有理数 $\alpha=p/q$ 对应周期 $q$。旋转圈数为无理数时，每条轨道都稠密，同时保持距离。

对[康托尔编码](module_08_ZH.html#coding)，$\pi(s)=\sum_{j\ge0}2s_j/3^{j+1}$ 且 $F(\pi(s))=\pi(\sigma s)$。若两个编码首次在 $j$ 处不同，则
$$
3^{-(j+1)}\le\abs{\pi(s)-\pi(t)}\le3^{-j}.
$$
