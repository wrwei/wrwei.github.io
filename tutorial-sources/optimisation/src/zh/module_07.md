---
title: 近端梯度法与稀疏拟合
part: 3
minutes: 85
needs: 梯度、最小二乘法及模块 2 和 6
lead: 最小二乘拟合可能给每个预测变量都赋予非零系数。加入绝对值罚项，推导能把系数精确置零的更新，再用下界判断何时停止。
goals:
  - 按变量的正负和零三种情形求解标量近端问题
  - 证明复合目标的下降不等式
  - 构造对偶可行向量并检验目标值间隙
---

## 带折点的模型 {#lasso}

给定数据矩阵 $A\in\mathbb R^{m\times n}$ 和观测向量 $b\in\mathbb R^m$，考虑 $\lambda>0$ 时的 **lasso** 目标函数

$$
F(x)=f(x)+g(x),\qquad
f(x)=\tfrac12\|Ax-b\|_2^2,\quad
g(x)=\lambda\|x\|_1=\lambda\sum_j |x_j|.
$$

这里的损失 $f$ 是残差平方和的一半。若改用平均损失，同一 $\lambda$ 下的权衡就会改变。目标函数 $F$ 连续。由于 $\|x\|_1\ge\|x\|_2$，当 $\|x\|_2$ 趋于无穷时，$F$ 也趋于无穷。因此可以把搜索限制到足够大的闭球上，保证极小点存在。若有相同的列，极小点仍可能不唯一。

光滑部分满足 $\nabla f(x)=A^\top(Ax-b)$。第二项在任一系数为零时都有折点。只在非零处对绝对值求导的方法，恰好在最想达到的点上缺少规则。

## 在更新中保留折点 {#threshold}

在当前点 $x$，选取步长 $\alpha>0$，用切平面加二次项近似光滑部分，完整保留罚项。令 $x^+$ 为下列模型关于 $z$ 的极小点。

$$
Q(z;x)=f(x)+\nabla f(x)^\top(z-x)+\frac{\|z-x\|_2^2}{2\alpha}+g(z).
$$

配方后，略去常数并乘以正常数，得到 $\|z-v\|^2/2+\alpha g(z)$，其中 $v=x-\alpha\nabla f(x)$。求该式极小点的操作称为**近端映射**。在本例中各坐标可以独立求解。

::: theorem 软阈值运算
当 $t\ge0$ 时，$(z-v)^2/2+t|z|$ 的唯一极小点为

$$
S_t(v)=\begin{cases}
v-t & v>t,\\0&-t\le v\le t,\\v+t&v<-t.
\end{cases}
$$
:::

::: proof
在正半轴上，导数为零要求 $z=v-t$，仅当 $v>t$ 时位于该半轴。负半轴上要求 $z=v+t$，适用于 $v<-t$。零点的左右导数为 $-v-t$ 和 $-v+t$，恰在 $|v|\le t$ 时夹住零。二次项带来严格凸性，保证解唯一。
:::

因此更新为 $x^+=S_{\alpha\lambda}(x-\alpha\nabla f(x))$，逐坐标应用。整段区间的输入都被映到零，因此可以产生精确的零系数。

## 每次更新后的目标值上界 {#descent}

选取 $L>0$ 使得对所有 $d$ 都有 $\|Ad\|_2^2\le L\|d\|_2^2$。若 $A\ne0$，可取 $L=\|A\|_2^2$。设 $0<\alpha\le1/L$。展开平方得 $f(x+d)=f(x)+\nabla f(x)^\top d+\|Ad\|^2/2$。于是 $F(z)\le Q(z;x)$，并在 $z=x$ 时取等号。最小化这个上界模型不会增大 $F$。

还可以得到更强的结论。前面按符号分情况的计算给出 $g$ 在 $x^+$ 处的一个次梯度 $s$，满足 $s+\nabla f(x)+(x^+-x)/\alpha=0$。将不等式 $g(z)\ge g(x^+)+s^\top(z-x^+)$ 与 $Q$ 的二次部分在 $x^+$ 处的精确展开相加，一次项抵消，得到

$$
Q(z;x)\ge Q(x^+;x)+\frac{\|z-x^+\|^2}{2\alpha}.
$$

另一方面，由 $f$ 的凸性有 $Q(z;x)\le F(z)+\|z-x\|^2/(2\alpha)$。结合以上两个界和 $F(x^+)\le Q(x^+;x)$，对于任意比较点 $z$，有

$$
F(x^+)-F(z)\le\frac{\|z-x\|^2-\|z-x^+\|^2}{2\alpha}.
$$

取 $z=x$ 可给出下降量的下界。取极小点 $z=x_*$ 并在固定步长 $\alpha$ 下求和，右侧相邻项抵消。函数值单调不增，故最后的差距不超过平均差距。对 $k\ge1$，有 $F(x_k)-F(x_*)\le\|x_0-x_*\|^2/(2\alpha k)$。

## 无须知道答案的停止证书 {#dual}

任取 $u\in\mathbb R^m$，配方得 $\|b-Ax\|^2/2\ge u^\top(b-Ax)-\|u\|^2/2$。若 $A^\top u$ 每个分量的绝对值都不超过 $\lambda$，由[绝对值函数的共轭](module_06_ZH.html#examples)得 $x^\top A^\top u\le\lambda\|x\|_1$。两式相加得到

$$
F(x)\ge b^\top u-\tfrac12\|u\|^2=:D(u).
$$

构造可行 $u$ 的一个实用办法是取残差 $r=b-Ax$，再除以 $\max(1,\|A^\top r\|_\infty/\lambda)$。间隙 $F(x)-D(u)$ 就给出目标值误差的上界。该做法适用于任意迭代点。

::: compute 精确检验每一步
取 $A=\operatorname{diag}(1,2)$、$b=(3,1/4)^\top$、$\lambda=1$。步长 $1/4$ 满足曲率界。使用分数计算，停止条件的比较也精确无误。
```python
from fractions import Fraction as Q

def soft(v, t):
    return max(0, v-t) - max(0, -v-t)

a, b = (1, 2), (3, Q(1, 4))
x, step = [Q(0), Q(0)], Q(1, 4)
for k in range(101):
    r = [bi-ai*xi for ai, bi, xi in zip(a, b, x)]
    scale = max(Q(1), *(abs(ai*ri) for ai, ri in zip(a, r)))
    u = [ri/scale for ri in r]
    assert all(abs(ai*ui) <= 1 for ai, ui in zip(a, u))
    value = sum(ri**2 for ri in r)/2 + sum(map(abs, x))
    lower = sum(bi*ui-ui**2/2 for bi, ui in zip(b, u))
    gap = value - lower
    assert lower <= Q(81, 32) <= value
    if k in (0, 1, 4) or gap <= Q(1, 10**6):
        print(k, round(float(x[0]), 7), x[1], f"{float(gap):.3e}")
    if gap <= Q(1, 10**6):
        break
    x = [soft(xi+step*ai*ri, step) for ai, xi, ri in zip(a, x, r)]
else:
    raise AssertionError("gap target missed")
```
```output
0 0.0 0 2.014e+00
1 0.5 0 1.136e+00
4 1.3671875 0 2.049e-01
26 1.9988712 0 6.768e-07
```
当 $x=(2,0)$ 时，$u=b-Ax=(1,1/4)^\top$ 可行，两个值都等于 $81/32$，故该点最优。列满秩使平方损失严格凸，所以解唯一。
:::

## 练习 {#exercises}

:::: exercise 单位矩阵的一步更新 {#ex-7-1} ★
若 $A=I$、$b=(-4,1,5)^\top$、$\lambda=2$，从任意点用步长 1 求出最优点。
::: solution
阈值运算前有 $x-(x-b)=b$。软阈值给出 $(-2,0,3)^\top$。取这个步长时，模型在每个试探点都等于原目标，故此解最优。
```check
same([max(0,v-2)-max(0,-v-2) for v in [-4,1,5]],[-2,0,3])
```
:::
::::

:::: exercise 零向量何时最优？ {#ex-7-2} ★★
证明零向量最小化 lasso 目标的充要条件是 $\|A^\top b\|_\infty\le\lambda$。
::: solution nocheck
若条件成立，$u=b$ 可行且 $D(b)=F(0)$。反之，若第 $j$ 个坐标违反条件，从零点沿符号与 $(A^\top b)_j$ 一致的第 $j$ 个坐标方向移动 $t>0$。变化量为 $t(\lambda-|(A^\top b)_j|)+t^2\|A e_j\|^2/2$，当 $t$ 足够小时为负。
:::
::::

:::: exercise 两列相同 {#ex-7-3} ★★★
令 $A=(1,1)$，只有一个观测值 $b=3$，且 $\lambda=1$。求全部解。
::: solution nocheck
令 $s=x_1+x_2$。由三角不等式，$\|x\|_1\ge|s|$，两项同号或至少一项为零时取等号。约化问题最小化 $(s-3)^2/2+|s|$，得 $s=2$。恰好所有和为 2 的非负数对都同时达到这两个下界。
:::
::::

## 自测 {#quiz}

```quiz
? $S_2(-5)$ 是多少？
- [x] $-3$
- [ ] $-7$
- [ ] $0$
> 当 $v<-t$ 时，给 $v$ 加上 $t$。

? 为何在更新中完整保留 $g$？
- [ ] 它使整个目标函数可微
- [ ] 它使步长检验变得多余
- [x] 可逐个坐标精确求出最小值，即使最小值出现在折点处也可以
> 对光滑项建立二次模型，再用近端映射处理绝对值。

? 这里哪项检验使 $D(u)$ 成为下界？
- [ ] $\|u\|_2=1$
- [x] $\|A^\top u\|_\infty\le\lambda$
- [ ] $u$ 必须非负
> 该条件保证对所有 $x$，线性项都不超过绝对值罚项。
```
