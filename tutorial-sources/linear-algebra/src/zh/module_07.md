---
title: 正交性与 QR 分解
part: 2
minutes: 85
needs: 模块 1、4 和 5
lead: 投影到一个方向或子空间，构造一组标准正交基，并将矩阵分解为 QR。
goals:
  - 计算一个正交投影及其残差
  - 对线性无关的列向量作 Gram–Schmidt 正交化
  - 理解简约 QR 分解中各矩阵的尺寸与含义
---

## 作垂线 {#projection}

要用 $c\mathbf u$ 逼近 $\mathbf b$（其中 $\mathbf u$ 非零），应选择直线上使残差垂直于 $\mathbf u$ 的点。解 $\mathbf u\cdot(\mathbf b-c\mathbf u)=0$ 得到

$$
c=\frac{\mathbf u\cdot\mathbf b}{\mathbf u\cdot\mathbf u}.
$$

直线上任意其他点到 $\mathbf b$ 的距离的平方，等于垂线段长度的平方加上该点到垂足的距离的平方。由勾股定理可知，垂足是直线上唯一的最近点。

::: example 投影及其残差
对于 $\mathbf u=(1,2)^\mathsf T$ 和 $\mathbf b=(3,1)^\mathsf T$，系数是 $5/5=1$。投影是 $(1,2)^\mathsf T$，残差是 $(2,-1)^\mathsf T$。它们的点积为零。
```check
u7,b7=Matrix([1,2]),Matrix([3,1])
p7=u7*u7.dot(b7)/u7.dot(u7)
same(p7,Matrix([1,2])); same(b7-p7,Matrix([2,-1])); same(u7.dot(b7-p7),0)
```
:::

::: widget name=projections
选择欧几里得内积，然后移动目标并改变直线的方向。检查当方向向量非零时残差是否仍垂直于直线。
:::

## 标准正交基与 Gram–Schmidt 正交化 {#gram-schmidt}

如果一组向量的长度都为一，且两两正交，就称其为**标准正交向量组**。如果 $Q$ 的各列是一组标准正交基，则 $Q^\mathsf T\mathbf b$ 给出投影的系数。实际上， $Q^\mathsf TQ=I$ 和 $Q^\mathsf T(\mathbf b-QQ^\mathsf T\mathbf b)=0$。

**Gram–Schmidt 正交化**将线性无关的各列变为这样一组基。每一步，从下一列中减去它在已有标准正交向量组张成的子空间上的投影，再将所得残差归一化。由线性无关性，残差长度非零。每一步减掉的向量都在已有向量的张成空间内，所以每一步处理后的向量组与相同个数的原始列向量张成同一空间。

## 简约 QR 分解 {#qr}

对于列向量线性无关的 $m\times n$ 矩阵 $A$，该过程得到 $A=QR$，其中 $Q$ 的尺寸为 $m\times n$，而 $R$ 是 $n\times n$ 的上三角矩阵。$A$ 的第 $j$ 列只用到 $Q$ 的前 $j$ 列。新方向的系数就是该步残差向量的长度。浮点运算时，宜调用数值库中的 QR 分解程序。这些程序可利用正交反射，在列向量接近线性相关时保持正交性。

::: compute 检查两个性质
```python
from sympy import Matrix

A = Matrix([[1, 1], [1, 0], [0, 1]])
Q, R = A.QRdecomposition()
print((Q.T * Q).tolist())
print(Q * R == A)
```
```output
[[1, 0], [0, 1]]
True
```
:::

## 练习 {#exercises}

:::: exercise 投影到第一个坐标轴 {#ex-7-1} ★
将 $(3,4)^\mathsf T$ 投影到 $(2,0)^\mathsf T$ 所张成的直线上。
::: solution
系数是 $6/4=3/2$，因此投影是 $(3,0)^\mathsf T$。剩余向量 $(0,4)^\mathsf T$ 与坐标轴垂直。
```check
u7=Matrix([2,0]); b7=Matrix([3,4])
same(u7*(u7.dot(b7)/u7.dot(u7)),Matrix([3,0]))
```
:::
::::

:::: exercise 一个 Gram–Schmidt 步骤 {#ex-7-2} ★★
按给出的次序对 $(1,1)^\mathsf T,(1,0)^\mathsf T$ 作标准正交化。
::: solution
将第一个向量归一化，得到 $(1,1)^\mathsf T/\sqrt2$。从第二个向量中减去 $(1/2,1/2)^\mathsf T$，剩下 $(1/2,-1/2)^\mathsf T$。归一化处理后得到 $(1,-1)^\mathsf T/\sqrt2$。
```check
Q7=Matrix([[1,1],[1,-1]])/sqrt(2)
same(Q7.T*Q7,eye(2)); same(Q7.T*Matrix([[1,1],[1,0]]),Matrix([[sqrt(2),1/sqrt(2)],[0,1/sqrt(2)]]))
```
:::
::::

:::: exercise 投影两次 {#ex-7-3} ★★★
证明当 $Q$ 的各列构成标准正交向量组时 $(QQ^\mathsf T)^2=QQ^\mathsf T$ 成立。
::: solution
由结合律，先算中间两个因子的乘积 $Q^\mathsf TQ=I$。乘积为 $QIQ^\mathsf T$。因此第二次投影将保留第一个结果不变。
```check
Q7=Matrix([1,2,2])/3
P7=Q7*Q7.T
same(P7**2,P7)
```
:::
::::

## 自测 {#quiz}

```quiz
? 计算沿非零方向向量的投影系数时，为什么要除以该向量长度的平方？
- [x] 为了让方向向量乘以非零数后，投影向量仍保持不变
- [ ] 它使每个投影成为一个单位向量
- [ ] 它使残差为零
> 把 $\mathbf u$ 换成 $a\mathbf u$，分子变为原来的 $a$ 倍，分母变为 $a^2$ 倍。若 $a\ne0$，系数就变为原来的 $1/a$ 倍，故投影向量不变。

? 设矩阵 $Q$ 的行数大于列数，且各列构成标准正交向量组。哪个恒等式成立？
- [ ] 在输出空间中 $QQ^\mathsf T=I$
- [x] 在坐标空间中 $Q^\mathsf TQ=I$
- [ ] $Q^\mathsf TQ=0$
> 任意两列的内积为零，且每列的范数平方等于一。

? 在 Gram–Schmidt 正交化中，如果下一列属于已有列向量的张成空间，会发生什么？
- [ ] 残差是一个新的单位向量
- [ ] 下一列会自动变为正交
- [x] 残差为零
> 减去投影后得到零向量，因此无法进行归一化。
```
