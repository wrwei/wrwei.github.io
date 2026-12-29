---
title: 复数与几何
part: 1
minutes: 50
needs: 代数、坐标与三角函数
lead: 用同一个数相乘，就能把平面上所有的点都旋转四分之一圈。研究这个运算，再用它找出复数的全部方根。
goals:
  - 利用共轭做除法并计算距离
  - 把乘法解释为旋转与伸缩
  - 用极坐标列出所有不同的方根
---

## 让平面上的点也能运算 {#arithmetic}

把点 $(x,y)$ 写作 $z=x+iy$，其中 $x,y\in\R$，且 $i^2=-1$。称 $\operatorname{Re}z=x$ 为实部、$\operatorname{Im}z=y$ 为虚部，两者都是实数。所有这些点组成复平面 $\mathbb C$。加法按分量进行，乘法则展开后把每个 $i^2$ 替换为 $-1$。

$$
(a+ib)(x+iy)=(ax-by)+i(bx+ay).
$$

特别地，$iz=-y+ix$。跟踪点 $1$ 连续乘四次 $i$ 以后的去向，得到 $1,i,-1,-i,1$。变换 $(x,y)\mapsto(-y,x)$ 把整个平面逆时针旋转 $90^\circ$。

**共轭复数** $\bar z=x-iy$ 是 $z$ 关于实轴的对称点。**模** $|z|=\sqrt{x^2+y^2}$ 是它到零的距离，因此 $|z-w|$ 衡量两点间的距离。相乘得到 $z\bar z=|z|^2$。于是对 $w\ne0$，

$$
\frac{z}{w}=\frac{z\bar w}{|w|^2}.
$$

::: example 把分母化为实数
计算 $(3+4i)/(1-2i)$ 时，分子分母同时乘以 $1+2i$。分子化为 $3+10i-8=-5+10i$，分母为 $5$，所以商是 $-1+2i$。它的模 $\sqrt5$ 等于原来两个模的比值 $5/\sqrt5$。
```check
same((3+4*I)/(1-2*I),-1+2*I)
same(Abs(-1+2*I),sqrt(5))
```
:::

后面对积分作估计时会用到两个距离不等式。三角不等式给出 $|z+w|\le|z|+|w|$。将其用于 $z=(z-w)+w$，再交换 $z,w$，得到反三角不等式

$$
\big||z|-|w|\big|\le|z-w|.
$$

## 相乘时角度相加 {#polar}

对 $z\ne0$，令 $r=|z|$，选取一个**辐角** $\theta$，即从正实轴转到 $z$ 所在方向的任一弧度角。则 $z=r(\cos\theta+i\sin\theta)$。相差 $2\pi$ 整数倍的角表示同一个方向。零没有辐角。

::: theorem 极坐标形式的乘法
模为 $r,s$、辐角为 $\theta,\phi$ 的两个非零复数之积的模为 $rs$，一个辐角为 $\theta+\phi$。
:::

::: proof
提取公因子 $rs$ 后，乘积的实部为 $\cos\theta\cos\phi-\sin\theta\sin\phi$，虚部为 $\sin\theta\cos\phi+\cos\theta\sin\phi$。用和角公式化成 $\cos(\theta+\phi)$ 和 $\sin(\theta+\phi)$。所得单位向量再伸缩 $rs$ 倍。
:::

::: widget name=complex-turn
跟踪单位圆上的蓝点 $z$ 与绿点 $(a+ib)z$。在 $a=0,b=1$ 时，像始终领先四分之一圈。换成 $a=b=1$，预测增加的角与半径。面板采用角度制，$180^\circ$ 对应于 $\pi$ 弧度。两个系数都为零时会怎样？
:::

## 解幂方程 {#roots}

若正整数 $n$ 满足 $w^n=z\ne0$，反复相乘可知 $|w|=r^{1/n}$，且对某个整数 $k$ 有 $n\arg w=\theta+2\pi k$。因此各个不同方根的辐角可取为

$$
\phi_k=\frac{\theta+2\pi k}{n},
\qquad k=0,\ldots,n-1.
$$

每个角都满足要求。相邻两角相差 $2\pi/n$，列完后下一个方向就重复第一个。若 $n\ge3$，这些方根形成正多边形的顶点。若 $z=0$，则只有一个不同的方根，即零。

::: compute 负实数的立方根
取 $-8$ 的模为 $8$，辐角为 $\pi$。Python 把虚数单位写作 1j。
```python
from cmath import rect
from math import pi

for k in range(3):
    w = rect(2, (pi + 2*pi*k)/3)
    print(round(w.real, 5), round(w.imag, 5), abs(w**3+8) < 1e-12)
```
```output
1.0 1.73205 True
-2.0 0.0 True
1.0 -1.73205 True
```
实根 $-2$ 还有两个伴随的根 $1+i\sqrt3$ 和 $1-i\sqrt3$。容许误差考虑了角度的浮点近似。
:::

## 练习 {#exercises}

:::: exercise 认出圆周 {#ex-1-1} ★
从几何上描述 $|z-2+i|=3$。点 $z=2+2i$ 在上面吗？
::: solution
差为 $z-(2-i)$，所以这是以 $(2,-1)$ 为圆心、半径为三的圆周。代入得到 $|3i|=3$，所以该点在圆周上。
```check
same(Abs((2+2*I)-2+I),3)
```
:::
::::

:::: exercise 高次幂 {#ex-1-2} ★★
用极坐标计算 $(1+i)^{10}$。
::: solution
模变为 $(\sqrt2)^{10}=32$，辐角变为 $10\pi/4=2\pi+\pi/2$，得到 $32i$。
```check
same(expand((1+I)**10),32*I)
```
:::
::::

:::: exercise 垂直平分线 {#ex-1-3} ★★★
描述所有满足 $|z-1|=|z-i|$ 的 $z$，并用代数方法验证。
::: solution
这些点到 $(1,0)$ 和 $(0,1)$ 等距。两点连线的垂直平分线是 $y=x$。等式两边平方得 $(x-1)^2+y^2=x^2+(y-1)^2$，化简为 $-2x+2y=0$。两个模都非负，平方没有引入增根。
```check
same(expand((x-1)**2+y**2-x**2-(y-1)**2),2*(y-x))
```
:::
::::

## 自测 {#quiz}

```quiz

? $\operatorname{Im}(2-3i)$ 是什么？
- [ ] $-3i$
- [x] $-3$
- [ ] $3$
> 虚部是 $i$ 的实系数。

? 哪个运算把点关于实轴反射？
- [x] $z\mapsto\bar z$
- [ ] $z\mapsto-z$
- [ ] $z\mapsto iz$
> 共轭保持实坐标，把虚坐标变号。

? 对 $z\ne0$，相邻四次方根之间的角间距是多少？
- [ ] $\pi$
- [ ] $\pi/4$
- [x] $\pi/2$
> 把一整圈四等分即可。
```
