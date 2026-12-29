---
title: 凸共轭与熵
part: 3
minutes: 70
needs: 支撑不等式、对数、有限和与模块 2
lead: 如何用一族直线表示弯曲的成本曲线？利用每条直线的截距推导对偶界，并得到 softmax 分布。
goals:
  - 计算斜率固定时最高的仿射下界
  - 证明芬切尔–杨不等式并刻画等号条件
  - 建立熵罚项与光滑最大值的联系
---

## 从斜率出发 {#definition}

给定非空定义域 $D\subseteq\mathbb R^n$ 上的成本函数 $f$，固定向量 $s$。希望对所有 $x\in D$ 都有下界 $s^\top x-c\le f(x)$。$c$ 越大，下界越松。允许在没有有限解时取 $+\infty$，最小的选择就是**凸共轭函数**

$$
f^*(s)=\sup_{x\in D}\{s^\top x-f(x)\}.
$$

固定 $x$ 时，花括号内的表达式关于 $s$ 仿射。在两个斜率的混合点处，表达式的值是两个原值的相同加权组合，不超过各自上确界的加权组合。对 $x$ 取上确界就证明了 $f^*$ 在其有限值定义域上凸，即使原函数并不凸。

::: theorem 芬切尔–杨不等式
对 $x\in D$ 和有限的 $f^*(s)$，有 $f(x)+f^*(s)\ge s^\top x$。等号成立当且仅当 $s$ 在 $x$ 处支撑 $f$。
:::

::: proof
上确界至少等于 $x$ 对应的项。等号意味着对所有 $y\in D$，都有 $s^\top y-f(y)\le s^\top x-f(x)$。整理后即得[次梯度条件](module_02_ZH.html#support) $f(y)\ge f(x)+s^\top(y-x)$。每一步均可逆。
:::

## 曲率与硬限制 {#examples}

若实数轴上 $f(x)=x^2/2$，则配方得 $sx-x^2/2=s^2/2-(x-s)^2/2$，故共轭为 $s^2/2$。芬切尔–杨不等式左右两侧之差恰为 $(x-s)^2/2$，可以定量衡量离等号成立还有多远。

若 $g(x)=\lambda|x|$ 且 $\lambda>0$，答案的形式发生了变化。

$$
g^*(s)=
\begin{cases}0& |s|\le\lambda,\\+\infty&|s|>\lambda.\end{cases}
$$

在第一种情形下，由 $sx\le|s||x|$ 可知最大值为零，在 $x=0$ 处取到。第二种情形下，令 $x$ 与 $s$ 同号并使其绝对值无限增大。原变量上的罚项对斜率施加了硬约束。只有满足该约束的斜率才能给出有限的仿射下界。这会导出[稀疏拟合](module_07_ZH.html#dual)中的对偶约束。

## 最大得分的光滑近似 {#entropy}

对 $m$ 个得分 $s_i$，选概率向量 $p$ 可得到平均得分 $\sum_i p_i s_i$。若无罚项，把概率都放在最高分上就是最优的。若还重视多样性，用自然对数定义熵 $H(p)=-\sum_i p_i\log p_i$，约定 $0\log0=0$。给定温度 $\tau>0$，将平均得分加上 $\tau H(p)$ 后最大化。这正是概率单纯形上经缩放的负熵的共轭。

::: theorem 对数指数和与 softmax
令 $Z=\sum_j e^{s_j/\tau}$、$q_i=e^{s_i/\tau}/Z$。唯一极大点为 $q$，最大值为 $\tau\log Z$。
:::

::: proof
因 $q_i>0$ 且 $s_i=\tau(\log q_i+\log Z)$，代入得

$$
\sum_i p_i s_i+\tau H(p)
=\tau\log Z-\tau\sum_{i:p_i>0}p_i\log\frac{p_i}{q_i}.
$$

最后的和是相对熵。当 $p_i>0$ 时，对 $u=q_i/p_i$ 应用 $-\log u\ge1-u$。求和可得相对熵的下界 $1-\sum_{i:p_i>0}q_i\ge0$。若有某个 $p_i$ 为零，该下界严格为正。否则，因对数不等式仅在一处取等号，等号要求对每个 $i$ 都有 $q_i/p_i=1$。
:::

记 $M=\max_i s_i$。提出公因子 $e^{M/\tau}$ 后，余下的和介于 1 和 $m$ 之间，因此 $M\le\tau\log Z\le M+\tau\log m$。近似误差有明确上界。直接求导还能得到，这个光滑最大值关于得分的梯度就是 $q$。

::: compute 先平移再求指数
比较不同温度下两个并列第一和一个落后一分的选项。温度为 1 时，未平移的最大指数项会在普通双精度计算中上溢。
```python
from math import exp, log, isclose

scores = [1000, 1000, 999]
m = max(scores)
for tau in (2, 1, 0.1):
    weights = [exp((x-m)/tau) for x in scores]
    total = sum(weights)
    p = [w/total for w in weights]
    smooth = m + tau*log(total)
    entropy = -sum(q*log(q) for q in p if q > 0)
    attained = sum(q*x for q, x in zip(p, scores)) + tau*entropy
    assert isclose(smooth, attained, rel_tol=0, abs_tol=1e-10)
    print(tau, [round(q, 6) for q in p], round(smooth-m, 6))
```
```output
2 [0.383652, 0.383652, 0.232697] 1.91604
1 [0.422319, 0.422319, 0.155362] 0.861995
0.1 [0.499989, 0.499989, 2.3e-05] 0.069317
```
温度降低时，总概率集中到并列第一的两个选项上，并由它们平分。光滑函数值趋近共同的最高分。在这个并列点，普通最大值函数不可微，但上述不等式仍控制函数值。
:::

## 练习 {#exercises}

:::: exercise 平移的成本 {#ex-6-1} ★
若实轴上 $f(x)=(x-a)^2/2$，求 $f^*(s)$。上确界在哪里取到？
::: solution
令 $u=x-a$，则表达式为 $sa+su-u^2/2=sa+s^2/2-(u-s)^2/2$。最大值 $sa+s^2/2$ 在 $x=a+s$ 处取到。
```check
u,s,a = symbols("u s a")
same(s*(u+a)-u**2/2,s*a+s**2/2-(u-s)**2/2)
```
:::
::::

:::: exercise 有界定义域 {#ex-6-2} ★★
令 $f(x)=0$，定义域为 $[-2,3]$。按 $s$ 的符号求共轭函数及极大点。
::: solution nocheck
若 $s>0$，取 3 得 $3s$。若 $s<0$，取 $-2$ 得 $-2s$。若 $s=0$，每一点都取到零。结果为 $\max(3s,-2s)$，是零点处有折角的凸函数。
:::
::::

:::: exercise 一致近似保证 {#ex-6-3} ★★★
若有四个选项，求一个温度 $\tau$ 的上限，使任意得分下光滑最大值与真实最大值之差都不超过 $0.01$。能否提高这一上限？
::: solution nocheck
取 $0<\tau\le0.01/\log4$。四个得分都等于 $M$ 时，光滑值恰为 $M+\tau\log4$。若提高上限，这个并列例子就会违反要求，因此界是精确的。
:::
::::

## 自测 {#quiz}

```quiz
? 实轴上 $f(x)=x^2/2$ 的 $f^*(s)$ 是什么？
- [ ] $-s^2/2$
- [ ] $|s|$
- [x] $s^2/2$
> 配方得到极大点 $x=s$。

? 对实轴上的 $g(x)=2|x|$，在 $s=3$ 处会怎样？
- [ ] $g^*(3)=0$
- [x] $g^*(3)=+\infty$
- [ ] $g^*(3)=6$
> 当 $x>0$ 时，$3x-2|x|$ 无界增长。

? 给所有得分加同一常数对 softmax 概率有什么影响？
- [x] 保持不变
- [ ] 使其均匀
- [ ] 使温度翻倍
> 分子分母中的公共指数因子相消。
```
