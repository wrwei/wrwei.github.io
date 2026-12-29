---
title: 单位元处的李代数
part: 2
minutes: 85
needs: 切空间、流与矩阵指数
lead: 单位元处的初速度唯一确定一个单参数子群。证明矩阵指数为什么留在群内，以及乘法怎样在切空间上给出括号运算。
goals:
  - 证明每个切向生成元取指数后都在群内
  - 由左不变向量场导出矩阵交换子
  - 在适当的范围内使用单位元附近的指数坐标
---

## 在每一点指定速度 {#left}

设 $G$ 为嵌入矩阵李群，单位元为 $I$。记 $\mathfrak g=T_IG$，即使群元素为复矩阵，这里也把它作为实向量空间。对 $X\in\mathfrak g$，用左平移给出向量场

$$
\widetilde X(g)=gX.
$$

由[模块 1](module_01_ZH.html#translations)，它处处相切。周围空间中的公式关于 $g$ 线性，故光滑。因为 $d(L_h)_g\widetilde X(g)=hgX=\widetilde X(hg)$，它是**左不变**的。反过来，每个左不变场都由其在 $I$ 处的值平移得到，故具有这个形式。

::: theorem 切向生成元给出单参数子群
若 $X\in T_IG$，则对每个实数 $t$ 有 $e^{tX}\in G$。反过来，若对充分小的 $t$ 都有 $e^{tX}\in G$，则 $X\in T_IG$。
:::
::: proof
将[局部流定理](../smooth-manifolds/module_04_ZH.html#flow)应用于光滑场 $\widetilde X$，在 $|t|$ 充分小时得到 $G$ 内曲线 $A(t)$，满足 $A(0)=I$ 且 $A'=AX$。在周围矩阵空间中对 $A(t)e^{-tX}$ 求导。两项 $AXe^{-tX}$ 与 $-AXe^{-tX}$ 抵消。因此乘积恒为 $I$，局部有 $A(t)=e^{tX}$。

对任意 $t$，选充分大的正整数 $m$ 使 $t/m$ 落在该区间内。由 $e^{tX}=(e^{(t/m)X})^m$，利用群的封闭性得全局结论。反过来，由模块 2，过 $I$ 的指数曲线初始导数为 $X$。按定义它就是切向量。
:::

从 $g$ 出发，$\widetilde X$ 的积分曲线为 $ge^{tX}$。注意左不变场的流通过在**右侧**相乘得到。光滑同态 $A:(\mathbb R,+)\to G$ 称为**单参数子群**。每个这样的同态都可写成 $A(t)=e^{tX}$，其中 $X=A'(0)$。只需对 $A(t+s)=A(t)A(s)$ 关于 $s$ 在零处求导，便得到同一个带初值 $A(0)=I$ 的微分方程。

## 为什么出现李括号？ {#bracket}

向量场括号的约定为 $[U,V]f=U(Vf)-V(Uf)$。在局部坐标中即为 $DV\,U-DU\,V$。对这里的向量场，可让括号作用于限制到 $G$ 的周围矩阵元素，必要时分成实部和虚部。因为包含映射为浸入，这些函数合起来能检测每个切向量。

映射 $g\mapsto gY$ 沿 $gX$ 的导数为 $gXY$，反向的一项为 $gYX$。因此

$$
[\widetilde X,\widetilde Y](g)=g(XY-YX).
$$

光滑向量场的括号仍是切向量场，在 $I$ 处求值就证明 $[X,Y]=XY-YX$ 属于 $\mathfrak g$。这个矩阵**交换子**双线性且反对称，并满足**雅可比恒等式**

$$
[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0.
$$

事实上 $[X,[Y,Z]]=XYZ-XZY-YZX+ZYX$。加上另外两个循环置换所得的式子，每种顺序的三重乘积都出现两次，一正一负，相互抵消。带有这种括号的实向量空间称为**李代数**。普通矩阵乘法未必保持切空间。

::: example 三个迹零方向
在 $\mathfrak{sl}(2,\mathbb R)$ 中取 $E=E_{12}$、$F=E_{21}$ 和 $H=\operatorname{diag}(1,-1)$。直接相乘得

$$
[E,F]=H,\quad[H,E]=2E,\quad[H,F]=-2F.
$$

例如 $EF=E_{11}$ 的迹为一，$FE=E_{22}$ 的迹也为一。相减之后迹为零，符合要求。
```check
Em=Matrix([[0,1],[0,0]])
Fm=Em.T
Hm=diag(1,-1)
same((Em*Fm-Fm*Em-Hm).norm(),0)
same((Hm*Em-Em*Hm-2*Em).norm(),0)
same((Hm*Fm-Fm*Hm+2*Fm).norm(),0)
```
:::

## 一套局部坐标 {#local}

由嵌入性和上述定理，指数映射限制为光滑映射 $\mathfrak g\to G$。在零处的导数为从 $\mathfrak g$ 到 $T_IG$ 的恒等映射。由[反函数定理](../smooth-manifolds/module_03_ZH.html#inverse)，在零和 $I$ 的某些邻域间它是微分同胚。选定 $\mathfrak g$ 的一组基，就可将局部逆变成一张坐标卡。

这个结论是局部的。单位角速度的平面旋转生成元的指数曲线有周期 $2\pi$，而 $GL(n,\mathbb R)$ 中行列式为负的矩阵完全不在实指数的像中。

::: compute 四次短步运动
使用上面两个剪切生成元 $E,F$。由于两者的平方都为零，其指数恰为 $I+tE$ 和 $I+tF$。计算群交换子 $C(t)=e^{tE}e^{tF}e^{-tE}e^{-tF}$，观察 $(C(t)-I)/t^2$。
```python
def mul(a, b):
    return [[sum(x*y for x, y in zip(row, col)) for col in zip(*b)]
            for row in a]

for t in (0.5, 0.125, 0.03125):
    c = [[1, 0], [0, 1]]
    for h in (t, -t):
        c = mul(c, [[1, h], [0, 1]])
        c = mul(c, [[1, 0], [h, 1]])
    print(t, [[(c[i][j]-(i == j))/t**2 for j in range(2)]
              for i in range(2)])
```
```output
0.5 [[1.25, -0.5], [0.5, -1.0]]
0.125 [[1.015625, -0.125], [0.125, -1.0]]
0.03125 [[1.0009765625, -0.03125], [0.03125, -1.0]]
```
极限矩阵的对角元为一与负一。这里从 $I$ 开始，将因子依次乘在右侧，恰为左不变场的流的次序。
:::

## 练习 {#exercises}

:::: exercise 斜对称矩阵的交换子 {#ex-3-1} ★
若 $X^\top=-X$ 且 $Y^\top=-Y$，直接证明 $[X,Y]^\top=-[X,Y]$。
::: solution nocheck
转置反转乘积顺序。因此 $(XY-YX)^\top=Y^\top X^\top-X^\top Y^\top=YX-XY$。这也独立验证了 $\mathfrak{so}(n)$ 关于括号封闭。
:::
::::

:::: exercise 第一个非零项 {#ex-3-2} ★★
将实验中的 $C(t)$ 乘开并验证极限。
::: solution
前两因子相乘，两行为 $(1+t^2,t)$ 和 $(t,1)$。右乘 $I-tE$ 使第二列变成 $(-t^3,1-t^2)^\top$。最后一个因子将第一列减去第二列的 $t$ 倍。因此

$$
\frac{C(t)-I}{t^2}=\begin{pmatrix}1+t^2&-t\\t&-1\end{pmatrix}.
$$

它趋于 $H$。
```check
M=eye(2)
for h in [t,-t]:
    M=M*(eye(2)+h*Em)*(eye(2)+h*Fm)
for value in ((M-eye(2))/t**2-Matrix([[1+t**2,-t],[t,-1]])):
    same(cancel(value),0)
```
:::
::::

:::: exercise 改用右不变场 {#ex-3-3} ★★★
若 $U_X(g)=Xg$、$U_Y(g)=Yg$，求 $[U_X,U_Y](I)$。
::: solution nocheck
对 $Yg$ 沿 $Xg$ 求导得 $YXg$。反向一项为 $XYg$。在单位元处括号为 $YX-XY=-[X,Y]$。保持向量场括号约定不变，仅更换不变场的左右侧，符号就会反转。
:::
::::

## 自测 {#quiz}

```quiz

? 从 $g$ 出发，$\widetilde X(g)=gX$ 的流是哪条曲线？
- [ ] 对每个 $g$ 都是 $e^{tX}g$
- [x] $ge^{tX}$
- [ ] 对每个 $X$ 都是 $g+tX$
> 求导得到当前矩阵右乘 $X$。

? 对每个矩阵李群，哪种代数运算都保持 $T_IG$？
- [x] $XY-YX$
- [ ] $XY$
- [ ] 对每个切向量求 $X^{-1}$
> 交换子来自两个左不变场的括号。

? $D\exp_0=I$ 保证什么？
- [ ] 每个对数的全局唯一性
- [ ] 群连通
- [x] 单位元附近存在局部光滑逆
> 在零处应用反函数定理。
```
