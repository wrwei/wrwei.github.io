---
title: 奇异值与伪逆
part: 3
minutes: 90
needs: 模块 7、8 和 10
lead: 沿正交方向分解矩形矩阵表示的映射，衡量求解的敏感性，并找到最小范数解。
goals:
  - 从谱定理构造奇异方向
  - 将奇异值解释为拉伸因子
  - 使用伪逆来求最小范数的最小二乘解
---

## 矩形矩阵的输入与输出坐标系 {#svd}

一个 $m\times n$ 矩阵 $A$ 把 $\mathbb R^n$ 映到 $\mathbb R^m$。为找到彼此独立的拉伸方向，考察 $A$ 的列向量构成的格拉姆（Gram）矩阵 $A^\mathsf TA$。它是对称半正定矩阵，因为 $\mathbf x^\mathsf TA^\mathsf TA\mathbf x=\|A\mathbf x\|^2$。选取一组标准正交特征基 $\mathbf v_1,\dots,\mathbf v_n$，按特征值从大到小排列，允许相等。记特征值为 $\lambda_1\ge\cdots\ge\lambda_n\ge0$。矩形奇异值分解列出 $\min(m,n)$ 个**奇异值**，即 $\sigma_i=\sqrt{\lambda_i}$，其中 $1\le i\le\min(m,n)$。由前面的平方范数恒等式，$A^\mathsf TA$ 与 $A$ 的核相同，因而秩也相同，且至多为 $m$。若 $n>m$，剩下的 $n-m$ 个特征值一定都是零。

对每个 $\sigma_i>0$，取 $\mathbf u_i=A\mathbf v_i/\sigma_i$。这些输出方向具有单位长度并且相互正交，因为
$(A\mathbf v_i)\cdot(A\mathbf v_j)=\lambda_j\mathbf v_i\cdot\mathbf v_j$。零特征值对应的输入方向满足 $A\mathbf v_i=\mathbf0$。把正奇异值对应的输出方向补成 $\mathbb R^m$ 的一组标准正交基。将输出空间的基向量排成 $U$ 的各列，输入空间的基向量排成 $V$ 的各列，就得到**奇异值分解** $A=U\Sigma V^\mathsf T$，其中 $\Sigma$ 为矩形对角矩阵。仅保留 $r$ 个正奇异值对应的方向，就得到紧凑形式 $A=\sum_{i=1}^r \sigma_i\mathbf u_i\mathbf v_i^\mathsf T$。

::: example 拉伸与压缩
取 $A=\begin{pmatrix}3&0&0\\0&2&0\end{pmatrix}$。它将前两个坐标方向分别拉伸 $3$ 和 $2$ 倍，并将第三个方向的向量映到零。其秩为 $2$。矩形 SVD 列出两个奇异值 $3,2$。输入的格拉姆矩阵还有一个特征值，对应被压为零的方向，其值为 $0$。
```check
A11=Matrix([[3,0,0],[0,2,0]])
same(A11.T*A11,diag(9,4,0)); same(A11.rank(),2)
```
:::

## 小奇异值的影响 {#sizes}

对于满列秩矩阵，$\sigma_{\max}$ 是单位输入下输出范数的最大值，$\sigma_{\min}$ 是最小值。在谱坐标中，输出范数的平方为 $\sum_i\sigma_i^2 z_i^2$，即以 $z_i^2$ 为权重的奇异值平方的加权平均，其中 $\sum_i z_i^2=1$。欧几里得范数下原矩阵的条件数为 $\sigma_{\max}/\sigma_{\min}$。格拉姆矩阵的特征值是 $\sigma_i^2$，因而 $\kappa_2(A^\mathsf TA)=\kappa_2(A)^2$。这解释了为什么形成正规方程会使数值求解对舍入更敏感。

## 在奇异值坐标中求解 {#pseudoinverse}

伪逆矩阵 $A^+=\sum_{\sigma_i>0}\sigma_i^{-1}\mathbf v_i\mathbf u_i^\mathsf T$ 先取出 $\mathbf b$ 中沿可达输出方向的部分，然后逆转每个非零拉伸。这样得到一个最小二乘解。在该解上加上核中的任意向量，就得到产生相同拟合结果的全部系数向量。由于伪逆矩阵给出的系数向量与核空间正交，添加非零核向量会增加其长度。因此 $A^+\mathbf b$ 是所有最小二乘解中唯一具有最小范数的解。

在数值拟合中，若正奇异值 $\sigma_i$ 很小，沿 $\mathbf u_i$ 的观测噪声分量会在系数方向 $\mathbf v_i$ 上放大为原来的 $1/\sigma_i$ 倍。截去该方向相当于舍弃一个不稳定分量，所解的问题也随之改变。根据尺度和噪声选择一个阈值，并在解释拟合时报告它。

::: compute 比较精确和最小范数拟合
```python
from sympy import Matrix

A = Matrix([[3, 0, 0], [0, 2, 0]])
b = Matrix([6, 8])
print(list(A.pinv() * b))
print((A * A.pinv() * b).tolist())
```
```output
[2, 4, 0]
[[6], [8]]
```
:::

## 练习 {#exercises}

:::: exercise 奇异值是非负的 {#ex-11-1} ★
求 $\operatorname{diag}(2,-5)$ 的奇异值。
::: solution
Gram 矩阵是 $\operatorname{diag}(4,25)$，因此奇异值是 $5$ 和 $2$。
```check
same(diag(2,-5).singular_values(),[5,2])
```
:::
::::

:::: exercise 带零行的最小二乘 {#ex-11-2} ★★
求 $\operatorname{diag}(2,0)\mathbf x=(6,4)^\mathsf T$ 的最小范数最小二乘解。
::: solution
仅第一行会影响预测。用 $x_1=3$ 拟合它。每个 $x_2$ 都给出相同的拟合，而 $x_2=0$ 给出最小范数。拟合向量是 $(6,0)^\mathsf T$。
```check
A11=diag(2,0); b11=Matrix([6,4])
same(A11.pinv()*b11,Matrix([3,0])); same(A11*A11.pinv()*b11,Matrix([6,0]))
```
:::
::::

:::: exercise 比较条件数 {#ex-11-3} ★★★
设 $A=\operatorname{diag}(4,1/2)$，求 $\kappa_2(A)$ 和 $\kappa_2(A^\mathsf TA)$。
::: solution
两个伸缩因子是 $4$ 和 $1/2$，因此它们的比值是 $8$。Gram 矩阵的伸缩因子是 $16$ 和 $1/4$，因此它们的比值是 $64$。
```check
A11=diag(4,S.Half)
same(A11.condition_number(),8); same((A11.T*A11).condition_number(),64)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪个矩阵给出右奇异方向？
- [x] $A^\mathsf TA$
- [ ] $AA^\mathsf T$
- [ ] 对任意矩形矩阵 $A$ 都取 $A+A^\mathsf T$
> 右奇异方向位于输入空间中，相应伸缩因子的平方是 $A^\mathsf TA$ 的特征值。

? 利用 SVD 构造伪逆时，哪些量要取倒数？
- [ ] 仅零奇异值
- [ ] 原矩阵的每个元素
- [x] 非零奇异值，交换输入和输出方向
> 解沿 $A$ 的核的分量为零，因此它在所有最小二乘解中范数最小。

? 求解时，很小的正奇异值可能带来什么影响？
- [ ] 自动去除观测噪声
- [x] 在求得的输入坐标中放大输出端的噪声
- [ ] 强制预测成为特征向量
> 求解时，沿 $\mathbf u_i$ 的噪声分量乘以 $1/\sigma_i$ 后被映到 $\mathbf v_i$ 方向。
```
