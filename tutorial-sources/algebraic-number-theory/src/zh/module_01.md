---
title: 二次域与共轭
part: 1
minutes: 65
needs: 有理数、域论基础与行列式
lead: 两个无理数的乘积可以是整数。把一个数与它的共轭配对，系统地研究这个现象，认识与乘法密切相关的范数。
goals:
  - 构造二次域并证明坐标唯一性
  - 用共轭计算迹与范数
  - 将范数解释为乘法映射的行列式
---

## 添加一个平方根 {#field}

**数域**是 $\mathbb Q$ 的有限扩张。我们在 $\mathbb C$ 中研究二次扩张。固定无平方因子的整数 $d\ne0,1$，即没有素数的平方整除 $d$。记 $s=\sqrt d$，当 $d>0$ 时取正根，$d<0$ 时取 $i\sqrt{|d|}$。令

$$
K=\mathbb Q(\sqrt d)=\{a+bs:a,b\in\mathbb Q\}.
$$

当 $d>0$ 时，根 $s$ 为无理数。若 $s=m/n$，则 $m^2=dn^2$，任一整除 $d$ 的素数在左侧的指数为偶数，右侧为奇数。若 $d<0$，该根不是实数。所以两种情形都有 $s\notin\mathbb Q$。同一个数若有两个不同的表示，就会给出 $1$ 与 $s$ 之间的非平凡有理线性关系，这是不可能的。因此坐标唯一。

利用 $s^2=d$，可知这个集合对加法与乘法封闭。对 $\alpha=a+bs$，定义其**共轭**为 $\bar\alpha=a-bs$。该映射固定有理数，保持加法和乘法，且为自身的逆。乘以共轭得

$$
\alpha\bar\alpha=a^2-db^2.
$$

若 $\alpha\ne0$，它的共轭也非零。乘积就是非零有理数，所以 $\alpha^{-1}=\bar\alpha/(a^2-db^2)$ 仍在集合内。这就证明了域的性质。由基 $1,s$ 可知扩张次数为二。

反过来，在二次域中任选一个非有理元 $\alpha$。因 $1,\alpha,\alpha^2$ 线性相关而 $1,\alpha$ 线性无关，它有二次最小多项式 $t^2+bt+c$。配方得 $(2\alpha+b)^2=b^2-4c$。将素因子指数两两配对，可把这个非零有理判别式写成有理数的平方乘一个无平方因子的整数 $d$。因此该域具有上述形式。

## 从两个角度看同一个数 {#norm}

从 $K$ 到 $\mathbb C$ 且固定 $\mathbb Q$ 的嵌入必须把 $s$ 映到 $t^2-d$ 的两个根之一。恒等映射与共轭分别实现这两种选择。对 $d>0$，两个嵌入都取实值。此时横线表示域共轭，尽管通常的复共轭固定每个实数。对 $d<0$，横线与复共轭一致。

定义到 $\mathbb Q$ 的域**迹**和域**范数**为

$$
\begin{aligned}
\operatorname{Tr}(\alpha)&=\alpha+\bar\alpha=2a,\\
N(\alpha)&=\alpha\bar\alpha=a^2-db^2.
\end{aligned}
$$

迹具有可加性。由于 $\overline{\alpha\beta}=\bar\alpha\bar\beta$ 且乘法交换，范数具有乘法性。在实二次域中，这个范数可以为负。对有理数 $q$，二次域中的迹与范数分别是 $2q$ 和 $q^2$。

对任意 $\alpha$，乘积 $(t-\alpha)(t-\bar\alpha)$ 是有理系数多项式

$$
t^2-\operatorname{Tr}(\alpha)t+N(\alpha).
$$

若 $\alpha$ 非有理，它就是[最小多项式](../galois-theory/module_01_ZH.html#minimal)。若 $\alpha$ 有理，它就是最小多项式的平方。

## 将乘法看成线性映射 {#matrix}

固定 $\alpha=a+bs$。将基向量 $1,s$ 分别乘以 $\alpha$，得 $a+bs$ 与 $db+as$。将坐标按列排成有理矩阵，

$$
M_\alpha=\begin{pmatrix}a&db\\ b&a\end{pmatrix}.
$$

该矩阵的迹与行列式恰为 $\operatorname{Tr}(\alpha)$ 与 $N(\alpha)$。更换有理基会对矩阵作共轭变换，保持这两个量。后面我们会把整数环乘以其中的一个非零元素，得到一个子格。行列式的绝对值就是这个子格的陪集数。

::: example 分母有理化
在 $K=\mathbb Q(\sqrt2)$ 中取 $\alpha=1+\sqrt2$。它的范数为 $-1$，逆元为 $\sqrt2-1$，即其共轭的相反数。最小多项式为 $t^2-2t-1$。
```check
alpha=1+sqrt(2)
same(expand(alpha*(sqrt(2)-1)),1)
same(expand(alpha**2-2*alpha-1),0)
```
:::

::: compute 按坐标相乘
用系数对精确计算。保持两个系数对不变，改变 $s$ 的定义方程。
```python
def product(x, y, d):
    a, b = x
    c, e = y
    return a*c + d*b*e, a*e + b*c

def norm(x, d):
    a, b = x
    return a*a - d*b*b

x, y = (1, 1), (3, -2)
for d in (2, 3, -1, -5):
    z = product(x, y, d)
    print(d, z, norm(z, d), norm(x, d)*norm(y, d))
```
```output
2 (-1, 1) -1 -1
3 (-3, 1) 6 6
-1 (5, 1) 26 26
-5 (13, 1) 174 174
```
解释为什么最后两列一致，以及为什么乘积的第二坐标与 $d$ 无关。
:::

## 练习 {#exercises}

:::: exercise 实二次域中的共轭 {#ex-1-1} ★
求 $3+2\sqrt2$ 的迹、范数与逆元。
::: solution
共轭为 $3-2\sqrt2$。和为六，积为 $9-8=1$，因此逆元恰为其共轭。
```check
same(expand((3+2*sqrt(2))*(3-2*sqrt(2))),1)
```
:::
::::

:::: exercise 从多项式读出数域 {#ex-1-2} ★★
在 $\mathbb Q$ 上添加 $t^2-3t+4$ 的一个根生成哪个域？
::: solution
判别式为 $9-16=-7$。根为 $(3\pm\sqrt{-7})/2$，属于 $\mathbb Q(\sqrt{-7})$。反过来，根的两倍减三就得到负七的一个平方根，因此两域相同。
```check
same(discriminant(t**2-3*t+4,t),-7)
```
:::
::::

:::: exercise 范数为零 {#ex-1-3} ★★★
证明有理数 $a,b$ 满足 $a^2-db^2=0$ 时两个系数都必须为零。哪里用到了无平方因子条件？
::: solution nocheck
若 $b\ne0$，则 $(a/b)^2=d$，与 $d$ 不是有理数平方矛盾。当 $b=0$ 时方程迫使 $a=0$。无平方因子及 $d\ne0,1$ 保证了非平方性。对任意非平方的有理数 $d$，这个证明也成立。
:::
::::

## 自测 {#quiz}

```quiz

? 在 $\mathbb Q$ 的二次扩张中，$3$ 的范数是多少？
- [ ] $3$
- [ ] $6$
- [x] $9$
> 两个嵌入都固定三，两个像相乘得到九。

? 乘以 $\alpha$ 的矩阵的哪个不变量给出域范数？
- [x] 行列式
- [ ] 迹
- [ ] 仅秩
> 乘法矩阵的行列式为 $a^2-db^2$。

? 在 $\mathbb Q(\sqrt3)$ 中，$\sqrt3$ 的域共轭是什么？
- [ ] $\sqrt3$
- [x] $-\sqrt3$
- [ ] $3$
> 非恒等嵌入交换多项式的两个根。
```
