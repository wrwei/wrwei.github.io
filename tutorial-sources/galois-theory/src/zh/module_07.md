---
title: 三次多项式分裂域的所有中间域
part: 3
minutes: 80
needs: 有限伽罗瓦对应与轮换记号
lead: 一个六次域中包含三个不同的三次域，其中一个完全包含在实数域中，另两个都有非实元素。从三个根的六个置换恢复这些域及其包含关系。
goals:
  - 计算两个生成自同构的作用
  - 列出每个子群及其不动域
  - 区分共轭域之间的同构与单个域的自同构
---

## 给根编号 {#generators}

回顾 $\alpha=\sqrt[3]2>0$、$\omega=(-1+i\sqrt3)/2$ 和 $L=\mathbb Q(\alpha,\omega)$。多项式 $t^3-2$ 的根为 $r_j=\omega^j\alpha$，其中 $j=0,1,2$，指标按模三计算。由模块 3 与 5，$[L:\mathbb Q]=6$，通过对这些指标的作用可把 $G=\operatorname{Gal}(L/\mathbb Q)$ 与 $S_3$ 等同。

令 $\rho$ 按轮换 $(0\,1\,2)$ 作用，即把 $j$ 送到 $j+1$。令 $\tau$ 按换位 $(1\,2)$ 作用，即把 $j$ 送到 $-j$。复共轭固定 $\alpha$ 并交换 $\omega,\omega^2$，所以它在 $L$ 上的限制就是 $\tau$。利用 $\omega=r_1/r_0$ 求它们在生成元上的作用。

$$
\begin{array}{c|cc}
 & \alpha & \omega\\ \hline
\rho & \omega\alpha & \omega\\
\tau & \alpha & \omega^2
\end{array}
$$

例如 $\rho(\omega)=r_2/r_1=\omega$。在指标上，复合 $\tau\rho\tau$ 把 $j$ 送到 $-(-j+1)=j-1$，故 $\tau\rho\tau=\rho^{-1}$。取 $k=0,1,2$，六个映射 $\rho^k$ 与 $\rho^k\tau$ 给出六个不同的置换 $j\mapsto j+k$ 和 $j\mapsto -j+k$，恰好穷尽整个群。

::: example 计算一对不可交换的映射
按右边先作用的约定考察 $\alpha$。有 $\rho\tau(\alpha)=\omega\alpha$，而 $\tau\rho(\alpha)=\omega^2\alpha$。它们在 $\omega$ 上的作用相同，因为 $\rho$ 同时固定两个本原三次单位根 $\omega,\omega^2$。两个复合在根的指标上分别为 $(0\,1)$ 与 $(0\,2)$。
```check
def mul(p,q): return tuple(p[i] for i in q)
rot=(1,2,0)
ref=(0,2,1)
same(mul(rot,ref),(1,0,2))
same(mul(ref,rot),(2,1,0))
same(mul(ref,mul(rot,ref)),mul(rot,rot))
```
:::

## 穷尽全部子群 {#subgroups}

由拉格朗日定理，子群阶为 $1,2,3$ 或 $6$。二阶子群由一个换位生成。恰有三个换位，每个固定一个指标 $j$，将该子群记为 $H_j$。两个三轮换互逆，故生成同一个三阶子群 $\langle\rho\rangle$。由于素数阶群为循环群，可能性已穷尽。一阶与六阶只给出单位子群和全群。

| 子群 | 阶 | 不动域 | 在 $\mathbb Q$ 上的次数 |
|---|---|---|---|
| $G$ | 6 | $\mathbb Q$ | 1 |
| $\langle\rho\rangle$ | 3 | $\mathbb Q(\omega)$ | 2 |
| $H_0=\langle(1\,2)\rangle$ | 2 | $\mathbb Q(r_0)$ | 3 |
| $H_1=\langle(0\,2)\rangle$ | 2 | $\mathbb Q(r_1)$ | 3 |
| $H_2=\langle(0\,1)\rangle$ | 2 | $\mathbb Q(r_2)$ | 3 |
| $\{1\}$ | 1 | $L$ | 6 |

验证一行时，先找一个不动元素，再比较次数。例如 $\rho$ 固定 $\omega$，所以 $\mathbb Q(\omega)\subseteq L^{\langle\rho\rangle}$。左边由 $t^2+t+1$ 知次数为二，右边由伽罗瓦对应知次数为 $6/3=2$。包含关系加上有限次数相同就迫使两域相等。

同理，$H_j$ 固定 $r_j$。其不动域次数为三，而 $t^3-2$ 不可约，故 $\mathbb Q(r_j)$ 已有这个次数。这就证明了三行中的等式。不同子群给出不同的域。$L$ 的每个子域都包含 $\mathbb Q$，因此此表已列出全部子域。

## 读出包含关系与共轭关系 {#lattice}

把 $L$ 放在最上层，$\mathbb Q$ 放在最下层，中间并列放四个严格中间域。它们彼此不包含。二不整除三，三也不整除二。两个三次域之间若有包含关系，则必相等。因此中间一层任意两个不同域的交集是 $\mathbb Q$。由同一列表，包含二者的最小域必为 $L$。

唯一的三阶子群是正规子群，因为共轭保持子群阶。其二次不动域在 $\mathbb Q$ 上为伽罗瓦扩张，群为二阶商群 $G/\langle\rho\rangle$。而 $\rho$ 的共轭作用把 $H_j$ 送到 $H_{j+1}$，所以没有一个 $H_j$ 正规。这些三次域在 $\mathbb Q$ 上都不正规。

把 $\rho$ 作限制就得到不同域之间的同构 $\mathbb Q(r_j)\to\mathbb Q(r_{j+1})$。在三个根中，每个三次域只含有对应的根 $r_j$，因为含有两个根就含有其比值 $\omega$ 或 $\omega^2$，进而生成分裂域。因此该三次域的自同构必须固定 $r_j$，只能是恒等映射。

::: widget name=cubic-subfields
选择两个域 $A,B$。预测它们的交集与合成域 $AB$，即同时包含两者的最小域。每个节点标出域及逐点固定它的子群。向上读域的包含关系，向下读群的包含关系。也可选择最上层或最下层的域。
:::

取 $A=\mathbb Q(r_0)$ 和 $B=\mathbb Q(r_1)$。两个换位子群的交集只有单位元，所以合成域 $AB$ 为 $L$。事实上，逐点固定 $AB$ 等价于同时逐点固定 $A$ 与 $B$。两个换位的乘积为三阶元，因此生成子群的阶既是二的倍数也是三的倍数，它们共同生成整个 $S_3$。由[交集公式](module_06_ZH.html#ex-6-3) 得 $A\cap B=\mathbb Q$。注意这两个三次域生成了六次扩张。若直接把各自在 $\mathbb Q$ 上的次数相乘会得到九，但在 $A$ 上接下来的一步只有二次。

::: compute 直接枚举所有子群
用像列表编码置换。在有限置换群中，含有单位元且对乘法封闭的子集也包含每个元素的逆，因为每个元素的幂最终都会回到单位元。
```python
from itertools import combinations, permutations

G = list(permutations(range(3)))
def compose(p, q):
    return tuple(p[i] for i in q)

for size in range(1, 7):
    for H in combinations(G, size):
        if (0, 1, 2) not in H:
            continue
        if all(compose(p, q) in H for p in H for q in H):
            fixed = [j for j in range(3)
                     if all(p[j] == j for p in H)]
            print(size, 6//size, fixed)
```
```output
1 6 [0, 1, 2]
2 3 [0]
2 3 [2]
2 3 [1]
3 2 []
6 1 []
```
三阶子群不固定三次式的任何一个根。它的不动域为什么仍能大于 $\mathbb Q$？找出能提供所缺生成元的那个比值。
:::

## 练习 {#exercises}

:::: exercise 哪个反射固定哪个根？ {#ex-7-1} ★
依次取 $k=0,1,2$，解方程求出 $\rho^k\tau$ 固定的指标，并给出相应的不动域。
::: solution
由 $-j+k\equiv j\pmod3$ 得 $2j\equiv k\pmod3$，即 $j\equiv2k\pmod3$。指标依次为 $0,2,1$，不动域为 $\mathbb Q(r_0),\mathbb Q(r_2),\mathbb Q(r_1)$。
```check
same([j for k in range(3) for j in range(3) if (k-2*j)%3==0],[0,2,1])
```
:::
::::

:::: exercise 分裂域中的实数 {#ex-7-2} ★★
用群作用证明 $L\cap\mathbb R=\mathbb Q(\alpha)$，再用一组含两个元素的基展开验证。
::: solution nocheck
复数为实数当且仅当复共轭固定它。在 $L$ 上复共轭就是 $\tau$，它生成的子群的不动域为 $\mathbb Q(r_0)=\mathbb Q(\alpha)$。也可写 $z=a+b\omega$，其中 $a,b\in\mathbb Q(\alpha)\subseteq\mathbb R$。虚部为 $b\sqrt3/2$，它为零当且仅当 $b=0$。
:::
::::

:::: exercise 一个意外的生成元 {#ex-7-3} ★★★
确定 $\mathbb Q(r_1+r_2)$ 和 $\mathbb Q(r_1/r_2)$，再求这两个数共同生成的域。
::: solution nocheck
因 $\omega+\omega^2=-1$，和为 $-\alpha$，生成实三次域。比值是 $\omega^{-1}=\omega^2$，因 $(\omega^2)^2=\omega$，生成二次域。两者一起生成 $\mathbb Q(\alpha,\omega)=L$。
:::
::::

## 自测 {#quiz}

```quiz

? 这个 $S_3$ 中哪个非平凡真子群正规？
- [ ] $H_0$
- [x] $\langle\rho\rangle$
- [ ] $H_1$
> 三阶子群唯一，换位子群彼此共轭。

? $L$ 包含几个三次子域？
- [ ] 一个
- [ ] 两个
- [x] 三个
> 每个二阶子群都给出一个次数为 $6/2$ 的域。

? 这个三次式的两个不同根生成哪个域？
- [x] $L$
- [ ] 仅一个三次域
- [ ] 仅该二次域
> 两根的比值给出一个三次本原单位根，从而可以恢复所有三个根。
```
