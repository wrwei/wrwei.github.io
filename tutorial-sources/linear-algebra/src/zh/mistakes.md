---
title: 常见错误
lead: 看看哪些假设或约定会影响答案。
---

## 向量和方程 {#vectors}

### 给零向量赋予一个角度 {#zero-angle}

它与任何向量的点积为零，但角度公式需要除以其范数。仅在两个非零向量之间使用角度公式。[模块 1](module_01_ZH.html#dot)

### 删除增广列 {#augmented}

对方程 $x+y=2$ 和 $2x+2y=5$，用第二式减去第一式的两倍，得到矛盾 $0=1$。若只看系数矩阵就发现不了这个矛盾。每次行变换都要同时处理等号右边的项。[模块 2](module_02_ZH.html#solutions)
```check
same(Matrix([[1,1,2],[2,2,5]]).rref()[1],(0,2))
```

### 按变换的执行顺序从左到右写出矩阵乘积 {#order}

先作剪切 $H$，再作缩放 $S$，对应的矩阵乘积为 $SH$。对于 $H(x,y)=(x+y,y)$ 和 $S(x,y)=(2x,y)$，输入 $(0,1)$ 被映到 $(2,1)$。反转顺序得到 $(1,1)$。[模块 3](module_03_ZH.html#composition)
```check
S3=diag(2,1); H3=Matrix([[1,1],[0,1]]); v3=Matrix([0,1])
same(S3*H3*v3,Matrix([2,1])); same(H3*S3*v3,Matrix([1,1]))
```

### 把生成向量的个数当作维数 {#count}

向量 $(1,1)^\mathsf T$ 和 $(2,2)^\mathsf T$ 张成一条直线。先选出一个极大线性无关组，再数其中有多少个向量。[模块 4](module_04_ZH.html#basis)
```check
same(Matrix([[1,2],[1,2]]).rank(),1)
```

## 空间与拟合 {#spaces}

### 从行化简后的矩阵中选取原列空间的基 {#pivot-columns}

$\begin{pmatrix}1&2\\1&2\end{pmatrix}$ 的列空间是直线 $y=x$。行化简后第一列是 $(1,0)^\mathsf T$。应先用消元法确定主元列的下标，再从原矩阵中选取对应的列。[模块 5](module_05_ZH.html#rank-nullity)
```check
A=Matrix([[1,2],[1,2]])
same(A.rref()[0][:,0],Matrix([1,0]))
same(A.columnspace(),[Matrix([1,1])])
```

### 将行列式作为无符号面积因子使用 {#area}

关于纵轴的反射变换的行列式为 $-1$。面积保持不变，定向反转。用行列式的绝对值计算普通面积的缩放倍数。[模块 6](module_06_ZH.html#determinant)
```check
same(diag(-1,1).det(),-1)
```

### 用向量的范数代替投影中的范数平方 {#projection}

将 $(3,4)^\mathsf T$ 投影到 $(2,0)^\mathsf T$ 所张成的直线上时，应使用系数 $6/4$，因为分母是方向向量与自身的点积。[模块 7](module_07_ZH.html#projection)
```check
u7=Matrix([2,0]); b7=Matrix([3,4])
same(u7.dot(b7)/u7.dot(u7),Rational(3,2))
```

### 以为残差小就表示解对数据扰动不敏感 {#residual}

对于 $A=\begin{pmatrix}1&1\\0&1/1000\end{pmatrix}$，若右端向量的改变量是 $(0,1/1000)^\mathsf T$，则精确解的改变量为 $(-1,1)^\mathsf T$。两个拟合的残差都为零。除了考察拟合效果，还要检查条件数。[模块 8](module_08_ZH.html#solve)
```check
same(Matrix([[1,1],[0,Rational(1,1000)]])*Matrix([-1,1]),Matrix([0,Rational(1,1000)]))
```

## 谱和重构 {#spectra}

### 假设重根提供了足够的特征向量 {#repeated-root}

矩阵 $\begin{pmatrix}2&1\\0&2\end{pmatrix}$ 的唯一特征值为 $2$，其代数重数为二，对应的特征空间却只有一维。在尝试构建特征基之前，先找到其特征空间。[模块 9](module_09_ZH.html#diagonalisation)
```check
A=Matrix([[2,1],[0,2]])
same(A.eigenvals(),{2:2})
same(len((A-2*eye(2)).nullspace()),1)
```

### 仅从对角线判断正定性 {#definiteness}

对称矩阵 $\begin{pmatrix}1&2\\2&1\end{pmatrix}$ 的对角元素都是正数，但特征值为 $3$ 和 $-1$。相应的二次型既能取正值又能取负值。应检查特征值或使用其他有效的正定性判据。[模块 10](module_10_ZH.html#forms)
```check
same(sorted(Matrix([[1,2],[2,1]]).eigenvals()),[-1,3])
```

### 以为负特征值对应负奇异值 {#singular-sign}

矩阵 $\operatorname{diag}(2,-3)$ 的奇异值是 $3,2$。负号由分解中的方向变化来体现。[模块 11](module_11_ZH.html#svd)
```check
same(diag(2,-3).singular_values(),[3,2])
```

### 在 PCA 中跳过中心化步骤 {#pca-centre}

对于点 $(9,0),(11,0)$，横坐标的平方和为 $202$。减去它们的均值后得到 $(-1,0),(1,0)$，横坐标的平方和为 $2$。对数据进行中心化，使 PCA 衡量数据围绕均值的变化。[模块 12](module_12_ZH.html#pca)
```check
same(9**2+11**2,202); same((9-10)**2+(11-10)**2,2)
```
