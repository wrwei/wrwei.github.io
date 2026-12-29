---
title: 函子与自然变换
part: 1
minutes: 70
needs: 第 1–2 讲、幂集与原像
lead: 换用新编号时，先转换记录再查询与先查询再转换应得到相同结果。利用这一要求识别自然变换，并排除一个看似可行的方案。
goals:
  - 在具体构造中核对两条函子定律
  - 写出源和目标正确的自然性等式
  - 利用置换否定一个候选的自然选择
---

## 图就是一种函子 {#functor}

[第 1 讲](module_01_ZH.html#paths)的目录有两个层次。**模式**列出类型 $S,C,R$、箭头 $c,r,d$ 和等式 $d=r\circ c$。**数据**为每个类型提供具体集合，为每个箭头提供函数。我们要求数据满足模式的等式。

::: definition 函子
**函子** $F:\mathcal C\to\mathcal D$ 为每个对象 $A$ 指定对象 $F(A)$，为每个态射 $f:A\to B$ 指定态射 $F(f):F(A)\to F(B)$。它保持恒等态射和复合。

$$
F(1_A)=1_{F(A)},\qquad F(g\circ f)=F(g)\circ F(f).
$$
:::

一个目录实例是从模式范畴到 $\mathbf{Set}$ 的函子。模式中 $d$ 和 $r\circ c$ 是同一态射，故必须有 $F(d)=F(r)\circ F(c)$。反过来，只要给对象和生成箭头的赋值满足该等式，就能确定函子。用复合计算每条更长的路径。由于生成等式成立，且两侧复合都保持相等，等价路径给出相同答案。

再看一个例子，两个偏序范畴之间的函子恰好是保序映射。若 $x\le y$ 则有态射 $x\to y$，其像要求 $F(x)\le F(y)$。反过来，保序性提供每个所需态射，唯一性保证两条定律自动成立。

## 子集朝哪个方向移动？ {#variance}

对于 $f:X\to Y$，用 $\mathcal P(X)$ 表示 $X$ 的幂集。**直接像**把子集 $S\subseteq X$ 送到 $f[S]\subseteq Y$。这定义了一个函子 $\mathcal P:\mathbf{Set}\to\mathbf{Set}$，因为 $1_X[S]=S$ 且

$$
(g\circ f)[S]=\{g(f(s)):s\in S\}=g[f[S]].
$$

**原像** $f^{-1}[T]=\{x:f(x)\in T\}$ 沿相反方向移动，无需 $f$ 存在逆函数。若 $g:Y\to Z$ 且 $U\subseteq Z$，则

$$
(g\circ f)^{-1}[U]=f^{-1}[g^{-1}[U]].
$$

恒等映射仍然原样作用。由此得到函子 $\mathbf{Set}^{\mathrm{op}}\to\mathbf{Set}$，称为集合上的**反变函子**。反变描述的是箭头的变化。这两个构造在对象上相同，在映射上不同。

## 先转换还是先查询？ {#natural}

设 $F,G$ 是同一博物馆模式的两个实例。要把前者转换到后者，需分别给出标本、展柜、展厅上的函数。先查展柜再转换与先转换再查展柜应当等效。从 $F(S)$ 到 $G(C)$ 的两条路径必须相等。这正是下列定义中的一个方块。

::: definition 自然变换
对函子 $F,G:\mathcal C\to\mathcal D$，**自然变换** $\eta:F\Rightarrow G$ 为每个 $A$ 指定一个分量 $\eta_A:F(A)\to G(A)$。对每个 $f:A\to B$ 要求

$$
G(f)\circ\eta_A=\eta_B\circ F(f).
$$
:::

博物馆里 $c$ 对应的分量等式是 $G(c)\circ\eta_S=\eta_C\circ F(c)$。若等式对两个可复合态射都成立，则对它们的复合也成立。事实上，对 $f:A\to B$ 及 $g:B\to C$ 有

$$
\begin{aligned}
G(g\circ f)\circ\eta_A
&=G(g)\circ\eta_B\circ F(f)\\
&=\eta_C\circ F(g\circ f).
\end{aligned}
$$

恒等态射的等式自动成立，故检验生成箭头就足够了。若每个分量都是同构，在自然性等式两侧分别复合逆态射，得到 $F(f)\circ\eta_A^{-1}=\eta_B^{-1}\circ G(f)$。各逆分量因此组成反向的自然变换，称 $\eta$ 为**自然同构**。

## 为什么选取代表元可能失败？ {#choice}

函数 $\eta_X:X\to\mathcal P(X)$ 把 $x$ 送到 $\{x\}$，它们构成从恒等函子到直接像函子的自然变换。两条路径给出 $f[\{x\}]=\{f(x)\}$。反过来，能否从每个非空子集中自然地选一个元素？

记 $\mathcal P_+(X)$ 为非空子集组成的集合，仍让直接像作用其上。假设存在自然变换 $\sigma:\mathcal P_+\Rightarrow\mathrm{Id}$。在 $X=\{0,1\}$ 上，令 $\tau$ 交换两元素。因为 $\tau[X]=X$，自然性给出

$$
\tau(\sigma_X(X))=\sigma_X(\tau[X])=\sigma_X(X).
$$

然而该交换没有不动点。仅用一个有限集和一次重新编号就得到了矛盾。即使允许规则返回 $X$ 中任意元素，在这个输入上也无法成功。

::: compute 哪些选择经得起重新编号？
在两元素集上，从每个非空子集中选出一个元素的规则恰有两种。对恒等置换与交换置换，逐一检验每个子集上的自然性方块。
```python
subsets = [(0,), (1,), (0, 1)]
for pick in (0, 1):
    choice = {(0,):0, (1,):1, (0, 1):pick}
    for f in [(0, 1), (1, 0)]:
        bad = []
        for S in subsets:
            image = tuple(sorted(f[i] for i in S))
            if f[choice[S]] != choice[image]:
                bad.append(S)
        print(pick, f, bad)
```
```output
0 (0, 1) []
0 (1, 0) [(0, 1)]
1 (0, 1) []
1 (1, 0) [(0, 1)]
```
两个单元素集都能与重新编号相容。但对整个集合选出的元素在交换后一定会改变。若改用有限**全序集**和保序映射，说明为何取非空子集的最小元素能与这种映射相容。
:::

## 练习 {#exercises}

:::: exercise 常值图 {#ex-3-1} ★
固定范畴 $\mathcal D$ 中的对象 $D$。构造从任意 $\mathcal C$ 到 $\mathcal D$ 的常值函子，验证两条定律。
::: solution nocheck
把所有对象送到 $D$，所有态射送到 $1_D$。恒等态射的像符合要求，$1_D\circ1_D=1_D$ 验证了每次复合。
:::
::::

:::: exercise 投影 {#ex-3-2} ★★
令 $F(X)=X\times X$，$F(f)(x,y)=(f(x),f(y))$。证明第一投影 $p_X(x,y)=x$ 给出 $F\Rightarrow\mathrm{Id}$。
::: solution nocheck
恒等映射与复合分别作用于两个坐标，故满足函子定律。对 $f:X\to Y$，有 $p_Y(F(f)(x,y))=f(x)=f(p_X(x,y))$，即自然性。
:::
::::

:::: exercise 复合转换 {#ex-3-3} ★★★
设 $\eta:F\Rightarrow G$、$\theta:G\Rightarrow H$。证明分量 $\theta_A\circ\eta_A$ 满足自然性。恒等变换的分量是什么？
::: solution nocheck
对 $f:A\to B$，省略复合符号可得 $H(f)\theta_A\eta_A=\theta_BG(f)\eta_A=\theta_B\eta_BF(f)$。$F$ 的恒等变换的分量为 $1_{F(A)}$。设 $\mathcal C$ 是小范畴。以函子 $\mathcal C\to\mathcal D$ 为对象、以自然变换为态射，利用这些运算就得到一个范畴。各条范畴公理都可在 $\mathcal D$ 中逐个分量验证。
:::
::::

## 自测 {#quiz}

```quiz
? 若 $f:X\to Y$，原像朝哪个方向？
- [ ] $\mathcal P(X)\to\mathcal P(Y)$
- [x] $\mathcal P(Y)\to\mathcal P(X)$
- [ ] 对每个 $f$ 都有 $Y\to X$
> 目标的一个子集确定源的一个子集。

? $\eta:F\Rightarrow G$ 在 $A$ 处的分量是什么？
- [x] 态射 $F(A)\to G(A)$
- [ ] 源范畴的对象
- [ ] 全体函子上的函数
> 自然性等式把各分量态射联系起来。

? 为什么交换置换能否定所提的选择规则？
- [ ] 它不可逆
- [ ] 它把单元素集送到空集
- [x] 它把整个集合映到自身，却不固定任何元素
> 为整个集合选定的值必须被交换置换固定。
```
