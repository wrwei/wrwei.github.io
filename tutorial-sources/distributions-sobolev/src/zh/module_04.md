---
title: 弱导数与索伯列夫空间
part: 2
minutes: 90
needs: 模块 1–3，积分范数空间的完备性与勒贝格积分的微积分基本定理
lead: 连续的折角可以具有有限的斜率能量，阶跃却不行。找出区分这两种曲线的精确条件。
goals:
  - 检验广义导数能否用函数表示
  - 证明索伯列夫空间的完备性
  - 在区间上恢复绝对连续代表元
---

## 哪些导数能取平方 {#weak}

考察 $(-1,1)$ 上的 $u(x)=\abs x$ 与 $v(x)=H_0(x)$。两者有界且几乎处处经典可导。前者的广义导数是有界函数 $\operatorname{sgn}x$，后者的导数是不能由局部可积函数表示的 $\delta_0$。若只在经典导数存在处取导数，就会把跳跃的斜率能量误算为零。

::: definition 弱导数
设 $u\in L^1_{\rm loc}(\Omega)$。若局部可积函数 $g_i$ 满足
$$
\int_\Omega u\,\partial_i\phi=-\int_\Omega g_i\phi
\qquad(\phi\in C_c^\infty(\Omega)),
$$
则称它为 $u$ 沿第 $i$ 个方向的**弱导数**，即 $T_{g_i}=\partial_iT_u$。由模块 3，它在几乎处处意义下唯一。记 $\partial_i u=g_i$，把各方向的导数组成 $\nabla u$。
:::

试验恒等式能检测到逐点求导遗漏的问题。由模块 3，在远离边界的任意紧子集上，先磨光 $u$ 再求偏导数等于磨光 $g_i$。若两者局部属于 $L^p$，$1\le p<\infty$，就同时得到了函数值和一阶导数的局部范数逼近。

## 保证极限还在空间中 {#space}

当 $1\le p<\infty$ 时，**索伯列夫空间** $W^{1,p}(\Omega)$ 由一阶弱导数都存在且属于 $L^p$ 的 $L^p$ 函数组成。照例把几乎处处相等的函数等同。取范数
$$
\norm u_{W^{1,p}}^p=\norm u_p^p+\sum_{i=1}^d\norm{\partial_i u}_p^p .
$$
同样地，要求 $\abs\alpha\le k$ 的所有 $D^\alpha$ 都满足条件，就得到 $W^{k,p}$。当 $p=2$ 时，记 $H^k=W^{k,2}$。因此 $\abs x\in H^1(-1,1)$，但 $\abs x\notin H^2(-1,1)$，因为它的二阶导数是 $2\delta_0$。

::: theorem 完备性
$W^{1,p}(\Omega)$ 是巴拿赫空间。特别地，$H^1$ 配以内积 $\langle u,v\rangle=\int_\Omega(uv+\nabla u\cdot\nabla v)$ 是希尔伯特空间。
:::

::: proof
该范数是 $(u,\partial_1u,\ldots,\partial_du)$ 在 $d+1$ 个 $L^p$ 空间中的乘积范数。由各分量空间的完备性，对柯西列存在 $L^p$ 极限 $u_n\to u$ 与 $\partial_i u_n\to g_i$。对任意试验函数 $\phi$，由赫尔德不等式，
$$
\left|\int_\Omega(u_n-u)\partial_i\phi\right|
\le\norm{u_n-u}_p\norm{\partial_i\phi}_{p'}\to0,
\quad \frac1p+\frac1{p'}=1,
$$
其中 $p=1$ 时取 $p'=\infty$。对 $(\partial_i u_n-g_i)\phi$ 有同样估计。在试验恒等式中取极限证明 $g_i$ 正是 $u$ 的弱导数。因此极限元组仍来自索伯列夫函数，且在完整范数下收敛。当 $p=2$ 时，所给内积诱导该范数。
:::

## 一维的特殊之处 {#representative}

在有界区间 $(a,b)$ 上，由赫尔德不等式有 $L^p\subset L^1$。回顾勒贝格积分的微积分基本定理。$L^1$ 函数的变上限积分绝对连续，且导数几乎处处等于原函数。反过来，绝对连续函数可以用其几乎处处的导数和一个函数值通过积分恢复。

::: theorem 区间上的代表元
弱导数为 $g$ 的每个 $u\in W^{1,p}(a,b)$ 在 $[a,b]$ 上有唯一的连续代表元 $U$。它绝对连续，且满足
$$
U(y)-U(x)=\int_x^y g(t)\,\dd t.
$$
:::

::: proof
令 $V(x)=\int_a^x g(t)\,\dd t$。由富比尼定理得 $\int_a^b V\phi'=\int_a^b g(t)\int_t^b\phi'(x)\,\dd x\,\dd t=-\int_a^b g\phi$。交换积分的依据是 $\norm g_1(b-a)\norm{\phi'}_\infty<\infty$。故在广义函数意义下 $D(u-V)=0$。由模块 2，$u-V$ 是常值广义函数，模块 3 保证其密度几乎处处等于该常数。取 $U=V+C$。若有两个不同的连续代表元，它们会在正长度区间上不同。
:::

反过来，在此有界区间上，若 $U$ 绝对连续且 $U'\in L^p$，由同样的计算可知 $U\in W^{1,p}$。当 $p>1$ 时，赫尔德不等式给出 $\abs{U(y)-U(x)}\le\norm g_p\abs{y-x}^{1-1/p}$。此后在这类区间上取点值都指这个代表元。

::: compute 临界幂次
对 $(0,1)$ 上的 $u(x)=x^\alpha$，其中 $\alpha>0$，斜率平方积分为 $\alpha^2\int_0^1x^{2\alpha-2}\,\dd x$。让积分下限趋近零，输出三种幂次下的截断积分。
```python
from math import log, expm1

def slope_energy(a, h):
    r = 2*a-1
    integral = -log(h) if r == 0 else -expm1(r*log(h))/r
    return a*a*integral

for h in (1e-2, 1e-4, 1e-8):
    print(h, *(f"{slope_energy(a,h):.6f}" for a in (0.25, 0.5, 0.75)))
```
```output
0.01 1.125000 1.151293 1.012500
0.0001 12.375000 2.302585 1.113750
1e-08 1249.875000 4.605170 1.124888
```
对应 $\alpha=1/2$ 的一列按对数增长。在这些正幂函数中，属于 $H^1$ 的条件是 $\alpha>1/2$。所有正幂函数的一阶导数都可积。
:::

## 练习 {#exercises}

:::: exercise 测量折角 {#ex-4-1} ★
求 $\norm{\abs x}_{H^1(-1,1)}^2$。
::: solution
弱导数的绝对值几乎处处为一。结果是 $\int_{-1}^1(x^2+1)\,\dd x=8/3$。无须在零点指定导数值。
```check
same(integrate(x**2+1,(x,-1,1)),Rational(8,3))
```
:::
::::

:::: exercise 斜率能否收敛 {#ex-4-2} ★★
设 $u_n$ 从 $0$ 处的零线性增加到 $1/n$ 处的一，在 $(-1,1)$ 内两侧的剩余部分分别取常值。求 $\norm{u_n-H_0}_2^2$ 和 $\norm{u_n'}_2^2$。
::: solution
只需考虑斜坡段。积分 $(1-nx)^2$ 得 $1/(3n)$，积分 $n^2$ 得 $n$。函数在 $L^2$ 中收敛，斜率范数却发散。
```check
same(integrate((1-t*x)**2,(x,0,1/t)),1/(3*t))
same(integrate(t**2,(x,0,1/t)),t)
```
:::
::::

:::: exercise 非线性运算 {#ex-4-3} ★★★
若 $u\in H^1(0,1)$，证明 $u^2\in H^1(0,1)$ 且导数为 $2uu'$。
::: solution nocheck
连续代表元以某个 $M$ 为界。由 $\abs{u(y)^2-u(x)^2}\le2M\abs{u(y)-u(x)}$ 可知平方仍绝对连续。经典乘积法则几乎处处可用，且由 $u$ 有界可知 $2uu'$ 属于 $L^2$。应用代表元定理的逆向结论。
:::
::::

## 自测 {#quiz}

```quiz
? 为什么阶跃函数不属于 $H^1(-1,1)$？
- [x] 广义导数没有平方可积的密度。
- [ ] 它无界。
- [ ] 普通导数处处不存在。
> 跳跃产生点质量。

? 什么可以认定逼近序列的导数极限？
- [ ] 一点处的逐点收敛
- [x] 在试验恒等式中取极限
- [ ] 去掉各折角的邻域
> 赫尔德不等式控制两边的积分。

? 对 $H^1(0,1)$，由点值差的积分估计得到什么指数？
- [ ] $2$
- [ ] $1$
- [x] $1/2$
> 区间示性函数的 $L^2$ 范数平方等于区间长度。
```
