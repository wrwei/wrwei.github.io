---
title: 矩阵的幂：随时间传播的梯度与消息传递
part: 7
minutes: 80
needs: 模块 5、特征值与奇异值
lead: 研究反复乘以同一矩阵的效果，看看梯度如何沿时间反向传播，节点信息又如何沿图的边传播。
goals:
  - 用最大奇异值之积给雅可比矩阵之积定界，并解释梯度消失与梯度爆炸
  - 由 $W$ 的特征值预测 $h_{t+1}=Wh_t$ 的指数增长率，并按范数裁剪梯度
  - 构造小图的归一化邻接矩阵 $\hat A=\tilde D^{-1/2}(A+I)\tilde D^{-1/2}$，做一步传播，并说明重复传播会使特征变得平滑
---

## 多步中的增长与衰减 {#products}

循环网络在每一步使用相同的权重。因此随时间的反向传播会让梯度每一步乘以一个雅可比矩阵 $J_s=\partial h_s/\partial h_{s-1}$。设损失 $L_T$ 仅通过 $h_T$ 依赖于先前的状态。把梯度写成列向量，就有
$$
\frac{\partial\mathcal L_T}{\partial h_t}=J_{t+1}^{\mathsf T}J_{t+2}^{\mathsf T}\cdots J_T^{\mathsf T}\,\frac{\partial\mathcal L_T}{\partial h_T}.
$$
若总损失为各步损失之和，则时刻 $t$ 的梯度由该时刻的直接梯度和此后各步损失沿相应路径反传的梯度相加得到。
对线性递推 $h_{t+1}=Wh_t$，每个雅可比矩阵都是 $W$，乘积就是 $W^{\mathsf T}$ 的幂。若 $W=V\Lambda V^{-1}$ 可对角化，则 $W^k=V\Lambda^kV^{-1}$，每个特征方向按 $\lambda_i^k$ 缩放。$|\lambda_i|>1$ 的方向指数增长，$|\lambda_i|<1$ 的方向衰减。对几乎所有初始向量，最大的 $|\lambda_i|$，即**谱半径** $\rho(W)$，决定指数增长率。$\rho=1$ 时要特别小心。单位矩阵的幂有界，而 $\begin{pmatrix}1&1\\0&1\end{pmatrix}^k=\begin{pmatrix}1&k\\0&1\end{pmatrix}$ 线性增长。无论是否可对角化，都有 $\lVert W^k\rVert^{1/k}\to\rho(W)$（Gelfand 公式）。$W^{\mathsf T}$ 与 $W$ 有相同的特征值和奇异值。

在欧几里得范数下，奇异值约束每一步。由于 $\lVert Wx\rVert\le\sigma_{\max}(W)\lVert x\rVert$，$k$ 个因子之积的范数至多为 $\sigma_{\max}^k$。加上非线性后，$h_s=\phi(z_s)$，其中 $z_s=Wh_{s-1}+W_xx_s+b$。这时一步的雅可比矩阵为 $\operatorname{diag}(\phi'(z_s))\,W$，其范数至多为 $\gamma\,\sigma_{\max}(W)$，其中 $\gamma=\sup|\phi'|$：tanh 和 ReLU 为 1，逻辑斯谛 sigmoid 为 $1/4$。对 ReLU 在原点的折角，约定反向传播时取 $\phi'(0)=0$。若终点梯度有界，$\gamma\sigma_{\max}<1$ 可保证沿这一路径发生**梯度消失**。乘积发生**爆炸**的必要条件是 $\gamma\sigma_{\max}>1$，但仅凭这一点无法保证增长。当梯度确实变得巨大时，**按范数裁剪**在 $\lVert g\rVert>c$ 时把 $g$ 换成 $c\,g/\lVert g\rVert$。对于 $c>0$，这样既保留方向又限制了梯度范数。

::: example 五十步
对 $W=\operatorname{diag}(0.9,1.1)$，五十步后两个方向分别缩放 $0.9^{50}\approx0.005$ 和 $1.1^{50}\approx117$。范数为 5 的梯度 $(3,4)$ 裁剪到范数 1 后变为 $(0.6,0.8)$。
```check
rounds(Rational(9,10)**50, "0.005")
rounds(Rational(11,10)**50, "117")
g = Matrix([3, 4])
same(g.norm(), 5)
same(g/g.norm(), Matrix([Rational(3,5), Rational(4,5)]))
```
:::

## 在邻居之间求平均 {#graphs}

图神经网络用邻居更新每个节点。设有限无向简单图的邻接矩阵为 $A$（节点 $i$ 与 $j$ 相连时 $A_{ij}=1$）。加入自环 $\tilde A=A+I$，令 $\tilde D$ 为 $\tilde A$ 的行和 $\tilde d_i$ 构成的对角矩阵，再做对称归一化：
$$
\hat A=\tilde D^{-1/2}\tilde A\tilde D^{-1/2},\qquad \hat A_{ij}=\frac{\tilde A_{ij}}{\sqrt{\tilde d_i\,\tilde d_j}}.
$$
图卷积层由节点特征 $H$（每个节点一行）计算 $H'=\phi(\hat AHW)$。若权重为单位矩阵且激活函数为恒等映射，$k$ 层就相当于作用 $\hat A^k$。在连通图上，令 $v_i=\sqrt{\tilde d_i}$，则 $\hat Av=v$。为什么其他特征值的模都小于 1？考虑 $P=\tilde D^{-1}\tilde A$，它与对称矩阵 $\hat A=\tilde D^{1/2}P\tilde D^{-1/2}$ 相似。$P$ 的每一行对邻居和节点自身取平均。

取 $P$ 的一个实特征向量，选中绝对值最大的分量。取平均不会增大这个最大值，所以 $|\lambda|\le1$。要取等号，参与平均的各分量必须完全相同，其中也包括选中的分量。因此 $\lambda=1$，再由连通性将相等关系传到所有节点。于是特征值 1 只有一维特征空间。由谱定理，
$$
\hat A^kH\longrightarrow \frac{vv^{\mathsf T}}{v^{\mathsf T}v}H.
$$
各节点的极限特征都等于同一个行向量乘以该节点对应的 $\sqrt{\tilde d_i}$。这种节点特有信息的丢失称为**过平滑**。若图不连通，每个连通分量各自有这样的极限。

::: example 三个节点的路径
对路径 $1-2-3$，$\tilde A$ 的各行为 $(1,1,0)$、$(1,1,1)$ 和 $(0,1,1)$，度为 $(2,3,2)$。特征向量 $(\sqrt2,\sqrt3,\sqrt2)$ 的特征值为 1，$(1,0,-1)$ 的特征值为 $1/2$。第三个特征值为 $-1/6$。一步把特征 $x=(1,0,0)$ 变为 $(0.5,0.408,0)$；许多步后变为 $(2,\sqrt6,2)/7\approx(0.286,0.350,0.286)$。
```check
Ahat = Matrix([[Rational(1,2), 1/sqrt(6), 0], [1/sqrt(6), Rational(1,3), 1/sqrt(6)], [0, 1/sqrt(6), Rational(1,2)]])
At = Matrix([[1, 1, 0], [1, 1, 1], [0, 1, 1]])
Dm = diag(*[1/sqrt(sum(At.row(i))) for i in range(3)])
same(Dm*At*Dm, Ahat)
u1 = Matrix([sqrt(2), sqrt(3), sqrt(2)])
same(Ahat*u1, u1)
same(Ahat.trace(), 1 + Rational(1,2) - Rational(1,6))
same(Ahat.det(), 1*Rational(1,2)*(-Rational(1,6)))
same(Ahat*Matrix([1, 0, -1]), Rational(1,2)*Matrix([1, 0, -1]))
step = Ahat*Matrix([1, 0, 0])
rounds(step[1], "0.408")
limit = u1*(u1.T*Matrix([1, 0, 0]))[0]/u1.dot(u1)
same(limit, Matrix([Rational(2,7), sqrt(6)/7, Rational(2,7)]))
rounds(limit[1], "0.350")
```
:::

::: compute 增长、衰减与平滑
取一个矩阵，它的两个特征值均为 $0.5$，但最大奇异值超过 2。用它迭代 $h_{t+1}=Wh_t$，然后用路径图的 $\hat A$ 对节点特征做三十次传播。
```python
from math import sqrt

def matvec(M, v):
    return [sum(m * x for m, x in zip(row, v)) for row in M]

W = [[0.5, 2.0], [0.0, 0.5]]
h = [0.0, 1.0]
for step in range(1, 11):
    h = matvec(W, h)
    if step in (1, 2, 3, 5, 10):
        print(f"step {step}: |h| = {sqrt(h[0] ** 2 + h[1] ** 2):.4f}")

A_hat = [[1 / 2, 1 / sqrt(6), 0], [1 / sqrt(6), 1 / 3, 1 / sqrt(6)], [0, 1 / sqrt(6), 1 / 2]]
x = [1.0, 0.0, 0.0]
for k in range(1, 31):
    x = matvec(A_hat, x)
    if k in (1, 2, 5, 30):
        print(f"k={k}: " + " ".join(f"{v:.4f}" for v in x))
print("limit: " + " ".join(f"{v:.4f}" for v in (2 / 7, sqrt(6) / 7, 2 / 7)))
```
```output
step 1: |h| = 2.0616
step 2: |h| = 2.0156
step 3: |h| = 1.5052
step 5: |h| = 0.6258
step 10: |h| = 0.0391
k=1: 0.5000 0.4082 0.0000
k=2: 0.4167 0.3402 0.1667
k=5: 0.3013 0.3500 0.2701
k=30: 0.2857 0.3499 0.2857
limit: 0.2857 0.3499 0.2857
```
:::

第一次相乘使向量长度变为原来的两倍多，第二步略有下降，最终趋于零。这个 $W$ 不可对角化。若 $W$ 对称且谱半径同样为 $0.5$，则 $\sigma_{\max}=\rho$，每一步后的长度至多为前一步的 $0.5$ 倍，连短暂增长都不会出现。

## 在 AI 系列中 {#ai}

AI 系列的[模块 4](../ai/module_04_ZH.html#s4) 研究梯度消失与梯度爆炸，包括“由奇异值给出的界”和“悬崖与裁剪”。[模块 5](../ai/module_05_ZH.html#s7) 在“从消息传递到 GCN”中构建 GCN，[紧接着的一节](../ai/module_05_ZH.html#s8)解释过平滑以及“消息传递分不清什么”。

[控制理论系列的模块 7](../control/module_07_ZH.html#zoh) 每隔 $\Delta$ 秒对线性系统 $\dot x=Ax+Bu$ 采样，两次采样之间保持输入不变，得到递推 $x_{k+1}=e^{A\Delta}x_k+\bar Bu_k$。$e^{A\Delta}$ 的特征值是 $e^{\lambda\Delta}$，所以渐近稳定的系统变成谱半径小于 1 的递推。有限维线性时不变数字控制回路渐近稳定，当且仅当闭环系统的谱半径小于 1。每 0.1 s 采样一次的直流电机，特征值为 0.8185 和 0.3680，其慢模态在第 20 步降至 2% 以下（连续解约在 19.5 个采样周期时降到 2%）。若状态空间层采用可变步长 $\Delta_t$，转移矩阵 $\bar A_t=\exp(\Delta_t A)$ 就随步长改变。当 $A$ 固定时，各指数中的矩阵可交换，因此 $k$ 步的乘积等于 $\exp((\sum_{t=1}^k\Delta_t)A)$。

## 练习 {#exercises}

:::: exercise 一百步 {#ex-17-1} ★
计算 $0.95^{100}$ 和 $1.05^{100}$。沿哪个方向的梯度会趋于零？
::: solution
$0.95^{100}\approx0.0059$，$1.05^{100}\approx131.5$。特征值为 $0.95$ 的方向消失；特征值为 $1.05$ 的方向爆炸。
```check
rounds(Rational(19,20)**100, "0.0059")
rounds(Rational(21,20)**100, "131.5")
```
:::
::::

:::: exercise 裁剪梯度 {#ex-17-2} ★★
把 $g=(6,-8,0)$ 裁剪到范数 $c=5$，并检验方向不变。
::: solution
$\lVert g\rVert=10>5$，所以 $g$ 变为 $5g/10=(3,-4,0)$，它是 $g$ 的正数倍，范数为 5。
```check
g = Matrix([6, -8, 0])
same(g.norm(), 10)
clipped = 5*g/g.norm()
same(clipped, Matrix([3, -4, 0]))
same(clipped.norm(), 5)
```
:::
::::

:::: exercise 看起来一样的两个图 {#ex-17-3} ★★★
图 P 是六个节点的环；图 Q 是两个分开的三角形。给每个节点特征 1，在两个图中各做一步 $\hat A$。你发现了什么？这对消息传递意味着什么？
::: solution
两个图中每个节点都有两个邻居，所以 $\tilde d_i=3$，$\hat A$ 的每一行有三个等于 $1/3$ 的元素。每个节点的新特征都是 $1$，在两个图中都如此，做多少步都一样。每个节点都收到两条相同的消息。所以无论共享权重和逐点非线性是什么，每层更新后，十二个节点的特征都相同，只依赖这些节点特征的多重集的读出都无法区分 P 和 Q。虽然 Q 有三角形，但两图在这些更新中都收到相同的邻居消息。一维 Weisfeiler–Lehman 颜色细化算法也有此局限。
```check
def ahat(edges, n):
    At = eye(n)
    for i, j in edges:
        At[i, j] = At[j, i] = 1
    Dm = diag(*[1/sqrt(sum(At.row(i))) for i in range(n)])
    return Dm*At*Dm
P = ahat([(i, (i + 1) % 6) for i in range(6)], 6)
Q = ahat([(0, 1), (1, 2), (2, 0), (3, 4), (4, 5), (5, 3)], 6)
ones6 = Matrix([1]*6)
same(P*ones6, ones6)
same(Q*ones6, ones6)
same(P**3*ones6, Q**3*ones6)
```
:::
::::

## 自测 {#quiz}

```quiz
? 对满足 $\rho(W)\ne1$ 的递推 $h_{t+1}=Wh_t$，对于典型的初始值，什么决定 $h_t$ 最终增长还是衰减？
- [x] $W$ 的最大 $|\lambda_i|$，即谱半径
- [ ] $W$ 的最小特征值
- [ ] $W$ 的迹
> 对几乎所有初始向量，谱半径决定长期的指数增长率。若初始向量落在增长较慢的不变子空间中，增长率可能不同。

? 按范数裁剪梯度改变了什么？
- [ ] 它的方向
- [x] 只改变它的长度，并且只在长度超过阈值时
- [ ] 每个坐标的符号
> 当 $\lVert g\rVert>c$ 时，$g$ 变为 $c\,g/\lVert g\rVert$。

? 为什么叠加许多求平均的层会在连通图上损害图网络的表现？
- [x] 反复求平均会使每个节点的特征趋向按加入自环后的度数的平方根缩放的共同特征模式
- [ ] 权重总会爆炸
- [ ] 图会丢失边
> $\hat A^kH$ 趋向于在特征值为 1 的特征向量上的投影。
```
