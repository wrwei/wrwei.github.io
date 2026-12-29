---
title: 项目——变密度弦
part: 4
minutes: 130
needs: 模块 6–7、对称特征值问题与 Python 基础
lead: 构造最低振动模态的有限元近似。利用精确单元积分、已知解的均匀弦与嵌套网格，判断小数位的变化是否意味着真正的改进。
goals:
  - 从瑞利商推导局部刚度矩阵与质量矩阵
  - 证明嵌套试探空间的上界与收敛性
  - 实现反迭代并区分求解误差和近似误差
---

## 确定实验任务 {#target}

一根单位长度、单位张力的弦具有线密度 $\rho(x)=1+\beta x$。我们比较 $\beta=0$ 和 $\beta=1$。第一个是校验情形，已知最低角频率平方为 $\pi^2$。第二个情形中，估计最低角频率，检验最大位移位置偏移的预测，并与模块 7 的双正弦试探族比较。

将 $[0,1]$ 等分成 $n\ge2$ 个宽度为 $h=1/n$ 的单元，节点为 $x_i=ih$。记 $V_h$ 为各单元上线性、两端为零的连续函数空间。尽管斜率可以跳跃，每个函数都属于 $H_0^1$。在 $n-1$ 个内部节点的取值 $q_i$ 完全确定了它。令 $q_0=q_n=0$。

## 推导两种矩阵 {#elements}

在一个单元上使用 $s=(x-x_i)/h$ 和基函数 $N_0=1-s$、$N_1=s$。写成 $u_h=q_iN_0+q_{i+1}N_1$。斜率恒为 $(q_{i+1}-q_i)/h$，故局部导数能量为 $(q_{i+1}-q_i)^2/h$。相应矩阵为
$$
K_e=\frac1h\begin{pmatrix}1&-1\\-1&1\end{pmatrix}.
$$
对质量积分，记 $a=\rho(x_i)$、$b=\rho(x_{i+1})$。密度线性，故 $\rho=aN_0+bN_1$。局部矩阵的元素为 $h\int_0^1(aN_0+bN_1)N_rN_\ell\,\dd s$，其中 $r,\ell$ 在基函数下标处表示基函数编号。由于单个基函数的三次幂积分为 $1/4$，混合三次项积分为 $1/12$，
$$
M_e=\frac h{12}\begin{pmatrix}
3a+b&a+b\\
a+b&a+3b
\end{pmatrix}.
$$
把共享节点处的贡献相加，只保留内部自由行和列。整体矩阵 $K,M$ 都是对称三对角矩阵，对非零内部向量 $q$ 有
$$
q^\mathsf T Kq=\int_0^1u_h'^2\,\dd x>0,\qquad
q^\mathsf T Mq=\int_0^1\rho u_h^2\,\dd x>0.
$$
在紧椭球面 $q^\mathsf T Mq=1$ 上，两者之商有最小值 $\lambda_h$。如模块 7 那样求导得到广义特征值问题 $Kq=\lambda_h Mq$。

## 为什么加密能改善上界 {#convergence}

由于在子空间上对瑞利商精确积分，有 $\lambda_h\ge\lambda_1$，其中 $\lambda_1$ 是连续最小值。将每个单元二等分得 $V_h\subset V_{h/2}$，从而
$$
\lambda_1\le\lambda_{h/2}\le\lambda_h .
$$
用求积公式替换分母可能破坏该上界。要证明收敛，仍需说明如何逼近真实极小元。

::: proof 二阶特征值误差界
将精确第一模态 $u$ 归一化为 $\int\rho u^2=1$。由模块 7 知它为 $C^2$。令 $v$ 为其分段线性插值函数，$e=v-u$。在每个单元上，$v'$ 是 $u'$ 在该单元内的平均值。因此除节点外 $\abs{e'}\le h\norm{u''}_\infty$。从单元端点积分得 $\norm e_\infty\le h^2\norm{u''}_\infty$。特别地，$\int\rho v^2\to1$。

展开瑞利商之差。用 $e$ 检验弱方程可使交叉项相消，留下
$$
0\le\lambda_h-\lambda_1\le R[v]-\lambda_1
=\frac{\int e'^2-\lambda_1\int\rho e^2}{\int\rho v^2}
\le\frac{h^2\norm{u''}_\infty^2}{\int\rho v^2}
$$
这里要求 $h$ 充分小。所以上界以 $O(h^2)$ 的误差收敛。
:::

## 计算第一模态 {#inverse}

从非零的 $q$ 出发，反复解 $Kz=Mq$ 并用 $z/\sqrt{z^\mathsf T Mz}$ 替换 $q$。在 $M$ 内积下的标准正交特征基中，反迭代每步将第 $j$ 个模态的系数乘以 $1/\lambda_{h,j}$。对对称正定矩阵 $M^{-1/2}KM^{-1/2}$ 作对角化即可得到这样的基。若最低特征值为单特征值，则相对于第一模态，每个更高模态的系数都乘以 $\lambda_{h,1}/\lambda_{h,j}<1$。

这里第一特征值是单特征值。固定一个正特征值后，三对角方程可以根据 $q_0=0$ 和 $q_1$ 依次确定后续值，因为 $K-\lambda M$ 的每个相邻非对角元都严格为负。将每个节点值取绝对值，可以选出非负的第一模态。这样做只会使相邻差的平方不增，并使具有正相邻非对角元的质量型不减。因此内部为正的正弦初值在第一模态上的投影非零。

::: compute 组装质量矩阵的作用并求解三对角系统
在 Python 数组中保留零端点，各乘积中的端点项仅占位。核查 $\norm{Kq-\lambda Mq}_2/\norm{Kq}_2<10^{-10}$，并输出 $n$、均匀弦特征值误差，随后输出变密度弦的特征值、角频率和峰值位置。
```python
from math import pi, sin, sqrt, fsum

def dot(u,v):
    return fsum(a*b for a,b in zip(u,v))

def mass(u,beta):
    n = len(u)-1
    r = [0.0]*(n+1)
    for i in range(n):
        a, b = 1+beta*i/n, 1+beta*(i+1)/n
        r[i] += ((3*a+b)*u[i]+(a+b)*u[i+1])/(12*n)
        r[i+1] += ((a+b)*u[i]+(a+3*b)*u[i+1])/(12*n)
    r[0] = r[n] = 0.0
    return r

def inverse_stiffness(r):
    n = len(r)-1
    d, y = [2.0]*(n+1), [v/n for v in r]
    for i in range(2,n):
        d[i] -= 1/d[i-1]
        y[i] += y[i-1]/d[i-1]
    u = [0.0]*(n+1)
    for i in reversed(range(1,n)):
        u[i] = (y[i]+u[i+1])/d[i]
    return u

def mode(n,beta):
    u = [0.0]+[sin(pi*i/n) for i in range(1,n)]+[0.0]
    for _ in range(60):
        z = inverse_stiffness(mass(u,beta))
        length = sqrt(dot(z,mass(z,beta)))
        u = [a/length for a in z]
    v = mass(u,beta)
    w = [0.0]+[n*(2*u[i]-u[i-1]-u[i+1]) for i in range(1,n)]+[0.0]
    lam = dot(u,w)/dot(u,v)
    residual = sqrt(fsum((a-lam*b)**2 for a,b in zip(w,v))/dot(w,w))
    peak = max(range(n+1),key=u.__getitem__)/n
    return lam, residual, peak

for n in (4,8,16,32,64,128):
    uniform, r0, _ = mode(n,0)
    lam, r, peak = mode(n,1)
    assert max(r0,r) < 1e-10
    print(n, f"{uniform-pi*pi:.7f}", f"{lam:.7f}",
          f"{sqrt(lam):.7f}", f"{peak:.5f}")
```
```output
4 0.5170376 6.8974879 2.6263069 0.50000
8 0.1274763 6.6345462 2.5757613 0.50000
16 0.0317493 6.5698591 2.5631736 0.50000
32 0.0079297 6.5537566 2.5600306 0.53125
64 0.0019820 6.5497353 2.5592451 0.53125
128 0.0004955 6.5487303 2.5590487 0.52344
```
:::

## 报告证据 {#report}

二等分网格时，均匀弦误差约降为四分之一。对 $\rho=1+x$，最后两次特征值差约为 $0.00402$ 和 $0.00101$，也符合二阶误差首项的预期。最细网格的角频率估计约为 $2.55905$。峰值位置在 $0.52$ 附近，位于中点右侧，但节点峰值受网格分辨率限制。

模块 7 用两个正弦模态得到 $6.5484587$，比 $128$ 个单元的结果 $6.5487303$ 更紧。这与单调性并不矛盾，因为两个试探空间互不包含。把循环扩展到 $256$ 和 $512$ 个单元，分别得到 $6.5484791$ 和 $6.5484162$，分段线性族最终改善了双正弦试探结果。

小残差检验代数特征对，网格加密研究检验近似空间。上界证明假设精确算术和精确积分。打印出的舍入值是估计值，没有使用区间算术认证末位数字。报告中请比较两种试探函数族所得的最佳上界，再取 $\rho=1+x/2$ 重复实验，用瑞利商解释变化方向。

## 练习 {#exercises}

:::: exercise 一个自由节点 {#ex-8-1} ★
取 $n=2$，求 $\rho=1$ 和 $\rho=1+x$ 时的离散第一特征值。
::: solution
取内部值为一。斜率大小为二，得 $q^\mathsf T Kq=4$。均匀密度下帐篷函数的平方积分为 $1/3$。由对称性，乘上权重 $1+x$ 会使其变为原值的 $3/2$，即 $1/2$。特征值分别为 $12$ 和 $8$。
```check
mass = integrate((2*x)**2,(x,0,S.Half))+integrate((2-2*x)**2,(x,S.Half,1))
weighted = integrate((1+x)*(2*x)**2,(x,0,S.Half))+integrate((1+x)*(2-2*x)**2,(x,S.Half,1))
same(4/mass,12)
same(4/weighted,8)
```
:::
::::

:::: exercise 会误导判断的求积公式 {#ex-8-2} ★★
对相同的均匀双单元帐篷函数，用节点上的复合梯形法替代位移平方的积分。所得商是否仍为上界？
::: solution
近似质量为 $1/2$，而精确值为 $1/3$，所以商为 $8<\pi^2$。这已不再是试探函数精确的连续瑞利商，原来的上界论证不再适用。
```check
same(4/S.Half,8)
holds(8<pi**2)
```
:::
::::

:::: exercise 均匀网格的精确公式 {#ex-8-3} ★★★
对均匀密度，利用 $q_i=\sin(i\pi h)$ 推导离散第一特征值的精确公式与误差首项。
::: solution
由 $q_{i-1}+q_{i+1}=2\cos(\pi h)q_i$，刚度矩阵使向量乘以 $2(1-\cos(\pi h))/h$，质量矩阵使它乘以 $h(2+\cos(\pi h))/3$。该内部正向量与非负第一模态的质量内积非零，因此属于第一特征空间。相除得到
$$
\lambda_h=\frac{6(1-\cos(\pi h))}{h^2(2+\cos(\pi h))}
=\pi^2+\frac{\pi^4}{12}h^2+O(h^4).
$$
正的首项系数与上界性质一致。
```check
exact = 6*(1-cos(pi*h))/(h**2*(2+cos(pi*h)))
same(series(exact,h,0,4).removeO(),pi**2+pi**4*h**2/12)
same(integrate((1-x)**3,(x,0,1)),Rational(1,4))
same(integrate(x*(1-x)**2,(x,0,1)),Rational(1,12))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为何这里的离散最小值在精确算术下是上界？
- [ ] 试探空间包含每条光滑曲线。
- [x] 在较小的容许空间上最小化精确瑞利商。
- [ ] 每个三对角矩阵都给出上界。
> 限制可行集不能降低下确界。

? 一次反迭代中出现哪个线性方程组？
- [ ] $Mz=Kq$
- [ ] 对每个质量矩阵都用 $Kz=q$
- [x] $Kz=Mq$
> 归一化前，这一步将每个模态乘以其特征值的倒数。

? 相对特征对残差很小直接检验了什么？
- [x] 与离散矩阵方程的符合程度
- [ ] 与连续解完全相符
- [ ] 所选物理模型的准确性
> 要把代数核查与加密研究分开。
```
