---
title: 自动微分与伴随法
part: 4
minutes: 100
needs: 模块 1 和 3、雅可比矩阵与多元链式法则
lead: 追踪扰动如何通过程序，再反向传递灵敏度。同一思想可以将标量目标所需的大量导数求解化为一次伴随求解。
goals:
  - 通过基本运算传播方向导数
  - 在共享中间变量处累加反向灵敏度
  - 对隐式定义的线性方程组的解求导并核查梯度
---

## 需要哪一种乘积 {#products}

设 $F$ 是从 $n$ 个输入到 $m$ 个输出的可微映射。雅可比矩阵 $J$ 有 $mn$ 个元素。我们往往只想知道输出沿一个输入方向 $d$ 怎样变化，或加权输出 $w^\mathsf T F$ 对每个输入的响应。这两个问题分别需要 $Jd$ 和 $J^\mathsf T w$。它们满足
$$
w^\mathsf T(Jd)=(J^\mathsf T w)^\mathsf T d .
$$
这个恒等式也可用于检验两个乘积的独立实现。**自动微分**对程序实际执行的基本运算应用链式法则。前向模式计算第一个乘积，反向模式计算第二个。两者都无需存储完整雅可比矩阵。

我们在计算得到的参数处对底层实数运算求导。浮点舍入可能影响结果。分支切换、原点处的绝对值函数或基于容差的停止判断都需要单独考虑，因为所得映射可能不光滑。

## 用数对进行前向传播 {#forward}

考虑 $z=xy$、$a=\sin z$、$b=z^2$、$\Phi=a+b+y$。每个中间值都带有一个切向量，即沿 $(x,y)+t(d_x,d_y)$ 在 $t=0$ 的导数。用上点表示这个导数。局部规则给出
$$
\dot z=yd_x+xd_y,\qquad \dot a=\cos z\,\dot z,\qquad
\dot b=2z\dot z,\qquad \dot\Phi=\dot a+\dot b+d_y .
$$
这些规则可用满足 $\epsilon^2=0$ 的**对偶数** $v+\epsilon\dot v$ 实现。两个此类表达式相乘时，$\epsilon$ 的系数正好是乘积求导法则。光滑函数可按 $f(v+\epsilon\dot v)=f(v)+\epsilon f'(v)\dot v$ 扩展。符号 $\epsilon$ 是形式代数元素，无需选择数值步长。

## 沿同一计算图反向传播 {#reverse}

对于标量输出，把中间值 $v$ 的伴随量 $\bar v$ 定义为输出对该节点的灵敏度。初始化 $\bar\Phi=1$，其余伴随量为零。节点 $c=f(a,b)$ 向 $\bar a$ 加上 $\bar c\,\partial f/\partial a$，向 $\bar b$ 加上 $\bar c\,\partial f/\partial b$。按求值次序的逆序处理节点，确保使用该节点的所有运算都已给出贡献。

在该例中，最后的加法令 $\bar a=\bar b=1$ 并给 $\bar y$ 贡献一。变量 $z$ 同时影响 $a$ 和 $b$，两项贡献需要相加，得到
$$
\bar z=\cos z+2z,\qquad
\bar x=y\bar z,\qquad
\bar y=1+x\bar z.
$$
一次反向传播就得到了完整梯度。它用到前向传播中的 $z$ 等数值，因此实现时需要保存或重新计算中间量。一个方向对应许多输出时，前向模式往往成本较低。一个输出对应许多输入时，反向模式通常更合适。

::: compute 核查三种导数计算
将前向规则实现为数对上的运算。将结果与反向传播所得梯度和给定方向向量的内积比较，再与中心差分结果比较。
```python
from math import sin, cos, isclose

def add(a,b):
    return (a[0]+b[0], a[1]+b[1])

def mul(a,b):
    return (a[0]*b[0], a[1]*b[0]+a[0]*b[1])

def sine(a):
    return (sin(a[0]), cos(a[0])*a[1])

def forward(x,y):
    z = mul(x,y)
    return add(add(sine(z), mul(z,z)), y)

def reverse(x,y):
    z = x*y
    bar_z = cos(z)+2*z
    return y*bar_z, 1+x*bar_z

def value(x,y):
    return sin(x*y)+(x*y)**2+y

x, y, dx, dy = 1.2, -0.7, 0.4, 0.9
f, tangent = forward((x,dx), (y,dy))
gx, gy = reverse(x,y)
assert isclose(tangent, gx*dx+gy*dy, abs_tol=1e-13)
print(f"{tangent:.8f}", f"{gx*dx+gy*dy:.8f}")
for h in (0.1, 0.05, 0.025, 0.0125):
    diff = (value(x+h*dx,y+h*dy)-value(x-h*dx,y-h*dy))/(2*h)
    print(h, f"{abs(diff-tangent):.9f}")
```
```output
0.08997026 0.08997026
0.1 0.007329438
0.05 0.001833403
0.025 0.000458416
0.0125 0.000114608
```
三阶方向导数有界时，中心差分的首阶误差为 $h^2$ 量级。当步长过小时，相近数相减引起的消去误差可能占主导。应检验多个方向，因为与受测方向垂直的梯度误差会通过单一方向的检验。
:::

## 求解运算的导数 {#implicit}

设参数向量 $\theta$ 决定可微矩阵 $A(\theta)$ 与右端 $b(\theta)$。在 $A$ 可逆的邻域内，方程 $A(\theta)u=b(\theta)$ 定义一个可微状态。沿方向 $d$ 对方程求导得
$$
A\dot u=\dot b-\dot A u.
$$
对标量损失 $\mathcal L(u,\theta)$，以 $g_u=\nabla_u\mathcal L$ 与 $g_\theta=\nabla_\theta\mathcal L$ 表示其偏梯度。总方向导数是 $g_u^\mathsf T\dot u+g_\theta^\mathsf T d$。求解一次伴随方程
$$
A^\mathsf T\lambda=g_u,\qquad
\dot{\mathcal L}=\lambda^\mathsf T(\dot b-\dot A u)+g_\theta^\mathsf T d .
$$
第二个恒等式由代入 $g_u=A^\mathsf T\lambda$ 得到。它一次消去了所有输入方向的 $\dot u$。当 $A$ 固定且 $b=B\theta$ 时，完整梯度是 $B^\mathsf T\lambda+g_\theta$。若损失为 $\norm{Cu-y}^2/2$，则 $g_u=C^\mathsf T(Cu-y)$。对选取传感器位置的矩阵 $C$，转置操作把残差分散回各自的网格位置。

这是精确离散方程的导数。若对提前停止迭代的程序求导，结果可能不同。对于基于方程的梯度，需要同时核查正向方程与伴随方程的残差。

## 练习 {#exercises}

:::: exercise 共享输入 {#ex-7-1} ★
设 $c=x^2$ 且 $F=c^2+c$，求 $x=2$ 时 $c$ 处的伴随量和对 $x$ 的导数。
::: solution
将两条路径的贡献相加，得到 $\bar c=2c+1=9$。输入导数为 $2x\bar c=36$。漏掉求和中 $c$ 的直接贡献会得到 $32$。
```check
same(diff(x**4+x**2,x).subs(x,2),36)
same((2*x**2+1).subs(x,2),9)
```
:::
::::

:::: exercise 转置不可忽略 {#ex-7-2} ★★
设 $A=\left(\begin{smallmatrix}2&1\\0&1\end{smallmatrix}\right)$、$Au=\theta$、$\mathcal L=u_1$。求关于 $\theta$ 的梯度。
::: solution
解 $A^\mathsf T\lambda=(1,0)^\mathsf T$。此时 $\lambda=(1/2,-1/2)^\mathsf T$ 就是梯度。直接求解也有 $u_1=(\theta_1-\theta_2)/2$。若在伴随方程中使用 $A$，就会漏掉第二个分量。
```check
A = Matrix([[2,1],[0,1]])
same(A.T*Matrix([S.Half,-S.Half]),Matrix([1,0]))
same(A.inv()[0,:],Matrix([[S.Half,-S.Half]]))
```
:::
::::

:::: exercise 变系数 {#ex-7-3} ★★★
令 $\theta>0$，设 $\theta u=1$、$\mathcal L=(u-y)^2/2$。用伴随法计算梯度并与直接求导比较。
::: solution
这里 $\theta\lambda=u-y$。只有 $A=\theta$ 变化，因此梯度为 $-\lambda u=-(1/\theta-y)/\theta^2$。将 $u=1/\theta$ 代入损失再求导得到相同表达式。
```check
same(diff((1/x-y)**2/2,x),-(1/x-y)/x**2)
```
:::
::::

## 自测 {#quiz}

```quiz
? 一次前向切向传播计算哪个乘积？
- [ ] $J^\mathsf T J$
- [x] $Jd$
- [ ] $J^{-1}d$
> 将所需方向作为输入切向量。

? 两个后续运算使用同一节点时应怎样处理？
- [x] 将两项贡献都加到其伴随量上。
- [ ] 只保留最后一项贡献。
- [ ] 将伴随量除以二。
> 链式法则会把所有路径的贡献相加。

? 在欧氏内积下，$Au=b$ 的伴随方程是哪一个？
- [ ] $A\lambda=b$
- [ ] $A^\mathsf T\lambda=u$
- [x] $A^\mathsf T\lambda=\nabla_u\mathcal L$
> 它从损失导数中消去状态导数。
```
