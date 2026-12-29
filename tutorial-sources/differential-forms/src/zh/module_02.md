---
title: 参数化胞腔上的积分
part: 1
minutes: 85
needs: 模块 1、链式法则与多元换元积分
lead: 纸上的同一条轨迹可能计算两次、一次或零次。把形式拉回参数区域，就能保留方向和遍历次数。
goals:
  - 通过变换后的方向计算拉回
  - 在有向参数胞腔上积分形式
  - 区分带符号通量、曲面面积和覆盖重数
---

## 把测量移到参数空间 {#pullback}

设 $F:U\subset\R^m\to V\subset\R^n$ 是开集之间的光滑映射。由链式法则，参数点 $s$ 处的速度 $v$ 在 $F(s)$ 处变为 $DF_s v$。对 $V$ 上的 $k$ 形式 $\omega$，定义其**拉回**
$$
(F^*\omega)_s(v_1,\ldots,v_k)
=\omega_{F(s)}(DF_s v_1,\ldots,DF_s v_k).
$$
即使 $F$ 压缩掉一个方向，这个定义仍然适用。特别地，若某点处秩低于 $k$，拉回在该点必为零。对函数 $f$ 有 $F^*f=f\circ F$。对目标空间的坐标 $x^i$，有 $F^*dx^i=dF^i=\sum_j(\partial_jF^i)\,ds^j$。

将各个一形式作用于变换后的向量，由行列式定义得 $F^*(\eta\wedge\omega)=F^*\eta\wedge F^*\omega$。所以计算分两步。先把 $F$ 代入系数，再把每个微分换成相应坐标表达式的微分。对可复合的映射还有 $(G\circ F)^*=F^*G^*$，因为复合映射的导数先作用 $DF$，再作用 $DG$。

## 积分记住的是映射 {#cell}

这里的有向参数化 **$k$ 胞腔**是映射 $\sigma:[0,1]^k\to V$，它在立方体的一个邻域内光滑，参数次序为 $s^1,\ldots,s^k$。其他有序长方体可缩放到立方体。若 $\sigma^*\omega=b(s)\,ds^1\wedge\cdots\wedge ds^k$，定义
$$
\int_\sigma\omega=\int_{[0,1]^k}b(s)\,\dd s^1\cdots\dd s^k.
$$
当 $k=0$ 时，积分就是在选定点取值。当 $k=1$ 且参数区间为 $[a,b]$ 时，该定义给出 $\int_\gamma\alpha=\int_a^b\alpha_{\gamma(t)}(\gamma'(t))\,\dd t$。分段光滑曲线逐段积分再相加。

::: proof 重新参数化
设 $H$ 将一个有序长方体微分同胚地映到另一个，导数非奇异，逆映射光滑至边界。最高次坐标外积经 $H$ 拉回后的系数为 $\det DH$。因此
$$
\int_{\sigma\circ H}\omega=\int (b\circ H)\det DH
=\operatorname{sgn}(\det DH)\int_\sigma\omega .
$$
由连通性，符号为常数。最后一步先提出符号，再用带雅可比行列式绝对值的普通换元公式。因此反转一个参数变号，反转两个参数恢复原符号。
:::

对非零整数 $m$，考虑 $[0,2\pi]$ 上的 $\gamma_m(t)=(2\cos(mt),\sin(mt))$。对 $\alpha=(x\,dy-y\,dx)/2$，拉回为 $m\,dt$。这些映射描出同一椭圆，但积分为 $2\pi m$。当 $\abs m>1$ 时发生多重遍历。上面的微分同胚假设排除了这种情况。

## 倾斜的收集面 {#flux}

单位正方形上的曲面片 $\sigma(s,t)=(s,t,st)$ 收集场 $F=(x,y,1)$ 的通量。有序切向量是 $(1,0,t)$ 与 $(0,1,s)$，叉积为 $(-t,-s,1)$，该次序对应向上定向。由模块 1，通量形式是 $\beta=x\,dy\wedge dz+y\,dz\wedge dx+dx\wedge dy$。在曲面上用 $dz=t\,ds+s\,dt$ 作拉回。
$$
\sigma^*\beta=(-st-st+1)\,ds\wedge dt,\qquad
\int_\sigma\beta=1-2\cdot\tfrac12\cdot\tfrac12=\tfrac12.
$$
同一个系数等于 $F(\sigma)\cdot(\sigma_s\times\sigma_t)$。在远角附近 $2st>1$，通量为负。标量曲面面积的积分则使用 $\sqrt{1+s^2+t^2}$，它处处为正，交换参数也不变化。若再把拉回后的通量乘以这个因子，就会重复计算面积伸缩。

::: compute 用线段记录椭圆
沿从 $(x,y)$ 到 $(X,Y)$ 的直边作线性插值，上面的 $\alpha$ 积分为 $(xY-yX)/2$。对等间隔时刻的样本求和，与 $2\pi m$ 比较。第一组记录的采样数不足以解析两圈旋转。
```python
from math import pi, sin, cos, fsum

def polygon(n, m):
    angles = [2*pi*m*j/n for j in range(n)]
    points = [(2*cos(t),sin(t)) for t in angles]
    edges = zip(points, points[1:]+points[:1])
    return fsum((x*Y-y*X)/2 for (x,y),(X,Y) in edges)

for n in (3, 8, 32, 128):
    for m in (1, 2, -2):
        print(n, m, f"{polygon(n,m):.5f}", f"{2*pi*m:.5f}")
```
```output
3 1 2.59808 6.28319
3 2 -2.59808 12.56637
3 -2 2.59808 -12.56637
8 1 5.65685 6.28319
8 2 8.00000 12.56637
8 -2 -8.00000 -12.56637
32 1 6.24289 6.28319
32 2 12.24587 12.56637
32 -2 -12.24587 -12.56637
128 1 6.28066 6.28319
128 2 12.54619 12.56637
128 -2 -12.54619 -12.56637
```
每条边贡献 $\sin(2\pi m/n)$，总和为 $n\sin(2\pi m/n)$。当 $m=2,n=3$ 时连符号都错了。尽管每条边上的积分精确，这里仍有采样误差。
:::

## 练习 {#exercises}

:::: exercise 有向面积因子 {#ex-2-1} ★
设 $F(s,t)=(s+t,s-t)$，求 $F^*(x\,dx\wedge dy)$ 及其在单位正方形上的积分。
::: solution
行列式为 $-2$，得到 $-2(s+t)\,ds\wedge dt$。积分为 $-2$。
```check
D=Matrix([x+y,x-y]).jacobian([x,y]).det()
same(D,-2)
same(integrate(D*(x+y),(x,0,1),(y,0,1)),-2)
```
:::
::::

:::: exercise 折叠的带状区域 {#ex-2-2} ★★
取 $F(s,t)=(s^2,t)$，其中 $-1\le s\le1$、$0\le t\le1$。比较 $dx\wedge dy$ 的有向积分、行列式绝对值的积分和像集面积。
::: solution
行列式 $2s$ 的积分为零，绝对值的积分为二。像集是面积为一的单位正方形，除了一条边界外，每点都以相反定向覆盖两次。
```check
same(integrate(2*x,(x,-1,1)),0)
same(2*integrate(2*x,(x,0,1)),2)
```
:::
::::

:::: exercise 竖直场中的图像 {#ex-2-3} ★★★
在有序长方形上设 $\sigma(s,t)=(s,t,g(s,t))$。证明 $(0,0,f(x,y))$ 的向上通量与 $g$ 无关。若 $f$ 也依赖 $z$，哪一步失效？
::: solution nocheck
通量形式为 $f(x,y)\,dx\wedge dy$，拉回为 $f(s,t)\,ds\wedge dt$。单位法向量的竖直分量乘以面积伸缩正好为一。若系数依赖高度，拉回使用 $f(s,t,g(s,t))$，读数可能改变。
:::
::::

## 自测 {#quiz}

```quiz
? 二形式拉回到曲线后得到什么？
- [x] 零
- [ ] 长度元
- [ ] 曲线速率
> 一维空间中任意两个方向都线性相关。

? 交换曲面片的两个参数会引入什么符号？
- [ ] 总是正号
- [x] 负号
- [ ] 取决于曲面高度的符号
> 两个切向量交换了次序。

? 为什么像集非空时有向积分也可能为零？
- [ ] 行列式绝对值必须处处为零。
- [ ] 每个参数化都必须是单射。
- [x] 两层可能以相反定向抵消。
> 映射记录了重数与定向。
```
