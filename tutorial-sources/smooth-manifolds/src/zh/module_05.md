---
title: 余切向量与微分形式
part: 2
minutes: 80
needs: 切空间、线性泛函与行列式
lead: 速度告诉你怎样移动，温度计读数的变化率则线性依赖于这个速度。学习怎样沿映射拉回这些测量，再用类似方法测量有向面积。
goals:
  - 在两个坐标系中计算余切向量分量
  - 用楔积构造交替形式
  - 拉回微分形式并解释雅可比行列式的符号
---

## 与速度对偶的测量 {#covector}

一点 $p$ 处的**余切向量**是线性泛函 $T_pM\to\mathbb R$。这些泛函组成**余切空间** $T_p^*M$。光滑函数的微分 $df_p$ 是余切向量，因为 $df_p(v)=v(f)$ 线性依赖于 $v$。这里不需要定义角度或长度。

在坐标卡中，坐标函数的微分满足 $dx^i(\partial_j)=\delta^i_j$，即 $i=j$ 时为一，否则为零。它们组成对偶基。**一形式**是光滑变化的余切向量。局部写成 $\alpha=\sum_i a_i\,dx^i$，其中 $a_i$ 为光滑函数。若 $v=\sum_i v^i\partial_i$，则 $\alpha(v)=\sum_i a_i v^i$。

对坐标变换 $z=T(x)$，令 $J=DT$。速度列满足 $v_z=Jv_x$。为使标量 $\alpha(v)$ 不变，同一余切向量的分量列必须满足 $a_x=J^\top a_z$，即 $a_z=J^{-\top}a_x$。逆转置来自对偶关系。

::: example 拉伸刻度
在直线上取 $z=2x$。则 $\partial_x=2\partial_z$，而 $dx=dz/2$。若速度在 $x$ 中分量为三，在 $z$ 中就是六。一形式 $5\,dx$ 的 $z$ 坐标系数为 $5/2$。测量值仍为十五。
```check
same(Rational(5,2)*6,5*3)
```
:::

再看一个混合两个坐标的变换 $z^1=x^1+2x^2$、$z^2=x^2$。速度 $(0,1)$ 变成 $(2,1)$。用 $dx^1$ 测这个速度，结果为零。由于 $dx^1=dz^1-2\,dz^2$，它的新分量列是 $(1,-2)$，读数仍为 $2-2=0$。若误将速度的变换公式用于余切向量，就会得到 $(1,0)$ 和错误的读数二。

## 有向测量 {#wedge}

**微分 $k$ 形式**在每一点给出切空间上的交替 $k$ 重线性泛函，其局部坐标系数光滑。交替性指两个输入相等时取值为零。把重复的输入 $v+w$ 按多重线性展开，就能推出交换两个输入会变号。零形式就是光滑函数。

对余切向量 $\alpha_1,\ldots,\alpha_k$，定义它们的**楔积**作用在向量 $v_1,\ldots,v_k$ 上的值为以 $\alpha_i(v_j)$ 为元素的矩阵的行列式。对两个一形式，结果为

$$
\begin{aligned}
(\alpha\wedge\beta)(v,w)
&=\alpha(v)\beta(w)\\
&\quad-\alpha(w)\beta(v).
\end{aligned}
$$

在平面上，$dx\wedge dy$ 给出平行四边形的有向面积。在 $m$ 维流形的一点处，交替 $k$ 形式的一组基为

$$
dx^{i_1}\wedge\cdots\wedge dx^{i_k},
\quad 1\le i_1<\cdots<i_k\le m.
$$

每个这样的楔积在对应的有序基向量组上取一，在其他递增序列对应的基向量组上取零。由多重线性与重排，交替泛函由这些值确定。故维数为 $\binom{m}{k}$。当 $k>m$ 时所有形式都为零。

将两个基楔积的下标列表连接起来，再双线性延拓，就得到一般楔积。该规则与所选基无关。将任意余切向量按基展开，删去含重复因子的项，所得系数恰为连接后楔积的行列式系数。故此规则在每组基中一致。楔积满足结合律，将次数为 $k$ 的一组因子移过次数为 $\ell$ 的另一组，符号为 $(-1)^{k\ell}$。

## 拉回一个形式 {#pullback}

对光滑映射 $F:M\to N$ 及 $N$ 上的 $k$ 形式 $\omega$，它在 $M$ 上的**拉回** $F^*\omega$ 先将所有输入推前再求值。

$$
\begin{aligned}
&(F^*\omega)_p(v_1,\ldots,v_k)\\
&=\omega_{F(p)}(dF_pv_1,\ldots,dF_pv_k).
\end{aligned}
$$

即使维数不同或映射不可逆，该定义仍适用。对函数有 $F^*f=f\circ F$。链式法则给出 $F^*(df)=d(f\circ F)$ 以及 $(G\circ F)^*=F^*\circ G^*$。由行列式定义，先对一形式的楔积验证再线性延拓，得到 $F^*(\alpha\wedge\beta)=F^*\alpha\wedge F^*\beta$。

对 $F(r,\theta)=(r\cos\theta,r\sin\theta)$，代入

$$
\begin{aligned}
F^*dx&=\cos\theta\,dr-r\sin\theta\,d\theta,\\
F^*dy&=\sin\theta\,dr+r\cos\theta\,d\theta.
\end{aligned}
$$

作楔积得 $F^*(dx\wedge dy)=r\,dr\wedge d\theta$。等维时，坐标体积形式拉回后的系数是带符号的雅可比行列式。反转两个源变量的次序就会使它变号。

::: compute 在两个箭头上验证拉回公式
固定 $(r,\theta)$，将两个参数速度推前到平面中。比较其有向面积与原有向面积的 $r$ 倍。
```python
from math import sin, cos

def area(v, w):
    return v[0]*w[1] - v[1]*w[0]

def push(v, r, t):
    a, b = v
    return (a*cos(t)-b*r*sin(t), a*sin(t)+b*r*cos(t))

v, w = (2, -1), (1, 3)
for r, t in ((1, 0), (2, 0.4), (3, 1.7)):
    image = area(push(v, r, t), push(w, r, t))
    print(r, f"{image:.6f}", r*area(v, w))
```
```output
1 7.000000 7
2 14.000000 14
3 21.000000 21
```
交换这两个箭头。尽管长度没有变化，为什么符号会改变？
:::

## 练习 {#exercises}

:::: exercise 展开楔积 {#ex-5-1} ★
计算 $(2\,dx+3\,dy)\wedge(dx-4\,dy)$。
::: solution
重复因子项为零。交叉项为 $-8\,dx\wedge dy$ 及 $3\,dy\wedge dx=-3\,dx\wedge dy$。故结果为 $-11\,dx\wedge dy$。
```check
same(Matrix([[2,3],[1,-4]]).det(),-11)
```
:::
::::

:::: exercise 拉回到曲线 {#ex-5-2} ★★
对 $\gamma(t)=(2\cos t,2\sin t)$，求 $\gamma^*(x\,dy-y\,dx)$ 与 $\gamma^*(dx\wedge dy)$。
::: solution
第一个系数为 $4\cos^2 t+4\sin^2 t=4$，得到 $4\,dt$。第二个是定义在一维区域上的二形式，必为零。两个微分都变成了 $dt$ 的倍数。
```check
a=2*cos(t)
b=2*sin(t)
same(trigsimp(a*diff(b,t)-b*diff(a,t)),4)
```
:::
::::

:::: exercise 不为零的平方 {#ex-5-3} ★★★
在 $\mathbb R^4$ 中令 $\omega=dx^1\wedge dx^2+dx^3\wedge dx^4$。$\omega\wedge\omega$ 是否为零？
::: solution nocheck
两项自身的平方都因重复因子而消失。交换两个二形式的次序，需要把它们的一形式因子两两交换四次，所以交叉项相加，得到 $dx^1\wedge dx^2\wedge dx^3\wedge dx^4$ 的两倍。若形式的次数为奇数，交换两个相同的因子会使外积变号。在实数上，这就意味着该形式的外平方为零。偶数次则允许出现本例。
:::
::::

## 自测 {#quiz}

```quiz

? 对 $F:M\to N$，若原一形式定义在 $N$ 上，拉回后得到什么？
- [x] $M$ 上的一形式
- [ ] $N$ 上的一个向量
- [ ] $M$ 上的二形式
> 拉回反转映射方向并保持次数。

? 在三维流形的一点处，二形式空间的一组基由几个二形式组成？
- [ ] 一个
- [ ] 六个
- [x] 三个
> 按递增顺序选择两个不同的坐标下标。

? 一形式移过三形式时符号怎样变化？
- [ ] $+1$
- [x] $-1$
- [ ] 只由维数决定
> 交换三次给出负号。
```
