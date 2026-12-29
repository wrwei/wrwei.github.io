---
title: 作为格的理想
part: 2
minutes: 90
needs: 整数基、商环与二维行列式
lead: 两个系数同奇偶的条件给出了密度为原整数环一半的网格。证明这个网格是理想，计算它的指数，并证明它不能由一个元素生成。
goals:
  - 用两个向量组成的整数基表示非零理想
  - 将理想范数计算为格的指数
  - 导出二次整数环中理想的标准形式
---

## 乘法作用下封闭的加法子群 {#ideal}

仍取 $R=\mathcal O_K=\mathbb Z+\mathbb Z\omega$，且 $\omega^2=T\omega-U$，见[模块 2](module_02_ZH.html#basis)。$R$ 的**整理想** $I$ 是 $R$ 的加法子群，对每个 $r\in R$ 满足 $rI\subseteq I$。由于 $R$ 的每个元素都是 $1,\omega$ 的整数线性组合，只需检验乘以 $\omega$ 的情形。

用 $(\alpha,\beta)=R\alpha+R\beta$ 表示由两个元素生成的理想。**主理想** $(\alpha)=R\alpha$ 只需一个环上的生成元。要将它与加法群在 $\mathbb Z$ 上的基区分开。例如 $(2)$ 的两个加法基元素为 $2,2\omega$。

在 $1,\omega$ 的坐标下，加法群就是 $\mathbb Z^2$。实平面中的**格**是两个线性无关实向量的全体整数线性组合。对任意非零 $\alpha\in I$，乘以 $\alpha$ 在 $\mathbb Q$ 上可逆，因此非零理想包含格 $(\alpha)$。下面构造理想本身的格基。

## 用两次带余除法数陪集 {#index}

对非零理想 $I$，取其中的 $\alpha\ne0$。由于 $\bar\alpha\in R$，非零整数 $N(\alpha)$ 属于 $I$。它的绝对值以及它乘以 $\omega$ 的各个整数倍也都属于 $I$。特别地，$I$ 包含正整数和第二坐标为正的元素。

令 $A$ 为 $I$ 中最小的正整数，$C$ 为 $I$ 中最小的正第二坐标。选取 $B+C\omega\in I$，必要时将 $B$ 减去 $A$ 的倍数，使 $0\le B<A$。则

$$
I=\mathbb Z A+\mathbb Z(B+C\omega).
$$

事实上，所有第二坐标组成 $\mathbb Z$ 的一个子群，最小正元为 $C$，所以都是 $C$ 的倍数。减去 $B+C\omega$ 的适当倍数后，剩下 $I$ 中的整数，必为 $A$ 的倍数。所列两个生成元线性无关，因为第二坐标分别为零与非零的 $C$。

要把任意 $R$ 中的元素模 $I$ 约化，先将第二坐标约到 $0,\ldots,C-1$，再将第一坐标约到 $0,\ldots,A-1$。这些代表互不相同。若差属于 $I$，第二坐标差就是 $C$ 的倍数，只能为零，随后第一坐标差就是 $A$ 的倍数，也只能为零。

**理想范数**就是这个正指数，以下用粗体字母与元素范数区分。

$$
\mathbf N(I)=[R:I]=|R/I|=AC.
$$

它等于两个基向量组成的列矩阵的行列式绝对值。换用其他加法基，只相差行列式为 $\pm1$ 的整数矩阵。特别地，$(\alpha)$ 的列向量可以取为乘以 $\alpha$ 的矩阵的两列，所以对非零 $\alpha$ 有 $\mathbf N((\alpha))=|N(\alpha)|$。

## 理想需要的额外条件 {#normal}

因为 $A\omega\in I$，考察第二坐标知 $C\mid A$。按上述基展开，$B+C\omega$ 的系数为 $A/C$。故 $A$ 整除 $(A/C)B$，所以 $C\mid B$。令 $m=C$、$a=A/C$、$b=B/C$，就得到形式

$$
\begin{aligned}
I&=mJ,\quad J=\mathbb Z a+\mathbb Z(b+\omega),\\
m,a&>0,\quad 0\le b<a,\quad \mathbf N(I)=m^2a.
\end{aligned}
$$

要保证 $J$ 在乘以 $\omega$ 下封闭，第一基元素没有问题，因为 $a\omega=a(b+\omega)-ab$。对第二个基元素有

$$
\begin{aligned}
\omega(b+\omega)
&=(b+T)(b+\omega)-N(b+\omega),\\
N(b+\omega)&=b^2+Tb+U.
\end{aligned}
$$

所以最后一个充要条件是 $a\mid b^2+Tb+U$。模块 6 将用此标准形式求逆理想。

::: example 奇偶条件理想
在 $R=\mathbb Z[s]$ 中取 $s=\sqrt{-5}$、$P=(2,1+s)$。这里 $m=1,a=2,b=1$，且 $N(1+s)=6$。因为二整除六，$2,1+s$ 的加法张成空间已经是理想。其元素 $x+ys$ 满足 $x\equiv y\pmod2$，每组这样的坐标也都出现。范数为二。若是主理想，就需要范数为二的生成元，由[模块 4](module_04_ZH.html#six)知不可能。
```check
same(Matrix([[2,1],[0,1]]).det(),2)
same((1+5)%2,0)
```
:::

::: compute 一组基本代表元
用两次带余除法约化坐标。比较 $P$ 与倍乘后的理想 $2P$，后者的基为 $4,2+2s$。
```python
from itertools import product

def reduce_pair(x, y, A, B, C):
    q, r = divmod(y, C)
    return (x-q*B) % A, r

for A, B, C in ((2, 1, 1), (4, 2, 2)):
    points = product(range(-4, 5), repeat=2)
    reps = {reduce_pair(x, y, A, B, C) for x, y in points}
    print(sorted(reps), len(reps))
```
```output
[(0, 0), (1, 0)] 2
[(0, 0), (0, 1), (1, 0), (1, 1), (2, 0), (2, 1), (3, 0), (3, 1)] 8
```
本例的采样方框包含全部标准代表元，故得到的不同代表个数是精确的。用两个基向量同时放大解释指数为什么相差四倍。
:::

## 练习 {#exercises}

:::: exercise 检验理想条件 {#ex-5-1} ★
在 $\mathbb Z[\sqrt{-5}]$ 中，$\mathbb Z3+\mathbb Z(1+s)$ 和 $\mathbb Z3+\mathbb Zs$ 哪个加法子群是理想？
::: solution
第一个中 $N(1+s)=6$ 被三整除。第二个中 $N(s)=5$ 不被三整除。事实上 $s$ 属于第二个子群而 $s^2=-5$ 不属于。只有第一个是理想。
```check
same(6%3,0)
same(5%3,2)
```
:::
::::

:::: exercise 计算格的指数 {#ex-5-2} ★★
对 $\alpha=2+\sqrt{-5}$ 求 $(\alpha)$ 的一组加法基及指数。
::: solution
用 $\alpha$ 分别乘 $1,s$ 得 $2+s,-5+2s$。其坐标行列式为 $4+5=9$，与 $N(\alpha)=9$ 一致，因此有九个陪集。
```check
same(Matrix([[2,-5],[1,2]]).det(),9)
```
:::
::::

:::: exercise 唯一的指数二理想 {#ex-5-3} ★★★
证明 $P$ 是 $\mathbb Z[\sqrt{-5}]$ 中唯一范数为二的整理想。
::: solution
方程 $m^2a=2$ 迫使 $m=1,a=2$。满足 $0\le b<2$ 的选择为零与一。只有 $b=1$ 使 $b^2+5$ 为偶数，故唯一的基形式为 $2,1+s$。
```check
same(sum((b*b+5)%2==0 for b in range(2)),1)
```
:::
::::

## 自测 {#quiz}

```quiz

? 在二次整数环中，$(3)$ 的理想范数为多少？
- [ ] $3$
- [x] $9$
- [ ] $6$
> 两个整数基坐标都成为三的倍数。

? 为什么对一个加法子群只需检验乘以 $\omega$ 就能判断理想封闭性？
- [x] 每个环元素都是 $1,\omega$ 的整数线性组合
- [ ] 环只有两个元素
- [ ] 每个加法子群都已经是理想
> 加法封闭性已经处理了全部整数倍。

? 本例中是什么排除了奇偶条件理想的单个生成元？
- [ ] 其加法基有两个元素
- [ ] 它包含二
- [x] 所需的元素范数二从不出现
> 非零主理想的指数等于生成元范数的绝对值。
```
