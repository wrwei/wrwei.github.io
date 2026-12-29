---
title: 代数整数与判别式
part: 1
minutes: 85
needs: 迹、范数、最小多项式与同余
lead: 数 $(1+\sqrt5)/2$ 虽然分母为二，却是所在域的整数。证明哪些坐标为半整数的元素属于整数环，并求出整个环的一组基。
goals:
  - 用首一多项式刻画整性
  - 对两种同余情形证明整数基公式
  - 计算判别式并解释它与整数基选择无关的原因
---

## 首一条件的重要性 {#monic}

若一个复数是 $\mathbb Z[t]$ 中某个正次数首一多项式的根，就称它为**代数整数**。每个有理数都满足某个整系数多项式，故若略去首项系数条件，就很难用它推广通常的整数概念。

例如，若最简分数 $a/b$ 满足一个 $k$ 次首一整系数关系，且 $b>0$，清除分母后可知 $b\mid a^k$。互素性迫使 $b=1$。因此有理数中的代数整数恰为 $\mathbb Z$。

::: theorem 最小多项式判据
代数数是代数整数，当且仅当它在 $\mathbb Q$ 上的首一最小多项式具有整数系数。
:::
::: proof
若整系数多项式的系数最大公因数为一，就称其为本原多项式。两个本原多项式之积仍本原。否则存在素数整除乘积的每个系数，模该素数约化后，就有域上两个非零多项式之积为零，矛盾。

若 $\alpha$ 满足首一整系数多项式 $P$，则用它在 $\mathbb Q$ 上的首一最小多项式 $m$ 作除法得 $P=mh$，其中 $h$ 首一且有理系数。清除分母再除去系数公因子，写成 $m=f/a,h=g/b$，其中 $f,g$ 为本原整系数多项式，首项系数分别为正整数 $a,b$。于是 $fg=abP$。左边本原，右边每个系数都被 $ab$ 整除，所以 $a=b=1$。这就证明 $m$ 的系数均为整数。逆命题直接来自定义。
:::

记 $\mathcal O_K$ 为二次域 $K=\mathbb Q(\sqrt d)$ 中代数整数的集合。结合[模块 1](module_01_ZH.html#norm)就得到非有理元的如下判据。它对有理元也成立，因为若有理数 $q$ 满足 $q^2\in\mathbb Z$，将分数约至最简就知 $q\in\mathbb Z$。

$$
\alpha\in\mathcal O_K
\iff\operatorname{Tr}(\alpha),N(\alpha)\in\mathbb Z.
$$

## 判定可能出现的分母 {#basis}

仍设 $d\ne0,1$ 为无平方因子整数。对整元 $\alpha=a+b\sqrt d$，记 $m=2a=\operatorname{Tr}(\alpha)$、$n=2b$。已知 $m\in\mathbb Z$ 且

$$
dn^2=m^2-4N(\alpha)\in\mathbb Z.
$$

若 $n=u/v$ 为最简分数，则 $v^2$ 整除 $d$，取正分母只能有 $v=1$。于是 $m,n$ 均为整数。整性剩下的条件为 $m^2\equiv dn^2\pmod4$。

若 $n$ 为偶数，$m$ 也为偶数。若 $n$ 为奇数，则 $n^2\equiv1\pmod4$。平方数模四只能为零或一，无平方因子的 $d$ 不可能模四为零。因此 $n$ 为奇数时必须有 $d\equiv1\pmod4$ 且 $m$ 为奇数。反过来，这些奇偶条件也充分。

由此得 $\mathcal O_K=\mathbb Z+\mathbb Z\omega$，其中

$$
\omega=\begin{cases}
(1+\sqrt d)/2 & d\equiv1\pmod4,\\
\sqrt d & d\equiv2,3\pmod4.
\end{cases}
$$

第一种情形用 $\alpha=(m-n)/2+n\omega$。第二种情形下，相对于 $1,\sqrt d$ 的两个系数已经是整数。记 $T=\operatorname{Tr}(\omega)$、$U=N(\omega)$。关系式 $\omega^2=T\omega-U$ 的系数为整数，证明了乘法封闭性。故 $\mathcal O_K$ 为环，称为**整数环**。因每个环元素有唯一整数坐标，$1,\omega$ 构成一组**整数基**。

## 与基无关的整数 {#discriminant}

对整数环加法群的一组基 $\alpha_1,\alpha_2$，取元素为 $\operatorname{Tr}(\alpha_i\alpha_j)$ 的矩阵。其行列式称为**域判别式** $\Delta_K$。换到另一组整数基时，换基矩阵 $A$ 及其逆矩阵都是整数矩阵，故 $\det A=\pm1$。迹矩阵由 $B$ 变为 $A^\top BA$，行列式保持不变。

对 $1,\omega$ 有 $\operatorname{Tr}(\omega^2)=T^2-2U$，所以

$$
\begin{aligned}
\Delta_K&=\det\begin{pmatrix}2&T\\T&T^2-2U\end{pmatrix}\\
&=T^2-4U=(\omega-\bar\omega)^2\\
&=\begin{cases}d& d\equiv1\pmod4,\\
4d & d\equiv2,3\pmod4.
\end{cases}
\end{aligned}
$$

::: compute 检查半整数坐标
对 $\alpha=(m+n\sqrt d)/2$，列出 $m,n$ 的可能奇偶性。模四检验时，每个坐标只需取四个连续的代表元。
```python
from itertools import product

for d in (-5, -3, -1, 2, 5, 13):
    allowed = {(m % 2, n % 2) for m, n in product(range(4), repeat=2)
               if (m*m-d*n*n) % 4 == 0}
    delta = d if d % 4 == 1 else 4*d
    print(d, sorted(allowed), delta)
```
```output
-5 [(0, 0)] -20
-3 [(0, 0), (1, 1)] -3
-1 [(0, 0)] -4
2 [(0, 0)] 8
5 [(0, 0), (1, 1)] 5
13 [(0, 0), (1, 1)] 13
```
比较 $d=-3$ 与 $d=-5$。仅凭 $d$ 的正负无法判断是否需要半整数基。
:::

## 练习 {#exercises}

:::: exercise 黄金比例 {#ex-2-1} ★
对 $\omega=(1+\sqrt5)/2$ 求 $T,U$ 和乘法关系。
::: solution
与共轭相加得 $T=1$，相乘得 $U=(1-5)/4=-1$。因此 $\omega^2=\omega+1$。这直接解释了为什么有分母仍可为整元。
```check
w=(1+sqrt(5))/2
same(expand(w*w),w+1)
```
:::
::::

:::: exercise 一个不合格的候选元 {#ex-2-2} ★★
$(1+\sqrt{-5})/2$ 是整元吗？求其所在域的判别式。
::: solution
它的迹为一，但范数是 $(1+5)/4=3/2$，不是整数。因 $-5\equiv3\pmod4$，域判别式为 $4(-5)=-20$。
```check
same((1+sqrt(-5))*(1-sqrt(-5))/4,Rational(3,2))
same(4*(-5),-20)
```
:::
::::

:::: exercise 一个较小的子环 {#ex-2-3} ★★★
比较 $1,\sqrt5$ 与第一题中的 $1,\omega$。为什么前一组的迹矩阵行列式为二十？
::: solution
由于 $\sqrt5=2\omega-1$，把第一组向量用第二组基表示，所得矩阵的两列为 $(1,0)$ 和 $(-1,2)$，行列式为二。因此迹矩阵行列式乘以四，由五变成二十。这一组张成的 $\mathbb Z[\sqrt5]$ 指数为二，不含 $\omega$。
```check
A=Matrix([[1,-1],[0,2]])
B=Matrix([[2,1],[1,3]])
same(B.det(),5)
same((A.T*B*A).det(),20)
```
:::
::::

## 自测 {#quiz}

```quiz

? 多项式关系满足什么条件就能证明整性？
- [x] 正次数首一整系数多项式
- [ ] 任意有理系数多项式
- [ ] 仅常数项为整数的多项式
> 定义判据中首项系数必须为一。

? 下列哪个无平方因子的被开方数需要这里的半整数基？
- [ ] $2$
- [ ] $-5$
- [x] $-3$
> $-3$ 模四的余数为一。

? 更换整数基时域判别式如何变化？
- [ ] 变号
- [x] 保持不变
- [ ] 变为两倍
> 换基矩阵的行列式为 $\pm1$，所以它的平方等于一。
```
