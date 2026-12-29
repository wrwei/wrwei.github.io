---
title: 单纯复形与链
part: 3
minutes: 70
needs: 有限集合、向量空间与矩阵
lead: 两块三角形拼成一个四边形，共用一条对角线。分别描出每块的边界，再将它们相加，观察对角线怎样消失。这个消去规律在任意维度都成立。
goals:
  - 在有限复形中区分实心三角形与其边界
  - 用二元域上的向量表示链及其边界
  - 证明边界的边界为零
---

## 先说明有哪些单形 {#complex}

给定有限顶点集 $V$，其上的**抽象单纯复形** $K$ 是由 $V$ 的非空子集组成的族，包含所有单点集，并且对取非空子集封闭。成员称为**单形**。含 $k+1$ 个顶点的单形维数为 $k$。单形的非空子集称为面。这里略去空面，使用通常的非约化链。

列出所有极大单形并加入它们的所有非空面，就能确定复形。对顶点 $a,b,c$，由 $ab,bc,ac$ 生成的复形是三角形轮廓。由 $abc$ 生成的复形还包含二维内部。仅有三条边并不强制有这个二维面。

要把这些数据变成空间，可将每个顶点 $v$ 对应到 $\mathbb R^V$ 中的坐标向量 $e_v$。对每个单形取相应向量的凸包，再对所有凸包取并。等价地，**几何实现** $|K|$ 由满足以下条件的坐标列组成。

$$
\begin{aligned}
x_v&\ge0,\qquad \sum_{v\in V}x_v=1,\\
\{v:x_v>0\}&\in K.
\end{aligned}
$$

若一点属于两个单形，它的每个正坐标所对应的顶点必须是两者共有的顶点。于是有公共面时交集恰为公共面，否则交集为空。在纸上把两条边画成交叉状，并不会在这个构造中增添顶点。

## 按奇偶性相加 {#chains}

取二元域 $\mathbb F_2=\{0,1\}$，加法和乘法均按二取模，特别地 $1+1=0$。定义 $C_k(K)$ 为以每个 $k$ 维单形为一个基向量的 $\mathbb F_2$ 向量空间。**链**是这些基向量的形式和。每个单形只有出现和不出现两种情况，所以链相加后恰好保留只在其中一条链里出现的单形。

对 $k\ge1$，**边界算子** $\partial_k:C_k\to C_{k-1}$ 将单形映到删去任一顶点所得到的所有面的和，再线性延拓。取 $C_{-1}=0$，$\partial_0=0$。在这个域上 $-1=1$，所以无需区分符号。

$$
\begin{aligned}
\partial_1(ab)&=a+b,\\
\partial_2(abc)&=ab+ac+bc.
\end{aligned}
$$

边界矩阵的一列对应一个源单形，一行对应一个目标单形。若该行的面出现在该列单形的边界中，就填一。按 $ab,ac,bc$ 排列边，按 $a,b,c$ 排列顶点，得到

$$
D_1=\begin{pmatrix}1&1&0\\1&0&1\\0&1&1\end{pmatrix}.
$$

三个分量全为一的向量在 $\mathbb F_2$ 上映到零，它描述一条闭合的边链。这条链本身是否为某条二维链的边界，则取决于复形中有哪些三角形。

## 各维度中的消去规律 {#boundary}

::: theorem 边界复合为零
对 $k\ge1$，有 $\partial_{k-1}\partial_k=0$。
:::
::: proof
$k=1$ 由 $\partial_0=0$ 得到。对 $k\ge2$，由线性只需检验一个 $k$ 维单形。删去两次后得到的每个面恰好少了两个顶点。两种删除顺序各给出它一次，两个贡献在 $\mathbb F_2$ 中相加为零。
:::

**闭链**（循环链）是边界为零的链。$k$ 维**边界链**是某条 $k+1$ 维链的像。定理说明每个边界链都是循环链。下一课将研究如何度量闭链空间与边界链空间之间的差别。

::: compute 消去共用边
用由不同单字母标号按序组成的字符串表示单形，用集合表示链。对称差会切换元素是否属于集合。
```python
from itertools import combinations

def boundary(chain):
    result = set()
    for simplex in chain:
        if len(simplex) > 1:
            for face in combinations(simplex, len(simplex)-1):
                result.symmetric_difference_update(["".join(face)])
    return result

for tiles in ({"abc"}, {"abc", "acd"}, {"abcd"}):
    first = boundary(tiles)
    print(sorted(tiles), sorted(first), sorted(boundary(first)))
```
```output
['abc'] ['ab', 'ac', 'bc'] []
['abc', 'acd'] ['ab', 'ad', 'bc', 'cd'] []
['abcd'] ['abc', 'abd', 'acd', 'bcd'] []
```
最后一个输入是一个三维单形，它的四个三角形面组成循环链。若只保留这四个面和它们的子面，该循环链仍存在，原来的填充却消失了。
:::

## 练习 {#exercises}

:::: exercise 计算单形数目 {#ex-6-1} ★
对由 $abc,acd$ 生成的复形，求 $C_0,C_1,C_2$ 的维数。
::: solution
有四个顶点、两个三角形面。这两个面仅共用边 $ac$，故有 $3+3-1=5$ 条边。维数为 $(4,5,2)$。
```check
from itertools import combinations
faces=['abc','acd']
for dimension,expected in enumerate([4,5,2]):
    same(len({s for f in faces for s in combinations(f,dimension+1)}),expected)
```
:::
::::

:::: exercise 检验一条闭链 {#ex-6-2} ★★
在同一复形中，求 $ab+bc+cd$ 与 $ab+bc+cd+ad$ 的边界。
::: solution nocheck
将端点对相加，第一条链消去 $b,c$，剩下 $a+d$。加入的边 $ad$ 再贡献一次 $a+d$，得到零。由于对角线消去，第二条链还等于 $\partial_2(abc+acd)$。
:::
::::

:::: exercise 系数域为什么重要？ {#ex-6-3} ★★★
若在实数上仍使用同样的无符号删除规则，求 $\partial_1\partial_2(abc)$。证明中哪一步失效？
::: solution
每个顶点出现两次，得到 $2a+2b+2c$。实数中的系数二非零。实系数理论对单形定向并赋予交替正负号，使两种顺序贡献相反的系数。
```check
D=Matrix([[1,1,0],[1,0,1],[0,1,1]])
for coeff in D*ones(3,1):
    same(coeff,2)
```
:::
::::

## 自测 {#quiz}

```quiz

? 若有 $abcd$，哪个单形必然存在？
- [ ] $abce$
- [x] $acd$
- [ ] $de$
> 面的顶点集是原顶点集的子集。

? 在 $\mathbb F_2$ 上将两个三角形相加再取边界，共用边的系数为多少？
- [x] 零
- [ ] 一
- [ ] 视图形的画法而定
> 两份相加消去。

? 从 $\partial_{k-1}\partial_k=0$ 可推出什么？
- [ ] 每个循环链都是边界链
- [ ] 每条链的边界都为零
- [x] 每个边界链都是循环链
> 一个边界算子的像包含于下一个边界算子的核。
```
