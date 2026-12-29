---
title: 功、通量与霍奇星算子
part: 1
minutes: 75
needs: 多重线性映射、行列式与向量微积分
lead: 平面中的同一个速度场沿一条线能给出两种不同的测量。沿线行进的小船与沿线设置的闸门关心不同的分量。
goals:
  - 用行列式构造交替测量
  - 用微分形式分别表示向量场的功和通量
  - 计算霍奇星算子并识别它对度量和定向的依赖
---

## 同一场的两种读数 {#readings}

在平面速度场 $F=(P,Q)$ 中的一点取位移向量 $v=(a,b)$。切向读数是 $Pa+Qb$，向右的通量读数是 $Pb-Qa$，因为顺时针旋转直角得到的 $(b,-a)$ 与 $v$ 等长。若场随位置变化，须沿路径积分这些局部读数。反向取 $v$ 会使两种读数都变号。

在给定点，$dx$ 与 $dy$ 是坐标泛函，满足 $dx(v)=a$、$dy(v)=b$。它们构成对偶空间的一组基。光滑变化的线性泛函称为**一形式**。上面的两个一形式是
$$
\alpha=P\,dx+Q\,dy,\qquad \beta=P\,dy-Q\,dx .
$$
对力场，$\alpha$ 测量微小的功。对速度场，沿闭路积分 $\alpha$ 得环流。沿边界行进且保持区域在左侧，积分 $\beta$ 就得到向外通量。因此外边界沿逆时针方向，孔洞边界沿顺时针方向。取 $F=(3,1)$、$v=(2,-1)$，两种读数分别为 $5$ 与 $-5$。通量的符号表明流体穿向左侧。

## 同时测量多个方向 {#wedge}

$\R^n$ 的开集上的 **$k$ 形式**在每一点给出一个交替的 $k$ 重线性标量测量，输入是该点的向量，系数光滑。零次形式就是光滑函数。交替意味着交换两个变量就变号，所以输入向量重复时结果为零。对一形式 $\eta_1,\ldots,\eta_k$，定义**楔积**（也称外积）
$$
(\eta_1\wedge\cdots\wedge\eta_k)(v_1,\ldots,v_k)
=\det[\eta_i(v_j)]_{i,j=1}^k .
$$
例如 $(dx\wedge dy)(v,w)=v_xw_y-v_yw_x$ 测量平行四边形的有向面积。行列式自动记录定向。由多重线性和重复向量的性质可知，交替测量在线性相关的向量组上都为零。

对递增指标列 $I=(i_1,\ldots,i_k)$，楔积 $dx^I=dx^{i_1}\wedge\cdots\wedge dx^{i_k}$ 构成一组基。对按指标递增排列的坐标向量组，每个这样的楔积只在对应的一组上取一，在其余各组上取零。由多重线性与交替性，这些取值完全确定测量。维数为 $\binom nk$，当 $k>n$ 时为零。

基楔积相乘时把指标列接在一起，去掉有重复指标的项，再排序，每交换一次乘以负号。双线性延拓即可。按行列式展开可知，这与一形式楔积的定义一致。把次数为 $k$ 的整块移过次数为 $\ell$ 的整块要交换 $k\ell$ 次，故符号为 $(-1)^{k\ell}$。

## 从方向得到通量 {#star}

固定欧氏长度与标准定向，体积形式为 $\mathrm{vol}=dx^1\wedge\cdots\wedge dx^n$。在 $k$ 形式上取使递增坐标楔积成为标准正交基的内积。**霍奇星算子**按下述规则把次数 $k$ 变为次数 $n-k$，
$$
\eta\wedge\star\omega=\langle\eta,\omega\rangle\,\mathrm{vol}
\qquad(\deg\eta=\deg\omega=k).
$$
构造 $\star dx^I$ 时取补指标列 $I^c$，并选取符号使得 $dx^I\wedge\star dx^I=\mathrm{vol}$。其余同次数的基楔积都会与这个补指标列重复某个指标，故满足定义式。每个补指标系数都被对应的检验唯一确定。交换两块便得 $\star\star\omega=(-1)^{k(n-k)}\omega$。

在二维中 $\star dx=dy$、$\star dy=-dx$，故 $\beta=\star\alpha$。在三维中，
$$
\star(P\,dx+Q\,dy+R\,dz)
=P\,dy\wedge dz+Q\,dz\wedge dx+R\,dx\wedge dy .
$$
作用在 $v,w$ 上，对 $F=(P,Q,R)$ 得 $F\cdot(v\times w)$，即穿过有向平行四边形的通量。循环次序 $dz\wedge dx$ 很重要。

反转定向使体积形式变号，因而星算子也变号。改变度量也可能改变星算子。例如长度平方为 $4\,dx^2+dy^2$ 时，标准正交的余向量是 $2dx,dy$，正体积形式是 $2dx\wedge dy$。此时 $\star dx=dy/2$ 且 $\star dy=-2dx$。若将**两个**坐标方向的长度都乘上同一个正数 $c$，则此处一形式上的星算子保持不变。标准正交余向量对 $c\,dx,c\,dy$ 给出 $\star(c\,dx)=c\,dy$。定义楔积的行列式无须选择长度。

::: compute 逐次核对符号
用排序后的指标元组表示每个基楔积。数逆序对确定其星算子符号。检验四维中所有基楔积。
```python
from itertools import combinations

def star(I, n):
    J = tuple(j for j in range(1,n+1) if j not in I)
    inversions = sum(i > j for i in I for j in J)
    return (-1)**inversions, J

n = 4
for k in range(n+1):
    basis = list(combinations(range(1,n+1),k))
    for I in basis:
        a, J = star(I,n)
        b, K = star(J,n)
        assert K == I and a*b == (-1)**(k*(n-k))
    print(k, len(basis), a*b)
print(star((1,3), n))
```
```output
0 1 1
1 4 -1
2 6 1
3 4 -1
4 1 1
(-1, (2, 4))
```
在四维空间中，二形式很特殊。星算子把二形式映到二形式且平方为恒等算子，因此二形式空间可分解为对应于特征值 $+1$ 和 $-1$ 的两个特征子空间的直和。
:::

## 练习 {#exercises}

:::: exercise 测量平行四边形 {#ex-1-1} ★
对 $F=(1,-2,3)$，求按次序由 $v=(1,1,0)$、$w=(0,1,2)$ 张成的有向平行四边形上的通量。
::: solution
三个循环子式为 $2,-2,1$，故通量为 $2+4+3=9$。反转次序得 $-9$。
```check
F=Matrix([1,-2,3])
v,w=Matrix([1,1,0]),Matrix([0,1,2])
same(F.dot(v.cross(w)),9)
same(F.dot(w.cross(v)),-9)
```
:::
::::

:::: exercise 两种读数确定一个场 {#ex-1-2} ★★
常向量场 $(P,Q)$ 沿非零有向线段 $v=(a,b)$ 所做的功为 $W$，向右通量为 $J$。求 $P$ 和 $Q$。
::: solution
测量矩阵两行为 $(a,b)$ 和 $(b,-a)$。其平方为 $(a^2+b^2)I$，故 $P=(aW+bJ)/(a^2+b^2)$、$Q=(bW-aJ)/(a^2+b^2)$。
```check
A=Matrix([[x,y],[y,-x]])
same(A*A,(x**2+y**2)*eye(2))
```
:::
::::

:::: exercise 分解二形式 {#ex-1-3} ★★★
对定向欧氏四维空间中的任意二形式 $\omega$，求和为 $\omega$ 且满足 $\star\omega_\pm=\pm\omega_\pm$ 的分量 $\omega_+,\omega_-$。
::: solution nocheck
对 $\omega$ 与 $\star\omega$ 作和差，得 $\omega_\pm=(\omega\pm\star\omega)/2$。应用星算子并利用这个次数下的 $\star^2=1$ 即可验证两个符号。和与差两个方程保证唯一性。
:::
::::

## 自测 {#quiz}

```quiz
? 二形式作用在平行向量上返回什么？
- [ ] 长度之积
- [x] 零
- [ ] 点积
> 交替形式作用在线性相关的向量组上时，取值为零。

? 在定向欧氏平面的正向标准正交坐标中，$\star dy$ 是什么？
- [ ] $dx$
- [ ] $dy$
- [x] $-dx$
> 把它作为右因子，楔乘在 $dy$ 后应得到正面积形式。

? 哪个构造无须度量？
- [x] 两个给定余向量的楔积
- [ ] 单位化
- [ ] 霍奇星算子
> 楔积只用到取值和行列式。
```
