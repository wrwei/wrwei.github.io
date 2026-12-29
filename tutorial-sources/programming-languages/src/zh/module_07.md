---
title: 项目：添加有序对并保持类型安全
part: 3
minutes: 80
needs: 模块 5–6 中的证明与实现
lead: 函数需要同时返回计算结果和计数。给语言增加有序对，再改动一条规则，看看安全性证明保护了什么。
goals:
  - 规定积类型、投影及其求值顺序
  - 构建并测试扩展语言的一个可执行片段
  - 把进展性和保持性证明扩展到新规则
---

## 两个投影及其约定 {#design}

加入积类型 $A\times B$、表达式 $(a,b)$ 和投影 $\mathrm{fst}\ p$、$\mathrm{snd}\ p$。构造子接受任意类型正确的分量，按原顺序得到积类型。投影要求操作数具有积类型。第一投影的结果类型为 $A$，第二投影为 $B$。即使只有一种基本类型，也可通过嵌套构造不同类型的字段。

采用严格求值的有序对。先对第一分量求值，再对第二分量求值。两个值组成的有序对也是值。投影先对操作数求值，得到值后才选择指定字段。因此 $\mathrm{fst}\,(7,1+2)$ 先迈一步变为 $\mathrm{fst}\,(7,3)$，之后才得到 7。

## 分开两次遍历 {#model}

参考模型单独处理字面量、加法、配对和投影，便于打印所有中间项。把它整合进完整的类型检查器时，保留模块 5 中处理 λ 抽象的逻辑。为积类型和箭头类型分别加标签，否则一个二元组可能表示两种类型中的任意一种。

::: compute 每次迁移后重新检查类型
```python
def infer(e):
    if type(e) is int:
        return "Int"
    tag, *args = e
    types = [infer(x) for x in args]
    if tag == "pair":
        return ("product", *types)
    if tag == "add" and types == ["Int", "Int"]:
        return "Int"
    if tag in ("fst", "snd") and isinstance(types[0], tuple):
        return types[0][1 if tag == "fst" else 2]
    raise TypeError(tag)

def value(e):
    return type(e) is int or (e[0] == "pair" and all(map(value, e[1:])))

def step(e):
    tag, *args = e
    for i, child in enumerate(args):
        if not value(child):
            args[i] = step(child)
            return (tag, *args)
    if tag == "add":
        return sum(args)
    assert tag in ("fst", "snd") and args[0][0] == "pair"
    return args[0][1 if tag == "fst" else 2]

def trace(e):
    start = infer(e)
    while not value(e):
        print(e)
        e = step(e)
        assert infer(e) == start
    print(e)
    return e

term = ("pair", 7, ("pair", ("add", 1, 2), 9))
first = trace(("fst", term))
second = trace(("snd", term))
assert first == 7
assert second == ("pair", 3, 9)
try:
    infer(("fst", 4))
except TypeError as error:
    print("rejected", error)
else:
    raise AssertionError("projection accepted a number")
```
```output
('fst', ('pair', 7, ('pair', ('add', 1, 2), 9)))
('fst', ('pair', 7, ('pair', 3, 9)))
7
('snd', ('pair', 7, ('pair', ('add', 1, 2), 9)))
('snd', ('pair', 7, ('pair', 3, 9)))
('pair', 3, 9)
rejected fst
```
片段中的投影检查可以用 `isinstance(..., tuple)`，因为积类型是其中唯一的复合类型。整合到完整语言后还要检查类型标签。可以用 λ 抽象作为 `fst` 的实参，做一次有意义的反向测试。
:::

## 提交证明及出错的变体 {#proof}

证明**进展性**时，增加一条典范形式结论，即积类型的值一定是由两个值组成的有序对。有序对可以在第一个尚未求完的分量中迈步，否则它就是值。投影可以在操作数内迈步，或由典范形式结论选取一个字段。证明**保持性**时，子项迈步后重建有序对或投影，类型不变。投影选取字段时，逆向读取积类型的构造规则即可得到投影承诺的类型。

按分量扩展代换，对每个直接子项各用一次归纳假设。这里没有新绑定结构。提交一条轨迹、一段被拒绝的程序和上述证明情形。最后只交换 `step` 的两个投影结果，保持 `infer` 不变。报告保存的类型与新类型第一次不符时的表达式。

## 练习 {#exercises}

:::: exercise 预测结果 {#ex-7-1} ★
求 $\mathrm{fst}\,(\mathrm{snd}\,(0,(2,5)))$ 的类型和值。
::: solution nocheck
内层投影产生类型为 $\mathrm{Int}\times\mathrm{Int}$ 的 $(2,5)$。外层投影返回整数 2。
:::
::::

:::: exercise 暴露交换错误 {#ex-7-2} ★★
只检查类型时，$\mathrm{fst}\,(2,5)$ 为什么可能漏掉错误？给出更好的测试。
::: solution nocheck
两个字段都是整数。改用 $\mathrm{fst}\,(7,(3,9))$，错误实现会迈步到积类型的 $(3,9)$，而保存的类型为 $\mathrm{Int}$。
:::
::::

:::: exercise 一个诱人的捷径 {#ex-7-3} ★★★
假设扩展语言引入了类型正确却发散的整数表达式 $d$。严格求值时，能否总把 $\mathrm{fst}\,(a,b)$ 优化为 $a$？
::: solution nocheck
取 $a=7$、$b=d$。原式必须先计算 $d$ 才能选择字段。替换后则返回 7。两项类型相同，终止行为不同。
:::
::::

## 自测题 {#quiz}

```quiz
? 哪种有序对是值？
- [ ] 任意有序对
- [x] 由两个值组成的有序对
- [ ] 第一分量为值的有序对
> 两个字段都采用严格求值。

? 什么保证可以选择积类型值的第一字段？
- [ ] 打印长度
- [ ] 类型的大小
- [x] 典范形式论证
> 积类型的值具有需要的结构。

? 若两个字段类型相同，投影仍可能在哪里出错？
- [x] 选错字段
- [ ] 有序对中分量类型的个数
- [ ] 数字是否为 λ 抽象
> 两个字段可以类型相同而值不同。
```
