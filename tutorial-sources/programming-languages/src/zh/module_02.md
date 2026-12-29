---
title: 名字、作用域与避免捕获的代换
part: 1
minutes: 50
needs: 模块 1 和有限集
lead: 用 y 代换 x 时，如果函数的参数也叫 y，改写就可能改变函数所引用的变量。跟踪改写前后每一处变量的绑定关系。
goals:
  - 读懂 λ 演算中的抽象和应用
  - 计算嵌套绑定结构中的自由变量
  - 在代换可能造成捕获时先为绑定变量改名
---

## 一次传一个参数 {#terms}

**λ 演算**从三种形式开始。变量 $x$ 引用一个名字。抽象 $\lambda x.e$ 表示参数为 $x$、函数体为 $e$ 的函数。应用 $f\,a$ 用实参 $a$ 调用 $f$。应用向左结合，λ 的函数体尽可能向右延伸。因此 $\lambda x.f\,x\,y$ 表示 $\lambda x.((f\,x)\,y)$。算术示例中还会使用整数和加法。

参数在函数体内**绑定**同名变量的出现，除非有内层同名参数将其遮蔽。在 $(\lambda x.x)\,x$ 中，函数体内的 $x$ 是绑定的。实参位于该作用域之外，是**自由**的。没有自由变量的表达式称为**闭**表达式。

## 在作用域边界去掉名字 {#free}

规定 $FV(x)=\{x\}$，$FV(f\,a)=FV(f)\cup FV(a)$。绑定结构去掉自己的参数名，因此 $FV(\lambda x.e)=FV(e)\setminus\{x\}$。字面量对应空集，加法取并集。取并集会有意忽略出现次数。

::: compute 找出丢失的依赖
```python
def free(term):
    if isinstance(term, str):
        return {term}
    if term[0] == "lam":
        _, name, body = term
        return free(body) - {name}
    _, f, arg = term
    return free(f) | free(arg)

body = ("lam", "y", ("app", "x", "y"))
wrong = ("lam", "y", ("app", "y", "y"))
fixed = ("lam", "z", ("app", "y", "z"))
for term in (body, wrong, fixed):
    print(sorted(free(term)))
assert free(("app", ("lam", "x", "x"), "x")) == {"x"}
```
```output
['x']
[]
['y']
```
脚本只处理变量、抽象和应用。三个示例依次是原项和两种用 `y` 代换 `x` 的结果。中间的候选项意外地不再依赖外部环境。仅仅把一个自由名字换成另一个，怎么会使函数变成闭项呢？
:::

## 保护传入的实参 {#substitute}

用 $e[x:=a]$ 表示把 $e$ 中自由出现的 $x$ 替换为 $a$。遇到应用就递归处理两个子项。遇到 $\lambda x.b$ 则停下，因为内层参数保护了函数体。遇到 $\lambda y.b$ 且 $y\ne x$，若 $x$ 不在 $FV(b)$ 中，就保持原样。否则检查 $y$ 在 $a$ 中是否自由。

如果是，就选一个未在两项中出现且与 $x$ 不同的新名字 $z$。只更改这个参数的名字以及它所绑定的各处引用。这种 **α 改名**保持绑定关系。接着进入改名后的函数体做代换。没有风险时直接递归即可。项是有限的，而可用名字有无穷多个，因此总能找到新名字。

::: example 保留对外部函数的自由引用 nocheck
计算 $(\lambda y.x\,y)[x:=y]$ 时，先把参数改名为 $z$。结果 $\lambda z.y\,z$ 将外部函数 $y$ 应用于传入的参数。盲目替换会得到 $\lambda y.y\,y$，使参数应用于自身。插入的变量出现被**捕获**了。
:::

## 练习 {#exercises}

:::: exercise 读出作用域 {#ex-2-1} ★
求 $FV((\lambda x.f\,x)\,(x\,y))$。
::: solution nocheck
函数贡献 $\{f\}$，实参贡献 $\{x,y\}$，并集为 $\{f,x,y\}$。
:::
::::

:::: exercise 被遮蔽的名字 {#ex-2-2} ★★
把 $\lambda x.x\,(\lambda x.x)$ 的外层参数改名为 $w$。
::: solution nocheck
得到 $\lambda w.w\,(\lambda x.x)$。内层 λ 开启了自己的作用域，外层改名到此为止。
:::
::::

:::: exercise 检查代换结果的规则 {#ex-2-3} ★★★
假设 $x\in FV(e)$。用原来的集合表示 $FV(e[x:=a])$。若假设不成立，结果有何变化？
::: solution nocheck
其他自由名字都保留，且至少插入一份未被捕获的 $a$。集合为 $(FV(e)\setminus\{x\})\cup FV(a)$。若一次也没插入，结果就是 $FV(e)$，即使 $a$ 含有许多自由名字也是如此。
:::
::::

## 自测题 {#quiz}

```quiz
? $f\,a\,b$ 如何结合？
- [x] $(f\,a)\,b$
- [ ] $f\,(a\,b)$
- [ ] 按约定有两种读法。
> 应用向左结合。

? 哪个是闭项？
- [ ] $\lambda x.y$
- [ ] $(\lambda x.x)\,x$
- [x] $\lambda x.\lambda y.x$
> 外层参数绑定了内层函数中的那次出现。

? α 改名应保持什么？
- [ ] 每个字母
- [x] 每次出现由谁绑定
- [ ] 文本长度
> 改名可以改变拼写，同时保持作用域。
```
