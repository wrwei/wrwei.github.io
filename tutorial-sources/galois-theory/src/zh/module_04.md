---
title: 嵌入与共轭根
part: 2
minutes: 75
needs: 单扩张、分裂域与可分性
lead: 域映射能把一个正实数送到非实数吗？把二的实立方根分别送到它的两个非实共轭根，观察会发生什么。
goals:
  - 通过选取变换后多项式的根延拓嵌入
  - 计算特征零时有限扩张的全部嵌入数
  - 用嵌入的像刻画正规性
---

## 生成元的像 {#embeddings}

**域嵌入** $\sigma:K\to\mathbb C$ 保持加法、乘法与 $1$。它自动是单射，因为若非零元 $a$ 被送到零，则 $1=\sigma(aa^{-1})=0$。将这一结论用于两个不同元素之差，就知道它们的像不同。嵌入保持若干个一的和、负元与商，因此固定 $\mathbb Q$。指定基域 $F\subseteq K$ 后，**$F$ 嵌入**要求固定 $F$ 中每个元素。

设 $\alpha$ 在 $K$ 上的最小多项式是 $m$。对所有系数施加 $\sigma$ 得到 $\sigma m\in\sigma(K)[t]$。若延拓 $\tau:K(\alpha)\to\mathbb C$ 满足 $\tau|_K=\sigma$，则必有

$$
0=\tau(m(\alpha))=(\sigma m)(\tau(\alpha)).
$$

这个方程限制了可能的像，更重要的是它也给出了充分条件。若 $\sigma$ 是包含映射，$\tau(\alpha)$ 可取 $m$ 的全部根，称为 **$\alpha$ 在 $K$ 上的共轭根**，其中包括 $\alpha$ 自己。

::: theorem 延拓一步
对 $\sigma m$ 在 $\mathbb C$ 中的每个根 $\beta$，恰有一个 $\sigma$ 的延拓满足 $\tau(\alpha)=\beta$。
:::

::: proof
延拓在系数上的作用与原映射一致，且必须保持加法和乘法，所以只能定义 $\tau(p(\alpha))=(\sigma p)(\beta)$。每个元素都能写成这样的多项式。若 $p(\alpha)=q(\alpha)$，则 $p-q$ 是 $m$ 的倍式。对系数逐一应用 $\sigma$ 保持多项式乘法，所以 $\sigma p-\sigma q$ 是 $\sigma m$ 的倍式，在 $\beta$ 处取零。故定义良好。

先作系数映射再求值保持和、积与一。考察常数多项式可知此映射延拓了 $\sigma$。因此确实得到了所需的嵌入，而取值已经被确定，故它唯一。
:::

::: example 实数子域可以有非实的像
取 $\alpha=\sqrt[3]2$、$\omega=(-1+i\sqrt3)/2$，将 $\alpha$ 送到 $\omega\alpha$。这把 $\mathbb Q(\alpha)$ 嵌入 $\mathbb C$。元素 $1+\alpha+\alpha^2$ 被送到 $1+\omega\alpha+\omega^2\alpha^2$。后者乘 $\omega\alpha-1$ 仍得到一，因为 $(\omega\alpha)^3=2$。像域与原来的实数子域不同。
```check
w0=(-1+I*sqrt(3))/2
same(rem(expand((w0*t-1)*(1+w0*t+w0**2*t**2)),t**3-2,t),1)
```
:::

## 计算分支数 {#count}

若 $m$ 在 $K$ 上不可约，则 $\sigma m$ 在 $\sigma(K)$ 上不可约。否则可用像域上的逆映射把分解拉回去。在特征零时，由模块 3 知延拓定理中恰有 $\deg m$ 个不同选择。

::: theorem 嵌入的延拓数
设 $L/K$ 是有限次扩张。把 $K$ 到 $\mathbb C$ 的任意一个嵌入延拓为 $L$ 到 $\mathbb C$ 的嵌入，恰有 $[L:K]$ 种方式。
:::

::: proof
选取 $L$ 在 $K$ 上的一组有限基。依次添加基中各元可得到 $L$，因为所得域包含所有这些基元素的 $K$ 线性组合。每一步都是代数扩张。在次数为 $d$ 的一步中，由上面的结论，每个已有嵌入都有恰好 $d$ 个延拓。不同选择在更大域上仍不同，作限制即可看出。总数是各步次数之积，由塔式公式等于 $[L:K]$。
:::

## 像何时留在原域内？ {#normality}

对有限次扩张 $L/F$，以下命题等价。

1. $L/F$ 正规。
2. 每个 $F$ 嵌入 $\sigma:L\to\mathbb C$ 的像都等于 $L$。
3. $L$ 是某个多项式在 $F$ 上的分裂域。

由 1 推出 2 时，每个元素的像都是它在 $F$ 上的共轭根，故由正规性属于 $L$。在有限维时，单射的 $F$ 线性映射 $L\to L$ 也是满射。由 2 推出 1 时，对 $a\in L$ 的任一共轭根，可先取 $F(a)$ 的嵌入，再延拓到 $L$ 将 $a$ 送到该根。由 2，该根属于 $L$，故最小多项式在其中分裂。

由 1 推出 3 时，将一组有限基中各元的最小多项式相乘。该乘积的全部根都在 $L$ 中，且包括一组生成 $L$ 的基。由 3 推出 2 时，每个 $F$ 嵌入都把有限的根集映入自身。单射性保证所得映射是一个置换。由于这些根生成 $L$，像就等于 $L$。

::: compute 用标签精确跟踪四次方根
写 $\theta=\sqrt[4]2>0$。练习 2 将证明，$\mathbb Q$ 嵌入下它可能的像为 $i^k\theta$，其中 $k=0,1,2,3$。平方后 $\theta^2=\sqrt2$ 被送到 $(-1)^k\sqrt2$。按在 $\mathbb Q(\sqrt2)$ 上的限制对像分组。
```python
images = ["theta", "i theta", "-theta", "-i theta"]
for sign in [1, -1]:
    group = [label for k, label in enumerate(images)
             if (-1)**k == sign]
    print(sign, group)
```
```output
1 ['theta', '-theta']
-1 ['i theta', '-i theta']
```
若 $\sqrt2$ 被送到 $-\sqrt2$，关系式 $t^2-\sqrt2$ 变为 $t^2+\sqrt2$。其根恰为输出中的两个非实选择。
:::

::: widget name=fourth-root-branches
先选 $\sqrt2$ 的像，再为 $\theta$ 选一个候选像。预测哪些配对保持 $\theta^2=\sqrt2$，其中又有几对给出原来的实数子域的自同构。树上每条连线对应一种合法延拓。
:::

例如，将 $\sqrt2$ 送到 $-\sqrt2$ 却固定 $\theta$，会让 $\theta^2$ 得到两个不同的像。改把 $\theta$ 送到 $i\theta$ 就能满足等式，因为 $(i\theta)^2=-\sqrt2$。这个延拓是嵌入，但其像包含非实数。只有正号分支上的两种选择将 $\mathbb Q(\theta)$ 映到自身且满射，因为 $\theta$ 与 $-\theta$ 生成同一个域。

## 练习 {#exercises}

:::: exercise 两个二次域嵌入 {#ex-4-1} ★
求 $3+2\sqrt2$ 在 $\mathbb Q(\sqrt2)$ 的两个 $\mathbb Q$ 嵌入下的像，并求它们的积。
::: solution
$\sqrt2$ 有两个像 $\pm\sqrt2$。因此所求的像为 $3\pm2\sqrt2$，乘积为 $9-8=1$。
```check
same((3+2*sqrt(2))*(3-2*sqrt(2)),1)
```
:::
::::

:::: exercise 四个可能的像 {#ex-4-2} ★★
先考察 $\theta^2$，证明 $\theta=\sqrt[4]2$ 在 $\mathbb Q$ 上的次数为四。$\mathbb Q(\theta)$ 的哪些嵌入的像在实数中？
::: solution nocheck
若 $\theta=a+b\sqrt2$ 且 $a,b$ 为有理数，平方得到 $a^2+2b^2=0$ 及 $2ab=1$。第一式迫使两系数都为零，与第二式矛盾。故 $t^2-\sqrt2$ 在 $\mathbb Q(\sqrt2)$ 上不可约，塔的次数为四。因此 $t^4-2$ 是它在 $\mathbb Q$ 上的最小多项式。嵌入把 $\theta$ 送到四个根 $\pm\theta,\pm i\theta$，其中恰好前两个对应实数子域。
:::
::::

:::: exercise 把基域换成中间域仍保持正规性 {#ex-4-3} ★★★
若 $L/F$ 有限正规，且 $F\subseteq K\subseteq L$，证明 $L/K$ 正规。同一论证能否说明 $K/F$ 正规？
::: solution nocheck
$L$ 的每个 $K$ 嵌入都固定 $F$，因而像为 $L$，这就证明了 $L$ 在 $K$ 上正规。另一方向可取 $t^3-2$ 在 $\mathbb Q$ 上的分裂域和模块 3 中的实三次子域。后者缺少两个共轭根，因此不正规。
:::
::::

## 自测 {#quiz}

```quiz

? 延拓 $\sigma$ 时，$\alpha$ 的像必须满足哪个多项式？
- [ ] 无论系数如何，总是原来的 $m$
- [x] 对每个系数作映射所得的 $\sigma m$
- [ ] $m$ 的导数
> 将同态作用于关系式时，系数也要随之映射。

? 本课设定下，从一个六次扩域到 $\mathbb C$ 的嵌入中，有几个逐点固定基域？
- [x] 六个
- [ ] 至多三个
- [ ] 恰好一个
> 逐步延拓的不同选择数相乘得到总次数。

? 哪条性质保证所有固定基域的嵌入的像都是原域？
- [ ] 有一个实根
- [ ] 可由一个元素生成
- [x] 正规性
> 嵌入把每个元素送到它的一个共轭根，正规性保证这些根都在原域内。
```
