---
title: 第一基本形式
part: 2
minutes: 75
needs: 正则参数片、矩阵与二重积分
lead: 长方形纸片能无伸缩地卷成圆柱面。世界地图却无法处处这样铺到球面上。先学习如何在参数网格中测量长度、角度和面积。
goals:
  - 从正定矩阵读出长度和角度
  - 证明坐标变换公式
  - 计算球冠与环面的面积
---

## 参数平面中的标尺 {#metric}

在正则参数片 $X(u,v)$ 的参数平面中画一支小箭头 $(a,b)$。它在曲面上对应的位移的一阶近似为 $aX_u+bX_v$。展开模长平方就得到**第一基本形式**。

$$
\begin{aligned}
E&=X_u\cdot X_u,\quad F=X_u\cdot X_v,\\
G&=X_v\cdot X_v,\quad
g=\begin{pmatrix}E&F\\F&G\end{pmatrix},\\
I(a,b)&=Ea^2+2Fab+Gb^2.
\end{aligned}
$$

令 $A$ 为以 $X_u,X_v$ 为列的矩阵，则 $g=A^\top A$。列线性无关意味着每个非零箭头都满足 $I(a,b)>0$。对坐标列向量 $w,z$，实际点积是 $w^\top g z$。若两个向量均非零，再除以两者的长度之积，即得夹角余弦。坐标网格正交当且仅当 $F=0$。

若道路的坐标速度为 $w(t)=(\dot u,\dot v)^\top$，则它在曲面上的长度为 $\int\sqrt{w^\top g w}\,dt$，其中 $g$ 沿道路取值。习惯记法 $ds^2=E\,du^2+2F\,du\,dv+G\,dv^2$ 记录的就是同一规则。

::: example 展开圆柱面
半径 $R>0$ 时取 $X(u,v)=(R\cos u,R\sin u,v)$。得到 $E=R^2,F=0,G=1$。以水平距离 $x=Ru$ 作坐标，度量变成 $dx^2+dv^2$。在不足一圈的角度区间内，这给出了与平面带之间保持切向量长度的等距映射。带上斜率为 $m$ 的直线若延伸跨过接缝，卷起后成为每圈高度增量为 $2\pi Rm$ 的螺旋线。
```check
X=Matrix([r*cos(u),r*sin(u),v])
A=X.jacobian([u,v])
same(trigsimp((A.T*A)[0,0]),r**2)
same((A.T*A)[0,1],0)
same((A.T*A)[1,1],1)
```
:::

## 更换网格 {#coordinates}

设旧坐标是新坐标的光滑函数，雅可比矩阵 $J$ 可逆。由链式法则，新坐标下参数片的导数为 $AJ$。所以新度量为 $\widetilde g=J^\top gJ$。若向量的新分量为 $\widetilde w$，旧分量就是 $w=J\widetilde w$。代入即可知两个网格给出同样的长度平方。

由 $X_u,X_v$ 张成的平行四边形面积为 $\|X_u\times X_v\|$，平方后得到 $EG-F^2=\det g$。由此定义单个参数片内区域 $D$ 的曲面面积积分。

$$
\operatorname{Area}(X(D))=\iint_D\sqrt{EG-F^2}\,du\,dv.
$$

对度量变换公式取行列式得到 $\sqrt{\det\widetilde g}=|\det J|\sqrt{\det g}$，恰好出现换元定理要求的因子。因此面积与网格无关。拼接参数片时，每个区域只计一次。光滑接缝与孤立点面积为零，可以略去。

## 球面上的球冠 {#cap}

在半径 $R>0$ 的球面上取余纬 $u$ 和经度 $v$。

$$
X=R(\sin u\cos v,\sin u\sin v,\cos u).
$$

求偏导得 $E=R^2,F=0,G=R^2\sin^2 u$。故余纬为 $u$ 的纬线长 $2\pi R\sin u$。在 $0\le u\le\alpha\le\pi$ 上，球冠面积为

$$
2\pi R^2\int_0^\alpha\sin u\,du
=2\pi R^2(1-\cos\alpha).
$$

取 $\alpha=\pi$ 即得 $4\pi R^2$。球冠很小时，面积与 $\pi(R\alpha)^2$ 之比趋于一，因为 $1-\cos\alpha$ 与 $\alpha^2/2$ 等价。

::: compute 测量用平面条带近似的误差
用每条带的经向宽度乘以中间纬线的周长，近似计算单位半球面的面积。
```python
from math import pi, sin

for n in (2, 8, 32, 128):
    du = pi / (2*n)
    area = sum(2*pi*sin((i+0.5)*du)*du for i in range(n))
    print(n, f"{area:.7f}", f"{area-2*pi:.7f}")
```
```output
2 6.4476298 0.1644445
8 6.2932899 0.0101046
32 6.2838162 0.0006309
128 6.2832247 0.0000394
```
所有误差同号。正弦函数在这个区间上为凹函数，每条带上的中点值高于平均值。
:::

## 练习 {#exercises}

:::: exercise 斜坐标网格 {#ex-4-1} ★
求 $X=(u+v,v,0)$ 的度量、坐标方向夹角和面积密度。
::: solution
两列为 $(1,0,0),(1,1,0)$，故 $E=1,F=1,G=2$。余弦为 $1/\sqrt2$，角为 $\pi/4$。面积密度为 $\sqrt{2-1}=1$。
```check
M=Matrix([u+v,v,0]).jacobian([u,v])
same((M.T*M).det(),1)
same((M.T*M)[0,1],1)
```
:::
::::

:::: exercise 沿圆柱面行走 {#ex-4-2} ★★
在 $R=2$ 的圆柱面上沿 $u=t,v=3t$ 从 $0$ 走到 $\pi$。求弧长。
::: solution
速率平方为 $4\cdot1^2+3^2=13$，弧长为 $\pi\sqrt{13}$。也可以由展开后的位移 $(2\pi,3\pi)$ 求得。
```check
same(sqrt((2*pi)**2+(3*pi)**2),pi*sqrt(13))
```
:::
::::

:::: exercise 环面的面积 {#ex-4-3} ★★★
设 $R>r>0$ 且 $h=R+r\cos u$。求 $X=(h\cos v,h\sin v,r\sin u)$ 在两角各转一圈时的面积。
::: solution
两个偏导向量垂直，长度为 $r$ 和 $h$。由 $R>r$ 可知 $h$ 为正。除接缝外每点恰出现一次，因为经度确定 $v$，而径向偏移与高度确定 $u$。密度为 $rh$。对 $v$ 积分贡献 $2\pi$，对 $u$ 积分 $r(R+r\cos u)$ 得 $2\pi Rr$。总面积为 $4\pi^2 Rr$。
```check
R=Symbol('R')
h=R+r*cos(u)
M=Matrix([h*cos(v),h*sin(v),r*sin(u)]).jacobian([u,v])
same(trigsimp((M.T*M)[0,0]),r**2)
same(trigsimp((M.T*M)[0,1]),0)
same(2*pi*integrate(r*h,(u,0,2*pi)),4*pi**2*R*r)
```
:::
::::

## 自测 {#quiz}

```quiz

? $F=0$ 说明什么？
- [x] 坐标方向垂直
- [ ] 两个偏导向量都是单位向量
- [ ] 面积密度为零
> 混合系数是点积。

? 曲面面积元中 $du\,dv$ 前的因子是什么？
- [ ] $EG$
- [ ] $E+G$
- [x] $\sqrt{EG-F^2}$
> 它是叉积的模长。

? 单位球面上 $\alpha=\pi/3$ 的球冠面积是多少？
- [ ] $2\pi$
- [x] $\pi$
- [ ] $4\pi$
> 利用 $\cos(\pi/3)=1/2$。
```
