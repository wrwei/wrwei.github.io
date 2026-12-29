---
title: 知识表示与推理速查表
lead: 先确定提问的类型。对于同一件藏品，查记录、检验逻辑后承和作编辑决定可能会得到不同答案。
---

## 用模型检验查询 {#models}

一个世界给所考虑的每个基原子式赋一个真值。$K$ 的**模型**满足 $K$ 中的所有语句。用 $\mathcal M$ 表示模型集，$T_q$ 表示其中使 $q$ 为真的模型组成的子集。优先检查第一行。

| 检验 | 目录回答 | 所需证据 |
| --- | --- | --- |
| $\mathcal M=\varnothing$ | 不一致 | 证明每个赋值都违反某项要求。 |
| $T_q=\mathcal M$ | 可推出 | 给出可靠的证明或检查全部模型。 |
| $T_q=\varnothing$ | 可否定 | 证明 $\neg q$ 或检查全部模型。 |
| $\varnothing\subsetneq T_q\subsetneq\mathcal M$ | 未知 | 给出对查询判断不同的两个模型。 |

$K\models q$ 的反模型是使 $q$ 为假的 $K$ 的模型。蕴含式 $p\to q$ 仅在 $p$ 为真而 $q$ 为假时不成立。试着[改变一项观测](module_02_ZH.html#entailment)，看看哪些模型会消失。

## 计算最小模型 {#closure}

考虑有限条以基原子式构成的正规则，每条规则只有一个原子式作结论。以初始事实 $C_0=F$ 为起点，反复计算

$$
C_{i+1}=C_i\cup\{h\mid (B\to h)\in R,\ B\subseteq C_i\}.
$$

集合不再变化时停止。若有 $m$ 个候选原子式，发生增长的轮数至多为 $m-\lvert F\rvert$。[最小模型证明](module_03_ZH.html#least)说明最终集合恰好包含所有原子形式的逻辑后承。核验证明时逐项验证来源，并要求每条所引规则的全部前提都已在前面出现。

## 保留见证 {#joins}

给定署名关系 $M$ 和地址关系 $B$，[见证对](module_04_ZH.html#join)组成 $W=\{(x,s)\in M\mid(s,\mathrm{north})\in B\}$。若没有其他标签来源，能得到的北区关联标签为 $N=\{x\mid\exists s\ (x,s)\in W\}$。两项检验必须使用同一家画室。

## 应用例外清单 {#actions}

在[导览册项目](module_07_ZH.html#project)中，$P$ 表示有照片依据的藏品集，$S$ 表示有特选记录的藏品集。有资格依据的集合为 $E=(N\cap P)\cup S$。设 $H$ 为暂缓记录集合，$D$ 为本期在该时点已确认登记完整的范围，则送排队列为 $Q=(E\cap D)\setminus H$。$E\setminus(H\cup D)$ 中的藏品需要核实。被暂缓的藏品仍要保留资格证明。
