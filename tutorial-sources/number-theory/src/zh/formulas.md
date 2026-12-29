---
title: 结论与前提
lead: 根据每个结论的适用条件，为问题选择合适的方法。
---

## 整除 {#divisibility}

- [带余除法](module_01_ZH.html#division)。对 $a\in\mathbb Z$ 和正整数 $b$，取 $q=\lfloor a/b\rfloor$，$r=a-bq$，则 $0\le r<b$。
- [欧几里得引理](module_02_ZH.html#lemma)。若 $p$ 是素数，则 $p\mid ab$ 蕴含 $p\mid a$ 或 $p\mid b$。
- [素因数指数](module_03_ZH.html#bounds)。对正整数 $a,b$，逐个素数取较小指数得到最大公因数，取较大指数得到最小公倍数。两者相乘等于 $ab$。
- [约数函数](module_06_ZH.html#sum)。若 $n=\prod p_i^{e_i}$ 且素数互异，则 $\tau(n)=\prod(e_i+1)$，$\sigma(n)=\prod(p_i^{e_i+1}-1)/(p_i-1)$，最后一个公式中对各分式取乘积。

## 方程 {#equations}

设 $a,b$ 为正整数，记 $d=\gcd(a,b)$。

- [整数解](module_04_ZH.html#family)。若 $d\mid c$，从 $ax+by=c$ 的任一解 $(x_0,y_0)$ 出发，通解为 $x=x_0+(b/d)t$，$y=y_0-(a/d)t$，其中 $t$ 为整数。支付问题还需满足 $x,y\ge0$。
- [日程](module_05_ZH.html#crt)。周期为 $a,b$、偏移量为 $r,s$ 的两个日程能重合当且仅当 $d\mid(s-r)$。重合周期为 $ab/d$。
- [有理逼近](module_07_ZH.html#dirichlet)。给定实数 $\alpha$ 与正整数 $N$，存在整数 $p,q$ 满足 $1\le q\le N$ 且 $\lvert\alpha-p/q\rvert<1/(qN)$。
- [本原直角三角形](module_08_ZH.html#parameters)。对互素且一奇一偶的正整数 $m>n$，取 $(m^2-n^2,2mn,m^2+n^2)$。
