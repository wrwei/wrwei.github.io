---
title: 证明树与未解除的假设
part: 1
minutes: 60
needs: 蕴含、合取与结构归纳
lead: 两个证明的结论可以相同，所依赖的假设却不同。为假设命名，跟踪这些名字在何处离开作用域。
goals:
  - 把自然演绎判断理解为关于证明树的断言
  - 组合引入规则与消去规则构造证明
  - 对推导归纳证明弱化规则
---

## 究竟证明了什么？ {#judgements}

设在 $P$ 和 $P\to Q$ 两个假设下已经证明了 $Q$。解除假设 $P$ 得到 $P\to Q$ 的证明，但它可能仍然依赖于假设 $P\to Q$。这还不足以说明能否无条件推出 $P\to Q$。证明需要记录所依赖的假设。

先从原子命题 $P,Q,R,\ldots$ 出发，用 $\land$ 和 $\to$ 构造公式。蕴含按右结合解释。**上下文** $\Gamma$ 是给不同名字各指派一个公式的有限列表。同一个公式可以有多个名字，次序无关紧要。判断

$$
\Gamma\vdash t:A
$$

表示证明表达式 $t$ 推出了公式 $A$，所有未解除假设的名字都在 $\Gamma$ 中。$\Gamma$ 中的一些名字可以没有用到。**封闭证明**没有未解除的假设。冒号将证明与所证公式关联起来。

## 建立一个小演算 {#rules}

下表每一行规定一条规则。推导是一棵有限树，各节点都是这些规则的应用。每个前提的推导对应于结论节点的一棵直接子树。用 $\Gamma,x:A$ 表示加入一个新名字 $x$。

| 规则 | 前提或条件 | 结论 |
| --- | --- | --- |
| 假设 | $x:A$ 在 $\Gamma$ 中 | $\Gamma\vdash x:A$ |
| $\land I$ | $\Gamma\vdash s:A$ 和 $\Gamma\vdash t:B$ | $\Gamma\vdash\langle s,t\rangle:A\land B$ |
| $\land E_i$ | $\Gamma\vdash p:A_1\land A_2$, $i=1,2$ | $\Gamma\vdash\pi_i p:A_i$ |
| $\to I$ | $\Gamma,x:A\vdash t:B$ | $\Gamma\vdash\lambda x^A.t:A\to B$ |
| $\to E$ | $\Gamma\vdash f:A\to B$ 和 $\Gamma\vdash s:A$ | $\Gamma\vdash f\,s:B$ |

**引入规则**构造复合公式的证明。**消去规则**使用这样的证明。约束符 $\lambda x^A$ 解除其作用域内所有名为 $x$ 的临时假设的使用，也可以没有用到这个假设。配对把证明放在一起，$\pi_i$ 取出其中一个。这套记号明确展示了证明与有类型函数之间的联系。

::: example 从一对证明得到次序相反的一对 nocheck
假设 $z:P\land Q$。两次投影得到 $\pi_2 z:Q$ 和 $\pi_1 z:P$。配成一对，使用了同一假设两次。现在解除 $z$ 得

$$
\vdash \lambda z^{P\land Q}.\langle\pi_2 z,\pi_1 z\rangle:
(P\land Q)\to(Q\land P).
$$

如果把第二个投影换成另一个名字的未解除假设 $y:P$，解除 $z$ 后 $y$ 仍然未解除。此时便不能写出上面的封闭判断。
:::

## 为什么可以加入未使用的假设？ {#weakening}

::: theorem 弱化
若 $\Gamma\vdash t:A$，且 $\Delta$ 用新名字扩充了 $\Gamma$，则 $\Delta\vdash t:A$，其中允许对受约束的名字作一致改名。
:::

::: proof
先给与新增名字冲突的约束名字改名。把一个临时名字及恰好由它约束的使用统一换成全新的名字，每条规则的实例仍合法。现在对证明树归纳。原有假设仍在。配对、两个投影和应用都可对扩充后的前提使用原规则。在约束符处，$\Delta,x:B$ 扩充了 $\Gamma,x:B$。对主体应用归纳假设，再解除同一个 $x$。这些情形覆盖了整个语法。
:::

::: compute 哪些名字还需要上下文？
字符串表示假设。元组记录约束符、投影、配对或应用。这里的计算只跟踪未解除的名字。表达式即使没有未解除的名字，也可能使用了不合法的规则。
```python
def free(t):
    if isinstance(t, str):
        return {t}
    tag, *args = t
    if tag == 'lam':
        x, body = args
        return free(body) - {x}
    if tag in ('fst', 'snd'):
        return free(args[0])
    assert tag in ('pair', 'app')
    return free(args[0]) | free(args[1])

swap = ('lam', 'z', ('pair', ('snd', 'z'), ('fst', 'z')))
uses_y = ('lam', 'z', ('pair', ('snd', 'z'), 'y'))
for proof in [swap, uses_y, ('app', 'f', ('app', 'f', 'x'))]:
    print(sorted(free(proof)))
```
```output
[]
['y']
['f', 'x']
```
要看出局限，可以试着从原子命题的证明取投影。程序只检查名字是否被约束，无法判定投影的对象是否为合取式。
:::

## 练习 {#exercises}

:::: exercise 一个公式的两个名字 {#ex-1-1} ★
在上下文 $x:P,y:P$ 中构造 $\langle x,y\rangle$。仅解除 $x$ 后留下什么？
::: solution
$y:P\vdash\lambda x^P.\langle x,y\rangle:P\to(P\land P)$。两个假设出现中只有一个被这个约束符约束。
```check
same(len({'x','y'}-{'x'}),1)
```
:::
::::

:::: exercise 复合 {#ex-1-2} ★★
给出 $(P\to Q)\to(Q\to R)\to P\to R$ 的封闭证明。
::: solution nocheck
取 $\lambda f^{P\to Q}.\lambda g^{Q\to R}.\lambda x^P.g\,(f\,x)$。依次将 $f$ 应用于 $x$、将 $g$ 应用于所得结果，然后依次解除 $x,g,f$。
:::
::::

:::: exercise 未使用的参数 {#ex-1-3} ★★★
构造 $P\to Q\to P$ 的封闭证明。在何处用到弱化？
::: solution nocheck
从 $x:P\vdash x:P$ 弱化到 $x:P,y:Q\vdash x:P$。先解除未使用的 $y$，再解除 $x$。证明为 $\lambda x^P.\lambda y^Q.x$。也可以直接在较大的上下文中用假设规则得到所需前提。
:::
::::

## 自测 {#quiz}

```quiz
? 这里哪条规则解除一个具名的临时假设？
- [ ] $\land I$
- [x] $\to I$
- [ ] $\to E$
> 约束符出现在蕴含引入中。

? 将 x 与 x 配对得到的表达式有哪些未解除的名字？
- [x] $\{x\}$
- [ ] $\varnothing$
- [ ] $\{x,y\}$
> 两次出现可以使用同一个名字。

? 哪个表达式要求前提是合取式？
- [ ] $\lambda x^P.x$
- [ ] $\langle x,y\rangle$
- [x] $\pi_1 z$
> 投影选出合取式的一个分量。
```
