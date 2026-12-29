---
title: 同态与伴随作用
part: 2
minutes: 80
needs: 单参数子群、矩阵交换子与链式法则
lead: 更换坐标会对变换作共轭。先求一次微分，看生成元怎样移动，再求一次导数，恢复李括号。最后研究群映射的微分能确定什么。
goals:
  - 证明光滑群同态怎样作用于指数
  - 对共轭求微分得到伴随作用与李括号
  - 利用连通性说明微分如何确定同态
---

## 在单位元处求微分 {#hom}

设 $F:G\to H$ 为矩阵李群的光滑同态，两个李代数分别为 $\mathfrak g,\mathfrak h$。两个单位矩阵的大小可能不同。由于 $F(I_G)=I_H$，它在单位元处的微分是线性映射 $L=dF_{I_G}:\mathfrak g\to\mathfrak h$。

固定 $X\in\mathfrak g$。由于两个映射都满足相应的乘法关系，道路 $A(t)=F(e^{tX})$ 为光滑单参数子群。由链式法则，初速度为 $LX$。由[唯一性](module_03_ZH.html#left)得

$$
F(e^{tX})=e^{tLX}.
$$

这个恒等式适用于不同大小的矩阵，无须取对数。例如 $GL(n,\mathbb R)$ 上的 $F=\det$ 取值于 $GL(1,\mathbb R)$。它在单位元处的微分是迹，上式就给出模块 2 的行列式公式。

## 共轭作用于生成元 {#adjoint}

对 $g\in G$，映射 $C_g(h)=ghg^{-1}$ 是 $G$ 的光滑自同构，逆为 $C_{g^{-1}}$。它在单位元处的微分给出**伴随作用**

$$
\operatorname{Ad}_g X=gXg^{-1}.
$$

事实上，对 $ge^{tX}g^{-1}$ 在 $t=0$ 求导即可。这也说明结果属于 $\mathfrak g$。由于 $C_{gh}=C_g\circ C_h$，映射 $g\mapsto\operatorname{Ad}_g$ 是到 $\mathfrak g$ 上可逆线性映射群的同态。固定基后其矩阵元素光滑，因为乘法和求逆光滑。

现在让作共轭的群元素沿 $e^{tX}$ 变化，保持 $Y$ 固定。在零处对两个指数因子分别求导，得到无穷小作用

$$
\begin{aligned}
\operatorname{ad}_X Y
&=\left.\frac{d}{dt}\right|_{0} e^{tX}Ye^{-tX}\\
&=XY-YX=[X,Y].
\end{aligned}
$$

负号来自对逆因子求导。在任意时刻，$Z(t)=e^{tX}Ye^{-tX}$ 的导数为 $[X,Z(t)]$。在向量空间 $\mathfrak g$ 中唯一解为 $Z(t)=e^{t\operatorname{ad}_X}Y$。这里取指数的对象是 $\mathfrak g$ 上的线性算子。

::: theorem 微分保持李括号
对 $L=dF_{I_G}$ 及 $X,Y\in\mathfrak g$，有

$$
L[X,Y]=[LX,LY].
$$
:::
::: proof
由同态性质，$F\circ C_g=C_{F(g)}\circ F$。在 $I_G$ 处求微分并作用于 $Y$，得到

$$
L(\operatorname{Ad}_gY)=\operatorname{Ad}_{F(g)}LY.
$$

代入 $g=e^{tX}$ 并使用 $F(e^{tX})=e^{tLX}$。在零处求导，由无穷小作用公式得到结论。
:::

::: example 伸缩共轭
取 $D=\operatorname{diag}(1,-1)$ 和 $E=E_{12}$，有 $[D,E]=2E$。矩阵 $g=e^{tD}$ 的对角元为 $e^t,e^{-t}$。左乘将第一行乘以 $e^t$，右乘 $g^{-1}$ 将第二列乘以 $e^t$。故 $\operatorname{Ad}_g E=e^{2t}E$，与括号一致。
```check
D=diag(1,-1)
E12=Matrix([[0,1],[0,0]])
g=diag(exp(t),exp(-t))
same((D*E12-E12*D)[0,1],2)
same((g*E12*g.inv())[0,1],exp(2*t))
```
:::

## 什么时候微分就足够？ {#connected}

设两个光滑同态 $F_1,F_2:G\to H$ 在单位元处的微分相同。由第一个恒等式，它们在每个指数上取值相同。指数坐标覆盖单位元的一个邻域，故全部指数生成的子群 $K$ 包含单位元的一个开邻域 $U$。

对 $k\in K$ 的平移 $kU$ 覆盖 $K$，并且都是开集，所以 $K$ 开。由平移知每个左陪集也开，故 $K$ 的补集同样开。若 $G$ 连通，则 $K=G$。两个同态在每个有限乘积上都一致，因而处处一致。这证明了同态存在时的唯一性。从给定线性映射出发证明存在性是另一个问题。

例如，$SO(2)$ 的李代数由平面旋转生成元 $J=\left(\begin{smallmatrix}0&-1\\1&0\end{smallmatrix}\right)$ 张成。李括号恒为零，故 $J\mapsto cJ$ 总保持李括号。若它来自一个光滑同态 $SO(2)\to SO(2)$，由 $e^{2\pi J}=I$ 必有 $e^{2\pi cJ}=I$，所以 $c$ 必须是整数。反过来，当 $c$ 为整数时，幂映射 $R\mapsto R^c$ 确实可行，因为平面旋转可交换。这里的障碍来自周期，单看李括号无法发现。

::: compute 测量无穷小作用
用 $e^{tD}$ 对 $Y=E_{12}+E_{21}$ 作共轭。它的上下两个非对角元的伸缩因子互为倒数。用中心差分恢复括号。
```python
from math import exp

def entries(t):
    return exp(2*t), exp(-2*t)

for h in (0.5, 0.1, 0.01, 0.001):
    result = [(a-b)/(2*h) for a, b in zip(entries(h), entries(-h))]
    print(h, *(f"{v:.7f}" for v in result))
```
```output
0.5 2.3504024 -2.3504024
0.1 2.0133600 -2.0133600
0.01 2.0001333 -2.0001333
0.001 2.0000013 -2.0000013
```
为什么两个极限符号相反？直接检查 $DY-YD$ 的两项。
:::

## 练习 {#exercises}

:::: exercise 中心矩阵 {#ex-4-1} ★
取非零实数 $c$，计算 $\mathfrak{gl}(n,\mathbb R)$ 上的 $\operatorname{Ad}_{cI}$。
::: solution nocheck
标量矩阵与每个 $Y$ 交换，故 $cI\,Y\,(cI)^{-1}=Y$。即使作共轭的矩阵不同于 $I$，伴随作用仍是恒等映射。
:::
::::

:::: exercise 求伴随作用的矩阵 {#ex-4-2} ★★
在 $\mathfrak{sl}(2,\mathbb R)$ 的有序基 $(E_{12},D,E_{21})$ 中，求 $\operatorname{ad}_D$ 的矩阵与时刻 $t$ 的指数。
::: solution
三个括号值为 $2E_{12},0,-2E_{21}$。算子为对角矩阵，对角元为 $(2,0,-2)$。取指数后对角元为 $(e^{2t},1,e^{-2t})$。
```check
same((D*E12.T-E12.T*D)[1,0],-2)
same((g*D*g.inv()-D).norm(),0)
same((g*E12.T*g.inv())[1,0],exp(-2*t))
```
:::
::::

:::: exercise 连通性的作用 {#ex-4-3} ★★★
对 $n\ge1$，给出两个不同的光滑同态 $O(n)\to GL(1,\mathbb R)$，使它们在单位元处的微分相同。
::: solution nocheck
取恒为一的同态与行列式同态。$O(n)$ 中 $I$ 附近的行列式恒为一，因此两个微分都为零。在任一反射上它们取值不同。源空间由正负行列式对应的两个非空不交开集组成。
:::
::::

## 自测 {#quiz}

```quiz

? 光滑同态 $F$ 将 $e^{tX}$ 映到什么？
- [ ] $tLX$
- [ ] 总为 $I+tLX$
- [x] $e^{tLX}$，其中 $L=dF_I$
> 像为初速度 $LX$ 的单参数子群。

? 哪种运算给出 $\operatorname{ad}_X Y$？
- [x] $XY-YX$
- [ ] $XY+YX$
- [ ] 对每个 $X$ 都取 $XYX^{-1}$
> 在零处对 $e^{tX}$ 的共轭作用求导。

? 对连通 $G$，本课证明了哪个结论？
- [ ] 每个群元素都是单个指数
- [x] 每个元素都是有限个指数的乘积
- [ ] 每个线性映射都能积分为同态
> 指数生成的子群既开又闭。
```
