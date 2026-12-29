---
title: 测度与可数可加性
part: 1
minutes: 70
needs: 模块 1 与实数列极限
lead: 给事件赋予大小，再考察什么时候集合的极限与测度的极限相容。
goals:
  - 从非负点质量构造测度
  - 证明测度的下连续性和上连续性
  - 用测度之和控制无穷多次发生的事件
---

## 同一集合的不同大小 {#measure}

事件 $\{2,4,6\}$ 含有三个结果。对公平骰子，它的概率是 $1/2$，而对有偏骰子可能是 $3/4$。只看事件所包含的结果，无法确定它的概率。测度规定了如何计量和合并大小。

::: definition 测度
在可测空间 $(X,\mathcal F)$ 上，**测度** $\mu:\mathcal F\to[0,\infty]$ 满足 $\mu(\varnothing)=0$ 和可数可加性。对两两不交的可测集 $A_n$，
$$
\mu\left(\bigcup_{n=1}^\infty A_n\right)=\sum_{n=1}^\infty\mu(A_n).
$$
三元组 $(X,\mathcal F,\mu)$ 称为测度空间。有限测度满足 $\mu(X)<\infty$。概率测度满足 $\mu(X)=1$。
:::

非负无穷和是有限部分和的上确界，允许取 $+\infty$。因此可以任意重组非负项。任意选出的有限项都会被足够长的部分和包含，所以不论怎样排序，对一切有限选择取上确界都会得到同一个结果。对于可数行列的数组，也可以对有限矩形取上确界，论证相同。

在可数集合上给每一点分配权重 $w_x\ge0$，令 $\mu(A)=\sum_{x\in A}w_x$。不交并使每份权重恰好计算一次，上面的重组论证保证了可加性。权重全为 $1$ 就得到**计数测度**。在正整数集上取 $w_n=2^{-n}$，由等比级数可得一个概率测度。

## 集合重叠时怎么办？ {#subadditivity}

若可测集满足 $A\subseteq B$，则不交分解 $B=A\cup(B\setminus A)$ 给出 $\mu(B)=\mu(A)+\mu(B\setminus A)$。因此 $\mu(A)\le\mu(B)$。若 $\mu(A)$ 有限，可在两侧减去它。表达式 $\infty-\infty$ 没有定义。

对一般事件列，取 $B_1=A_1$，$B_n=A_n\setminus\bigcup_{k<n}A_k$。把并集中的每一点归到第一次包含它的事件。各 $B_n$ 两两不交，并集不变，且 $B_n\subseteq A_n$。于是

$$
\mu\left(\bigcup_n A_n\right)=\sum_n\mu(B_n)\le\sum_n\mu(A_n).
$$

这就是**可数次可加性**。特别地，可数个零测集的并仍是零测集。

## 对递增集列或递减集列取极限 {#continuity}

::: theorem 测度的连续性
若 $A_n\uparrow A$，即 $A_n\subseteq A_{n+1}$ 且 $A=\bigcup_n A_n$，则 $\mu(A_n)\uparrow\mu(A)$。若 $A_n\downarrow A$，即 $A_{n+1}\subseteq A_n$ 且 $A=\bigcap_n A_n$，在 $\mu(A_1)<\infty$ 的条件下有 $\mu(A_n)\downarrow\mu(A)$。
:::

::: proof
对递增集列，上面的首次出现分块简化为 $B_1=A_1$ 及 $B_n=A_n\setminus A_{n-1}$，其中 $n>1$。前 $n$ 块的测度之和等于 $\mu(A_n)$，整个级数之和等于 $\mu(A)$。对递减集列，把递增情形用于 $A_1\setminus A_n\uparrow A_1\setminus A$，再用有限数 $\mu(A_1)$ 减去所得测度即可。
:::

在正整数集中取 $A_n=\{n,n+1,\ldots\}$，交集为空。按计数测度，每个 $A_n$ 的测度都是无穷大。若用等比权重，各集合的大小则趋于零。

::: compute 逐点核对总质量
计算已经移除的质量和精确的剩余质量。尾部从 $n$ 开始，因此移除部分到 $n-1$ 为止。
```python
from fractions import Fraction

for n in (1, 2, 5, 10):
    removed = sum((Fraction(1, 2**k) for k in range(1, n)), Fraction(0))
    tail = Fraction(1, 2**(n-1))
    assert removed + tail == 1
    print(n, removed, tail)
```
```output
1 0 1
2 1/2 1/2
5 15/16 1/16
10 511/512 1/512
```
:::

## 无限次观测中的稀少事件 {#bc}

::: theorem 第一博雷尔–坎泰利引理
若 $\sum_n\mu(A_n)<\infty$，则 $\mu(\limsup_n A_n)=0$。
:::

::: proof
对每个 $N$ 都有 $\limsup_n A_n\subseteq\bigcup_{n\ge N} A_n$。由次可加性，其测度至多为 $\sum_{n\ge N}\mu(A_n)$，这个级数尾和趋于零。
:::

若第 $n$ 次试验失败的概率至多为 $1/n^2$，则失败无穷多次的概率为零。证明还给出了定量保证。第 $N$ 次试验后再有失败的概率至多为 $\sum_{n>N}1/n^2\le1/N$，这是与 $1/(n-1)-1/n$ 比较得到的。整个过程没有用到独立性。

## 练习 {#exercises}

:::: exercise 称一称偶数的质量 {#ex-2-1} ★
取 $w_n=2^{-n}$，求正偶数集的测度。
::: solution
首项为 $1/4$，公比为 $1/4$，故测度为 $(1/4)/(1-1/4)=1/3$。
```check
q = Rational(1,4)
same(q/(1-q),Rational(1,3))
```
:::
::::

:::: exercise 递减集列中较晚出现的有限测度集 {#ex-2-2} ★★
若 $A_n\downarrow A$ 且 $\mu(A_7)<\infty$，是否一定有 $\mu(A_n)\to\mu(A)$？
::: solution nocheck
一定成立。从 $A_7$ 重新开始。前六个集合都包含 $A_7$，删掉它们不会改变交集。现在可以对尾部用上连续性。
:::
::::

:::: exercise 级数发散时的信息有限 {#ex-2-3} ★★★
在一个概率空间中构造事件，使 $\sum_n\mu(A_n)=\infty$ 而 $\limsup A_n=\varnothing$。
::: solution nocheck
在正整数集上取等比权重。先列两次 $\{1\}$，再列四次 $\{2\}$，一般地将 $\{k\}$ 列出 $2^k$ 次。每块贡献的测度之和都是 $1$，但各点只出现有限次。
:::
::::

## 自测 {#quiz}

```quiz
? 什么时候能直接由测度公理得到可数并的测度等于各测度之和？
- [ ] 各集合大小相同
- [ ] 各集合递增
- [x] 各集合两两不交
> 两两不交就能避免重复计数。

? 对递增可测集列，哪条极限公式总成立？
- [x] $\mu(\bigcup_n A_n)=\lim_n\mu(A_n)$
- [ ] $\mu(\bigcup_n A_n)=\sum_n\mu(A_n)$
- [ ] $\lim_n\mu(A_n)=0$
> 把不交的增量加起来即可。

? 对 $A\subseteq B$，使用 $\mu(B\setminus A)=\mu(B)-\mu(A)$ 前要检查什么？
- [ ] $B$ 可数
- [x] 减法不会出现 $\infty-\infty$。
- [ ] $A$ 有正测度
> 只要 $\mu(A)$ 有限，即便 $\mu(B)$ 无限也可以相减。
```
