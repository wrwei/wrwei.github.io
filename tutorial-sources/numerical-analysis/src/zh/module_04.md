---
title: 线性方程组
part: 2
minutes: 75
needs: 模块 2、矩阵乘法与高斯消元
lead: 一个条件良好的二元方程组在计算中丢失了整个解分量。改变行顺序并用残差诊断结果。
goals:
  - 选择主元并说明如何控制消元乘数
  - 区分矩阵的条件性与求解过程的稳定性
  - 用缩放残差与条件数评估线性方程组的解
---

## 很小的首个主元 {#pivoting}

求解 $\varepsilon x+y=1$、$x+y=2$，其中 $0<\varepsilon\ll1$。在精确算术下，将第二个方程减去第一个方程，得到 $x=1/(1-\varepsilon)$，$y=2-x$。两者都接近 1。

若按给定顺序消元，就会以 $\varepsilon$ 为**主元**，从第二行减去第一行的 $1/\varepsilon$ 倍。化简后的方程和回代公式为

$$
(1-1/\varepsilon)y=2-1/\varepsilon,\qquad
x=(1-y)/\varepsilon .
$$

如果两个绝对值很大的负数舍入为同一数值，第一步就会给出 $y=1$，第二步从而给出 $x=0$。这里 $y$ 中的小误差被除以了一个更小的数。

**列主元法**在当前列尚待处理的行中找出绝对值最大的元素。如果这个绝对值为零，本列就没有可用的非零主元。否则，将所选元素所在的整行连同右端项一起交换到主元位置。在精确算术中，主元下方各消元乘数的绝对值都不超过 1。这样就避免了上例中的巨大乘数。一般矩阵在消元时仍可能出现元素增长，仅靠选主元不能普遍保证很小的误差。

::: compute 只改变主元选择
最后一列为代回两个原方程所得残差绝对值的较大者。这里的二元方程组求解程序假定计算过程中使用的两个主元均非零。
```python
def solve(eps, pivot):
    a, b, c, d, u, v = eps, 1., 1., 1., 1., 2.
    if pivot and abs(c) > abs(a):
        a, b, c, d, u, v = c, d, a, b, v, u
    m = c/a
    y = (v-m*u)/(d-m*b)
    x = (u-b*y)/a
    return x, y

for eps in (1e-4, 1e-12, 1e-20):
    for pivot in (False, True):
        x, y = solve(eps, pivot)
        r = max(abs(eps*x+y-1), abs(x+y-2))
        print(eps, pivot, f"{x:.12g} {y:.12g} {r:.2g}")
```
```output
0.0001 False 1.00010001 0.999899989999 2.8e-13
0.0001 True 1.00010001 0.999899989999 0
1e-12 False 0.99997787828 0.999999999999 2.2e-05
1e-12 True 1 0.999999999999 0
1e-20 False 0 1 1
1e-20 True 1 1 0
```
在最后一行中，把 $x=y=1$ 代回第一个方程，在实数算术下得到 $1+\varepsilon$。这里报告的零残差本身也是舍入结果。
:::

## 重用消元结果 {#factorisation}

用 $P$ 记录行置换，消元后得到 $PA=LU$。单位下三角矩阵 $L$ 按相应的行顺序记录消元乘数，上三角矩阵 $U$ 为消元后的矩阵。求解 $Ax=b$ 时，先用前代法求解 $Lz=Pb$，再用回代法求解 $Ux=z$。更换右端项时可以重用分解结果。

::: example 换行后的系统
交换首例的两行后，乘数为 $\varepsilon$，分解为

$$
\begin{pmatrix}1&1\\\varepsilon&1\end{pmatrix}
=\begin{pmatrix}1&0\\\varepsilon&1\end{pmatrix}
\begin{pmatrix}1&1\\0&1-\varepsilon\end{pmatrix}.
$$

交换后的右端项是 $(2,1)^\mathsf T$。于是 $z=(2,1-2\varepsilon)^\mathsf T$，得 $y=(1-2\varepsilon)/(1-\varepsilon)$，$x=2-y$。
```check
L_=Matrix([[1,0],[a,1]])
U_=Matrix([[1,1],[0,1-a]])
same(L_*U_,Matrix([[1,1],[a,1]]))
same(U_.inv()*L_.inv()*Matrix([2,1]),Matrix([1/(1-a),(1-2*a)/(1-a)]))
```
:::

## 残差能保证什么？ {#residual}

设 $A$ 为可逆方阵，$b\ne0$，精确解为 $x$，计算解为 $\hat x$。由 $A\hat x=b-r$ 可知，残差 $r=b-A\hat x$ 的相反数正好是使计算解成立的右端修正量。选用向量范数及其诱导矩阵范数 $\|A\|=\sup_{v\ne0}\|Av\|/\|v\|$。例如 $\|v\|_\infty$ 是分量绝对值的最大值，$\|A\|_\infty$ 是各行元素绝对值之和的最大值。

因为 $x-\hat x=A^{-1}r$，误差范数至多为 $\|A^{-1}\|\|r\|$。再由 $\|b\|\le\|A\|\|x\|$，合并得到

$$
\frac{\|x-\hat x\|}{\|x\|}
\le\kappa(A)\frac{\|r\|}{\|b\|},
\qquad \kappa(A)=\|A\|\|A^{-1}\|.
$$

::: example 小残差掩盖了大误差
取 $A=\operatorname{diag}(1,\varepsilon)$，其中 $\varepsilon=10^{-8}$，$b=(1,\varepsilon)^\mathsf T$。精确解是 $(1,1)^\mathsf T$。取 $\hat x=(1,2)^\mathsf T$，在无穷范数下，相对残差为 $10^{-8}$，而解的相对误差为 1。条件数为 $10^8$，故这个例子达到了误差上界。
```check
eps_=Rational(1,10**8)
A_=diag(1,eps_)
b_=Matrix([1,eps_])
same(b_-A_*Matrix([1,2]),Matrix([0,-eps_]))
same(A_.norm(oo)*A_.inv().norm(oo),10**8)
```
:::

### 一次只改动一行 {#direction}

现在仍用这个对角方程组，改用欧氏范数。记 $\varepsilon$ 为**实际存储**的正系数，在矩阵和未扰动的右端都使用它。设 $\delta$ 是加上指定扰动后，某一个分量在存储中的实际变化。对于这些存储数据对应的精确解，有

$$
\frac{\|\Delta b\|_2}{\|b\|_2}=\frac{|\delta|}{\sqrt{1+\varepsilon^2}},\qquad
\frac{\|\Delta x\|_2}{\|x\|_2}=
\begin{cases}
|\delta|/\sqrt2 & \Delta b=(\delta,0)^\mathsf T,\\[2pt]
|\delta|/(\varepsilon\sqrt2)& \Delta b=(0,\delta)^\mathsf T.
\end{cases}
$$

用每个受扰分量除以相应的对角系数即可得到上述结果。两个方向共用 $\kappa_2(A)=1/\varepsilon$ 给出的上界，当 $\varepsilon\ll1$ 时，只有第二个方向会发生很大的放大。

::: widget name=error-direction
取 $k=8,j=-8$ 和 binary64。扰动第二行可得到上例的候选解，此时解的相对误差为 $1/\sqrt2$。只改变扰动所在行进行比较。再换一种精度，回到第二行并逐渐减小 $j$，直到存储的数据不再改变。
:::

显示零意味着改动在存储时已丢失。实验先把系数与指定增量舍入到所选精度，相加后再按该精度舍入。然后用 binary64 计算上面的公式，不再把解舍入回所选精度。这样可以单独研究输入存储的影响，避开数值求解中的其他误差。

::: tip
在实际计算中，可用程序库进行分解并直接求解。误差界中的逆矩阵用于说明敏感性，求解时无需显式构造。如果残差接近舍入误差量级，应尽可能用更高精度重新计算。
:::

## 练习 {#exercises}

:::: exercise 选择主元 {#ex-4-1} ★
当前列的元素为 $-2,1,5$。列主元法选哪个元素？另两个元素对应的乘数是多少？
::: solution
选择绝对值最大的 5。用 $-2,1$ 分别除以 5，得到 $-2/5,1/5$。
```check
same(max([-2,1,5],key=abs),5)
same(Matrix([-2,1])/5,Matrix([-Rational(2,5),Rational(1,5)]))
```
:::
::::

:::: exercise 残差容差 {#ex-4-2} ★★
若 $\kappa(A)\le10^4$，要用上述上界保证相对解误差至多为 $10^{-6}$，相对残差需要控制在多少以内？
::: solution
充分条件为 $10^4\|r\|/\|b\|\le10^{-6}$。故相对残差至多为 $10^{-10}$ 即可。对某一特定残差方向，这个上界未必紧。
```check
same(10**4*Rational(1,10**10),Rational(1,10**6))
```
:::
::::

:::: exercise 检查首例的条件数 {#ex-4-3} ★★★
在首例中取 $0<\varepsilon<1$，求无穷范数下的条件数。当 $\varepsilon\to0$ 时，它会无限增大吗？
::: solution
各行元素绝对值之和的最大值为 2。逆矩阵为 $\begin{pmatrix}1&-1\\-1&\varepsilon\end{pmatrix}/(\varepsilon-1)$，范数为 $2/(1-\varepsilon)$。故条件数为 $4/(1-\varepsilon)$，趋于 4。计算失败源于消元顺序。
```check
same(Matrix([[a,1],[1,1]]).inv(),Matrix([[1,-1],[-1,a]])/(a-1))
same(limit(4/(1-a),a,0),4)
```
:::
::::

## 自测 {#quiz}

```quiz
? 交换系数矩阵的行时还应做什么？
- [ ] 改变未知量的单位
- [ ] 同时交换列
- [x] 对右端项做同样的交换
> 每个方程都要保留对应的右端项。

? 使用 $PA=LU$ 求解时先使用哪个三角因子？
- [x] $L$，右端项为 $Pb$
- [ ] $U$，右端项为 $b$
- [ ] $U$，右端项为 $Pb$
> 先引入 $z=Ux$，再求解 $Lz=Pb$。

? 很小的相对残差何时可能伴随很大的前向误差？
- [ ] 仅当残差严格为零
- [x] 当矩阵病态时
- [ ] 仅当矩阵是对角阵
> 逆矩阵能显著放大某些方向上的残差。
```
