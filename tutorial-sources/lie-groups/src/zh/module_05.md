---
title: 三维旋转
part: 3
minutes: 85
needs: 叉积、特征值与斜对称矩阵
lead: 三维旋转有一条固定轴。利用叉积求出它的指数公式，再从旋转矩阵恢复轴和角度，包含旋转半圈的特殊情形。
goals:
  - 将旋转李代数上的括号与叉积对应起来
  - 导出罗德里格斯旋转公式
  - 证明轴角表示并处理特殊角度
---

## 将向量变成生成元 {#hat}

使用右手坐标系，对列向量作主动旋转。给定 $u=(u_1,u_2,u_3)^\top$，记

$$
\widehat u=\begin{pmatrix}
0&-u_3&u_2\\
u_3&0&-u_1\\
-u_2&u_1&0
\end{pmatrix}.
$$

于是 $\widehat u\,v=u\times v$。每个三阶斜对称矩阵都由这三个独立元素确定，所以这是从 $\mathbb R^3$ 到 $\mathfrak{so}(3)$ 的线性双射。其逆称为 vee 映射。特别地 $\widehat{e_3}e_1=e_2$，从而确定了绕竖直轴正向旋转的符号。

向量三重积公式 $u\times(v\times w)=v(u\cdot w)-w(u\cdot v)$ 可按分量展开验证。减去交换 $u,v$ 后的表达式，剩下 $(u\times v)\times w$。由于对任意 $w$ 都成立，得到

$$
[\widehat u,\widehat v]=\widehat{u\times v}.
$$

对旋转 $R$，叉积满足 $R(u\times v)=(Ru)\times(Rv)$。为证明它，将两侧与 $Rw$ 取点积。左侧给出原来的混合积，右侧给出同一个行列式乘以 $\det R=1$。因 $Rw$ 遍历所有向量，两侧相等。于是 $\operatorname{Ad}_R\widehat u=\widehat{Ru}$。

## 求指数级数之和 {#rodrigues}

取单位向量 $a$，令 $K=\widehat a$。三重积公式给出 $K^2v=a(a\cdot v)-v$。故 $K^2=aa^\top-I$ 且 $K^3=-K$。在指数级数中，正奇次幂在 $K$ 与 $-K$ 间交替，正偶次幂在 $K^2$ 与 $-K^2$ 间交替。

::: theorem 罗德里格斯公式
对单位向量 $a$，绕 $a$ 旋转有向角 $\theta$ 的矩阵为

$$
e^{\theta K}
=I+\sin\theta\,K+(1-\cos\theta)K^2.
$$
:::

级数论证给出公式。要识别其运动，注意 $Ka=0$，故轴固定。对 $v\perp a$，作用化为 $v\cos\theta+(a\times v)\sin\theta$，在垂直于 $a$ 的定向平面上正是普通旋转。对一般生成元 $\widehat u$，若 $u\ne0$，取 $\theta=\|u\|$、$a=u/\|u\|$。

## 每个旋转都有轴 {#axis}

对 $R\in SO(3)$ 使用 $R-I=R(I-R^\top)$。取行列式得

$$
\det(R-I)=\det(I-R)=-\det(R-I).
$$

最后的负号来自奇数维。因此 $R-I$ 的核非零，在其中取一个单位向量 $a$。由正交性，$a^\perp$ 保持不变。因 $Ra=a$，限制在该平面上的行列式为一。在该平面的正向标准正交基下，第一列为 $(\cos\theta,\sin\theta)$，第二列必为 $(-\sin\theta,\cos\theta)$。故旋转等于 $e^{\theta\widehat a}$。必要时反转 $a$，可使 $0\le\theta\le\pi$。

由迹和反对称部分可得恢复公式。

$$
\begin{aligned}
\cos\theta&=(\operatorname{tr}R-1)/2,\\
R-R^\top&=2\sin\theta\,\widehat a.
\end{aligned}
$$

对 $0<\theta<\pi$，将第二式除以 $2\sin\theta$ 并用 vee 映射。角度为零时是恒等旋转，任意轴都可以。角度为 $\pi$ 时，反对称部分为零，但 $R+I=2aa^\top$。将 $R+I$ 的任一非零列归一化，就得到一个沿旋转轴的单位向量，其方向仅相差一个符号。靠近任一端点时，除以很小的正弦值会放大数值误差。

::: compute 绕体对角线旋转
取 $a=(1,1,1)/\sqrt3$。使用 $aa^\top v=a(a\cdot v)$，将罗德里格斯公式直接作用于向量。追踪第一个坐标向量连续三次各转 $120$ 度的结果。
```python
from math import pi, cos, sin, sqrt

def rotate(v, t):
    x, y, z = v
    k = 1/sqrt(3)
    cross = k*(z-y), k*(x-z), k*(y-x)
    axial = (x+y+z)/3
    return tuple(cos(t)*b + sin(t)*c + (1-cos(t))*axial
                 for b, c in zip(v, cross))

v = (1, 0, 0)
for j in range(3):
    v = rotate(v, 2*pi/3)
    print(j+1, tuple(round(x) for x in v))
```
```output
1 (0, 1, 0)
2 (0, 0, 1)
3 (1, 0, 0)
```
只有显示的分量被取整。尝试负角度，预测三个向量出现的顺序。
:::

## 练习 {#exercises}

:::: exercise 正向四分之一圈 {#ex-5-1} ★
写出绕 $e_3$ 旋转 $\pi/2$ 的矩阵，并将它作用于 $(2,-1,4)^\top$。
::: solution
前两个坐标按平面旋转 $(x,y)\mapsto(-y,x)$ 变换，第三个坐标保持不变。矩阵列为 $e_2,-e_1,e_3$，结果为 $(1,2,4)^\top$。
```check
R=Matrix([[0,-1,0],[1,0,0],[0,0,1]])
same((R*Matrix([2,-1,4])-Matrix([1,2,4])).norm(),0)
same(R.det(),1)
```
:::
::::

:::: exercise 隐藏的旋转轴 {#ex-5-2} ★★
映射 $(x,y,z)\mapsto(y,x,-z)$ 的行列式为一，且列标准正交。求旋转角与轴。
::: solution
迹为 $-1$，故余弦为 $-1$，转角为 $\pi$。$R+I$ 的第一列为 $(1,1,0)^\top$，因此单位轴可取 $(1,1,0)^\top/\sqrt2$。两种符号都可。
```check
R=Matrix([[0,1,0],[1,0,0],[0,0,-1]])
a=Matrix([1,1,0])/sqrt(2)
same(R.trace(),-1)
same((R+eye(3)-2*a*a.T).norm(),0)
```
:::
::::

:::: exercise 连通性 {#ex-5-3} ★★★
用轴角定理证明 $SO(3)$ 道路连通。
::: solution nocheck
把任意 $R$ 写成 $e^{\theta\widehat a}$。当 $0\le s\le1$ 时，$s\mapsto e^{s\theta\widehat a}$ 是从 $I$ 到 $R$ 的连续旋转道路。反转一条再拼接另一条即可连接任意两个旋转。无须全局连续地选轴。
:::
::::

## 自测 {#quiz}

```quiz

? $[\widehat{e_1},\widehat{e_2}]$ 对应哪个向量？
- [ ] $-e_3$
- [x] $e_3$
- [ ] $0$
> 我们的帽映射按给定顺序使用 $u\times v$。

? $SO(3)$ 中迹为三的旋转表示什么？
- [ ] 半圈旋转
- [ ] 反射
- [x] 恒等旋转
> 在 $[0,\pi]$ 内，该角的余弦为一。

? 旋转半圈时，哪个矩阵可用非零列揭示轴向？
- [x] $R+I$
- [ ] $R-R^\top$
- [ ] $R^\top R-I$
> 轴为单位向量 $a$ 时，它等于 $2aa^\top$。
```
