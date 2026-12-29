---
title: 术语表
lead: 查阅术语的含义，并跳转至首次讲解该概念的模块。
---

## 向量、方程组和空间 {#spaces}

|术语|含义|
|---|---|
|增广矩阵|在线性方程组的系数矩阵右边添上常数项列，得到的矩阵就是增广矩阵。[模块 2](module_02_ZH.html#rows)|
|仿射映射|先应用线性映射，再作平移。 [模块 3](module_03_ZH.html#affine)|
|基底|一组线性无关的向量，能够张成整个空间，给出唯一的坐标表示。 [模块 4](module_04_ZH.html#basis)|
|列空间或像空间|矩阵的所有可能输出。[模块 5](module_05_ZH.html#four-spaces)|
|维数|任何基中向量的数量。[模块 4](module_04_ZH.html#basis)|
|点积（数量积）|对应坐标的乘积之和。[模块 1](module_01_ZH.html#dot)|
|自由变量|所对应的列没有主元的变量。对于相容方程组，该变量可以自由选择。[模块 2](module_02_ZH.html#solutions)|
|线性组合|各向量分别乘以标量之后的和。[模块 1](module_01_ZH.html#vectors)|
|线性无关|仅有全零系数的组合才能等于零向量。[模块 4](module_04_ZH.html#basis)|
|线性映射|保持线性组合的映射。[模块 3](module_03_ZH.html#maps)|
|范数|向量的长度。欧几里得范数等于各分量平方和的平方根。[模块 1](module_01_ZH.html#dot)|
|零度|零空间的维数。[模块 5](module_05_ZH.html#rank-nullity)|
|零空间或核|矩阵映射为零的输入集合。[模块 5](module_05_ZH.html#four-spaces)|
|主元|阶梯形矩阵中每个非零行的首个非零元素。[模块 2](module_02_ZH.html#rows)|
|秩|列空间的维数，等于主元的数量。[模块 5](module_05_ZH.html#rank-nullity)|
|行空间|矩阵各行作为输入空间中的向量所张成的空间。[模块 5](module_05_ZH.html#four-spaces)|
|张成|给定向量的所有线性组合构成的空间。[模块 4](module_04_ZH.html#span)|
|子空间|包含零向量且对向量加法和数乘封闭的子集。[模块 4](module_04_ZH.html#span)|
|转置|交换行和列的操作。[模块 3](module_03_ZH.html#composition)|

## 分解与逼近 {#fits}

|术语|含义|
|---|---|
|行列式|方阵所对应的有符号体积缩放因子。行列式为零表示像空间的维数降低。[模块 6](module_06_ZH.html#determinant)|
|格拉姆–施密特正交化|通过减去投影并归一化来构造标准正交基的过程。[模块 7](module_07_ZH.html#gram-schmidt)|
|逆矩阵|表示给定可逆线性映射的逆映射的方阵。[模块 6](module_06_ZH.html#inverse)|
|LU 分解|由下三角和上三角因子相乘得到，必要时包含置换。[模块 6](module_06_ZH.html#lu)|
|最小二乘|通过最小化残差的平方和来拟合数据。[模块 8](module_08_ZH.html#least-squares)|
|正交|两个向量的点积为零。[模块 1](module_01_ZH.html#dot)|
|标准正交向量组|一组两两正交的单位向量。[模块 7](module_07_ZH.html#gram-schmidt)|
|正交投影|子空间中最接近给定向量的点。[模块 7](module_07_ZH.html#projection)|
|QR 分解|把矩阵分解为两个矩阵的乘积，前者的各列构成标准正交向量组，后者具有上三角结构。[模块 7](module_07_ZH.html#qr)|
|残差|观测向量减去拟合向量。[模块 8](module_08_ZH.html#least-squares)|

## 谱和数据 {#data}

|术语|含义|
|---|---|
|条件数|满列秩矩阵在欧几里得范数下最大拉伸与最小拉伸的比值。[模块 11](module_11_ZH.html#sizes)|
|对角化|将矩阵表示为在特征基下的对角作用。[模块 9](module_09_ZH.html#diagonalisation)|
|特征向量和特征值|满足 $A\mathbf v=\lambda\mathbf v$ 的非零向量 $\mathbf v$ 和标量 $\lambda$。[模块 9](module_09_ZH.html#eigenpairs)|
|特征空间|特征值 $\lambda$ 对应的特征空间是矩阵 $A-\lambda I$ 的零空间。参见[模块 9](module_09_ZH.html#eigenpairs)|
|Frobenius 范数|所有矩阵元素的平方和的平方根。[模块 12](module_12_ZH.html#low-rank)|
|主成分|在与已选方向正交的所有单位方向中，使投影的样本方差最大的方向。[模块 12](module_12_ZH.html#pca)|
|伪逆|把每个右端向量映到相应的范数最小的最小二乘解。[模块 11](module_11_ZH.html#pseudoinverse)|
|二次型|形如 $\mathbf x^\mathsf TA\mathbf x$ 的标量函数。[模块 10](module_10_ZH.html#forms)|
|奇异值|奇异值分解中的非负伸缩因子。[模块 11](module_11_ZH.html#svd)|
|谱定理|每个实对称矩阵都有一组标准正交的特征向量作为基。[模块 10](module_10_ZH.html#spectral)|
