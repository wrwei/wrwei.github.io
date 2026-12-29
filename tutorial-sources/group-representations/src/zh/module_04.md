---
title: 特征标与正交性
part: 2
minutes: 95
needs: 迹、共轭、等变映射与舒尔引理
lead: 只保留每个作用矩阵的迹。这么少的信息似乎不足以恢复表示。在线性映射空间上求一次平均，就能揭示出现了哪些不可约分量以及各出现多少次。
goals:
  - 用不动点个数计算置换特征标
  - 从平均投影推导特征标内积
  - 用特征标值判别不可约性与同构
---

## 与基无关的迹 {#trace}

表示 $V$ 的**特征标**为 $\chi_V(g)=\operatorname{tr}\rho_V(g)$。迹是各对角元之和。对 $a_{ij}b_{ji}$ 求和就得到 $\operatorname{tr}(AB)=\operatorname{tr}(BA)$，所以共轭不改变迹。特别地，同构表示有相同的特征标，并且

$$
\chi_V(hgh^{-1})=\chi_V(g),\qquad
\chi_V(e)=\dim V,\qquad
\chi_V(g^{-1})=\overline{\chi_V(g)}.
$$

第一条恒等式说明特征标是**类函数**，即在每个共轭类上为常数的函数。最后一条来自[使表示酉化的基](module_02_ZH.html#unitary)，此时逆矩阵为共轭转置。分块对角矩阵的迹可以相加，故 $\chi_{V\oplus W}=\chi_V+\chi_W$。

置换矩阵在位置 $x$ 的对角元为 1 当且仅当 $gx=x$。因此特征标计算**不动点**的个数。在三个顶点上，幺元固定三个，每个反射固定一个，每个非平凡旋转都没有不动点。减去常向量直线的贡献，得到标准表示的值 $2,0,-1$。

## 用平均计算不动子空间的维数 {#average}

对任意表示 $U$，令 $P_U=|G|^{-1}\sum_{g\in G}\rho_U(g)$。左乘 $\rho_U(h)$ 只会重新排列求和项，所以像中的每个向量都不动。每个不动向量经过平均也保持原样。故 $P_U$ 是到 $U^G$ 的投影。先取像的基再接上核的基，矩阵为 $\operatorname{diag}(I,0)$，于是

$$
\dim U^G=\operatorname{tr}P_U=\frac1{|G|}\sum_g\chi_U(g).
$$

对置换表示，结合模块 2 关于不动向量的练习，就重新得到[轨道计数公式](../abstract-algebra/module_05_ZH.html#burnside)。

## 对映射取平均 {#orthogonality}

在函数 $f,h:G\to\mathbb C$ 上使用对第一变量线性的厄米内积，

$$
\langle f,h\rangle=\frac1{|G|}\sum_{g\in G}f(g)\overline{h(g)}.
$$

::: theorem 特征标内积公式
对有限群的有限维复表示，

$$
\langle\chi_W,\chi_V\rangle=\dim\operatorname{Hom}_G(V,W).
$$
:::
::: proof
取所有线性映射组成的空间 $U=\operatorname{Hom}_{\mathbb C}(V,W)$，定义作用

$$
g\cdot T=\rho_W(g)T\rho_V(g)^{-1}.
$$

先作用 $h$ 再作用 $g$ 就得到 $gh$ 的规则，因为逆矩阵按相反次序出现。不动条件恰好是交织方程。现在要计算矩形矩阵空间上 $T\mapsto ATB$ 的迹，其中 $A=\rho_W(g)$，$B=\rho_V(g)^{-1}$。

使用恰有一个元素为 1、其余元素均为零的矩阵单位 $E_{ij}$。在 $AE_{ij}B$ 中，$E_{ij}$ 的系数就是其 $(i,j)$ 项 $A_{ii}B_{jj}$。对 $i,j$ 求和得 $\operatorname{tr}A\operatorname{tr}B$。因此 $\chi_U(g)=\chi_W(g)\overline{\chi_V(g)}$。上面的平均恰好给出所求维数。
:::

由[舒尔引理](module_03_ZH.html#schur)，两两不同构的不可约表示的特征标构成标准正交组。不可约表示 $U_i$ 在 $W$ 中的重数为 $\langle\chi_W,\chi_{U_i}\rangle$。因此结合马施克定理可知，特征标相同就蕴含表示同构。任意表示的特征标范数的平方等于各重数的平方和。特别地，该值为一当且仅当表示不可约。

::: compute 为什么要对第二个因子取共轭？
四阶循环群有特征标 $\chi_j(a^k)=i^{jk}$，其中 $0\le j<4$。计算整个格拉姆矩阵，再取第一个非平凡特征标所在的行，去掉共轭重新计算。
```python
roots = [1, 1j, -1, -1j]
rows = [[roots[j*k % 4] for k in range(4)] for j in range(4)]

def pair(a, b, conjugate=True):
    total = sum(x*(y.conjugate() if conjugate else y)
                for x,y in zip(a,b))
    assert total.imag == 0 and total.real % 4 == 0
    return int(total.real / 4)

for row in rows:
    print([pair(row, other) for other in rows])
print([pair(rows[1], other, False) for other in rows])
```
```output
[1, 0, 0, 0]
[0, 1, 0, 0]
[0, 0, 1, 0]
[0, 0, 0, 1]
[0, 0, 0, 1]
```
没有共轭的配对将 $\chi_1$ 与它的共轭 $\chi_3$ 配到一起，反而让 $\chi_1$ 与自身的配对为零。这样的配对不可能是正定内积。
:::

## 练习 {#exercises}

:::: exercise 三角形特征标的范数 {#ex-4-1} ★
计算三顶点置换特征标的范数平方以及平凡表示的重数。
::: solution
有一个幺元、三个反射和两个非平凡旋转。范数平方为 $(9+3+0)/6=2$。与常值特征标的内积为 $(3+3+0)/6=1$。所以另有一种不可约表示也出现一次。
```check
same(Rational(3**2+3*1**2,6),2)
same(Rational(3+3*1,6),1)
```
:::
::::

:::: exercise 矩阵空间上的迹 {#ex-4-2} ★★
设 $A=\operatorname{diag}(1,-2)$，$B=\operatorname{diag}(3,4,5)$。用两种方式求二行三列矩阵空间上 $T\mapsto ATB$ 的迹。
::: solution
矩阵单位对应的特征值为 $3,4,5,-6,-8,-10$，和为 $-12$。也可直接将两个迹相乘得 $(1-2)(3+4+5)=-12$。
```check
same(sum(i*j for i in [1,-2] for j in [3,4,5]),-12)
same(trace(diag(1,-2))*trace(diag(3,4,5)),-12)
```
:::
::::

:::: exercise 从迹识别核 {#ex-4-3} ★★★
证明 $g$ 在 $V$ 上作用为恒等映射当且仅当 $\chi_V(g)=\dim V$。
::: solution nocheck
恒等作用具有所述迹。反过来，先选一组使表示酉化的基。每一列都是单位向量，故每个对角元的实部至多为一。迹等于维数迫使所有实部都为一。模长至多为一且实部为一的数只能是 1。每个单位列向量的其余各项因而都为零。
:::
::::

## 自测 {#quiz}

```quiz

? 置换特征标在 $g$ 处计算什么？
- [ ] $g$ 的阶
- [ ] 所有长度的循环总数
- [x] $g$ 固定的点数
> 只有不动点对应的对角元非零。

? 一个表示的特征标的平均值是什么？
- [x] 它的不动子空间的维数
- [ ] 总是它的全部维数
- [ ] 总是零
> 平均群作用得到向不动向量空间的投影。

? 某特征标的范数平方为四。哪一项可能给出其完整的不可约分解？
- [ ] 仅有一种不可约表示，出现一次
- [x] 仅有一种不可约表示，出现两次
- [ ] 恰好两种不同构的不可约表示各出现一次
> 重数的平方和必须为四。
```
