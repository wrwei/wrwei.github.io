---
title: 张量积与两种平方
part: 3
minutes: 95
needs: 直和、迹、矩阵乘积与特征标表
lead: 将两组测量配对，让同一个对称变换同时作用。所得空间记录坐标的乘积。分离其中对称与交替的部分，无需构造大矩阵就能求出它们的特征标。
goals:
  - 构造张量积作用并将特征标相乘
  - 推导对称平方与外平方的公式
  - 分解三角形对称群的标准表示的张量平方
---

## 对两个输入各自线性 {#tensor}

给 $V$ 和 $W$ 分别选基 $e_i$ 和 $f_j$。给每个有序指标对配上符号 $e_i\otimes f_j$，以这些符号为基，构造向量空间 $V\otimes W$。对 $v=\sum v_i e_i$、$w=\sum w_j f_j$，定义

$$
v\otimes w=\sum_{i,j}v_iw_j(e_i\otimes f_j).
$$

这个公式对每个输入分别线性。任意双线性映射 $B:V\times W\to Z$ 都给出唯一的从 $V\otimes W$ 到 $Z$ 的线性映射，把 $v\otimes w$ 送到 $B(v,w)$。在各基符号上指定值 $B(e_i,f_j)$ 再展开即可。这条性质也说明改选基后的构造与原构造同构。将这条性质分别应用于以这两个张量积空间为目标的双线性映射，得到两个方向的线性映射。复合固定每个 $v\otimes w$，因而固定一个生成集。

这个**张量积**的维数为 $\dim V\dim W$。对同一个群的两个表示，定义 $g$ 的作用为

$$
g(v\otimes w)=(gv)\otimes(gw).
$$

右边对 $v,w$ 双线性，故这条规则定义了张量积上的线性映射。幺元与乘法条件在生成张量上成立，因此处处成立。若 $A,B$ 是两个作用矩阵，则 $e_i\otimes f_j$ 的像中其自身的系数为 $A_{ii}B_{jj}$。求和得

$$
\chi_{V\otimes W}(g)=\chi_V(g)\chi_W(g).
$$

例如，将 $S_n$ 的一个表示与符号表示作张量积，会把原作用中每个奇置换的矩阵乘以 $-1$，而偶置换的矩阵保持原样。由于给作用矩阵乘以非零标量不会改变其不变子空间，这个操作保持不可约性。

## 交换两个位置 {#squares}

在 $V\otimes V$ 上，交换算子 $\tau(v\otimes w)=w\otimes v$ 满足 $\tau^2=I$ 且与群作用交换。算子 $P_\pm=(I\pm\tau)/2$ 是互补投影。它们的像为 $+1$ 和 $-1$ 的特征空间，这里分别称为**对称平方** $\operatorname{Sym}^2V$ 与**外平方** $\bigwedge^2 V$。

对 $i<j$，向量 $e_i\otimes e_j\pm e_j\otimes e_i$ 分别属于相应空间。正号空间还要加入所有 $e_i\otimes e_i$。每对非对角坐标可拆成和与差，对角部分固定，所以这两组向量分别构成相应空间的基。取 $d=\dim V$，维数分别为 $d(d+1)/2$ 和 $d(d-1)/2$。

::: theorem 两种平方的特征标
记 $\chi=\chi_V$，则对称平方和外平方的特征标依次为

$$
\frac{\chi(g)^2+\chi(g^2)}{2},\qquad
\frac{\chi(g)^2-\chi(g^2)}{2}.
$$
:::
::: proof
写 $A=\rho_V(g)$。$(A\otimes A)P_\pm$ 在整个张量积上的迹等于 $A\otimes A$ 在所选部分上的迹，因为另一个部分被零化。对恒等项使用 $\operatorname{tr}(A\otimes A)=(\operatorname{tr}A)^2$。对交换项，从 $e_i\otimes e_j$ 出发。先交换，再在两个因子上各作用一次 $A$，回到 $e_i\otimes e_j$ 的系数为 $A_{ij}A_{ji}$。所以

$$
\operatorname{tr}((A\otimes A)\tau)=\sum_{i,j} A_{ij}A_{ji}
=\operatorname{tr}(A^2)=\chi(g^2).
$$

合并两项就证明了两个公式。
:::

## 三角形对称群的四维张量积 {#example}

在[三角形对称群的表](module_06_ZH.html#table)中，$\chi_U=(2,0,-1)$。反射的平方为幺元，三循环的平方仍是三循环。因此

$$
(\chi_U(g)^2)_g=(4,0,1),\qquad
(\chi_U(g^2))_g=(2,2,-1)
$$

这里按共轭类排列。二者和的一半为 $(3,1,0)$，即置换特征标。差的一半为 $(1,-1,1)$，即符号特征标。因此

$$
\operatorname{Sym}^2U\simeq\mathbf1\oplus U,\qquad
\bigwedge^2 U\simeq\varepsilon,\qquad
U\otimes U\simeq\mathbf1\oplus\varepsilon\oplus U.
$$

::: compute 直接构造两个子空间上的矩阵
在三角形对称群的标准表示的基 $e_0-e_2,e_1-e_2$ 下，代码依次列出恒等变换、反射和旋转的矩阵。对列 $(a,c)$ 与 $(b,d)$，跟踪两个对角张量与一个对称非对角张量变换后的系数。
```python
actions = [[[1,0],[0,1]], [[1,0],[-1,-1]], [[-1,-1],[1,0]]]
for A in actions:
    (a,b),(c,d) = A
    sym = [[a*a, 2*a*b, b*b],
           [a*c, a*d+b*c, b*d],
           [c*c, 2*c*d, d*d]]
    ext = a*d-b*c
    chi = a+d
    chi_square = a*a+2*b*c+d*d
    tr = sum(sym[i][i] for i in range(3))
    assert 2*tr == chi**2 + chi_square
    assert 2*ext == chi**2 - chi_square
    print(chi, tr, ext)
```
```output
2 3 1
0 1 -1
-1 0 1
```
对称部分的基依次是第一个对角项、两个非对角项之和、第二个对角项。为什么中间一列会出现因子二？
:::

## 练习 {#exercises}

:::: exercise 与符号表示作张量积 {#ex-7-1} ★
对三角形对称群，$\varepsilon\otimes U$ 是否同构于 $U$？
::: solution
逐项相乘得到特征标 $(1,-1,1)(2,0,-1)=(2,0,-1)$。它们是有限群的复表示，特征标相同，故表示同构。
```check
same([a*b for a,b in zip([1,-1,1],[2,0,-1])],[2,0,-1])
```
:::
::::

:::: exercise 三维表示中的二阶元 {#ex-7-2} ★★
一个三维表示在二阶元 $g$ 处满足 $\chi(g)=-1$。求两种平方在 $g$ 处的特征标值及各自的维数。
::: solution
因 $g^2=e$，两个输入为 $1$ 和 $3$。对称平方的特征标为 2，外平方为 $-1$。在幺元处输入为 $9,3$，故维数分别为 6 和 3。
```check
same([(a+3)//2 for a in [1,9]],[2,6])
same([(a-3)//2 for a in [1,9]],[-1,3])
```
:::
::::

:::: exercise 行列式表示所在的直线 {#ex-7-3} ★★★
证明当 $V$ 为二维空间时，$\bigwedge^2V$ 上的作用为乘以 $\det\rho_V(g)$。
::: solution
写 $Ae_1=ae_1+ce_2$，$Ae_2=be_1+de_2$。展开 $(Ae_1)\otimes(Ae_2)-(Ae_2)\otimes(Ae_1)$。两个对角系数相消，余下向量为 $(ad-bc)(e_1\otimes e_2-e_2\otimes e_1)$。其中的交替张量张成整条直线。
```check
d=Symbol('d')
A=Matrix([[a,b],[c,d]])
u=Matrix([0,1,-1,0])
same(kronecker_product(A,A)*u,(a*d-b*c)*u)
```
:::
::::

## 自测 {#quiz}

```quiz

? 张量积对应特征标的哪种运算？
- [ ] 相加
- [x] 逐点相乘
- [ ] 复合
> 张量积基下的对角系数是乘积。

? 四维空间的外平方维数是多少？
- [x] $6$
- [ ] $10$
- [ ] $16$
> 每对不同指标按小的在前排列，对应一个基向量。

? 哪个迹是 $\chi(g^2)$？
- [ ] 令 $A=\rho(g)$，取 $\operatorname{tr}(A\otimes A)$
- [ ] 令 $A=\rho(g)$，取 $\operatorname{tr}(2A)$
- [x] 令 $A=\rho(g)$，取 $\operatorname{tr}(A^2)$
> 表示将 $g^2$ 送到矩阵的平方。
```
