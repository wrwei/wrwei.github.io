---
title: 公式表
lead: 群 $G$ 是有限群，所有表示均为有限维复表示。内积对第一个变量线性。
---

## 约定与平均 {#actions}

对有限集 $X$ 上的左作用，相应置换表示满足

$$
\rho(g)e_x=e_{gx},\qquad (\rho(g)f)(x)=f(g^{-1}x),\qquad
\chi(g)=\#\{x\in X:gx=x\}.
$$

若 $P$ 为到 $G$-不变子空间 $W$ 的任意投影，则下面给出一个到 $W$ 的等变投影，

$$
Q=\frac1{|G|}\sum_g \rho(g)P\rho(g)^{-1}.
$$

到不动子空间 $V^G$ 的投影可以直接对作用求平均得到，

$$
P_{\mathbf1}=\frac1{|G|}\sum_g\rho(g),\qquad
\dim V^G=\frac1{|G|}\sum_g\chi_V(g).
$$

## 特征标与重数 {#character}

特征标 $\chi_V(g)=\operatorname{tr}\rho_V(g)$ 在各共轭类上为常数，且有 $\chi_V(e)=\dim V$ 和 $\chi_V(g^{-1})=\overline{\chi_V(g)}$。对类函数，在各共轭类 $C$ 中各取一个代表 $c_C$，则

$$
\langle f,h\rangle=\frac1{|G|}\sum_C |C|f(c_C)\overline{h(c_C)}.
$$

令 $U_i$ 遍历每种不可约表示各取一个代表所得的集合，对应特征标 $\chi_i$ 和维数 $d_i$。对 $V\simeq\bigoplus_i U_i^{\oplus m_i}$，

$$
m_i=\langle\chi_V,\chi_i\rangle,\qquad
\langle\chi_V,\chi_V\rangle=\sum_i m_i^2.
$$

后一式为一当且仅当 $V$ 不可约。更一般地，$\langle\chi_W,\chi_V\rangle=\dim\operatorname{Hom}_G(V,W)$。类函数是特征标当且仅当它在不可约特征标基下的各系数都是非负整数。

## 完备性与投影 {#regular}

[正则表示](module_05_ZH.html#regular) 给出 $\sum_i d_i^2=|G|$ 及 $\chi_{\rm reg}=\sum_i d_i\chi_i$。不可约类型数等于共轭类数。[等型投影](module_06_ZH.html#projector) 及其秩为

$$
P_i=\frac{d_i}{|G|}\sum_g\overline{\chi_i(g)}\rho_V(g),\qquad
\operatorname{rank}P_i=m_i d_i.
$$

## 新表示 {#products}

对同一个群的表示，直和对应特征标相加，张量积对应特征标逐点相乘。取 $\chi=\chi_V$，$d=\dim V$，[两种平方](module_07_ZH.html#squares) 的特征标为

$$
\chi_{\operatorname{Sym}^2 V}(g)=\frac{\chi(g)^2+\chi(g^2)}2,\qquad
\chi_{\bigwedge^2 V}(g)=\frac{\chi(g)^2-\chi(g^2)}2.
$$

在幺元处求值，得到对应的维数 $d(d+1)/2$ 和 $d(d-1)/2$。与符号表示作张量积时可比较[三角形对称群的表](module_06_ZH.html#table)和[立方体群的表](module_08_ZH.html#table)。
