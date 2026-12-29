---
title: 尖点曲线的正规化
part: 3
minutes: 110
needs: 整闭包、局部化、余切空间与多项式商环
lead: 直线以双射参数化一条尖点曲线，但两者的函数环仍在一个点有差异。找出这个差异，用理想定位，并在尖点上方的纤维中度量它。
goals:
  - 求尖点曲线环在其分式域中的整闭包
  - 计算导子及其零点以外的局部化
  - 比较两种模型的点、纤维环与切空间
---

## 找回缺失的函数 {#normal}

设 $k=\mathbb C$。考虑曲线 $Y$ 的方程 $y^2=x^3$ 及映射 $\nu:k\to Y$，$\nu(t)=(t^2,t^3)$。曲线上若 $x\ne0$，则 $t=y/x$ 满足 $t^2=x$ 与 $t^3=y$。若 $x=0$，则 $y=0$，仅有 $t=0$ 可行。故每个点恰有一个原像。

代入给出包含映射

$$
A=k[x,y]/(y^2-x^3)\simeq k[t^2,t^3]\ \subseteq\ B=k[t].
$$

事实上，模 $y^2-x^3$ 约化后得到 $f(x)+yg(x)$。代入变为 $f(t^2)+t^3g(t^2)$。第一项只含偶次幂，第二项只含奇次幂。若多项式为零，必有 $f=g=0$，故所给关系生成整个核。

每个至少为二的指数都是偶数或三加上某个偶数。故 $A=k+t^2k[t]$，即所有没有一次项的多项式。特别地 $t\notin A$，但 $t=t^3/t^2\in\operatorname{Frac}(A)$，两个分式域相同。元素 $t$ 满足 $A$ 上的首一方程 $T^2-x=0$，所以 $B=A[t]$ 是有限整扩张，作为 $A$-模由 $1,t$ 生成。

整环的**正规化**是它在自身分式域中的整闭包。在本例中它等于 $B$。一个方向的包含刚刚证完。反之，$k(t)$ 中任意在 $A$ 上整的元素也在 $B$ 上整，使用同一个方程即可。由于 $k[t]$ [整闭](module_07_ZH.html#tower)，该元素属于 $B$。

## 定位差异 {#conductor}

作为 $A$-模的商 $B/A$ 作为 $k$-向量空间是一维的，以 $t$ 的类为基。此处取的是模的商，因为 $A$ 是含 1 的真子环，不可能是 $B$ 的理想。**导子**是理想

$$
\mathfrak c=\operatorname{Ann}_A(B/A)=\{a\in A:aB\subseteq A\}.
$$

由于 $1,t$ 生成 $B$，只需检验 $at$。它的一次项系数恰为 $a(0)$，故

$$
\mathfrak c=t^2k[t]=(t^2,t^3)A=(x,y)=\mathfrak m.
$$

这就是原点的极大理想。对 $A$ 的任何其他素理想 $P$，由 $\mathfrak c$ 极大可取 $s\in\mathfrak c\setminus P$。对 $b\in B$ 有 $b=(sb)/s$ 且 $sb\in A$。于是取 $S=A\setminus P$ 得到 $k(t)$ 中的等式 $A_P=S^{-1}B$。在原点处则有 $t\notin A_{\mathfrak m}$，因为任何允许的分母 $s$ 都满足 $s(0)\ne0$，所以 $st\notin A$。

## 只有一个原像的非约化纤维 {#fibre}

对点 $\nu(c)$，在 $A$ 中取 $\mathfrak m_c=(x-c^2,y-c^3)$。这是在该点求值的核，因为令 $x=c^2,y=c^3$ 后恰好剩下 $k$。**纤维环**记录将这些方程施加到 $B$ 上所得的结果，

$$
B/\mathfrak m_cB=k[t]/(t^2-c^2,t^3-c^3).
$$

若 $c\ne0$，两个生成元都能被 $t-c$ 整除，且

$$
(t^3-c^3)-t(t^2-c^2)=c^2(t-c).
$$

因此理想恰为 $(t-c)$，商环为域 $k$。若 $c=0$，理想为 $(t^2)$。此时 $t$ 的类非零，但平方为零。这个环是**非约化**的，即含有非零幂零元。它在 $k$ 上的维数为二。它只有一个素理想，因为每个素理想都含 $t$ 的类，而模掉该类后已经是域。

点的个数没有体现环的这一变化。微分也揭示了异常。余切空间 $\mathfrak m/\mathfrak m^2$ 以 $t^2,t^3$ 的类为基，因为 $\mathfrak m^2=t^4k[t]$。上层余切空间 $(t)/(t^2)$ 以 $t$ 的类为基。前一个空间到后一个空间的映射为零。其对偶，即 $\nu$ 在零处的切映射也为零。这与直接对参数化求导一致，也说明尖点附近不可能有正则逆映射。

::: compute 精确计算纤维维数
对若干有理参数，用有理数上的多项式除法计算。首一最大公因式生成两个方程的理想，故其次数就是相应商空间的维数。
```python
from fractions import Fraction

def trim(f):
    while f and f[-1] == 0:
        f.pop()
    return f

def remainder(f, g):
    f = f.copy()
    while len(f) >= len(g):
        n, a = len(f)-len(g), f[-1]/g[-1]
        for i, b in enumerate(g):
            f[n+i] -= a*b
        trim(f)
    return f

def monic_gcd(f, g):
    f, g = list(map(Fraction, f)), list(map(Fraction, g))
    while g:
        f, g = g, remainder(f, g)
    return [c/f[-1] for c in f]

for c in (-2, -1, 0, 1, 2):
    d = monic_gcd([-c*c, 0, 1], [-c**3, 0, 0, 1])
    print(c, [str(a) for a in d], len(d)-1)
```
```output
-2 ['2', '1'] 1
-1 ['1', '1'] 1
0 ['0', '0', '1'] 2
1 ['-1', '1'] 1
2 ['-2', '1'] 1
```
系数按升幂排列。比较 $c=0$ 与其他情形的输出。前面的恒等式涵盖所有复参数。
:::

## 练习 {#exercises}

:::: exercise 模的最少生成元个数 {#ex-8-1} ★
$B$ 作为 $A$-模能否由一个元素生成？使 $x$ 可逆后又如何？
::: solution
$B$ 的任意一组 $A$-模生成元在模掉 $\mathfrak m B$ 后必须在 $k$ 上生成 $B/\mathfrak m B\simeq k[t]/(t^2)$，故至少要两个元素。取 $1,t$ 即可。使 $x$ 可逆后有 $t=y/x$，两个局部化的环相同，只需 1。
```check
same(rem(t,t**2,t),t)
same(rem(t**2,t**2,t),0)
same(cancel(t**3/t**2),t)
```
:::
::::

:::: exercise 另一条尖点曲线 {#ex-8-2} ★★
对 $A'=k[t^2,t^5]$ 求缺失的幂、整闭包及其在 $B=k[t]$ 中的导子。
::: solution
所有偶数指数及至少为五的奇数指数都出现。因此仅缺少 $t,t^3$。分式域含有 $t=t^5/(t^2)^2$，且 $t$ 和前面一样是整元，故整闭包为 $B$。对 $a\in A'$，乘积 $at$ 属于 $A'$ 当且仅当 $a$ 的常数项和二次项系数都为零。由于 $B$ 作为 $A'$-模仍由 $1,t$ 生成，导子为 $t^4k[t]$。
```check
degrees={2*i+5*j for i in range(10) for j in range(5)}
same([d for d in range(19) if d not in degrees],[1,3])
same([d for d in range(9) if d in degrees and d+1 in degrees],[4,5,6,7,8])
```
:::
::::

:::: exercise 导子的各次幂 {#ex-8-3} ★★★
证明对每个 $n\ge1$，作为 $A$ 的子集有 $\mathfrak m^n=t^{2n}k[t]$。据此求 $\dim_k A/\mathfrak m^n$。
::: solution
$t^2k[t]$ 中 $n$ 个元素的乘积都是 $t^{2n}$ 的倍数。反之 $t^{2n}h=(t^2)^{n-1}(t^2h)$ 是 $\mathfrak m$ 中 $n$ 个元素之积。恰好从零到 $2n-1$ 中除一以外的指数保留下来，故维数为 $2n-1$。
```check
same([len([i for i in range(2*d) if i!=1]) for d in range(1,6)],[1,3,5,7,9])
```
:::
::::

## 自测 {#quiz}

```quiz

? 为什么 $t$ 属于 $A$ 的正规化？
- [ ] 每个有理函数都属于它
- [x] 它属于分式域且满足 $A$ 上的首一方程
- [ ] 它本来就是 $t^2,t^3$ 的多项式
> 用到 $t=y/x$ 和 $t^2=x$。

? $A$ 的哪个理想零化 $B/A$ 且包含所有起此作用的元素？
- [ ] $(0)$
- [ ] $(x)$
- [x] $(x,y)$
> $t$ 乘以 $a\in A$ 后没有一次项当且仅当 $a(0)=0$。

? 原点上方的纤维发生了什么变化？
- [x] 纤维环有非零幂零元
- [ ] 它有两个不同的点
- [ ] 纤维环是零环
> 纤维环是只有一个素理想的 $k[t]/(t^2)$。
```
