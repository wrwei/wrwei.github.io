---
title: 公式与收敛判据
lead: 根据集合或函数的特点，选择相应的极限定理。
---

## 集合与测度 {#sets}

对[可测集](module_02_ZH.html#subadditivity) $A_n$，
$$
\mu\left(\bigcup_n A_n\right)\le\sum_n\mu(A_n).
$$
集合两两不交时取等号。若级数之和有限，则 $\mu(\bigcap_N\bigcup_{n\ge N} A_n)=0$。

若 $A_n\uparrow A$，则 $\mu(A_n)\uparrow\mu(A)$。若 $A_n\downarrow A$，在 $\mu(A_1)$ 有限时可保证 $\mu(A_n)\downarrow\mu(A)$。

检验[勒贝格可测性](module_03_ZH.html#cuts)时，对每个 $T\subseteq\R$ 验证 $m^*(T)=m^*(T\cap A)+m^*(T\setminus A)$。所有外测度为零的集合都满足这个条件。

## 积分 {#integral}

对可测块两两不交的[非负简单函数](module_05_ZH.html#integral)，有 $\int\sum_i a_i\mathbf1_{A_i}\,\dd\mu=\sum_i a_i\mu(A_i)$，约定 $0\cdot\infty=0$。若可测实函数 $f$ 满足 $\int\abs f<\infty$，则 $\int f=\int f^+-\int f^-$，且 $\abs{\int f}\le\int\abs f$。

## 选择收敛定理 {#limits}

下表中的函数都假设可测。

| 假设 | 结论 |
| --- | --- |
| [单调收敛](module_05_ZH.html#mct)，$0\le f_n\uparrow f$ | $\int f_n\uparrow\int f$ |
| [法图引理](module_05_ZH.html#fatou)，$f_n\ge0$ | $\int\liminf f_n\le\liminf\int f_n$ |
| [控制收敛](module_06_ZH.html#dct)，$f_n\to f$ 与 $\abs{f_n}\le g$ 几乎处处成立，$g\ge0$ 且 $\int g<\infty$ | $\int\abs{f_n-f}\to0$ |

## 乘积与密度 {#change}

在两个 σ 有限空间上，对非负乘积可测函数用[托内利定理](module_07_ZH.html#tonelli)交换积分次序。对有正有负的函数，使用富比尼定理前先验证 $\int\abs f\,\dd(\mu\otimes\nu)<\infty$。

有限正测度满足 $\nu\ll\mu$ 时，令 $h=\dd\nu/\dd\mu$。对非负可测函数 $f$ 或 $f\in L^1(\nu)$，[换测度公式](module_08_ZH.html#change)给出 $\int f\,\dd\nu=\int fh\,\dd\mu$。
