---
title: 同伦与庞加莱引理
part: 2
minutes: 90
needs: 模块 3 与积分号下求导
lead: 连续变化的映射扫出一个额外方向。沿此方向积分，就能为任意正次数的闭形式构造势形式。
goals:
  - 解释恰当形式的周期为何为零
  - 把时间变量放在首位推导同伦公式
  - 在星形区域上构造原形式
---

## 何时存在原形式 {#closed}

光滑形式 $\omega$ 若满足 $d\omega=0$，称为**闭形式**。若在同一整个区域上存在光滑形式 $\eta$ 使 $\omega=d\eta$，称为**恰当形式**，$\eta$ 是其原形式。由 $d^2=0$ 知恰当形式必闭。若 $k$ 链 $C$ 满足 $\partial C=0$，就称为**闭链**。由斯托克斯公式，
$$
\int_Cd\eta=\int_{\partial C}\eta=0.
$$
这里称沿闭链的积分为**周期**。非零周期阻碍原形式的存在。另一方面，若把闭形式沿区域内任意高一维链的边界积分，所得周期为零。闭链未必是这种链的边界。

## 多一个变量 {#homotopy}

取欧氏空间中的开集 $U,V$。光滑**同伦** $H:[0,1]\times U\to V$ 连接 $H_0(x)=H(0,x)$ 与 $H_1(x)=H(1,x)$，并假设光滑至两个端点。对 $V$ 上的 $k$ 形式 $\omega$，其中 $k\ge1$，唯一地写成
$$
H^*\omega=dt\wedge\alpha_t+\beta_t .
$$
把每个含 $dt$ 的项中的 $dt$ 移到最前面。形式 $\alpha_t,\beta_t$ 只含空间微分，次数分别为 $k-1,k$。限制到固定时刻时 $dt$ 为零，所以 $\beta_t=H_t^*\omega$。逐项积分系数定义 $K\omega=\int_0^1\alpha_t\,\dd t$。对零形式令 $Kf=0$。由光滑性和时间区间的紧性，可局部对 $x$ 在积分号下求导。

::: theorem 同伦公式
$$
H_1^*\omega-H_0^*\omega=d(K\omega)+K(d\omega).
$$
:::

::: proof
用 $d_x$ 表示空间外微分。由乘积法则与 $dt\wedge dt=0$ 得
$$
H^*(d\omega)=d(H^*\omega)
=dt\wedge(\partial_t\beta_t-d_x\alpha_t)+d_x\beta_t.
$$
负号来自移过一次 $dt$。对 $dt$ 后的系数积分，由微积分基本定理得 $K(d\omega)=\beta_1-\beta_0-d_x(K\omega)$。省略 $\alpha$ 项的同样计算适用于函数。
:::

若 $\omega$ 闭，则两个端点拉回相差恰当形式。因此在 $U$ 中每个相应维数的闭链上，二者积分相等。在容许区域内形变会保持这些读数。

## 把区域收缩到一点 {#poincare}

若开集 $U$ 包含 $a$，且对每个 $x\in U$ 包含从 $a$ 到 $x$ 的整条线段，就称它**关于 $a$ 星形**。取 $H(t,x)=a+t(x-a)$。则 $H_1$ 是恒等映射，$H_0$ 是常映射。常映射的微分为零，故当 $k>0$ 时 $H_0^*\omega=0$。同伦公式就证明了这类区域上的**庞加莱引理**。任意正次数的闭形式都以 $K\omega$ 为原形式。开集中的每一点都有一个小球邻域，故正次数的闭形式总在局部有原形式。

要取出 $\alpha_t$，在计算 $H^*\omega$ 时将时间方向放在第一位。时间方向映为 $x-a$，每个空间方向 $v_i$ 映为 $tv_i$。由多重线性得
$$
(K\omega)_x(v_1,\ldots,v_{k-1})
=\int_0^1 t^{k-1}\omega_{a+t(x-a)}(x-a,v_1,\ldots,v_{k-1})\,\dd t .
$$
对一形式，这就是从 $a$ 出发的普通线积分。对 $k=2$，因子 $t$ 必不可少。若系数是 $m$ 次齐次多项式且 $a=0$，则 $t^{m+k-1}$ 的积分贡献因子 $1/(m+k)$。

## 构造向量势 {#potential}

对 $F=(x,-y,0)$，通量形式 $\omega=x\,dy\wedge dz-y\,dz\wedge dx$ 因 $\operatorname{div}F=0$ 而闭。把径向向量 $(x,y,z)$ 代入第一个变量，再除以 $1+2$，得到
$$
K\omega=\tfrac13(2xy\,dz-xz\,dy-yz\,dx).
$$
例如其导数中 $dy\wedge dz$ 的系数是 $2x/3+x/3=x$。其余循环系数为 $-y$ 和零。因此该一形式的系数向量是旋度为 $F$ 的向量势。加上任意光滑函数 $f$ 的 $df$ 仍得到导数相同的原形式。

::: compute 径向积分可能漏掉整个场
取 $\eta=-y\,dx+x\,dy$ 与 $a=0$，每个径向积分都为零。从原点到几个不同点，分别沿直线和经过 $(x,0)$ 的折线计算读数。对这些仿射系数，中点法是精确的。
```python
from fractions import Fraction as F

def edge(a, b):
    x, y = a
    X, Y = b
    return -F(y+Y,2)*(X-x)+F(x+X,2)*(Y-y)

O = (0, 0)
for B in [(1,1), (2,-3), (-4,-2)]:
    x,y = B
    A = (x,0)
    direct = edge(O,B)
    broken = edge(O,A)+edge(A,B)
    print(B, direct, broken, broken-direct)
    assert broken-direct == x*y
```
```output
(1, 1) 0 1 1
(2, -3) 0 -6 -6
(-4, -2) 0 8 8
```
这里 $d\eta=2dx\wedge dy$。两条路径之差等于有向三角形面积的两倍。同伦公式中，整个形式都来自 $K(d\eta)$。可见必须检验闭性。
:::

## 练习 {#exercises}

:::: exercise 加权面积形式 {#ex-4-1} ★
在平面上用径向构造求 $x^2\,dx\wedge dy$ 的一个原形式。
::: solution
次数之和为四，得到 $x^2(x\,dy-y\,dx)/4$。其导数系数为 $3x^2/4+x^2/4=x^2$。
```check
same(diff(x**3/4,x)-diff(-x**2*y/4,y),x**2)
```
:::
::::

:::: exercise 更换中心 {#ex-4-2} ★★
对 $dx\wedge dy$，比较从 $(0,0)$ 与 $(a,b)$ 出发得到的径向原形式。求一个函数使其微分等于第二个原形式减第一个。
::: solution
第二个为 $((x-a)\,dy-(y-b)\,dx)/2$。相减得 $(b\,dx-a\,dy)/2=d((bx-ay)/2)$。
```check
a,b=symbols("a b")
same(diff((b*x-a*y)/2,x),b/2)
same(diff((b*x-a*y)/2,y),-a/2)
```
:::
::::

:::: exercise 沿形变拉回闭形式 {#ex-4-3} ★★★
设 $G:U\to U$ 经由到 $U$ 的映射光滑同伦于常映射。证明对 $U$ 上任意正次数闭形式 $\omega$，$G^*\omega$ 恰当。$\omega$ 自身也一定恰当吗？
::: solution nocheck
把常映射放在起点，同伦公式给出 $G^*\omega=dK\omega$。一般不能对 $\omega$ 自身下结论。在去心平面上取 $G$ 为常映射，令 $\omega=(-y\,dx+x\,dy)/(x^2+y^2)$。直接求导可知它闭，但沿单位圆的积分为 $2\pi$，故不恰当。
:::
::::

## 自测 {#quiz}

```quiz
? 哪个恒等式保证恰当形式必闭？
- [ ] 单独使用 $\partial^2=0$
- [x] $d^2=0$
- [ ] 所有次数都满足 $\star^2=1$
> 对原形式连续取两次外微分。

? 为何将 $dt$ 提到最前？
- [x] 它确定空间导数项的符号。
- [ ] 它消去端点映射。
- [ ] 它使每个形式都闭。
> 移过时间微分引入一个负号。

? 对常系数三形式，径向积分给出什么因子？
- [ ] $1$
- [ ] $1/2$
- [x] $1/3$
> 两个空间向量各贡献一个 $t$。
```
