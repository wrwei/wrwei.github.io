---
title: 伴随与自由构造
part: 3
minutes: 85
needs: 第 1–6 讲、幺半群和集合间的函数
lead: 一个仅在字母上定义的函数如何确定对所有字的映射？从这个问题认识伴随，再在子集上的三个运算中识别同一原理。
goals:
  - 检验态射集双射关于两个变元的自然性
  - 证明自由幺半群的泛性质
  - 计算子集原像运算的两个伴随
---

## 按字母计算耗时 {#words}

档案库用字母表 $X$ 上的有限字给盒子贴标签。每个字母对应一个非负整数处理时间。空字耗时为零，两个标签连接后的耗时为二者之和。单字母的耗时一旦确定，就没有其他选择。标签 $aba$ 的耗时必为 $a$ 的两倍加上 $b$ 的耗时。

把加法换成任意**幺半群** $M$ 的运算，其单位元为 $e_M$。**幺半群同态**保持运算和单位元。记由幺半群和这些映射构成的范畴为 $\mathbf{Mon}$。恒等函数以及同态之间的复合都保持运算和单位元，所以的确构成范畴。**遗忘函子** $U:\mathbf{Mon}\to\mathbf{Set}$ 把幺半群送到底层集合，把同态送到底层函数。

令 $L(X)$ 为 $X$ 上的有限字连同连接运算与空字组成的幺半群。给定 $f:X\to Y$，逐字母应用它来定义 $L(f):L(X)\to L(Y)$。此映射保持连接与空字，逐字母的作用也与恒等、复合相容。因此 $L$ 是函子。

::: theorem 自由幺半群
每个函数 $a:X\to U(M)$ 都唯一地延拓为同态 $\widehat a:L(X)\to M$，使单字母的字 $[x]$ 映到 $a(x)$。
:::

::: proof
定义 $\widehat a$ 在空字上的值为 $e_M$，并令

$$
\widehat a([x_1,\ldots,x_n])=a(x_1)\cdots a(x_n).
$$

由结合律，可在两个字的连接处将乘积分组，所以公式保持连接。若有一个字为空，使用单位元律即可。反过来，同态必须把空字送到单位元，并把单字母的连接送到上述有序乘积。因此延拓唯一。整个论证无需交换律。
:::

## 伴随的两个变元 {#adjunction}

::: definition 伴随
设 $L:\mathcal C\to\mathcal D$、$U:\mathcal D\to\mathcal C$ 是两个函子。若存在关于 $X$ 与 $M$ 均自然的双射

$$
\Phi_{X,M}:\mathcal D(LX,M)\longrightarrow\mathcal C(X,UM).
$$

则称 **$L$ 是 $U$ 的左伴随**，记作 $L\dashv U$。具体地，对 $s:X'\to X$、$t:M\to M'$ 和 $k:LX\to M$，要求

$$
\Phi_{X',M'}(t\circ k\circ Ls)=Ut\circ\Phi_{X,M}(k)\circ s.
$$
:::

对自由幺半群，取 $\Phi(k)(x)=k([x])$。自由幺半群定理给出其逆 $a\mapsto\widehat a$。为核对自然性，在 $x'\in X'$ 处计算左侧。在应用 $k$ 之前，得到的字为 $[s(x')]$，因此值为 $t(k([s(x')]))$。这正是右侧给出的值。可见，无论改变字母表还是对结果做进一步处理，都与这个双射相容。

### 两个特殊映射 {#unit}

**单位** $\eta_X=\Phi_{X,LX}(1_{LX}):X\to ULX$ 插入一个生成元。**余单位** $\epsilon_M=\Phi^{-1}_{UM,M}(1_{UM}):LUM\to M$ 把由 $M$ 中的元素组成的字按乘法求值。这里插入和求值的描述针对自由幺半群这个例子。用恒等态射给出的定义则适用于任意伴随。

由自然性可得 $\Phi(k)=Uk\circ\eta_X$ 和 $\Phi^{-1}(a)=\epsilon_M\circ La$。对 $1_{LX}$ 后复合 $k$ 就得到第一个等式。第二个等式来自以 $La$ 预复合余单位后应用 $\Phi$。分别代入 $k=\epsilon_M$ 和 $a=\eta_X$，得到**三角恒等式**

$$
U\epsilon_M\circ\eta_{UM}=1_{UM},\qquad
\epsilon_{LX}\circ L\eta_X=1_{LX}.
$$

第一个等式将含有一个元素的单字母字求积。第二个等式先把每个字母包成单字母字，再连接这些字。两种情形都恢复原输入。但 $\eta_X$ 本身没有取到空字，因此不是同构。伴随并不要求两个函子互逆。

## 存在像与全称像 {#subsets}

固定映射 $f:X\to Y$，分别在 $X,Y$ 的幂集上使用包含序。两者之间的函子就是保序映射。每个态射集只有零个或一个元素，所以此时伴随表示两个不等式等价。只要两边态射存在的条件一致，自然性就自动成立。

取 $f^*(T)=f^{-1}[T]$。对 $S\subseteq X$ 定义 $Y$ 的两个子集。

$$
\begin{aligned}
\exists_f S&=\{y:f^{-1}[\{y\}]\text{ 中至少有一个元素属于 }S\},
\\
\forall_f S&=\{y:f^{-1}[\{y\}]\subseteq S\}.
\end{aligned}
$$

从定义可见，三种运算都保序。直接像正是 $\exists_f S$。检验它是否包含于 $T$，就是询问 $S$ 中的每个元素是否映入 $T$。检验 $f^*(T)\subseteq S$，就是询问每个 $y\in T$ 的整个纤维是否包含于 $S$。因此

$$
\begin{aligned}
\exists_f S\subseteq T&\iff S\subseteq f^*(T),\\
f^*(T)\subseteq S&\iff T\subseteq\forall_f S.
\end{aligned}
$$

这就证明了 $\exists_f\dashv f^*\dashv\forall_f$。空纤维总能通过全称检验，却总不能通过存在检验。对于检查登记表，“所有藏品均合格”会包括空展柜，除非再要求至少有一件藏品。

::: compute 所有子集配对
四件标本分布在三个展柜中的两个展柜里。用 $S$ 表示合格标本组成的集合。在输出中辨认空展柜。对每对 $S,T$ 检验两组伴随。
```python
from itertools import combinations

def subsets(X):
    return [set(s) for k in range(len(X)+1)
            for s in combinations(X, k)]

X, Y = range(4), range(3)
f = [0, 0, 1, 1]
pre = lambda T: {x for x in X if f[x] in T}
checks = 0
for S in subsets(X):
    some = {f[x] for x in S}
    every = {y for y in Y if pre({y}) <= S}
    if S == {0, 2, 3}:
        print(sorted(some), sorted(every))
    for T in subsets(Y):
        assert (some <= T) == (S <= pre(T))
        assert (pre(T) <= S) == (T <= every)
        checks += 2
print(checks)
```
```output
[0, 1] [1, 2]
256
```
对这个映射，穷举检验已证明两组等价关系都成立。利用纤维的论证解释了两条规则为何适用于任意映射。
:::

## 练习 {#exercises}

:::: exercise 从字到数 {#ex-7-1} ★
在非负整数加法幺半群中，设 $a$ 耗时 2，$b$ 耗时 5。空字、$aba$ 和 $baa$ 的值分别是多少？后两个值相等是否说明字相等？
::: solution
单位元为 0，另两个值都是 9。两个字不同。由于加法可交换，目标忘掉了顺序，而自由幺半群区分两个序列。
```check
same(2+5+2,9)
```
:::
::::

:::: exercise 一个空展柜 {#ex-7-2} ★★
在实验的例子中取 $S=\varnothing$。计算两种像。哪些展柜非空且所有标本都合格？
::: solution nocheck
存在像为空。只有 2 号柜的纤维为空，故全称像为 $\{2\}$。两者之交为空。一般地，两者的交正好同时表达两个要求。
:::
::::

:::: exercise 保持并集 {#ex-7-3} ★★★
设幂集之间的保序映射 $L,U$ 满足 $L(S)\subseteq T$ 当且仅当 $S\subseteq U(T)$。证明 $L(S_1\cup S_2)=L(S_1)\cup L(S_2)$。
::: solution nocheck
对任意 $T$，左侧包含于 $T$ 当且仅当两个 $S_i$ 都包含于 $U(T)$，等价于两个 $L(S_i)$ 都包含于 $T$，这正是右侧包含于 $T$ 的条件。依次取两侧为 $T$ 即得两个方向的包含关系。
:::
::::

## 自测 {#quiz}

```quiz
? 从自由幺半群出发的同态必须把空字送到哪里？
- [x] 目标幺半群的单位元
- [ ] 任意生成元
- [ ] 对每个字单独选择的元素
> 空字是连接运算的单位元。

? 哪个关于两个变元都自然的双射表达 $L\dashv U$？
- [ ] $\mathcal D(M,LX)\cong\mathcal C(X,UM)$
- [ ] $\mathcal D(LX,M)\cong\mathcal C(UM,X)$
- [x] $\mathcal D(LX,M)\cong\mathcal C(X,UM)$
> 左侧的左伴随作用于源，右侧的右伴随作用于目标。

? 设 $y$ 的纤维为空。对哪些 $S$ 有 $y\in\forall_f S$？
- [ ] 仅当 $S=X$
- [x] 每个 $S$
- [ ] 没有这样的 $S$
> 空集是每个 $S$ 的子集。
```
