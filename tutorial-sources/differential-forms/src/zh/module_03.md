---
title: 边界与立方体上的斯托克斯公式
part: 2
minutes: 90
needs: 模块 1、2 与累次积分
lead: 逆时针绕平面网格的每个面行进时，每条内部边都会沿相反方向各经过一次。选好符号约定，两次贡献恰好相消，体内的计算就变成边界上的测量。
goals:
  - 推导外微分及其拉回规则
  - 计算参数化立方体的有向边界
  - 证明有限立方链上的斯托克斯公式
---

## 闭路测量的导数 {#exterior}

沿小矩形底边向右，再逆时针绕行。对 $\alpha=P\,dx+Q\,dy$，水平边积分的是 $P$ 的底边值减顶边值，竖直边积分的是 $Q$ 的右边值减左边值。由微积分基本定理与富比尼定理，总和等于 $Q_x-P_y$ 的二重积分。这样的符号次序提示了一形式应如何求导。

对开集上的光滑形式 $\omega=\sum_I a_I\,dx^I$，定义**外微分**
$$
d\omega=\sum_I da_I\wedge dx^I
=\sum_{j,I}\partial_j a_I\,dx^j\wedge dx^I .
$$
新的微分排在左边。对平面上的两种测量，
$$
d\alpha=(Q_x-P_y)\,dx\wedge dy,\qquad
d(\star\alpha)=(P_x+Q_y)\,dx\wedge dy .
$$
三维中取 $\alpha=P\,dx+Q\,dy+R\,dz$，则 $d\alpha$ 按循环次序 $dy\wedge dz,dz\wedge dx,dx\wedge dy$ 展开的系数就是旋度的各分量。对通量形式 $\star\alpha$ 取 $d$ 得散度乘以体积形式。

::: proof 积分中要用的三个恒等式
首先，$d^2\omega=0$。微分重复的项为零，指标为 $i,j$ 和 $j,i$ 的两项因混合偏导数相等且楔积异号而抵消。其次，若 $\eta$ 的次数为 $p$，则
$$
d(\eta\wedge\omega)=d\eta\wedge\omega+(-1)^p\eta\wedge d\omega .
$$
对系数应用普通乘积法则即可，第二项中的新微分移过了 $p$ 个因子。最后有 $d(F^*\omega)=F^*(d\omega)$。对 $a\,dx^I$ 这一项，拉回为 $(a\circ F)dF^{i_1}\wedge\cdots\wedge dF^{i_k}$。由 $d^2=0$，每个微分因子的外微分都为零，再用链式法则 $d(a\circ F)=F^*da$ 即得结论。
:::

## 边界带有符号 {#boundary}

立方 $k$ 链 $C$ 是模块 2 参数化 $k$ 胞腔的以实数为系数的有限形式线性组合。按线性法则逐项积分。设 $\sigma_{i,b}$ 是将第 $i$ 个参数固定为 $b\in\{0,1\}$、其余参数保持原顺序所得到的面。取
$$
\partial\sigma=\sum_{i=1}^k(-1)^{i-1}(\sigma_{i,1}-\sigma_{i,0}),
$$
线性延拓，并规定点的边界为零。符号来自把外向坐标向量移到首位。对于坐标取下端点的面，外向向量与该坐标的正方向相反，还要乘以 $-1$。对坐标为 $(s,t)$ 的正方形，得到右边减左边，再加底边减顶边。每个剩余坐标都递增，这些符号组合成逆时针遍历。

在 $\partial^2\sigma$ 中，每种固定两个不同坐标及其端点值的选择都出现两次。若 $i<j$，先固定 $i$ 会使指标 $j$ 移到位置 $j-1$，先固定 $j$ 则不改变 $i$ 的位置。两种顺序的端点符号相同，而位置符号相差负号。因此 $\partial^2=0$。若要在形式链中直接抵消公共面，应选取一致的面参数化。即使参数化不同，只要重参数化保持定向，模块 2 仍保证积分相等。

## 外微分的积分与边界上的积分 {#stokes}

::: theorem 立方链上的斯托克斯公式
对开区域内的有限光滑 $k$ 链 $C$ 和该区域上的光滑 $(k-1)$ 形式 $\omega$，当 $k\ge1$ 时，
$$
\int_C d\omega=\int_{\partial C}\omega .
$$
:::

::: proof
只需考虑单个胞腔 $\sigma$。用上面的第三个恒等式拉回立方体，写成
$$
\sigma^*\omega=\sum_i(-1)^{i-1}a_i\,ds^1\wedge\cdots
\wedge\widehat{ds^i}\wedge\cdots\wedge ds^k ,
$$
其中帽号表示删去一个因子。在 $d(\sigma^*\omega)$ 中，第 $i$ 项只有 $\partial_i a_i$ 留下，重排后符号抵消。先对 $s^i$ 积分每个 $\partial_i a_i$，得到 $a_i$ 在 $s^i=1$ 处的值减去它在 $s^i=0$ 处的值。限制到固定 $s^i$ 的面时，原拉回的其余各项因含 $ds^i$ 都消失。留下的符号 $(-1)^{i-1}$ 与 $\partial\sigma$ 的位置符号相消，恰给出同一个差。先对 $i$ 再对胞腔求和。
:::

对顶点为 $A,B,C$ 的非退化三角形可用 $\sigma(s,t)=A+s(B-A)+(1-s)t(C-A)$。相对于两条边方向，其雅可比行列式为 $1-s$，内部为正。边 $s=1$ 压缩到 $B$，一形式在其上的积分为零。其余三边给出有向三角形边界 $A\to B\to C\to A$。后面会在网格中用到它。

::: compute 先抵消公共边再积分
用三个单位正方形铺成 L 形区域。取 $\omega=x^2\,dy$，横坐标为 $x$ 的竖直边每向上一个单位贡献 $x^2$。比较抵消后的边界积分与所有面上 $2x\,dx\wedge dy$ 的积分。
```python
from collections import Counter

cells = [(0,0), (1,0), (0,1)]
edges = Counter()
for x, y in cells:
    edges["v",x+1,y] += 1
    edges["v",x,y] -= 1
    edges["h",x,y] += 1
    edges["h",x,y+1] -= 1
outer = [(e,c) for e,c in edges.items() if c]
boundary = sum(c*x*x for (kind,x,y),c in outer if kind=="v")
interior = sum(2*x+1 for x,y in cells)
print(4*len(cells), len(outer))
print(boundary, interior)
assert boundary == interior
```
```output
12 8
5 5
```
第一行统计抵消前后的边出现次数。两条公共边消去了四次出现。
:::

## 练习 {#exercises}

:::: exercise 加权环流 {#ex-3-1} ★
取 $\omega=xy\,dx+x^2y\,dy$，在标准定向下求 $\int_{\partial[0,1]^2}\omega$。
::: solution
面积系数为 $2xy-x$，积分为零。右边贡献 $1/2$，顶边贡献 $-1/2$，另外两边为零。
```check
same(integrate(diff(x**2*y,x)-diff(x*y,y),(x,0,1),(y,0,1)),0)
```
:::
::::

:::: exercise 下表面 {#ex-3-2} ★★
在标准立方体上求 $\omega=(2+z)\,dx\wedge dy$ 的边界积分。
::: solution
只有两个水平面留下，异号贡献 $3-2=1$。外微分为 $dz\wedge dx\wedge dy=dx\wedge dy\wedge dz$，积分为一。
```check
same(integrate(diff(2+z,z),(x,0,1),(y,0,1),(z,0,1)),1)
```
:::
::::

:::: exercise 更换所张的链 {#ex-3-3} ★★★
若 $C_1,C_2$ 在区域中具有相同有向边界，证明 $d\omega$ 在二者上的积分相等。仅在边界附近对 $\omega$ 作怎样的假设还不足以完成这个证明？
::: solution nocheck
对边界为零的 $C_1-C_2$ 使用斯托克斯公式。形式必须在两个完整链的某个邻域内光滑。若只在共同边界附近光滑，就没有理由计算内部积分。
:::
::::

## 自测 {#quiz}

```quiz
? 下列哪条参数化边在有序正方形的边界公式中带负号？
- [ ] 第二参数递增的右边
- [x] 第一参数递增的顶边
- [ ] 第一参数递增的底边
> 顶边从右向左遍历。

? 为何 $d^2=0$？
- [ ] 所有系数都是常数。
- [ ] 每个导数都为零。
- [x] 混合偏导数相等，配对楔积项异号。
> 含重复因子的项各自为零。

? 哪个恒等式允许把斯托克斯公式移到参数立方体？
- [x] $d(\sigma^*\omega)=\sigma^*(d\omega)$
- [ ] $d(\sigma^*\omega)=-\sigma^*(d\omega)$
- [ ] $\partial^2=\partial$
> 拉回与外微分可交换。
```
