---
title: 模与正合列
part: 1
minutes: 85
needs: 向量空间、线性映射、理想与商
lead: 每个模四剩余类可由两个比特确定。这两位能否独立相加？短正合列记录映射保留的信息，研究它的分裂性可以判断能否通过线性映射恢复这些信息。
goals:
  - 以环中元素作标量，用生成元与关系描述模
  - 证明如何用商模描述映射的像
  - 判断短正合列是否分裂
---

## 可能没有逆元的标量 {#modules}

一个 **$R$-模**是带有标量作用 $R\times M\to M$ 的加法阿贝尔群 $M$。对任意 $r,s\in R$ 与 $u,v\in M$，这一作用满足

$$
r(u+v)=ru+rv,\quad (r+s)u=ru+su,\quad (rs)u=r(su),\quad 1u=u.
$$

若环是域，这就是向量空间的公理。每个阿贝尔群通过重复相加成为 $\mathbb Z$-模，负数倍用相反元定义。$R$ 的每个理想都是 $R$-模。**子模**是对标量作用封闭的加法子群。若 $N\subseteq M$ 是子模，商群 $M/N$ 通过 $r(u+N)=ru+N$ 成为模。若给 $u$ 加上 $N$ 中的元素，$ru$ 的改变量也属于 $N$。

若每个元素都能写成 $\sum r_i m_i$，则称 $m_1,\ldots,m_d$ **生成** $M$。基还要求表示唯一。有基的模叫**自由模**。在 $\mathbb Z$-模 $\mathbb Z/4\mathbb Z$ 中，1 的类生成整个模，但满足关系 $4\cdot\bar1=0$。实际上，该模中任何非零元都不能作为基向量，因为它乘以 4 都得零。

对 $u\in M$ 定义**零化理想** $\operatorname{Ann}(u)=\{r\in R:ru=0\}$。由分配律和结合律知它确为理想。对理想 $I$，用 $IM$ 表示由 $iu$ 的有限和组成的子模，其中 $i\in I,u\in M$。$I$ 中所有元素都零化商模 $M/IM$，故该商模的标量可以取自 $R/I$。

## 丢失了哪些信息？ {#quotient}

一个 **$R$-线性映射** $f:M\to N$ 保持加法，且满足 $f(ru)=rf(u)$。其核与像在这些运算下封闭，因此都是子模。把 $u+\ker f$ 送到 $f(u)$ 给出

$$
M/\ker f\simeq\operatorname{im}f.
$$

事实上，$f(u)=f(v)$ 当且仅当 $u-v\in\ker f$。这条等价关系同时保证良定义性与单射性。按构造，映射线性且覆盖整个像。

给定 $M$ 的一组生成元 $m_1,\ldots,m_d$，用 $(r_i)\mapsto\sum r_i m_i$ 定义 $R^d\to M$。其核正是**关系**组成的模。例如在 $R=k[x,y]$ 中，理想 $(x,y)$ 由 $x,y$ 生成。若 $ax+by=0$，置 $x=0$ 得 $b(0,y)y=0$，故 $x$ 整除 $b$。写 $b=cx$，消去 $x$ 得 $a=-cy$。所有关系恰为 $R(-y,x)$。

## 成为直和所需的附加条件 {#exact}

若进入某一项的映射的像等于离开它的映射的核，则称映射列在该项**正合**。一条**短正合列**

$$
0\longrightarrow L\xrightarrow{i}M\xrightarrow{p}N\longrightarrow0
$$

表示 $i$ 为单射、$\ker p=i(L)$ 且 $p$ 为满射。若存在线性截面 $s:N\to M$ 使 $ps=\operatorname{id}_N$，则称其**分裂**。

此时直和 $L\oplus N$ 是按分量运算的有序对组成的模，经 $(l,n)\mapsto i(l)+s(n)$ 同构到 $M$。给定 $m$，若它是某个有序对 $(l,n)$ 的像，则必有 $n=p(m)$。于是 $m-s(n)$ 在 $\ker p$ 中，所以存在唯一的 $l$ 满足 $i(l)=m-s(n)$。分解的存在性与唯一性同时得证。

取 $M=\mathbb Z/4\mathbb Z$，$L=N=\mathbb Z/2\mathbb Z$。令 $i(\bar a)=\overline{2a}$，$p$ 为模二约化。偶数类恰为前者的像和后者的核，两端也正合。截面必须将 $\bar1$ 送到被 2 零化的奇数类，但两个奇数类都不满足。两位间的进位阻碍了分裂。

::: compute 寻找截面
设 $d$ 整除 $n$，考虑从模 $n$ 剩余类到模 $d$ 剩余类的约化映射。截面由 1 的像确定。检验它必须满足的两个条件。
```python
for n, d in [(4, 2), (6, 2), (6, 3), (8, 4)]:
    candidates = [a for a in range(n)
                  if a % d == 1 and d*a % n == 0]
    print(n, d, candidates)
```
```output
4 2 []
6 2 [3]
6 3 [4]
8 4 []
```
对每个候选值 $a$ 定义 $s(\bar b)=\overline{ba}$。第二个条件保证将 $b$ 改变 $d$ 不会改变输出。
:::

## 练习 {#exercises}

:::: exercise 循环子模 {#ex-2-1} ★
在 $\mathbb Z$-模 $\mathbb Z/12\mathbb Z$ 中求 $\bar8$ 的零化理想及它生成的子模。
::: solution
条件 $12\mid 8a$ 等价于 $3\mid a$。故映射 $a\mapsto\overline{8a}$ 的核为 $3\mathbb Z$，像由零、四、八的类组成，同构于 $\mathbb Z/3\mathbb Z$。
```check
same([i for i in range(12) if i*8%12==0],[0,3,6,9])
same(sorted({8*i%12 for i in range(12)}),[0,4,8])
```
:::
::::

:::: exercise 幂次不同的关系 {#ex-2-2} ★★
求 $k[x,y]^2$ 中满足 $ax^2+by=0$ 的全部有序对 $(a,b)$。
::: solution
置 $y=0$ 得 $a(x,0)=0$，从而 $a=cy$。在原关系中消去 $y$ 得 $b=-cx^2$。这样的有序对都可行，故答案为 $(y,-x^2)$ 生成的子模。
```check
same(expand(c*y*x**2-c*x**2*y),0)
```
:::
::::

:::: exercise 分裂的一个充分条件 {#ex-2-3} ★★★
证明若上面的短正合列中 $N$ 有一组有限基，则正合列分裂。
::: solution nocheck
由满射性，对每个基向量 $e_i$ 取提升 $m_i$ 使 $p(m_i)=e_i$。定义 $s(\sum r_ie_i)=\sum r_im_i$。基坐标的唯一性使它成为良定义的线性映射。作用 $p$ 即返回输入。若只有生成元，它们所满足的关系在选出的提升上可能失效。
:::
::::

## 自测 {#quiz}

```quiz

? 除了生成整个模，基还保证什么？
- [x] 每个元素有唯一的有限线性组合表示
- [ ] 非零标量都有逆元
- [ ] 底集有限
> 非零关系会给出零的两种表示。

? 所示序列在 $M$ 处正合是什么意思？
- [ ] 只需 $pi=0$，没有其他要求
- [ ] $\ker p=0$
- [x] $\ker p=i(L)$
> 仅有包含关系 $i(L)\subseteq\ker p$ 只能说明 $pi=0$。

? 为什么 $\mathbb Z/4\mathbb Z$ 的模二约化没有线性截面？
- [ ] 没有奇数类映到 1
- [x] 没有奇数类被 2 零化
- [ ] 没有元素映到零
> 线性截面会保持关系 $2\bar1=0$。
```
