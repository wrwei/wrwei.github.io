---
title: 可表函子与米田引理
part: 3
minutes: 80
needs: 第 1–4 讲、自然性与复合
lead: 若一个规则把有序对变成一个元素，且与每种标签变换相容，它有多少种可能？只需在一个泛有序对上求值一次，就能恢复所有输入上的答案。
goals:
  - 构造由对象表示的态射函子
  - 通过验证两个映射互为逆来证明协变米田引理
  - 利用可表性分类运算并在同构意义下恢复对象
---

## 从有序对中选取元素有多少种自然方式？ {#pair}

设对每个集合 $X$ 都有函数 $t_X:X\times X\to X$。要求它与**每一个**函数 $f:X\to Y$ 相容，即

$$
t_Y(f(x),f(y))=f(t_X(x,y)).
$$

第一投影和第二投影都满足要求。还可能有第三种规则吗？取 $D=\{0,1\}$，观察 $t_D(0,1)$，它只能是 0 或 1。对任意 $x,y\in X$，恰有一个映射 $f:D\to X$ 使 $f(0)=x$、$f(1)=y$。由上面的条件得到

$$
t_X(x,y)=f(t_D(0,1)).
$$

若这一次检验返回 0，规则就永远取第一分量。若返回 1，就永远取第二分量。论证包括 $x=y$ 的情形。对空集，给定类型的函数只有空函数。无需预先假设规则一定选择两个输入之一，就证明了这样的函数族恰有两种。

::: compute 两个标签上的运算
依次列出 $(0,0),(0,1),(1,0),(1,1)$ 上的输出。$D$ 上有十六种二元运算，哪些与每个自映射相容？再比较只检验双射的情形。
```python
from itertools import product

pairs = list(product(range(2), repeat=2))
for maps in [pairs, [(0,1), (1,0)]]:
    kept = []
    for values in product(range(2), repeat=4):
        t = dict(zip(pairs, values))
        if all(t[f[x],f[y]] == f[t[x,y]]
               for x,y in pairs for f in maps):
            kept.append(values)
    print(kept)
```
```output
[(0, 0, 1, 1), (0, 1, 0, 1)]
[(0, 0, 1, 1), (0, 1, 0, 1), (1, 0, 1, 0), (1, 1, 0, 0)]
```
只对恒等和交换两种置换进行检验，额外允许两张表。例如，把投影再与交换置换复合，仍然与 $D$ 上的两种置换相容，但对常值映射会失败。借助泛有序对的论证得到了对**所有**集合成立的结论。
:::

::: widget name=pair-rule
每个两位输入依次列出 $x,y$。表下方两位的映射编码依次列出 $f(0),f(1)$。对输出表 1100，比较交换映射 10 与常值映射 00。找出通过全部检验的两张输出表。如何仅从 $t(0,1)$ 区分它们？
:::

## 把对象看成测试的出发点 {#hom}

在范畴 $\mathcal C$ 中固定 $A$。**协变态射函子** $H_A=\mathcal C(A,-):\mathcal C\to\mathbf{Set}$ 将对象 $X$ 送到从 $A$ 指向它的态射集。对映射 $k:X\to Y$，其作用是后复合。

$$
H_A(k):\mathcal C(A,X)\to\mathcal C(A,Y),\qquad u\mapsto k\circ u.
$$

恒等律给出 $1_X\circ u=u$。结合律给出 $(l\circ k)\circ u=l\circ(k\circ u)$。这验证了函子定律。态射 $u:A\to X$ 本身就可以理解为沿 $u$ 传送恒等态射 $1_A$ 的结果，因为 $H_A(u)(1_A)=u$。

在这里的协变意义下，若某个 $A$ 给出自然同构 $H_A\cong F$，就称集合值函子 $F$ **可表**。集合上的有序对函子 $X\mapsto X\times X$ 由 $D$ 表示。相应的双射把 $u:D\to X$ 送到 $(u(0),u(1))$。用一个函数后复合 $u$，相当于让这个函数作用于两个坐标，这正是自然性。

## 在恒等态射处求值 {#yoneda}

::: theorem 米田引理的协变形式
设 $\mathcal C$ 是小范畴，$A$ 是其对象，$F:\mathcal C\to\mathbf{Set}$ 是函子。记 $\operatorname{Nat}(H_A,F)$ 为从 $H_A$ 到 $F$ 的自然变换集合。求值给出双射

$$
\begin{aligned}
\operatorname{Nat}(H_A,F)&\longrightarrow F(A),\\
\eta&\longmapsto\eta_A(1_A).
\end{aligned}
$$
:::

::: proof
先从 $a\in F(A)$ 重建一个自然变换。对每个 $X$ 和 $u:A\to X$，定义 $\eta^a_X(u)=F(u)(a)$。由于 $F(u)$ 从 $F(A)$ 映到 $F(X)$，类型正确。对任意 $k:X\to Y$，

$$
\begin{aligned}
F(k)(\eta^a_X(u))&=F(k)(F(u)(a))\\
 &=F(k\circ u)(a)\\
 &=\eta^a_Y(H_A(k)(u)).
\end{aligned}
$$

所以这些分量满足自然性。求值得到 $\eta^a_A(1_A)=F(1_A)(a)=a$。

另一个方向从 $\eta$ 出发。把自然性应用于态射 $u:A\to X$ 和输入 $1_A\in H_A(A)$。得到

$$
F(u)(\eta_A(1_A))=\eta_X(H_A(u)(1_A))=\eta_X(u).
$$

这恢复了每个分量在每个输入上的值，因此重建与求值互为逆。
:::

小范畴假设使分量族的总体可以作为普通集合来处理。对开头涉及任意集合的例子，同样的两个计算直接给出函数族的分类，无需引入所有集合组成的集合。

这个双射关于 $F$ 本身也是自然的。对 $\theta:F\Rightarrow G$，在恒等态射处对 $\theta\circ\eta$ 求值得到 $\theta_A(\eta_A(1_A))$。它也与 $A$ 的变化相容。对 $s:A\to B$，预复合 $s$ 给出变换 $H_B\Rightarrow H_A$。再与 $\eta$ 复合并在 $1_B$ 处求值，得到 $\eta_B(s)=F(s)(\eta_A(1_A))$。

## 恢复表示对象 {#recover}

取 $F=H_B$，得到 $\operatorname{Nat}(H_A,H_B)\cong\mathcal C(B,A)$。注意次序。态射 $b:B\to A$ 对每个 $u:A\to X$ 给出运算 $u\mapsto u\circ b$。因此，这些态射函子之间的任一自然变换都来自唯一一个反向态射。

若变换可逆，其逆同样来自 $a:A\to B$。两个方向的复合分别通过预复合 $ba$ 和 $ab$ 作用。在 $1_A$ 和 $1_B$ 上求值得 $ba=1_A$、$ab=1_B$。因此，$H_A$ 与 $H_B$ 自然同构蕴含 $A\cong B$。只比较若干目标上的映射数量，提供的信息比这些相容的双射少得多。

在 $\mathcal C^{\mathrm{op}}$ 中应用引理就得到反变版本。它使用 $\mathcal C(-,A)$ 和函子 $\mathcal C^{\mathrm{op}}\to\mathbf{Set}$。由此得到的对应 $A\mapsto\mathcal C(-,A)$ 将态射 $A\to B$ 送到后复合。它在态射集上给出双射，这称为米田嵌入的**全忠实性**。

## 练习 {#exercises}

:::: exercise 三元组 {#ex-6-1} ★
集合上有多少种自然运算 $X^3\to X$？
::: solution nocheck
取 $D=\{0,1,2\}$ 并在 $(0,1,2)$ 上求值。每个可能的返回值确定三个投影中的一个。三个投影都满足自然性，并且在 $D$ 上彼此不同。
:::
::::

:::: exercise 从有序对到子集 {#ex-6-2} ★★
给出从 $X\times X$ 到按直接像作用的幂集 $\mathcal P(X)$ 的所有自然变换。
::: solution
在 $(0,1)$ 处的值可为 $\{0,1\}$ 的任意子集。经选取 $(x,y)$ 的映射取像，得到 $\varnothing,\{x\},\{y\},\{x,y\}$ 四种规则。即使 $x=y$，四种都与直接像相容。
```check
same(2**2,4)
```
:::
::::

:::: exercise 可表函子保持积 {#ex-6-3} ★★★
给定 $\mathcal C$ 中 $X,Y$ 的积 $P$ 及投影 $p,q$，证明比较映射 $H_A(P)\to H_A(X)\times H_A(Y)$ 为双射。
::: solution nocheck
将 $u$ 送到 $(pu,qu)$。由泛性质中的存在性，每对 $(f,g)$ 都来自态射 $\langle f,g\rangle$。给出同一对的两个态射由唯一性必相等。因此不必假设 $P$ 有元素就可证明双射。
:::
::::

## 自测 {#quiz}

```quiz
? $H_A$ 如何作用于 $k:X\to Y$？
- [ ] 用 $k$ 预复合
- [ ] 对 $k$ 求逆
- [x] 用 $k$ 后复合
> $u:A\to X$ 变为 $k\circ u:A\to Y$。

? 哪个值确定 $\eta:H_A\Rightarrow F$？
- [ ] $1_{F(A)}$
- [x] $\eta_A(1_A)$
- [ ] 仅需 $F(A)$ 的大小
> 对每个从 $A$ 出发的态射写出自然性等式，再代入恒等态射。

? 哪个态射集与自然变换 $H_A\Rightarrow H_B$ 一一对应？
- [x] $\mathcal C(B,A)$
- [ ] 原方向的 $\mathcal C(A,B)$
- [ ] 对任意 $B$ 都是 $\mathcal C(A,A)$
> 映射 $B\to A$ 能放在每个测试 $A\to X$ 之前。
```
