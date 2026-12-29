---
title: 局部环与局部判据
part: 2
minutes: 90
needs: 环的局部化、模与正合性
lead: 一次局部化可能抹去整个模。说明为什么在所有极大理想处同时考察仍能发现每个非零元，并把这个观察变成正合性判据。
goals:
  - 描述素理想处的局部环和剩余域
  - 证明局部化保持正合性
  - 通过局部化检验核中是否有非零元，像中是否遗漏目标模的元素
---

## 唯一的极大理想 {#local}

若环恰有一个极大理想 $\mathfrak m$，则称其为**局部环**。它的**剩余域**为 $R/\mathfrak m$。非单位恰为 $\mathfrak m$ 中的元素。事实上，真理想不含单位，而每个非单位生成一个真理想，由[模块 1](module_01_ZH.html#radical)知它包含于某个极大理想。

对素理想 $\mathfrak p$ 取 $S=R\setminus\mathfrak p$，记 $R_{\mathfrak p}=S^{-1}R$。保留下来的素理想恰为包含于 $\mathfrak p$ 的那些。它们有最大元，所以 $R_{\mathfrak p}$ 是局部环，极大理想为 $\mathfrak pR_{\mathfrak p}=S^{-1}\mathfrak p$。对分式作约化得到

$$
R_{\mathfrak p}/\mathfrak p R_{\mathfrak p}
\simeq\operatorname{Frac}(R/\mathfrak p).
$$

由泛性质知 $r/s\mapsto\bar r/\bar s$ 良定义。所有非零类都可以作分母，所以满射。核恰好由分子属于 $\mathfrak p$ 的分式组成。

对 $R=k[x,y]$，在原点附近使用 $\mathfrak m=(x,y)$。分式的分母在原点非零，可以在那里求值，剩余域为 $k$。若在 $\mathfrak p=(x)$ 处局部化，连 $y$ 也变为可逆。剩余域为 $k(y)$，即直线 $x=0$ 上的有理函数域。

## 给向量加上分母 {#exact}

使用有序对 $(m,s)$，按下列规则定义 $S^{-1}M$，

$$
m/s=n/t\iff \exists u\in S,\quad u(tm-sn)=0.
$$

加法与环分式相同，标量乘法为 $(a/b)(m/s)=am/(bs)$。[模块 3](module_03_ZH.html#fractions)验证了等价关系的传递性以及运算与代表元的选择无关。证明中，涉及向量分子的部分只用到加法与数乘，所以仍适用。$R$-线性映射 $f:M\to N$ 诱导 $f_S(m/s)=f(m)/s$。对分式相等判据中的等式施加 $f$ 即可验证良定义性。

::: theorem 局部化保持正合性
若 $L\xrightarrow{f}M\xrightarrow{g}N$ 在 $M$ 处正合，则局部化后的序列在 $S^{-1}M$ 处正合。
:::
::: proof
由 $gf=0$ 得 $g_S f_S=0$。反之，若 $g(m)/s=0$，存在 $u\in S$ 满足 $g(um)=0$。由正合性知对某个 $l\in L$ 有 $um=f(l)$。于是

$$
m/s=(um)/(us)=f_S(l/(us)).
$$

这样就得到了提升，即使 $g(m)$ 本身非零也无妨。
:::

特别地，包含映射仍为单射。局部化 $0\to L\to M\to M/L\to0$ 可将 $S^{-1}(M/L)$ 与 $(S^{-1}M)/(S^{-1}L)$ 等同。

## 同时考察所有极大理想 {#detection}

以 $M_{\mathfrak p}$ 表示在 $R\setminus\mathfrak p$ 处的局部化。若 $M$ 中 $m\ne0$，则 $\operatorname{Ann}(m)$ 为真理想。取包含它的极大理想 $\mathfrak m$。不存在 $u\notin\mathfrak m$ 零化 $m$，所以 $m/1\ne0$ 在 $M_{\mathfrak m}$ 中成立。这里不需要有限生成假设。

现设上面两个映射在每个极大理想处局部化后都使中间项正合。对任意 $l\in L$，元素 $gf(l)$ 在这些地方都变为零，故 $gf(l)=0$。若 $m\in\ker g$，它在各处的像都落在局部化的 $f$ 的像内。于是 $m$ 在 $M/f(L)$ 中的类在每个极大理想处局部化后都为零，故该类为零。这就证明了在 $M$ 处正合。将两端分别取为零模即可单独检验单射性与满射性。

::: compute 在何处能检测到一个剩余类？
对 $\mathbb Z$-模 $M=\mathbb Z/12\mathbb Z$，$\bar a$ 的零化理想由它的加法阶生成。该理想包含于 $(p)$ 当且仅当 $p$ 整除这个阶。
```python
for a in (0, 1, 3, 4, 6):
    order = next(d for d in range(1, 13) if d*a % 12 == 0)
    places = [p for p in (2, 3, 5) if order % p == 0]
    print(a, order, places)
```
```output
0 1 []
1 12 [2, 3]
3 4 [2]
4 3 [3]
6 2 [2]
```
由于 12 零化所有元素，不会再出现其他素数。使 3 的类保持非零的极大理想与使 4 的类保持非零的极大理想互不相同。
:::

## 练习 {#exercises}

:::: exercise 一点处的分母 {#ex-4-1} ★
在 $\mathbb C[x]_{(x)}$ 中，$x$、$x-1$ 与 $(x+1)/(x+2)$ 哪些是单位？给出它们的剩余类。
::: solution
在零处求值得 $0,-1,1/2$。恰好后两者位于极大理想之外，是单位。它们的逆元 $1/(x-1)$ 和 $(x+2)/(x+1)$ 的分母都符合要求。
```check
same([f.subs(x,0) for f in (x,x-1,(x+1)/(x+2))],[0,-1,Rational(1,2)])
```
:::
::::

:::: exercise 局部看似满射的映射 {#ex-4-2} ★★
对 $\mathbb Z$ 上乘以 6 的映射，判断在哪些极大理想处局部化后该映射为满射。它在那里是单射吗？
::: solution
极大理想为素数 $p$ 对应的 $(p)$。乘法映射满射当且仅当 1 有原像，即 6 为单位。除 $(2)$ 和 $(3)$ 以外都满足。原映射为单射，由正合性知在每个素理想处仍为单射。
```check
same([p for p in primerange(2,7) if 6%p==0],[2,3])
same(6%5,1)
```
:::
::::

:::: exercise 有限生成性为何有时很重要 {#ex-4-3} ★★★
设 $M$ 由有限多个 $m_i$ 生成。证明 $M_{\mathfrak p}=0$ 当且仅当存在 $\mathfrak p$ 外的一个元素零化整个 $M$。对于 $\mathbb Z$-模 $\mathbb Q/\mathbb Z$ 在 $(0)$ 处的情形，哪里出现问题？
::: solution nocheck
对每个生成元取零化它的 $s_i\notin\mathfrak p$。它们的乘积在 $\mathfrak p$ 外并零化每个生成元，因而零化所有线性组合。反之，这样的公共因子使每个分式为零。在 $\mathbb Q/\mathbb Z$ 中，每个类都被一个非零分母零化，所以局部化后为零。然而对任何非零整数 $d$，$1/(2d)$ 的类乘以 $d$ 都得到非零的 $1/2$ 的类。
:::
::::

## 自测 {#quiz}

```quiz

? $R_{\mathfrak p}$ 使用哪些分母？
- [ ] $\mathfrak p$ 内的元素
- [ ] 对任意环都用全部非零元
- [x] $\mathfrak p$ 外的元素
> 由素性知补集对乘法封闭。

? $g(m)/s=0$ 推出什么？
- [x] 某个 $u\in S$ 满足 $um\in\ker g$
- [ ] 总有 $m=0$
- [ ] $g$ 的核为零
> 使用分式相等判据和线性。

? 哪种极大理想能检测到非零元 $m$？
- [ ] 任意选取的一个
- [x] 包含 $\operatorname{Ann}(m)$ 的任一个
- [ ] 只有零理想
> 此时允许的分母都不能零化 $m$。
```
