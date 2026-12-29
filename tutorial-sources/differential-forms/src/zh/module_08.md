---
title: 缺失网格单元周围的环流
part: 4
minutes: 100
needs: 模块 5–7 与线性方程组
lead: 从边积分恢复均匀旋转项、隐藏涡旋和顶点势。然后故意引入一次测量误差，观察哪些检验能够发现它。
goals:
  - 分离局部旋度与绕孔周期
  - 恢复恰当分量并在各三角形上构造场
  - 估计测量误差的影响并检验残差
---

## 什么能产生这些读数 {#model}

设备在一个正方形障碍物周围测量线积分。两个坐标轴的网格坐标均为 $-3,-1,1,3$。挖去中央的开正方形，把剩下八个正方形都沿西南到东北的对角线平分。共有十六个顶点、二十四条水平或竖直边和八条对角线。十六个三角形每个面积为二，缺失正方形面积为四。

设读数 $A_{ab}$ 来自网格邻域上的一形式，模型为
$$
\alpha=dg+\lambda\sigma+\Gamma\tau,\qquad
\sigma=\tfrac12(x\,dy-y\,dx),\quad
\tau=\frac{-y\,dx+x\,dy}{2\pi(x^2+y^2)}.
$$
未知光滑势函数 $g$ 只贡献端点差。旋转项满足 $d\sigma=dx\wedge dy$，所以网格上各处的旋度系数都是 $\lambda$。涡旋项在这里满足 $d\tau=0$，但绕障碍物有单位周期。任务是恢复 $\lambda,\Gamma$ 以及相差一个加法常数的 $g$ 的采样值。许多光滑函数在所有顶点上取值相同，却在边上或三角形内部取值不同。

对从 $a=(x,y)$ 到 $b=(X,Y)$ 的每条有向边，记录有向面积贡献和有向转角圈数
$$
S_{ab}=\frac{xY-yX}{2},\qquad
T_{ab}=\frac{\operatorname{atan2}(xY-yX,xX+yY)}{2\pi}.
$$
由模块 2、5 知，它们是 $\sigma$ 与 $\tau$ 的精确积分。所有网格边都避开原点。例如取 $g=x^2-xy+2y$、$\lambda=2$ 和 $\Gamma=3$，有向边 $(-1,-1)\to(1,-1)$ 的读数为 $2+2\cdot1+3/4=19/4$。

## 先读取两条边界 {#periods}

记外边界和内边界的读数为 $C_o,C_i$，**都按逆时针计算**。保留网格的边界对内圈使用相反符号。由斯托克斯公式，所有面边界和相加得 $C_o-C_i=32\lambda$。内圈的各段势差首尾相接，求和后恰好抵消，面积贡献为四，绕数为一。因此
$$
C_o=36\lambda+\Gamma,\qquad C_i=4\lambda+\Gamma,\qquad
\lambda=\frac{C_o-C_i}{32},\quad
\Gamma=C_i-4\lambda .
$$
$C_i$ 的公式直接使用了角度测量。若把缺失正方形补上再对涡旋应用斯托克斯公式，就会越过奇点。对上述基准数据有 $C_o=75,C_i=11$。若把 $11$ 直接当成涡旋强度，就会把四个单位面积上的旋转也算进去。

## 余项能否用单个势函数解释 {#test}

令 $B_{ab}=A_{ab}-\lambda S_{ab}-\Gamma T_{ab}$。按构造，$B$ 的两个边界和为零。接下来检验**每个**三角形。在所提模型下，它原来的边界和必须为 $2\lambda$，所以 $B$ 沿该三角形边界之和必须为零。

::: proof 边数据的充分条件
若 $B$ 在各三角形上边界和都为零，将每个正方形内的两个边界和相加，就消去对角线。由内边界方程，缺失的正方形也有零边界和。在所得完整矩形网格上，由模块 6 存在顶点值 $g_a$，使水平与竖直边都满足 $B_{ab}=g_b-g_a$。每个三角形方程使对角线也满足同一关系。这些顶点值可由光滑函数插值，例如在张量积网格上作多项式插值，所以模型能够解释全部给定测量值。
:::

两个边界读数确定 $\lambda,\Gamma$，固定根后由连通性确定顶点值。若要在三角形内部显示分片光滑场，可用 $W_1 A$。其旋度为三角形边界和除以二。也可以用 $dW_0g$ 重建势部分，保留解析项 $\lambda\sigma+\Gamma\tau$。数据一致时，两种重建都恢复测得的积分，但在内部的值可能不同。

## 两条边界都看不见的故障 {#project}

::: compute 恢复场并引入误差
用基准势函数与参数生成测量值。仅用边界上各条边的读数恢复参数。由全部水平行和最左列组成的树重建顶点值，再用所有未使用的边检验它们。把西南正方形的对角线读数增加 $0.1$。该边既不在边界中，也不在树上。
```python
from math import atan2, pi, fsum

grid = [-3,-1,1,3]
def loop(poly):
    return list(zip(poly, poly[1:]+poly[:1]))

def pieces(a,b):
    x,y = a
    X,Y = b
    det = x*Y-y*X
    return det/2, atan2(det,x*X+y*Y)/(2*pi)

def g(a):
    x,y = a
    return x*x-x*y+2*y

triangles = []
for x in grid[:-1]:
    for y in grid[:-1]:
        if (x,y) == (-1,-1):
            continue
        a,b,c,d = (x,y),(x+2,y),(x+2,y+2),(x,y+2)
        triangles.extend([[a,b,c],[a,c,d]])

edges = {tuple(sorted(e)) for tri in triangles for e in loop(tri)}
def read(omega, a, b):
    return omega[a,b] if a < b else -omega[b,a]

def boundary(r):
    s = [x for x in grid if abs(x) <= r]
    return ([(x,-r) for x in s[:-1]]+[(r,y) for y in s[:-1]]
          + [(x,r) for x in s[:0:-1]]+[(-r,y) for y in s[:0:-1]])

def recover(A):
    def period(p):
        return fsum(read(A,a,b) for a,b in loop(p))
    outer, inner = period(boundary(3)), period(boundary(1))
    lam = (outer-inner)/32
    gamma = inner-4*lam
    B = {}
    for a,b in edges:
        S,T = pieces(a,b)
        B[a,b] = A[a,b]-lam*S-gamma*T
    values = {(-3,-3):0}
    for y in grid:
        if y > -3:
            values[-3,y] = values[-3,y-2]+read(B,(-3,y-2),(-3,y))
        for x in grid[1:]:
            values[x,y] = values[x-2,y]+read(B,(x-2,y),(x,y))
    mismatch = max(abs(B[a,b]-(values[b]-values[a])) for a,b in edges)
    bad = sum(abs(period(t)-2*lam)>1e-10 for t in triangles)
    print(f"{lam:.3f}", f"{gamma:.3f}", bad, f"{mismatch:.3f}")
    return values

A = {}
for a,b in edges:
    S,T = pieces(a,b)
    A[a,b] = g(b)-g(a)+2*S+3*T
answer = recover(A)
assert max(abs(v-g(a)+g((-3,-3))) for a,v in answer.items()) < 1e-10
A[(-3,-3),(-1,-1)] += 0.1
recover(A)
```
```output
2.000 3.000 0 0.000
2.000 3.000 2 0.100
```
各列依次为估计的旋转系数与涡旋强度、检验失败的三角形数和最大边残差。对角线读数的误差以相反的符号计入两个三角形的边界和。它们的和仍与两条边界一致。两处局部失败揭示了问题。
:::

::: widget name=loop-fault
保留基准场，在一条有向边上增加 $\eta=0.1$。预测共用这条对角线的两个三角形上的符号。将同一扰动移到内边界。为什么远离该边的面也会检验失败？最后，给一个顶点的势增加 $\eta$，同时相应改变所有相邻边。哪些读数还能分辨前后两组数据？

每个面显示其逆时针边和减去 $2\widehat\lambda$ 后的符号。橙色箭头给出被改动边的正方向。对角线在相邻两面上符号相反，两个拟合参数都不变。内边界上的正误差使 $C_i$ 增大，$\widehat\lambda$ 减小 $\eta/32$。未触及的每个面上，残量因此增加 $\eta/16$。相邻面反向经过该边，得到 $-15\eta/16$。若改的是单个顶点的势，则所有闭路上的改变量都逐项相消。单条边的读数仍会改变，沿树重建时可以看出新的相对势。
:::

## 多大的误差可以解释 {#uncertainty}

若每条边的测量误差至多为 $\varepsilon$，则由外圈十二条边和内圈四条边有 $\abs{\Delta C_o}\le12\varepsilon$、$\abs{\Delta C_i}\le4\varepsilon$。因此
$$
\abs{\Delta\lambda}\le\varepsilon/2,\qquad
\abs{\Delta\Gamma}\le4\varepsilon+4(\varepsilon/2)=6\varepsilon .
$$
三角形边界和的误差至多为 $3\varepsilon$，预测值 $2\lambda$ 的误差至多为 $\varepsilon$。若任一面残差的绝对值超过 $4\varepsilon$，就与模型和误差限不相容。满足此界只是必要条件。模型偏差可能互相抵消，而加入一组一致的顶点差可以改变恢复的势，却不改变任一闭路检验。

## 练习 {#exercises}

:::: exercise 新的边界数据 {#ex-8-1} ★
若 $C_o=-29,C_i=3$，求参数以及预测的逆时针三角形边界和。
::: solution
差为 $-32$，故 $\lambda=-1$、$\Gamma=3+4=7$，各三角形的预测和为 $-2$。
```check
same(Matrix([[36,1],[4,1]])*Matrix([-1,7]),Matrix([-29,3]))
```
:::
::::

:::: exercise 扰动一条内边 {#ex-8-2} ★★
把内圈一条边沿逆时针方向的读数增加 $\eta$，保持外圈读数不变。求两个参数的变化。
::: solution
得到 $\Delta\lambda=-\eta/32$ 与 $\Delta\Gamma=\eta+4\eta/32=9\eta/8$。一个边界误差会影响每个三角形的预测和。
```check
same(36*(-x/32)+9*x/8,0)
same(4*(-x/32)+9*x/8,x)
```
:::
::::

:::: exercise 不可检测的扰动 {#ex-8-3} ★★★
给出对 $g$ 的一种光滑修改，使某三角形内部的梯度改变，但全部三十二条边的读数不变。
::: solution nocheck
加上 $h(x,y)=(x^2-1)(x^2-9)$。它在所有网格顶点为零，在许多内部点导数非零。沿每条边积分 $dh$ 都得到两个零的差。即使测量完全精确，也只能确定相差共同常数的顶点值。
:::
::::

## 自测 {#quiz}

```quiz
? 记录的两个周期按什么方向计算？
- [x] 都按逆时针
- [ ] 都按顺时针
- [ ] 内圈顺时针，外圈逆时针
> 平衡式中的减号提供内边界符号。

? 涡旋项与均匀旋转项有什么区别？
- [ ] 没有周期。
- [ ] 每个保留的三角形都能检测其强度。
- [x] 网格上旋度为零，但绕孔有周期。
> 仅凭局部旋度测量不能恢复该系数。

? 改动后的对角线为什么逃过两条边界的检验？
- [ ] 每条对角线的积分都为零。
- [x] 它在内部，两次关联的符号相消。
- [ ] 势必为常数。
> 面边界和累加后相反的局部误差消失。
```
