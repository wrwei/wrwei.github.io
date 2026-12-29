---
title: 公式表
lead: 使用每个构造时都要核对前提和选择次序。
---

## 有限记忆 {#finite}

设 $C$ 为空迁移闭包，$\delta(q,a)$ 表示读一个符号能到达的所有状态。确定化后初态为 $C(\{s\})$，状态集合 $U$ 读入 $a$ 后到达

$$
C\left(\bigcup_{q\in U}\delta(q,a)\right).
$$

若原接受状态集合为 $F$，读完时的活动集合为 $U$，则接受当且仅当 $U\cap F\ne\varnothing$。对完备 DFA，取补时将 $F$ 换为 $Q\setminus F$。消去内部状态 $k$ 时，把 $R_{ij}$ 换为 $R_{ij}+R_{ik}(R_{kk})^*R_{kj}$。

## 两个必要条件 {#pumping}

两条引理都要求存在一个正整数 $p$，适用于语言中所有长度至少为 $p$ 的字。每个字都要有一种分割，能适用于**所有**非负整数 $i$。

**正则。** $w=xyz$，$|xy|\le p$，$|y|>0$，且 $xy^iz\in L$。

**上下文无关。** $w=uvxyz$，$|vxy|\le p$，$|vy|>0$，且 $uv^ixy^iz\in L$。

## 二叉分析 {#parsing}

区间长大于一时，若有产生式 $P\to QR$ 和分割点 $i<k<j$ 满足 $Q\in T[i,k]$ 且 $R\in T[k,j]$，就把 $P$ 加入 $T[i,j]$。正长度区间有 $\binom{n+1}{2}$ 个，分割三元组有 $\binom{n+1}{3}$ 个。空输入要单独检查。
