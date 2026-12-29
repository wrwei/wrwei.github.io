---
title: 旋转立方体的八个顶点
part: 3
minutes: 110
needs: 对称群、带符号的置换矩阵、特征标表与张量积
lead: 在立方体的每个顶点安放一个传感器。转动立方体会置换八个读数。先计算旋转群的特征标表，再将各种模式写成坐标的函数，找出可以各自独立变换的读数模式。
goals:
  - 将旋转群与四条体对角线上的对称群等同
  - 推导并检验五个不可约特征标行
  - 显式构造顶点读数的不变分量
---

## 记录四条体对角线 {#cube}

将立方体中心放在原点，顶点集为 $X=\{(\pm1,\pm1,\pm1)\}$。保持定向的旋转置换六个面心 $\pm e_1,\pm e_2,\pm e_3$。因此它们的矩阵是行列式为一的带符号置换矩阵。反过来，每个这样的矩阵都保持立方体且为旋转。从坐标轴的六个置换中选一个，再自由选两个符号，最后一个符号由行列式决定。所以旋转群 $G$ 的阶为 24。

在每对相对顶点中各取一个代表，统一选择坐标乘积为 $+1$ 的顶点，

$$
v_1=(1,1,1),\quad v_2=(1,-1,-1),\quad
v_3=(-1,1,-1),\quad v_4=(-1,-1,1).
$$

每个 $g$ 置换四条直线 $\mathbb R v_i$，诱导置换 $p_g\in S_4$。它使坐标乘积再乘以一个符号因子 $\delta_g$，即矩阵中三个非零项的符号之积。每个顶点对应的这个符号都相同，所以

$$
gv_i=\delta_g v_{p_g(i)}.
$$

若 $p_g=e$，旋转在这些生成向量上都乘以同一个标量 $\delta_g$。它们确实生成整个空间，因为 $i=2,3,4$ 时的 $v_1+v_i$ 分别是三个坐标向量的两倍。矩阵 $-I_3$ 的行列式为 $-1$，所以核中只有幺元。同态 $g\mapsto p_g$ 为单射，两个群的阶都为 24，故它是同构。

还须用 $p_g$ 表示**符号** $\delta_g$。令线性映射 $F:\mathbb C^4\to\mathbb C^3$ 将 $e_i$ 送到 $v_i$。它的秩为三，且因 $\sum_i v_i=0$ 而零化常向量。因此它把坐标和为零的子空间 $U$ 同构地映到 $\mathbb C^3$。限制到该子空间，上式给出

$$
gF=\delta_g F\rho_U(p_g).
$$

置换作用在 $U$ 上的行列式是 $\operatorname{sgn}(p_g)$，因为去掉的常向量直线贡献行列式一。对刚才的等式取行列式，得到 $1=\delta_g^3\operatorname{sgn}(p_g)$，故 $\delta_g=\operatorname{sgn}(p_g)$。三维旋转作用就是标准表示与符号表示的张量积 $U\otimes\varepsilon$。

## 从两个小集合构造特征标表 {#table}

用紧凑记号，$S_4$ 的五种循环类型的代表为 $e,(12),(12)(34),(123),(1234)$。选一个对换有六种方法，划成两对有三种，三循环可先选四个字母之一略去再选两个方向之一，以字母 1 开始的四循环有六个。加上幺元便得到下表中的共轭类大小。

标准表示一行的每项等于保持不变的体对角线条数减一。为了得到另一个表示，考虑四个字母分成两对的三种无序划分上的置换作用，

$$
12\mid34,\qquad 13\mid24,\qquad 14\mid23.
$$

五个代表分别固定 $3,1,3,0,1$ 个划分。例如 $(12)(34)$ 保持每个划分，但可能交换划分中的两对。四循环固定将循环中相对位置配对的那个划分。从此置换表示中去掉常向量直线就得到二维表示 $D$。

| 代表元 | $e$ | $(12)$ | $(12)(34)$ | $(123)$ | $(1234)$ |
|---|---:|---:|---:|---:|---:|
| 共轭类大小 | 1 | 6 | 3 | 8 | 6 |
| $\mathbf1$ | 1 | 1 | 1 | 1 | 1 |
| $\varepsilon$ | 1 | $-1$ | 1 | 1 | $-1$ |
| $U$ | 3 | 1 | $-1$ | 0 | $-1$ |
| $U\otimes\varepsilon$ | 3 | $-1$ | $-1$ | 0 | 1 |
| $D$ | 2 | 0 | 2 | $-1$ | 0 |

标准表示及其与符号表示的张量积的不可约性已经证明。$D$ 对应行的范数平方为 $(4+3\cdot4+8)/24=1$，故也不可约。五行互不相同，且 $1+1+9+9+4=24$，覆盖整个正则表示。这就是完整的表。

## 八个顶点上的读数 {#patterns}

每个顶点都唯一写成 $a v_i$，其中 $a=\pm1$。它不动当且仅当 $p_g(i)=i$ 且 $\operatorname{sgn}(p_g)=1$。故顶点表示的特征标为 $(8,0,0,2,0)$。计算五个加权内积得重数 $(1,1,1,1,0)$。例如 $D$ 的重数为 $(8\cdot2+8\cdot2\cdot(-1))/24=0$。所以

$$
\mathbb C^X\simeq\mathbf1\oplus\varepsilon\oplus U\oplus(U\otimes\varepsilon).
$$

为了明确给出各个分量，在 $X$ 上使用坐标函数 $x,y,z$。把 $f(v)\overline{h(v)}$ 在所有顶点上的平均值定义为两函数的内积。在此内积下，以下八个单项式两两正交。任意两个不同单项式相乘，利用 $x^2=y^2=z^2=1$ 可化为若干不同坐标的非常数乘积。翻转其中一个坐标，会使求和中各项正负配对。各单项式范数为一，故这八个函数构成基。

| 不变分量的一组基 | 变换规律的原因 | 类型 |
|---|---|---|
| $1$ | 常值读数保持不变。 | $\mathbf1$ |
| $xyz$ | 坐标乘积乘以 $\delta_g$。 | $\varepsilon$ |
| $x,y,z$ | 系数向量按旋转变换。 | $U\otimes\varepsilon$ |
| $yz,zx,xy$ | 将上一行的三个函数分别乘以 $xyz$，再作一次符号扭转。 | $U$ |

对线性函数 $f_c(v)=c^\mathsf{T} v$，因为 $g$ 正交，作用为 $f_c(g^{-1}v)=f_{gc}(v)$。最后一行再用到 $\varepsilon^2=\mathbf1$。这四个生成空间就是预测的独立模式。任意读数 $f$ 中模式 $m$ 的系数等于 $f(v)m(v)$ 在八个顶点上的简单平均。

::: compute 独立分类全部旋转
生成所有行列式为一的带符号坐标置换。对每个置换读出它在体对角线上的作用，并直接计算固定顶点数。输出的键将循环长度按降序排列。
```python
from itertools import permutations, product
from collections import Counter
from math import prod

X = list(product((-1,1), repeat=3))
lines = [v for v in X if prod(v)==1]
def cycle_type(p):
    seen, lengths = set(), []
    for i in range(len(p)):
        if i in seen:
            continue
        count = 0
        while i not in seen:
            seen.add(i)
            i = p[i]
            count += 1
        lengths.append(count)
    return tuple(sorted(lengths, reverse=True))

counts = Counter()
for p in permutations(range(3)):
    inv = sum(p[i] > p[j] for i in range(3) for j in range(i+1,3))
    for signs in X:
        if (-1)**inv * prod(signs) != 1:
            continue
        def act(v):
            return tuple(signs[i]*v[p[i]] for i in range(3))
        def axis(v):
            return lines.index(tuple(prod(v)*u for u in v))
        q = [axis(act(v)) for v in lines]
        fixed = sum(act(v)==v for v in X)
        counts[cycle_type(q), fixed] += 1
for (kind, fixed), number in sorted(counts.items()):
    print(kind, fixed, number)
```
```output
(1, 1, 1, 1) 8 1
(2, 1, 1) 0 6
(2, 2) 0 3
(3, 1) 2 8
(4,) 0 6
```
后两列记录固定顶点数与共轭类大小。以共轭类大小加权求固定顶点数之和得到 $8+8\cdot2=24$，再除以群的阶就能验证只有一个轨道。
:::

## 练习 {#exercises}

:::: exercise 一个发亮的顶点 {#ex-8-1} ★
设 $f$ 在 $(1,1,1)$ 处为一，其余位置为零。计算它的八个模式系数，并将 $f$ 重建为乘积形式。
::: solution
每个单项式在发亮顶点处都为一，所以各系数为 $1/8$。和式可写成 $(1+x)(1+y)(1+z)/8$。一个负坐标就使某个因子为零，而全正顶点给出一。
```check
from itertools import product
same([(1+i)*(1+j)*(1+k)//8 for i,j,k in product([-1,1],repeat=3)],[0]*7+[1])
same(expand((1+x)*(1+y)*(1+z)),1+x+y+z+x*y+x*z+y*z+x*y*z)
```
:::
::::

:::: exercise 相对顶点读数相同 {#ex-8-2} ★★
分解满足 $f(-v)=f(v)$ 的读数子空间。还剩多少维？
::: solution
每对相对顶点有一个自由取值，维数为四。只有偶数次模式保留，即 $1,yz,zx,xy$。它们的生成空间给出 $\mathbf1\oplus U$。也可以通过给每条体对角线记录一个值来得到这一结论。
```check
same([1+v for v in [3,1,-1,0,-1]],[4,2,0,1,0])
same(sum([1,3]),4)
```
:::
::::

:::: exercise 旋转表示的对称平方 {#ex-8-3} ★★★
设 $V=U\otimes\varepsilon$ 是三维旋转表示。用特征标表与平方公式分解 $\operatorname{Sym}^2 V$。
::: solution
按表中顺序，各代表元平方后的类型为 $e,e,e,(123),(12)(34)$。因此 $\chi_V(g^2)$ 的值为 $(3,3,3,0,-1)$。将其与特征标值的平方 $(9,1,1,0,1)$ 合并，和的一半为 $(6,2,2,0,0)$，恰等于 $\mathbf1,U,D$ 三行之和。故分解为 $\mathbf1\oplus U\oplus D$。
```check
V=[3,-1,-1,0,1]
vals=[(a*a+b)//2 for a,b in zip(V,[3,3,3,0,-1])]
same(vals,[6,2,2,0,0])
same(vals,[1+u+d for u,d in zip([3,1,-1,0,-1],[2,0,2,-1,0])])
```
:::
::::

## 自测 {#quiz}

```quiz

? 为什么旋转在四条体对角线上的作用忠实？
- [ ] 每个旋转都固定一个顶点
- [x] 固定所有体对角线迫使旋转矩阵为标量矩阵，行列式为一又迫使该标量为 1
- [ ] 四个体对角线代表向量都线性无关
> 另一种共同符号会给出不允许的矩阵 $-I_3$。

? 哪个不含幺元的共轭类中的每个旋转都固定两个顶点？
- [ ] 对换
- [ ] 四循环
- [x] 三循环
> 恰有一条体对角线不动，且它的两个端点符号都不变。

? 哪个不可约表示没有出现在八个读数的表示中？
- [x] $D$
- [ ] $U$
- [ ] $\varepsilon$
> 与 $D$ 求内积时，幺元和三循环的贡献相消。
```
