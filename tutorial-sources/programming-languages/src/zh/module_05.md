---
title: 类型判断与类型检查器
part: 3
minutes: 60
needs: 模块 2–4 以及函数的定义域与陪域
lead: 在运行之前拒绝把整数当函数调用的程序。判断检查器能推导哪些信息、哪些信息必须由作者提供。
goals:
  - 在给定假设下构造类型推导
  - 检查带显式标注的高阶函数
  - 找出第一条前提不成立的规则
---

## 名字可以代表什么？ {#judgement}

这里的类型包括 $\mathrm{Int}$，以及任意两种类型 $A,B$ 构成的 $A\to B$。箭头向右结合。**类型上下文** $\Gamma$ 把变量名映射到类型，模块 4 中的环境则存储值。判断 $\Gamma\vdash e:T$ 表示在这些假设下 $e$ 的类型为 $T$。用 $\varnothing$ 表示空上下文。

整数字面量的类型是 $\mathrm{Int}$。遇到 $x$ 就查 $\Gamma(x)$，名字不存在则拒绝。加法要求两个整数并返回整数。每个参数都标明输入类型。余下的两条规则为

$$

\frac{\Gamma[x\mapsto A]\vdash b:B}{\Gamma\vdash(\lambda x:A.b):A\to B}\qquad

\frac{\Gamma\vdash f:A\to B\quad\Gamma\vdash a:A}{\Gamma\vdash f\,a:B}.

$$

横线以上是需要满足的前提，以下是结论。应用规则中两处 $A$ 必须相同，保证声明的输入类型与实参类型一致。

## 连续应用两次 {#derive}

::: example 从函数体向外推导 nocheck
考虑 $\lambda f:(\mathrm{Int}\to\mathrm{Int}).\lambda x:\mathrm{Int}.f\,(f\,x)$。在最内层上下文中 $x$ 是整数，因而 $f\,x$ 是整数。它恰好符合外层调用 $f$ 所需的输入类型。解除 $x$ 的假设得到 $\mathrm{Int}\to\mathrm{Int}$，再解除 $f$ 的假设得到 $(\mathrm{Int}\to\mathrm{Int})\to(\mathrm{Int}\to\mathrm{Int})$。
:::

::: compute 用有序对表示箭头类型
```python
I = "Int"

def infer(e, ctx):
    if type(e) is int:
        return I
    if isinstance(e, str):
        if e not in ctx:
            raise TypeError("unbound variable")
        return ctx[e]
    tag, *args = e
    if tag == "lam":
        x, a, body = args
        return (a, infer(body, {**ctx, x: a}))
    u, v = (infer(arg, ctx) for arg in args)
    if tag == "add" and u == v == I:
        return I
    if tag == "call" and isinstance(u, tuple) and u[0] == v:
        return u[1]
    raise TypeError("invalid " + tag)

twice = ("lam", "f", (I,I), ("lam", "x", I,
         ("call", "f", ("call", "f", "x"))))
inc = ("lam", "n", I, ("add", "n", 1))
for term in (twice, ("call", twice, inc), ("call", twice, 2)):
    try:
        print(infer(term, {}))
    except TypeError as error:
        print(error)
assert infer(("call", ("call", twice, inc), 7), {}) == I
```
```output
(('Int', 'Int'), ('Int', 'Int'))
('Int', 'Int')
invalid call
```
检查器假设输入树已符合文法，包括类型标注文法。最后打印的例子中，实参 2 的类型为 `Int`，参数要求的是类型为 $\mathrm{Int}\to\mathrm{Int}$ 的函数，该类型用二元组 `("Int","Int")` 表示。无需执行函数体即可发现不匹配。
:::

## 明确检查的边界 {#limits}

最外层构造子唯一决定所用规则。递归检查的项越来越小，因此在数学模型中检查会终止。若返回类型，成功的子调用就给出推导的前提。反过来，推导也指出哪些子调用必须成功。由此可用结构归纳证明检查器实现了这些规则。类型与执行之间的联系还需另行证明。

## 练习 {#exercises}

:::: exercise 读懂箭头 {#ex-5-1} ★
若 $g:\mathrm{Int}\to\mathrm{Int}\to\mathrm{Int}$，求 $g\,2$ 的类型。
::: solution nocheck
第一个箭头的陪域是 $\mathrm{Int}\to\mathrm{Int}$。提供一个实参后仍得到一个函数。
:::
::::

:::: exercise 类型正确，功能却不对 {#ex-5-2} ★★
某函数应将整数乘以三。给出一个类型正确却不满足需求的函数和一个能揭示问题的输入。
::: solution nocheck
$\lambda x:\mathrm{Int}.x+x$ 的类型是 $\mathrm{Int}\to\mathrm{Int}$。输入 1 时它返回 2，要求却是 3。单看箭头类型无法确定倍数。
:::
::::

:::: exercise 能为自应用赋类型吗？ {#ex-5-3} ★★★
这里是否存在有限类型 $A$ 使 $\lambda x:A.x\,x$ 类型正确？
::: solution nocheck
实参类型为 $A$。同一变量在函数位置必须有类型 $A\to B$，因而要求 $A=A\to B$。左侧的类型树是右侧类型树的真子树，二者的结点数不同。本节文法中没有这样的有限类型。
:::
::::

## 自测题 {#quiz}

```quiz
? $\Gamma$ 保存什么？
- [x] 名字对应的类型
- [ ] 名字对应的值
- [ ] 求值轨迹
> 类型假设描述名字可以指代什么。

? 检查应用时必须确认什么？
- [ ] 实参是整数。
- [ ] 函数体用到了参数。
- [x] 实参类型匹配箭头类型的定义域。
> 此时陪域就是结果类型。

? 检查成功直接说明什么？
- [ ] 运行时间
- [x] 存在类型推导
- [ ] 用户需求已得到证明
> 每个成功的分支对应一条类型规则。
```
