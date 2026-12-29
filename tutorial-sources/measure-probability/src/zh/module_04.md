---
title: 条件期望
part: 2
minutes: 105
needs: 模块 1–3、拉东–尼科迪姆密度与柯西–施瓦茨不等式
lead: 只有粗略读数或连续变量的精确观测时，怎样作出最佳预测？把概率比值推广为积分恒等式。
goals:
  - 构造条件期望并证明除零测集外的唯一性
  - 证明塔式性质、条件詹森不等式与投影恒等式
  - 解释精确读数概率为零时的条件预测
---

## 从不完整记录作预测 {#partition}

实验室测量 $X$，但起初只报告读数所属的组别。在概率为正的组 $A$ 上，自然预测为 $E[X\mathbf1_A]/P(A)$。把 $P(A)$ 乘回去，会得到一条可推广到有限划分之外的性质。在每个组上，预测值与实际值的期望总量相同。

令 $\mathcal G\subseteq\mathcal F$ 是预测者可用的信息 σ 代数。对可积变量 $X$，**条件期望** $Y=E[X\mid\mathcal G]$ 是一个可积且 $\mathcal G$ 可测的随机变量，对所有可用事件满足

$$
\int_A Y\,dP=\int_A X\,dP\qquad(A\in\mathcal G).
$$

可测性要求预测只能用现有信息作出。积分恒等式表示，用任一已知事件检验时预测误差的均值为零。取 $A=\Omega$ 得 $E[Y]=E[X]$。若只检验全集，即使观测揭示了精确值，也会容许常数预测 $E[X]$。

::: example 两组报告
四个结果的概率为 $(1,2,3,2)/8$，取值为 $(0,3,4,10)$。组别把前两个与后两个分开。第一组的条件均值为 $(0+6)/3=2$，第二组为 $(12+20)/5=32/5$。因此随机变量 $Y$ 在四个结果上的值为 $(2,2,32/5,32/5)$。其均值为 $19/4$，与 $X$ 相同。
```check
p_=Matrix([1,2,3,2])/8
X_=Matrix([0,3,4,10])
Y_=Matrix([2,2,Rational(32,5),Rational(32,5)])
for group_ in [[0,1],[2,3]]:
    same(sum(p_[i_]*(X_[i_]-Y_[i_]) for i_ in group_),0)
same(p_.dot(X_),Rational(19,4))
same(p_.dot(Y_),p_.dot(X_))
```
:::

## 这个随机变量从何而来 {#existence}

对非负可积 $X\ge0$，在 $(\Omega,\mathcal G)$ 上定义有限测度 $\nu(A)=\int_A X\,dP$。它关于 $P$ 在 $\mathcal G$ 上的限制绝对连续。由[有限测度的拉东–尼科迪姆定理](../measure-theory/module_08_ZH.html#rn)，它具有非负的 $\mathcal G$ 可测密度 $Y$。密度的定义方程正是所需积分恒等式。$\nu(\Omega)$ 有限保证 $Y$ 可积。

对有正有负的 $X$，分别对 $X^+$ 和 $X^-$ 应用该论证再相减。证明唯一性时，若 $Y,Z$ 都满足要求，则事件 $A=\{Y>Z\}$ 属于 $\mathcal G$ 且 $\int_A(Y-Z)\,dP=0$。被积函数在该事件上为正，故 $P(A)=0$。交换两变量，得到几乎必然相等。具体选取的代表称为一个**版本**。以下条件期望的等式都按几乎必然理解。

## 从检验恒等式推出运算法则 {#tools}

**线性与保序。** 对定义恒等式两边取相同的线性组合，再用唯一性即可。密度构造给出非负性。对差使用非负性得到单调性。特别地，$\lvert E[X\mid\mathcal G]\rvert\le E[\lvert X\rvert\mid\mathcal G]$，取期望便知条件期望不会增大 $L^1$ 范数。

**提出已知因子。** 对有界且 $\mathcal G$ 可测的 $H$，

$$
E[HX\mid\mathcal G]=H E[X\mid\mathcal G].
$$

先对 $H=\mathbf1_B$、$B\in\mathcal G$ 在 $A\cap B$ 上检验。相加得到简单函数情形，再用一致有界的简单函数逼近一般的有界可测 $H$，并使用支配收敛定理。特别地，$E[HX]=E[HY]$。

**塔式性质。** 若 $\mathcal H\subseteq\mathcal G$，$\mathcal H$ 中每个检验在 $\mathcal G$ 中也可以使用。因此

$$
E[E[X\mid\mathcal G]\mid\mathcal H]=E[X\mid\mathcal H].
$$

若反过来，$E[X\mid\mathcal H]$ 已是 $\mathcal G$ 可测的，因此给定 $\mathcal G$ 再取条件期望不改变它。这里用到了嵌套关系。若两份报告并不嵌套，第二次平均可能丢失或改变信息。

**独立性。** 若 $X$ 与 $\mathcal G$ 独立，则常数 $E[X]$ 通过每个检验，因为 $E[X\mathbf1_A]=E[X]P(A)$。先在 $X$ 为示性函数时证明这个分解，再用简单函数逼近。只知道一个条件矩恒定，一般不能反推独立。

## 平方误差为什么选出这个预测 {#prediction}

::: theorem 条件詹森不等式
若 $\varphi:\mathbb R\to\mathbb R$ 为凸函数且 $X,\varphi(X)$ 都可积，则 $\varphi(E[X\mid\mathcal G])\le E[\varphi(X)\mid\mathcal G]$ 几乎必然成立。
:::

在每个有理点选择一条位于 $\varphi$ 下方、在 $r$ 相切的支撑直线 $a_rx+b_r$。可在左右导数之间选取斜率。这些直线的上确界处处等于 $\varphi$。让有理点趋向任意给定点，在其小邻域中支撑斜率由外侧两个固定点给出的割线斜率控制，因此由连续性可知支撑值趋于函数值。对每条直线应用保序性和线性性，再取上确界。有理点可数，因此能同时去掉所有比较涉及的零测集。

取 $\varphi(x)=x^2$。若 $X\in L^2$，预测 $Y$ 也属于 $L^2$。若 $Z$ 是任意 $\mathcal G$ 可测的平方可积备选预测，检验恒等式给出 $E[(X-Y)(Y-Z)]=0$。若 $Y-Z$ 无界，先在 $\pm K$ 处截断，应用有界检验，再借助柯西–施瓦茨不等式及截断变量的 $L^2$ 收敛取极限。展开平方得到

$$
E[(X-Z)^2]=E[(X-Y)^2]+E[(Y-Z)^2].
$$

只有几乎必然满足 $Z=Y$ 的预测才能取到最小值。从 $L^2$ 的几何角度看，这就是到基于 $\mathcal G$ 的预测所成子空间的**正交投影**。取 $Z=E[X]$ 还得到全方差公式。

::: compute 用每个可用事件检验预测
回到四个结果的例子。用加权总量计算各组预测，再比较常数预测的误差与投影恒等式右边的两项。
```python
from fractions import Fraction as F

p = [F(x, 8) for x in (1, 2, 3, 2)]
x = [0, 3, 4, 10]
groups = [(0, 1), (2, 3)]

def average(indices):
    return sum(p[i]*x[i] for i in indices)/sum(p[i] for i in indices)

y = [None]*4
for group in groups:
    for i in group:
        y[i] = average(group)
    assert sum(p[i]*(x[i]-y[i]) for i in group) == 0
z = [average(range(4))]*4

def loss(a, b):
    return sum(w*(u-v)**2 for w, u, v in zip(p, a, b))

print(*y)
print(loss(x, z), loss(x, y), loss(y, z))
assert loss(x, z) == loss(x, y) + loss(y, z)
```
```output
2 2 32/5 32/5
171/16 123/20 363/80
```
两个组的恒等式推出所有组并集上的恒等式。试把首尾两个观测放在一起，中间两个放在一起。总体常数预测不变。新划分能解释更多方差吗？
:::

## 给定连续变量的精确读数 {#continuous}

用 $E[X\mid U]$ 简写 $E[X\mid\sigma(U)]$。在三角形 $0<x<u<1$ 上，设 $(X,U)$ 的联合密度为二。在 $0<u<1$ 内，$U$ 的边缘密度为 $2u$。我们提出 $Y=U/2$。对任意博雷尔集 $B$，利用[累次积分](../measure-theory/module_07_ZH.html#tonelli)检验事件 $\{U\in B\}$。

$$
E[X\mathbf1_{\{U\in B\}}]=\int_{B\cap(0,1)}\int_0^u 2x\,dx\,du=\int_{B\cap(0,1)}(u/2)(2u)\,du.
$$

这正是 $E[Y\mathbf1_{\{U\in B\}}]$，因此预测成立。函数 $u\mapsto u/2$ 是自然的连续版本。因 $P(U=1/2)=0$，即使在 $u=1/2$ 改取别的值，条件期望仍几乎必然相等。单个零概率输入上的具体预测取决于所选版本，定义中的事件检验不能唯一确定它。

## 练习 {#exercises}

:::: exercise 条件二阶矩 {#ex-4-1} ★
在三角形例子中求 $E[X^2\mid U]$ 和 $\operatorname{Var}(X\mid U)$。核对第一个式子能给出无条件二阶矩。
::: solution
检验积分的内层为 $\int_0^u2x^2\,dx=2u^3/3$。在 $0<u<1$ 时，除以 $2u$ 得 $U^2/3$。减去 $(U/2)^2$ 得条件方差 $U^2/12$。用边缘密度积分条件二阶矩得到 $1/6$。
```check
second_=integrate(2*x**2,(x,0,u))/(2*u)
same(second_,u**2/3)
same(second_-(u/2)**2,u**2/12)
same(integrate(second_*2*u,(u,0,1)),Rational(1,6))
```
:::
::::

:::: exercise 条件均值恒定但仍有依赖 {#ex-4-2} ★★
令 $X$ 在 $\{-2,-1,1,2\}$ 上均匀分布，观测 $U=\lvert X\rvert$。求条件均值。两个变量是否独立？
::: solution
给定任一可能的绝对值后，正负两种符号的条件概率相等，所以 $E[X\mid U]=0=E[X]$。然而 $P(X=2\mid U=1)=0$，且 $P(X=2)=1/4$。条件二阶矩 $U^2$ 也随观测而变。
```check
for d_ in (1,2):
    same((-d_+d_)/2,0)
    same(((-d_)**2+d_**2)/2,d_**2)
```
:::
::::

:::: exercise 两个独立测量值与它们的和 {#ex-4-3} ★★★
设 $X,Y$ 独立同分布且可积。不用密度证明 $E[X\mid X+Y]=(X+Y)/2$。
::: solution nocheck
令 $S=X+Y$。交换 $X,Y$ 保留联合分布，并使每个博雷尔集 $B$ 对应的事件 $\{S\in B\}$ 不变。因此 $X$ 和 $Y$ 在这些事件上的积分相同。给定 $S$ 的条件期望由唯一性相等，由线性性相加为 $S$。
:::
::::

## 自测 {#quiz}

```quiz
? 哪两条性质确定一个可积条件期望？
- [x] 对已有信息可测且通过积分检验
- [ ] 只有正确的无条件均值
- [ ] 与观测独立
> 第一项同时要求可用性以及所有观测事件上的一致性。

? 这里的塔式性质需要什么？
- [ ] 独立报告
- [ ] 有限样本空间
- [x] 嵌套的信息
> 较粗的检验也属于较细 σ 代数中的检验。

? 条件均值的版本可以如何改变？
- [ ] 任意小正概率事件上的值都可改
- [x] 保持可测性时可改动已知零概率事件上的值
- [ ] 不重新检验即可改变 σ 代数
> 积分无法区分几乎必然相同的版本。
```
