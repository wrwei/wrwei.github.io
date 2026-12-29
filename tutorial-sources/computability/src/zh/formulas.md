---
title: 公式表
lead: 将判定准则与保证它成立的条件一起阅读。
---

## 有限自动机 {#automata}

对全定义的确定性转移，按下式将 $\delta$ 从符号扩展到字。

$$
\delta^*(q,\varepsilon)=q,\qquad
\delta^*(q,wa)=\delta(\delta^*(q,w),a).
$$

字属于该语言当且仅当 $\delta^*(s,w)\in F$。若存在 $z$ 使 $uz,vz$ 中恰有一个属于语言，前缀 $u,v$ 就需要不同状态。不同前缀对可以选用不同的 $z$。若同一字母表上两个完备的确定性自动机分别有 $m,n$ 个状态且可区分，最短区分字的长度至多为 $mn-1$。

## 识别与判定 {#machines}

用 $T(M,w,t)$ 表示在 $t$ 次转移内接受。于是

$$
w\in L(M)\iff \exists t\in\mathbb N\ T(M,w,t).
$$

限步谓词可判定。加上存在量词后可得可识别性。要推出 $L$ 可判定，能分别识别 $L$ 和 $\overline L$ 就够了。在分阶段枚举中，下标为 $i$ 且在第 $t$ 步接受的字至迟在第 $\max(i,t)$ 阶段被输出。

## 编码与界限 {#limits}

| 构造 | 规则 |
| --- | --- |
| $k\ge0$ 的编码 | $1^k0$ |
| 字的配对 | $\langle u,v\rangle=1^{\lvert u\rvert}0uv$ |
| 转移下标 | $qg+a$，状态 $q$ 与符号 $a$ 从零编号 |
| 越界前的工作格局 | 观察 $b$ 格，有 $r$ 个工作状态和 $g$ 个符号，上界为 $rbg^b$ |

若全定义可计算的翻译满足 $x\in A\iff f(x)\in B$，则 $A\le_m B$ 且 $\overline A\le_m\overline B$。若 $A$ 没有判定器，$B$ 也没有。若 $A$ 连识别器都没有，$B$ 也一样。
