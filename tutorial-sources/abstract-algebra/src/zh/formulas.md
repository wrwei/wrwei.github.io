---
title: 公式表
lead: 选用公式之前，先确认运算、定义域与适用条件。
---

## 群 {#groups}

| 法则 | 结论与条件 |
|---|---|
| [求逆](module_01_ZH.html#inverse) | 任意群中均有 $(ab)^{-1}=b^{-1}a^{-1}$。 |
| [子群判别](module_02_ZH.html#test) | 非空子集构成子群，当且仅当对其中任意两个元素 $a,b$，子集都包含 $ab^{-1}$。 |
| [钟面上的阶](module_02_ZH.html#order) | 在加法群 $\Z/n\Z$ 中，$n>0$ 时 $[a]$ 的阶为 $n/\gcd(n,a)$。 |
| [左陪集](module_03_ZH.html#partition) | 对子群 $H$，$aH=bH$ 当且仅当 $a^{-1}b\in H$。 |
| [拉格朗日定理](module_03_ZH.html#lagrange) | 对有限群 $G$ 和子群 $H\le G$，有 $\lvert G\rvert=[G:H]\lvert H\rvert$。 |
| [商群](module_04_ZH.html#quotient) | 若 $N$ 正规，则 $(aN)(bN)=abN$。对群同态 $f$ 有 $G/\ker f\cong\operatorname{im}f$。 |

## 有限群作用 {#actions}

设有限群 $G$ 作用于集合 $X$。由[轨道与稳定子定理](module_05_ZH.html#stabiliser)得

$$
\lvert Gx\rvert=\frac{\lvert G\rvert}{\lvert G_x\rvert}.
$$

若 $X$ 也有限，可用[伯恩赛德引理](module_05_ZH.html#burnside)计算轨道数。将各群元素的不动点数相加，记得计入单位元，再除以 $\lvert G\rvert$。

## 环与域 {#rings}

| 法则 | 结论与条件 |
|---|---|
| [消去律](module_06_ZH.html#domains) | 整环中若 $a\ne0$ 且 $ax=ay$，则 $x=y$。在域中，若 $a\ne0$，则 $ax=b$ 的唯一解为 $a^{-1}b$。 |
| [商环](module_07_ZH.html#quotients) | 对理想 $I$，$[a]=[b]$ 当且仅当 $a-b\in I$。先将代表元相加或相乘，再取类。 |
| [多项式除法](module_08_ZH.html#division) | 在域上，若 $f\ne0$，则唯一地有 $p=qf+r$，其中 $r=0$ 或 $\deg r<\deg f$。 |
| [域的判别](module_08_ZH.html#irreducible) | 若 $F$ 为域且 $\deg f>0$，则 $F[t]/(f)$ 是域当且仅当 $f$ 在 $F$ 上不可约。 |

在满足 $\alpha^2=2$ 的[二次扩域](module_08_ZH.html#extension)中，若 $a,b\in\Q$ 且 $(a,b)\ne(0,0)$，则逆元为

$$
(a+b\alpha)^{-1}=\frac{a-b\alpha}{a^2-2b^2}.
$$
```check
same(rem((a+b*t)*(a-b*t),t**2-2,t),a*a-2*b*b)
```
