---
title: 共轭梯度与预条件
part: 2
minutes: 115
needs: 模块 3、特征值与二次型
lead: 仅用算子乘积、内积和向量更新求解大型对称正定系统，理解改变坐标为何能改变迭代次数。
goals:
  - 从二次函数最小化推导共轭梯度迭代
  - 在精确算术下证明残差正交性与有限步终止性
  - 构造正定预条件子并监测独立重算的残差
---

## 将方程组转化为最小化问题 {#quadratic}

设 $A$ 为实对称正定矩阵，给定向量 $b$，令 $x_*=A^{-1}b$。求解 $Ax=b$ 等价于最小化
$$
\Phi(x)=\tfrac12x^\mathsf T Ax-b^\mathsf T x,\qquad
\Phi(x)-\Phi(x_*)=\tfrac12\norm{x-x_*}_A^2,
$$
其中 $\norm y_A^2=y^\mathsf T Ay$。展开平方并利用 $Ax_*=b$ 即可核查第二个恒等式。残差 $r=b-Ax$ 是负梯度。对任意非零方向 $p$，
$$
\Phi(x+\alpha p)=\Phi(x)-\alpha p^\mathsf T r
+\tfrac12\alpha^2p^\mathsf T Ap .
$$
最优步长是 $\alpha=p^\mathsf T r/(p^\mathsf T Ap)$。新残差 $r-\alpha Ap$ 与 $p$ 正交。若 $p^\mathsf T Aq=0$，后续沿 $q$ 的步进会保持此正交性。这类方向称为关于 $A$ **共轭**。

## 用短递推保持全部正交关系 {#cg}

由 $x_0$ 开始，取 $r_0=b-Ax_0$、$p_0=r_0$。一旦残差为零便停止。共轭梯度法即 CG 使用
$$
\begin{aligned}
\alpha_k&=\frac{r_k^\mathsf T r_k}{p_k^\mathsf T Ap_k},&
x_{k+1}&=x_k+\alpha_kp_k,\\
r_{k+1}&=r_k-\alpha_kAp_k,&
\beta_k&=\frac{r_{k+1}^\mathsf T r_{k+1}}{r_k^\mathsf T r_k},\\
p_{k+1}&=r_{k+1}+\beta_kp_k .
\end{aligned}
$$
为何只需用最近一个方向来修正？下面的证明也解释了 $\alpha_k$ 的分子。

::: proof 正交性与终止性
假设 $p_0,\ldots,p_k$ 两两共轭，且到目前为止每个 $r_j$ 都与之前的所有方向正交。在 $k=0$ 时成立。由方向递推式，截至任一步的所有残差与相应的搜索方向张成同一个空间。因此 $p_k^\mathsf T r_k=r_k^\mathsf T r_k$，只要迭代仍需进行，该值就为正。

直线最小化使 $r_{k+1}$ 与 $p_k$ 正交，共轭性使它与之前所有方向的正交性得以保持。因此它也与 $r_0,\ldots,r_k$ 正交。又有 $Ap_j=(r_j-r_{j+1})/\alpha_j$。当 $j<k$ 时由此得 $r_{k+1}^\mathsf T Ap_j=0$，所以加上 $\beta_k p_k$ 仍保持与 $p_j$ 的共轭性。当 $j=k$ 时，
$$
r_{k+1}^\mathsf T Ap_k=-\frac{\norm{r_{k+1}}^2}{\alpha_k},\qquad
p_k^\mathsf T Ap_k=\frac{\norm{r_k}^2}{\alpha_k}.
$$
所给的 $\beta_k$ 使两项相消，归纳完成。两两共轭的非零方向线性无关，因为将线性组合与其中一个方向作 $A$ 内积，就能消去其余各项，从而确定该方向的系数。在 $n$ 维空间中至多存在 $n$ 个这样的方向。经过 $n$ 步后，与它们都正交的残差在精确算术下必定为零。
:::

第 $k$ 步的迭代点在 $x_0+\operatorname{span}(p_0,\ldots,p_{k-1})$ 上最小化 $\Phi$，因为梯度与这个方向空间正交，且该二次函数严格凸。因此能量范数误差下降，尽管欧氏残差范数可能暂时增大。

## 不显式求逆地变换坐标 {#pcg}

选择对称正定预条件子 $M=LL^\mathsf T$，使求解 $Mz=r$ 成本很低。令 $x=L^{-\mathsf T}y$ 并左乘 $L^{-1}$。变换后的矩阵 $B=L^{-1}AL^{-\mathsf T}$ 仍对称正定。它在 $y$ 处的二次型等于 $A$ 在 $x$ 处的二次型。

变换后的残差为 $L^{-1}r$，其范数平方为 $r^\mathsf T M^{-1}r=r^\mathsf T z$。把 CG 映回原变量就得到**预条件共轭梯度法**。令 $z_k=M^{-1}r_k$、$p_0=z_0$ 和 $\rho_k=r_k^\mathsf T z_k$。$x,r$ 的公式不变，改用
$$
\alpha_k=\frac{\rho_k}{p_k^\mathsf T Ap_k},\qquad
\beta_k=\frac{\rho_{k+1}}{\rho_k},\qquad
p_{k+1}=z_{k+1}+\beta_kp_k .
$$
有效的 $M$ 能以适中的构造和应用成本让 $B$ 的特征值分布更加集中。例如若按二次型意义有 $cM\preceq A\preceq CM$ 且 $0<c\le C$，代入 $x=L^{-\mathsf T}y$ 得 $c\norm y^2\le y^\mathsf T By\le C\norm y^2$。因此所有特征值都落在 $[c,C]$。

## 检验对角缩放 {#experiment}

::: compute 变量尺度不同的系统
令 $T$ 为模块 3 的未缩放三对角矩阵，$S$ 为正对角矩阵，$A=STS$。取对角预条件子 $M=2S^2$ 和 $L=\sqrt2 S$，则 $B$ 恰好等于 $T/2$。选一个已知精确解，在接受递推残差给出的收敛判断前，用重新计算的 $b-Ax$ 加以确认。
```python
from math import fsum

def dot(x, y):
    return fsum(a*b for a,b in zip(x,y))

def add(x, s, y):
    return [a+s*b for a,b in zip(x,y)]

def pcg(A, b, solve_M, tol=1e-11):
    x = [0.0]*len(b)
    r = b[:]
    limit = tol*tol*dot(b,b)
    if dot(r,r) == 0:
        return x, 0
    z = solve_M(r)
    p = z[:]
    rho = dot(r,z)
    for k in range(1, 1001):
        w = A(p)
        assert dot(p,w) > 0 and rho > 0
        alpha = rho/dot(p,w)
        x = add(x, alpha, p)
        r = add(r, -alpha, w)
        if dot(r,r) <= limit:
            actual = add(b, -1, A(x))
            if dot(actual,actual) <= limit:
                return x, k
            r = actual
            z = solve_M(r)
            p, rho = z[:], dot(r,z)
            continue
        z = solve_M(r)
        new = dot(r,z)
        p = add(z, new/rho, p)
        rho = new
    raise RuntimeError("iteration limit")

def test(s):
    def A(x):
        v = [0]+[a*t for a,t in zip(x,s)]+[0]
        return [t*(2*v[i]-v[i-1]-v[i+1]) for i,t in enumerate(s,1)]
    def diagonal(r):
        return [a/(2*t*t) for a,t in zip(r,s)]
    b = A([1.0]*len(s))
    for solve_M in (lambda r: r, diagonal):
        x, steps = pcg(A,b,solve_M)
        print(steps, max(abs(t-1) for t in x) < 1e-6)

test([1]*16)
test([2**(i//2) for i in range(16)])
```
```output
8 True
8 True
31 True
16 True
```
第一对使用 $S=I$，因此预条件子只给每个残差乘同一个常数。第二对检验逐渐增大的尺度。舍入会破坏精确共轭性，使步数超出维度。浮点求值方式不同，计数也可能变化。还需比较经核查的残差与总成本。
:::

## 练习 {#exercises}

:::: exercise 第一步 {#ex-4-1} ★
取 $A=\operatorname{diag}(1,4)$、$b=(1,1)^\mathsf T$、$x_0=0$。求 $\alpha_0,x_1,r_1$，并验证残差与 $p_0$ 正交。
::: solution
有 $p_0=r_0=b$，故 $\alpha_0=2/5$、$x_1=(2/5,2/5)^\mathsf T$ 且 $r_1=(3/5,-3/5)^\mathsf T$。残差各分量之和为零。
```check
A = diag(1,4)
rhs = Matrix([1,1])
alpha = rhs.dot(rhs)/rhs.dot(A*rhs)
same(alpha,Rational(2,5))
res = rhs-alpha*A*rhs
same(res,Matrix([3,-3])/5)
same(res.dot(rhs),0)
```
:::
::::

:::: exercise 理想预条件子 {#ex-4-2} ★★
证明若 $r_0\ne0$，则 $M=A$ 一步就给出解。为何这通常不适合作为实际算法？
::: solution nocheck
此时 $p_0=A^{-1}r_0=x_*-x_0$。由 $Ap_0=r_0$ 得步长为一。计算 $p_0$ 已经需要求解以 $A$ 为系数的方程组，因此应用这个预条件子本身就和求解原问题一样困难。
:::
::::

:::: exercise 增大的残差 {#ex-4-3} ★★★
取 $A=\operatorname{diag}(1,100)$、$b=(10,1)^\mathsf T$ 与 $x_0=0$。证明经过一步 CG，目标函数虽下降，欧氏残差范数却增大。
::: solution
步长为 $101/200$。新残差为 $(4.95,-49.5)^\mathsf T$，范数平方大于 $101$。沿所选直线，$\Phi$ 降低 $(p_0^\mathsf T r_0)^2/(2p_0^\mathsf T Ap_0)=101^2/400$。
```check
A = diag(1,100)
rhs = Matrix([10,1])
alpha = rhs.dot(rhs)/rhs.dot(A*rhs)
res = rhs-alpha*A*rhs
same(alpha,Rational(101,200))
same(res,Matrix([99,-990])/20)
holds(res.dot(res)>101)
same(alpha*rhs.dot(rhs)-alpha**2*rhs.dot(A*rhs)/2,Rational(101**2,400))
```
:::
::::

## 自测 {#quiz}

```quiz
? 什么性质保证任意非零方向上的分母 $p^\mathsf T Ap$ 为正？
- [ ] 稀疏性
- [ ] 仅对称性
- [x] 正定性
> 该二次函数在每个方向上都严格凸。

? 共轭性使后续直线最小化保持什么？
- [x] 残差与早先方向的正交性
- [ ] 恒定步长
- [ ] 对角算子
> 新修正对残差在各早先方向上的投影贡献为零。

? 浮点 CG 中适当的最终精度检验是什么？
- [ ] 任何情形迭代到维数就停止。
- [x] 重新计算 $b-Ax$ 并与适当容差比较。
- [ ] 只检查最后一次更新改变了某个分量。
> 舍入误差会使递推残差偏离真实残差。
```
