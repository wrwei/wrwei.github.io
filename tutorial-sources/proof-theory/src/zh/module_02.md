---
title: 代换与证明的局部化简
part: 1
minutes: 65
needs: 第 1 课中的五类规则与弱化
lead: 用证明替换临时假设。通过一个例子看出为什么有时必须先改名。
goals:
  - 在证明表达式中进行避免捕获的代换
  - 对推导归纳证明代换引理
  - 核对去掉“先引入、随即消去”这两步前后所证的公式
---

## 在未解除的假设处填入证明 {#capture}

用 $t[s/x]$ 表示把 $t$ 中证明名字 $x$ 的每个自由出现换成 $s$。在每个插入点，$s$ 中自由的名字必须仍然自由。这叫作**避免捕获的代换**，它与[公式中的代换](../set-theory-logic/module_06_ZH.html#substitution)相对应。

::: example 证明的两个可能来源 nocheck
令 $t=\lambda y^P.x$，其中未解除假设为 $x:P$。代入另一上下文中未解除假设 $y:P$ 给出的证明 $s=y$。文本替换会得到恒等函数 $\lambda y^P.y$，它返回新提供的参数。原来的主体却忽略这个参数。

先把约束名字改为 $z$，得到 $(\lambda z^P.x)[y/x]=\lambda z^P.y$。无论 $z$ 是什么，这个表达式都使用外部证明 $y$。在上下文 $y:P$ 中，约束名字必须是新名字。把发生捕获后得到的恒等函数改名为 $\lambda z^P.z$，与 $\lambda z^P.y$ 比较。两者的类型都是 $P\to P$，但只有后者保留了自由假设 $y$。仅检查最终公式会漏掉这个错误。
:::

在配对和应用处对两部分递归，在投影处对其参数递归。遇到绑定 $x$ 的约束符就停下，因为被它约束的出现不是待代换的自由出现。遇到其他约束名字时，必要时先选新名字，再进入主体。

## 保持结论 {#substitution}

::: theorem 代换引理
若 $\Gamma,x:A\vdash t:B$ 且 $\Gamma\vdash s:A$，则 $\Gamma\vdash t[s/x]:B$。
:::

::: proof
对第一个推导归纳，并允许周围上下文任意变化。名为 $x$ 的假设换成给定证明 $s$，其他假设仍在 $\Gamma$ 中。配对和应用的每个前提都可用归纳假设处理，再使用同一规则。投影只需变换唯一的前提，再作投影。

在蕴含引入处，为临时假设选取对 $s$ 和上下文都新的名字 $z$。前提形式为 $\Gamma,x:A,z:C\vdash u:D$。由[弱化](module_01_ZH.html#weakening)得 $\Gamma,z:C\vdash s:A$。在较大上下文中用归纳假设得到 $\Gamma,z:C\vdash u[s/x]:D$。再解除 $z$。由于 $z$ 不会捕获 $s$ 中的自由名字，所得正是所需的代换后抽象式。
:::

## 消去绕路 {#beta}

若证明最后一步对上一步刚构造的配对作投影，其中一个子证明已经给出了所需结论。同理，刚引入的蕴含立即应用到参数时，可以用代换取代。这些变换称为**局部化简**。

$$
\begin{aligned}
\pi_1\langle s,t\rangle&\longrightarrow s,\\
\pi_2\langle s,t\rangle&\longrightarrow t,\\
(\lambda x^A.t)\,s&\longrightarrow t[s/x].
\end{aligned}
$$

配对规则保持所推公式，这从前提就能看出。蕴含规则由代换引理保证。若在推导任意位置替换这样的子树，由于上下文和结论公式不变，紧接着使用该结论的规则仍然适用。沿着到根的路径重复此论证，便证明了任意深度的化简都保持结论。

::: compute 证明可能变大
假设、约束符、配对、投影与应用各算一个节点。取复制参数的 $A\to A\land A$ 的证明。把从 $a:A$ 出发连续应用 $n$ 次固定未解除假设 $f:A\to A$ 所得的证明作为参数。
```python
def size(t):
    if isinstance(t, str):
        return 1
    if t[0] == 'lam':
        return 1 + size(t[2])
    return 1 + sum(size(child) for child in t[1:])

duplicate = ('lam', 'x', ('pair', 'x', 'x'))
arg = 'a'
for n in range(5):
    before = ('app', duplicate, arg)
    after = ('pair', arg, arg)
    print(n, size(arg), size(before), size(after))
    arg = ('app', 'f', arg)
```
```output
0 1 6 3
1 3 8 7
2 5 10 11
3 7 12 15
4 9 14 19
```
在两处假设叶子上各放一份参数证明，参数足够大时就会使证明树变大。我们已经证明这些变换保持类型。若还要证明每条化简序列都终止，需要另作论证。
:::

## 练习 {#exercises}

:::: exercise 首次增大 {#ex-2-1} ★
实验中哪个 $n$ 首次使化简后的树变大？
::: solution
参数有 $m=2n+1$ 个节点。化简前大小为 $m+5$，化简后为 $2m+1$。差为 $m-4=2n-3$，在 $n=2$ 首次为正。
```check
same(next(n for n in range(10) if 2*(2*n+1)+1>(2*n+1)+5),2)
```
:::
::::

:::: exercise 丢弃的参数 {#ex-2-2} ★★
设 $p:P$，化简 $(\lambda x^P.\lambda z^Q.z)\,p$。哪个假设不再被使用？
::: solution nocheck
结果是 $\lambda z^Q.z$。主体中没有自由的 $x$，故没有插入任何 $p$。所得表达式虽然仍能在 $p:P$ 下推导，却已经封闭。
:::
::::

:::: exercise 同一个表达式的两条化简路径 {#ex-2-3} ★★★
给定 $u:P\land Q$，化简 $\pi_1((\lambda x^P.\langle x,x\rangle)(\pi_1 u))$。开始时能在参数内部化简吗？
::: solution nocheck
代换得到 $\pi_1\langle\pi_1 u,\pi_1 u\rangle$，再投影得到 $\pi_1 u$。由于 $u$ 是名字，参数 $\pi_1u$ 不能按这些规则化简。若把 $u$ 换成显式的一对证明，就可以先化简它的投影，也可以复制后再化简。
:::
::::

## 自测 {#quiz}

```quiz
? 代换时应保护什么？
- [ ] 每个约束名字原来的写法。
- [ ] 被替换名字的出现次数。
- [x] 所插入证明的自由名字。
> 可以改变约束名字来保持插入名字的自由性。

? 刚形成抽象式就应用时，哪一结果保证化简合法？
- [ ] 仅仅因为公式有限。
- [x] 代换引理。
- [ ] 应用的交换律。
> 引理给出了相同结果类型的证明。

? 大小实验说明了什么？
- [x] 一次合法化简可以增大树的大小。
- [ ] 存在无穷化简序列。
- [ ] 没有化简序列会终止。
> 某个量增大只排除了用该量严格递减的论证。
```
