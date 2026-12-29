---
title: 项目——反演热源
part: 4
minutes: 130
needs: 模块 1、3 和 7、正弦恒等式与最小二乘
lead: 从带噪声的温度反演热源。对拟合系数作两种独立核查，并探究为什么预测温度可能比确定热源更容易。
goals:
  - 用热传导算子的特征值解释分辨率损失
  - 推导正则化估计并用伴随梯度核查
  - 用验证传感器选择正则化参数并报告独立测试误差
---

## 规划实验 {#setup}

回到区间 $(0,1)$ 上的稳态细杆 $-u''=f$，两端温度为零。正问题由热源确定温度。反问题由传感器给出的带噪声温度推断热源。传感器数量有限时，任意函数的自由度远超数据所能分辨的范围。把未知量限制为 $D$ 个振幅，
$$
f_\theta(x)=\sum_{j=1}^D\theta_j\sin(j\pi x),\qquad
u_\theta(x)=\sum_{j=1}^D\frac{\theta_j}{(j\pi)^2}\sin(j\pi x).
$$
求两次导数就能验证精确温度。热源振幅相同时，第八个模态产生的温度振幅只有第一个的 $1/64$。反演会放大该微弱信号，同时放大投影到这一模态的噪声。

选取 $N=64$ 个网格区间及 $D=8$。使用真实系数 $(1,-0.45,0.25,0,\ldots,0)$，通过**连续**公式生成模拟观测，并加入介于 $-0.0007$ 与 $0.0007$ 之间的独立均匀扰动。使用模块 1 的**离散**算子拟合，从而有意引入少量模型差异。各内部节点按下标分成以下三组。

| 角色 | 下标 | 用途 |
| --- | --- | --- |
| 训练 | $4,8,\ldots,60$ | 对每个惩罚参数拟合系数 |
| 验证 | $2,6,\ldots,62$ | 根据预测误差选择惩罚参数 |
| 测试 | $1,3,\ldots,63$ | 对选定模型评估一次 |

已知真实系数只供诊断使用。真实实验通常无法获得这些系数。

## 在模态坐标中直接求解 {#modes}

对 $1\le i<N$，令 $B_{ij}=\sin(j\pi i/N)$，用 $C$ 选取训练行。网格状态满足 $A_hu=B\theta$。在三点差分格式中应用正弦加法公式得
$$
A_h B_{\cdot j}=\lambda_j B_{\cdot j},\qquad
\lambda_j=4N^2\sin^2\!\left(\frac{j\pi}{2N}\right).
$$
预测训练温度为 $H\theta$，其中 $H=CA_h^{-1}B$。其第 $j$ 列等于 $s_j/\lambda_j$，这里 $s_j$ 包含 $k=1,\ldots,m-1$ 时的 $\sin(j\pi k/m)$，且 $m=16$。在 $1\le j<m$ 时，这些正弦采样向量彼此正交，因为它们是粗网格对称三对角算子对应不同特征值的特征向量。此外
$$
\norm{s_j}^2=\tfrac12\sum_{k=1}^{m-1}[1-\cos(2j\pi k/m)]=m/2.
$$
余弦和为 $-1$，因为补上 $k=0$ 项后就构成单位根的等比和，值为零。当 $j=m$ 时，整个采样向量会消失。传感器的位置可能让某个模态完全不可见。

对观测值 $y$ 和 $\alpha\ge0$，最小化正则化最小二乘损失
$$
\mathcal L(\theta)=\tfrac12\norm{H\theta-y}^2+\tfrac\alpha2\norm\theta^2 .
$$
令梯度为零得到 $(H^\mathsf T H+\alpha I)\widehat\theta=H^\mathsf T y$。这里训练矩阵的各列非零且正交，所以即使 $\alpha=0$，海森矩阵也正定。各分量的唯一解为
$$
\widehat\theta_j=\frac{s_j^\mathsf T y/\lambda_j}{m/(2\lambda_j^2)+\alpha}.
$$
与无惩罚估计相比，每个系数都乘以 $1/(1+2\alpha\lambda_j^2/m)$。正惩罚对观测较弱的高阶模态压缩最强。真实的高频热源也可能因此产生向零收缩的偏差。

::: widget name=source-mode
单独取一个真实系数为 $1$ 的模态，把随机噪声换成训练传感器上的可控扰动 $\delta s_j$。令 $\alpha=0$、$\delta=0.0007$，比较 $j=1$ 和 $j=8$。若两者在训练传感器上的残差都为零，估计的热源离真值各有多远？提高惩罚参数，再试 $j=16$。拟合曲线由预测的网格温度作正弦插值得到。

若 $j<16$，数据为 $y=((j\pi)^{-2}+\delta)s_j$。不加惩罚时估计为 $\lambda_j/(j\pi)^2+\lambda_j\delta$。在 $j=8$ 时首项约 $0.987$，第二项约 $0.437$。即使传感器数据完全吻合，热源误差仍可超过 $40\%$。正则化同时缩小这两项。取 $j=16$ 时，$s_j=0$ 使数据项与系数无关。此时正惩罚选出的零估计有完全不同的原因。
:::

## 另一条独立核查路径 {#adjoint}

独立于正弦响应公式实现三对角求解。对每个拟合向量先求解正向系统，将训练残差分散回网格，再求解
$$
A_h^\mathsf T z=C^\mathsf T(Cu-y),\qquad
\nabla\mathcal L=B^\mathsf T z+\alpha\theta.
$$
由于 $A_h$ 对称，可复用正向求解器。在远离解的位置通过方向有限差分核查梯度，再用这套实现检验每个拟合向量的驻值条件。由于损失为二次函数，在实数算术中，对任何非零步长，中心方向差分都是精确的。

::: compute 拟合、验证与测试
每个候选参数对应一行，依次输出 $\alpha$、训练与验证温度均方根误差，以及相对模拟真值的系数欧氏误差。最后两行依次输出选定惩罚参数与测试误差，以及选定系数。
```python
from math import pi, sin, sqrt, fsum
from random import Random

N, m, D = 64, 16, 8
interior = range(1,N)
train = list(range(4,N,4))
valid = list(range(2,N,4))
test = list(range(1,N,2))
truth = [1.0, -0.45, 0.25]+[0.0]*(D-3)
rng = Random(681)

def dot(a,b):
    return fsum(x*y for x,y in zip(a,b))

def modes(i):
    return [sin(pi*j*i/N) for j in range(1,D+1)]

def solve(f):
    d = [2.0]*(N-1)
    b = [v/N**2 for v in f]
    for i in range(1,N-1):
        d[i] -= 1/d[i-1]
        b[i] += b[i-1]/d[i-1]
    u = [0.0]*(N+1)
    for i in reversed(range(N-1)):
        u[i+1] = (b[i]+u[i+2])/d[i]
    return u

def state(t):
    return solve([dot(modes(i),t) for i in interior])

continuous = [v/(pi*j)**2 for j,v in enumerate(truth,1)]
data = [0.0]+[dot(modes(i),continuous)+rng.uniform(-0.0007,0.0007)
              for i in interior]+[0.0]
lam = [4*N**2*sin(pi*j/(2*N))**2 for j in range(1,D+1)]

def fit(alpha):
    return [fsum(modes(i)[j]*data[i] for i in train)/l /
            (m/(2*l*l)+alpha) for j,l in enumerate(lam)]

def loss_grad(t, alpha):
    u = state(t)
    r = [0.0]*(N+1)
    for i in train:
        r[i] = u[i]-data[i]
    adj = solve(r[1:-1])
    grad = [fsum(modes(i)[j]*adj[i] for i in interior)+alpha*t[j]
            for j in range(D)]
    return (dot(r,r)+alpha*dot(t,t))/2, grad

def rmse(t, which):
    u = state(t)
    return sqrt(fsum((u[i]-data[i])**2 for i in which)/len(which))

direction = [(-1)**j/(j+1) for j in range(D)]
base, delta, reg = [0.1]*D, 1e-4, 1e-5
plus = [v+delta*w for v,w in zip(base,direction)]
minus = [v-delta*w for v,w in zip(base,direction)]
fd = (loss_grad(plus,reg)[0]-loss_grad(minus,reg)[0])/(2*delta)
assert abs(fd-dot(loss_grad(base,reg)[1],direction)) < 1e-9

results = []
for alpha in (0,1e-8,1e-6,1e-5,1e-4,1e-3,1e-2):
    t = fit(alpha)
    assert max(map(abs,loss_grad(t,alpha)[1])) < 1e-11
    valid_error = rmse(t,valid)
    results.append((valid_error,alpha,t))
    source_error = sqrt(fsum((x-y)**2 for x,y in zip(t,truth)))
    print(alpha, f"{rmse(t,train):.7f}", f"{valid_error:.7f}",
          f"{source_error:.5f}")
_, alpha, t = min(results)
print(alpha, f"{rmse(t,test):.7f}")
print(*(f"{v:.4f}" for v in t))
```
```output
0 0.0002436 0.0004924 0.19298
1e-08 0.0002436 0.0004924 0.19291
1e-06 0.0002438 0.0004878 0.18603
1e-05 0.0002545 0.0004621 0.14275
0.0001 0.0004130 0.0005110 0.05518
0.001 0.0019564 0.0019889 0.14430
0.01 0.0098797 0.0096388 0.39092
1e-05 0.0005351
1.0009 -0.4399 0.2579 -0.0058 0.0424 0.0565 0.0721 -0.1000
```
:::

## 实验能说明什么 {#interpret}

对这一次生成的噪声样本，验证集选择 $\alpha=10^{-5}$。在未使用过的测试传感器上，预测误差约为 $0.000535$。前三个拟合系数接近三个非零输入。第八个系数接近 $-0.10$，尽管其真实值为零。它对温度的影响很小。

受测候选参数中，最小系数误差出现在 $10^{-4}$。按温度预测选择参数与准确恢复热源是两个不同的目标。要研究可靠性，请在新的模拟观测上重复整个选择流程，报告两种误差的分布。调整参数时始终不要使用测试值。

## 练习 {#exercises}

:::: exercise 不可见的模态 {#ex-8-1} ★
加入模态 $j=16$ 并保持训练位置不变。当正则化参数为正和为零时，分别能从这些数据中推断出关于该模态系数的哪些信息？
::: solution nocheck
它在训练点的采样为 $\sin(\pi k)=0$。无惩罚损失对该系数为常数，无法识别其值。若平方范数惩罚的系数为正，仅凭惩罚项就会选出零值。传感器并未提供真实值为零的证据。
:::
::::

:::: exercise 系数的噪声方差 {#ex-8-2} ★★
回到 $1\le j\le8$ 的情形。设各传感器噪声独立、均值为零且方差均为 $\sigma^2$。求 $\alpha=0$ 时 $\widehat\theta_j$ 的方差以及正惩罚的影响。
::: solution
无惩罚时噪声贡献为 $(2\lambda_j/m)s_j^\mathsf T\eta$，其中 $\eta$ 是噪声向量。方差为 $(2\lambda_j/m)^2\sigma^2 m/2=2\lambda_j^2\sigma^2/m$。正惩罚把它乘以 $(1+2\alpha\lambda_j^2/m)^{-2}$，同时使估计均值乘以未平方的收缩因子。
```check
ell,alpha = symbols("ell alpha", positive=True)
same((2*ell/m)**2*s**2*m/2,2*ell**2*s**2/m)
same((m/(2*ell**2))/(m/(2*ell**2)+alpha),1/(1+2*alpha*ell**2/m))
```
:::
::::

:::: exercise 即使传感器完美也可能有偏差 {#ex-8-3} ★★★
设无噪声观测来自连续公式，而拟合使用离散算子且 $\alpha=0$。对真实的单一模态 $1\le j\le8$，求恢复系数及固定 $j$、保持相同训练位置、增大 $N$ 时的首阶相对偏差。
::: solution
训练值为 $s_j\theta_j/(j\pi)^2$，所以对非零 $\theta_j$ 有 $\widehat\theta_j/\theta_j=\lambda_j/(j\pi)^2$。令 $z=j\pi/(2N)$，比值为 $(\sin z/z)^2=1-z^2/3+O(z^4)$。首阶相对偏差为 $-(j\pi)^2/(12N^2)$。让 $N$ 取 $16$ 的倍数加密，就能使传感器位置始终在网格上。
```check
same(series((sin(z)/z)**2,z,0,4).removeO(),1-z**2/3)
same(-(x*pi/(2*n))**2/3,-(x*pi)**2/(12*n**2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么高阶热源模态难以恢复？
- [x] 从热源到温度的映射 $A_h^{-1}$ 会衰减高阶模态。
- [ ] 其温度振幅按平方增长。
- [ ] 自然界中所有高阶模态都严格为零。
> 反演估计可能放大相应的测量噪声。

? 在本项目中，哪组数据用于选择惩罚参数？
- [ ] 测试传感器
- [ ] 真实热源系数
- [x] 验证传感器
> 最终测试使用另一组位置。

? 伴随计算为何可以复用状态求解器？
- [ ] 恰好有八个系数。
- [x] 离散状态算子对称。
- [ ] 测量含噪声。
> 转置矩阵等于正向矩阵。
```
