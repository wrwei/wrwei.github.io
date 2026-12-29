---
title: 为每处变量引用找到对应的声明
part: 1
minutes: 50
needs: 模块 2 的语法树与词法作用域
lead: 同一行中，同一个名字可能指向不同的声明。在生成代码之前，先给每个声明单独编号。
goals:
  - 用符号表实现词法作用域
  - 解释名字在自身初始化表达式中的可见性
  - 区分静态拒绝和运行时失败
---

## 每个位置的名字表 {#scope}

语法分析能验证 `let x = x + 1 in x` 的结构。第一次用到 `x` 时，它有含义吗？本语言的绑定是**非递归**的。声明只在 `in` 后的主体中生效。初始化表达式里的 `x` 必须引用当前可见的外层同名声明。程序中有任何未解析的名字就会被拒绝，即便它在不会被选中的分支中。

使用**符号表**把每个可见名字映射到最内层的可见同名声明所对应的槽号。为每个声明分配新的槽号。在这一趟中，槽号是逻辑标识。若生存期允许，后续的分配器可以把多个槽映射到同一个物理位置。

## 操作数内部的绑定 {#shadow}

::: example 跟踪 x 的三次使用 nocheck
在 `let x = 7 in (let x = x + 1 in x * 2) + x` 中，令外层声明使用槽 0。内层绑定的初始化表达式读取槽 0，得到 8。内层主体读取槽 1，得到 16。最后一次使用又回到槽 0。结果为 $16+7=23$。若内层绑定泄漏到外面，就会得到 24。
:::

::: compute 保持传入的符号表不变
```python
from itertools import count

def resolve(tree):
    fresh = count()

    def visit(e, scope):
        if type(e) is int:
            return e
        if isinstance(e, str):
            if e not in scope:
                raise NameError(e)
            return ("get", scope[e])
        tag, *parts = e
        if tag == "let":
            x, init, body = parts
            slot = next(fresh)
            a = visit(init, scope)
            b = visit(body, {**scope, x: slot})
            return ("let", slot, a, b)
        return (tag, *(visit(p, scope) for p in parts))

    return visit(tree, {})

inner = ("let", "x", ("+", "x", 1), ("*", "x", 2))
tree = ("let", "x", 7, ("+", inner, "x"))
bound = resolve(tree)
print(bound)
assert bound[3][2] == ("get", 0)
try:
    resolve(("if", 1, 9, "missing"))
except NameError as error:
    print("unbound", error)
else:
    raise AssertionError("missed a free name")
```
```output
('let', 0, 7, ('+', ('let', 1, ('+', ('get', 0), 1), ('*', ('get', 1), 2)), ('get', 0)))
unbound missing
```
虽然已经预留新的槽号，初始化表达式仍在旧映射中访问。`visit` 的最后一个分支会访问所有子项，包括 `if` 的两个分支。现在做的是源程序检查，执行时才会只选其中一支。
:::

## 解释查找为何正确 {#invariant}

进入 `visit` 时，表中恰好记录每个可见名字在当前生效的最内层声明。根结点的空表满足这一性质。普通子调用保持这项性质。绑定在原有假设下访问初始化表达式，随后扩展一份副本以访问主体。返回时调用者仍持有自己的映射。对遍历过程归纳即可证明每次查找都满足这一性质。

复制含 $d$ 个条目的字典需要与 $d$ 成正比的工作量。若许多不同声明深度嵌套，总复制时间可能达到二次量级。另一种方法是每个名字使用一个栈。进入主体时压入新槽号，退出时弹出，异常退出也要处理。

## 练习 {#exercises}

:::: exercise 找出错误位置 {#ex-3-1} ★
在根位置写 `let n = n in 0` 合法吗？
::: solution nocheck
不合法。新绑定还未生效，初始化表达式就使用了 `n`。即使主体没有使用 `n`，初始化表达式也必须合法。
:::
::::

:::: exercise 恢复之前的名字 {#ex-3-2} ★★
求 `let a = 4 in (let a = 3 in a) * a` 的值。
::: solution
乘积左侧取内层的 3，右侧取外层的 4，得到 12。若直接修改一个映射且不恢复，就会误算为 9。
```check
same(3*4,12)
```
:::
::::

:::: exercise 计算复制开销 {#ex-3-3} ★★★
从空符号表开始，将 $n$ 个名字互不相同的声明层层嵌套，初始化表达式均为字面量。总共复制多少个已有条目？
::: solution nocheck
传入的映射大小依次为 $0,1,\ldots,n-1$。首尾等距的两项之和为 $n-1$，总和为 $n(n-1)/2$。还需另加 $n$ 个新条目。
:::
::::

## 自测题 {#quiz}

```quiz
? 什么结构跟踪当前生效的声明？
- [x] 符号表
- [ ] 输入缓冲区
- [ ] 整数结果列表
> 每次查找都需要当前作用域。

? 新绑定从何处开始可见？
- [ ] 文件开头
- [ ] 自己的初始化表达式中
- [x] 自己的主体中
> 源语言采用非递归绑定。

? 必须解析哪些分支中的名字？
- [ ] 只解析执行的分支
- [x] 两者都解析
- [ ] 等到执行时再解析
> 静态规则拒绝任何存在未解析名字的程序。
```
