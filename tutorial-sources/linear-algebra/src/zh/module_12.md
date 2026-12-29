---
title: 低秩逼近与主成分分析
part: 3
minutes: 95
needs: 模块 8、10 和 11
lead: 压缩一个矩阵，推导主成分分析，并用手算和 Python 检验完整的重构过程。
goals:
  - 预测截断 SVD 的误差
  - 将数据中心化并找到主成分方向
  - 重构数据并判断改变特征单位的影响
---

## 保留最强的方向 {#low-rank}

Frobenius 范数 $\|A\|_F$ 是所有元素平方和的平方根。对 $0\le k\le\operatorname{rank} A$，截断 $A_k=\sum_{i=1}^k\sigma_i\mathbf u_i\mathbf v_i^\mathsf T$ 保留最大的 $k$ 个奇异值。左乘正交矩阵保持各列的长度，右乘正交矩阵保持各行的长度。因此两种操作都保持 Frobenius 范数。在奇异向量坐标下就得到
$\|A-A_k\|_F^2=\sum_{i>k}\sigma_i^2$。截断在秩不超过 $k$ 的矩阵中达到最小的 Frobenius 范数误差。

为说明最优性，设候选矩阵 $B$ 的秩至多为 $k$，令 $P$ 为到其列空间的正交投影。由于 $PB=B$，可以将 $A-B$ 的每一列分解成两个正交分量。将各列的长度平方相加，得到
$\|A-B\|_F^2=\|(I-P)A\|_F^2+\|PA-B\|_F^2$。
若限定 $B$ 的列都在给定子空间内，取 $B=PA$ 就能使误差最小。第一项等于 $\|A\|_F^2-\|PA\|_F^2$，因此要让投影保留尽可能多的能量。

设 $A$ 有 $m$ 行，将左奇异向量补成 $\mathbb R^m$ 的一组标准正交基，对超过矩阵秩的下标令 $\sigma_i=0$。在奇异向量坐标下，
$\|PA\|_F^2=\sum_{i=1}^m \sigma_i^2\|P\mathbf u_i\|^2$。
每个权重 $\|P\mathbf u_i\|^2$ 都在 $[0,1]$ 内。为求权重之和，取 $P$ 的值域的一组标准正交基。每个基向量对总和的贡献等于它在所有 $\mathbf u_i$ 方向上的坐标平方和，即 $1$。因此权重之和为 $\operatorname{rank}P\le k$。把权重从较小的奇异值移到较大的奇异值会增加加权和，所以最大值为 $\sum_{i=1}^k\sigma_i^2$。投影到前 $k$ 个左奇异向量张成的子空间就能达到这个上界，此时 $PA=A_k$。

::: example 截断处的奇异值相等
当 $A=I_2$ 且 $k=1$ 时，取 $\operatorname{diag}(1,0)$ 或 $\operatorname{diag}(0,1)$，平方误差都是 $1$。最佳逼近可以不唯一。
```check
for projection12 in (diag(1,0),diag(0,1)):
    same(sum(v**2 for v in diag(1,1)-projection12),1)
```
:::

::: widget name=truncation
增加保留的秩。将重构矩阵与原始矩阵进行比较，并注意每个被丢弃的奇异值所贡献的误差。
:::

## 找出样本方差最大的方向 {#pca}

将 $m>1$ 个观测值作为行存储。通过减去每一列的均值，得到中心化矩阵 $X$。其样本协方差矩阵为 $C=X^\mathsf TX/(m-1)$。一个单位方向 $\mathbf v$ 给出得分 $X\mathbf v$，其样本方差为 $\mathbf v^\mathsf TC\mathbf v$。在特征向量坐标下，这相当于协方差特征值的加权平均。最大值为最大的特征值。每次只在与已选方向都垂直的单位方向中最大化投影方差，就能依次得到其余主成分。

因此，$X$ 的前 $k$ 个右奇异向量张成一个主子空间。将这些方向排成矩阵 $V_k$ 的各列。构造得分矩阵 $XV_k$，即可将中心化后的观测值重构为 $XV_k V_k^\mathsf T$。加回均值，就能在原坐标系中表示重构结果。协方差矩阵的特征值由奇异值的平方除以 $m-1$ 得到。若特征数多于观测数，还要用零补足剩余的特征值。若总方差为正，一个主成分的方差解释比例就是其对应特征值除以全部特征值之和。

::: example 四个中心化的观测值
取 $(3,0),(-3,0),(0,1),(0,-1)$。两个均值都是零。散布矩阵 $X^\mathsf TX$ 的对角线元素为 $18,2$，非对角线元素为零。第一主成分沿第一个坐标轴，解释 $18/(18+2)=9/10$ 的方差。只用第一主成分重构时，最后两个观测值都被映到原点。重构误差的平方为 $2$。
```check
X12=Matrix([[3,0],[-3,0],[0,1],[0,-1]])
P12=diag(1,0)
same(X12.T*X12,diag(18,2)); same(Rational(18,20),Rational(9,10))
same(sum(v**2 for v in X12-X12*P12),2)
```
:::

主成分分析（PCA）依赖于单位。将一列数据从米换算为毫米，方差的数值会乘以 $1000^2$。当你想比较非常量特征的相对变化时，应进行标准化。若重视偏差的绝对大小，则保留原来的物理单位。方差解释比例衡量的是所选坐标下的重构效果，因此应分别评估预测或分类。

::: compute 中心化、得分和重构
```python
from sympy import Matrix, ones

data = Matrix([[13, 5], [7, 5], [10, 6], [10, 4]])
mean = ones(1, 4) * data / 4
X = data - ones(4, 1) * mean
v = Matrix([1, 0])
scores = X * v
reconstruction = scores * v.T + ones(4, 1) * mean
print(list(mean))
print(list(scores))
print(reconstruction.tolist())
print(sum(t**2 for t in data - reconstruction))
```
```output
[10, 5]
[3, -3, 0, 0]
[[13, 5], [7, 5], [10, 5], [10, 5]]
2
```
:::

::: compute 用数值方法求主成分

数值奇异值分解可以选择奇异向量的正负号。重构过程同时使用得分和方向，因此符号翻转会相互抵消。代码保留一个主成分，并在原始坐标中计算平方重构误差。

```python
import numpy as np

data = np.array([[13., 5.], [7., 5.], [10., 6.], [10., 4.]])
mean = data.mean(axis=0)
X = data - mean
_, singular, vt = np.linalg.svd(X, full_matrices=False)
direction = vt[0]
scores = X @ direction
restored = scores[:, None] * direction + mean
explained = singular[0] ** 2 / np.dot(singular, singular)
print(f"first component explains {explained:.1%}")
print(f"squared reconstruction error = {np.sum((data - restored)**2):.0f}")
```
```output
first component explains 90.0%
squared reconstruction error = 2
```
:::

## 练习 {#exercises}

:::: exercise 被丢弃的能量 {#ex-12-1} ★
如果奇异值是 $5,3,1$，找出最佳秩一近似的 Frobenius 范数误差。
::: solution
丢弃 $3$ 和 $1$。它们的平方和是 $10$，因此误差是 $\sqrt{10}$。
```check
same(sqrt(3**2+1**2),sqrt(10))
```
:::
::::

:::: exercise 改变单位 {#ex-12-2} ★★
在示例中，将第二个坐标乘以 $4$。现在第一主成分沿哪个坐标轴？它能解释总方差的多大比例？
::: solution
散布矩阵的对角线元素变为 $18$ 和 $16\cdot2=32$。第一主成分沿第二个坐标轴，解释了总方差的 $32/(18+32)=16/25$。
```check
Y12=X12*diag(1,4)
same(Y12.T*Y12,diag(18,32)); same(Rational(32,50),Rational(16,25))
```
:::
::::

:::: exercise 旋转后的主成分 {#ex-12-3} ★★★
对于中心化后的观测值 $(2,2),(-2,-2),(1,-1),(-1,1)$，求第一主成分的单位方向向量，以及仅保留该主成分时重构误差的平方。
::: solution
散布矩阵的行是 $(10,6)$ 和 $(6,10)$。沿 $(1,1)^\mathsf T/\sqrt2$ 方向其特征值是 $16$。沿 $(1,-1)^\mathsf T/\sqrt2$ 方向其特征值是 $4$。所以第一主成分沿第一个方向。把数据投影到这个方向上时，最后两个观测值都被映到原点。这两个向量的长度平方均为 $2$，因此总平方误差是 $4$。
```check
X12=Matrix([[2,2],[-2,-2],[1,-1],[-1,1]])
v12=Matrix([1,1])/sqrt(2)
same(X12.T*X12,Matrix([[10,6],[6,10]]))
same(X12.T*X12*v12,16*v12)
same(sum(x**2 for x in X12-X12*v12*v12.T),4)
```
:::
::::

## 自测 {#quiz}

```quiz
? 在 PCA 之前给每一列减去它的均值有什么作用？
- [ ] 使每个观测向量的范数都为一
- [x] 将观测值的中心放置在原点
- [ ] 使协方差矩阵变为对角矩阵
> 中心化后，每一列的均值都是零。各列之间仍然可能相关。

? 秩为 $k$ 的截断所产生的 Frobenius 误差的平方等于什么？
- [ ] 第一个被舍弃的奇异值
- [ ] 所有保留的奇异值的总和
- [x] 被舍弃的奇异值的平方和
> 正交坐标变换保持 Frobenius 范数不变。

? 如何把中心化数据的 PCA 重构结果变回原坐标系下的值？
- [x] 加上原始列的均值
- [ ] 重新中心化并再次舍弃均值
- [ ] 除以观测值的数量
> 中心化操作去除了均值，因此在投影后需要撤销这个平移。
```
