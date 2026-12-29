---
title: 为什么类型正确的闭程序不会卡住
part: 3
minutes: 75
needs: 模块 3 和 5，结构归纳法
lead: 检查器只运行一次。要在整个执行过程中信赖它，就需要一个关于每一步剩余表达式的定理。
goals:
  - 利用典范形式证明进展性
  - 找出保持性证明所需的代换引理
  - 合并两个定理并说明保证的范围
---

## 下一步会怎样？ {#progress}

沿用从左到右的按值调用、显式参数类型和数学整数。**典范形式**论证从一个值出发。值只有字面量和 λ 抽象。只有字面量规则能给一个值赋予 $\mathrm{Int}$ 类型，只有抽象规则能给一个值赋予箭头类型。因此知道一个值的类型，就能判断可以用它相加还是调用它。

**进展性**指出，若 $\varnothing\vdash e:T$，则 $e$ 是值，或者存在 $e'$ 使 $e\to e'$。对类型推导归纳。变量在空上下文中无法获得类型。字面量和 λ 抽象已经是值。对于加法，先对左操作数用归纳假设。若它能迈步，就在那里迈步。否则对右操作数使用归纳假设。若两者都是值，就必定都是整数字面量，可以执行算术运算。

应用也按从左到右的次序论证。两项都是值时，函数位置具有箭头类型，必定是 λ 抽象，可以进行 β 归约。整个证明中都不需要对 λ 抽象中可能开放的函数体使用进展性假设。

## 每一步都要保持类型 {#preservation}

**保持性**指出，若 $\varnothing\vdash e:T$ 且 $e\to e'$，则 $\varnothing\vdash e':T$。对求值步骤的推导归纳。若在操作数内部迈步，由归纳假设，新操作数与原来的类型相同。重新应用加法或应用规则即可。整数求和产生整数。只剩 β 归约需要处理。

对于类型为 $B$ 的 $(\lambda x:A.b)\,v$，逆向读取类型规则，得到 $x:A\vdash b:B$ 和 $\varnothing\vdash v:A$。下面的**代换引理**恰好给出 $b[x:=v]$ 所需的结论。证明要深入其他绑定结构，因此要推广函数体的上下文。这里 $x$ 在 $\Gamma$ 中尚未出现。

$$

\Gamma,x:A\vdash b:B\quad\land\quad\varnothing\vdash v:A

\quad\Longrightarrow\quad\Gamma\vdash b[x:=v]:B.

$$

对 $b$ 的类型推导归纳。遇到 $x$，使用 $v$ 在 $\Gamma$ 下的类型。给闭项增加上下文假设后仍可沿用原推导，因为没有自由名字需要查找。其他名字仍从 $\Gamma$ 中取类型。字面量保持原样。加法和应用对两个子项使用归纳假设，再重建规则。遇到 λ 抽象先将参数改为新名字，用其类型扩展 $\Gamma$，对函数体使用归纳假设，再解除这个参数的假设。

## 查出漏掉的规则 {#experiment}

::: compute 穷举浅层整数片段
```python
from itertools import product

def step(e, broken):
    if type(e) is int:
        return None
    a, b = e
    if type(a) is not int:
        r = step(a, broken)
        return None if r is None else (r, b)
    if type(b) is not int:
        r = step(b, broken)
        return None if r is None else (a, r)
    if broken and b == 0:
        return None
    return a + b

terms = [0, 1]
for _ in range(2):
    terms = [0, 1] + list(product(terms, repeat=2))

for broken in (False, True):
    stuck = [e for e in terms if type(e) is tuple and step(e, broken) is None]
    print(len(terms), broken, len(stuck), stuck[:1])
assert step((1, (0, 1)), False) == (1, 1)
```
```output
38 False 0 []
38 True 18 [(0, 0)]
```
有序对表示加法，`None` 表示不能迈步。出错的机器在相加字面量时误将右侧的零排除。它实际执行的步骤仍然保持类型。进展性揭示了 `(0, 0)` 缺少可用步骤。
:::

现在对步数归纳，可将原来的类型传递给每个可达项。在该项上应用进展性，就排除了卡住的状态。这是本模型的**类型安全性**。这个论证本身不给出步数上界，也不保证程序算出的就是想要的答案。

## 练习 {#exercises}

:::: exercise 为什么要闭项？ {#ex-6-1} ★
给出一个类型正确但按本节规则会卡住的开放项。
::: solution nocheck
在 $x:\mathrm{Int}$ 下，项 $x$ 具有整数类型。它无法迈步，也不是值。代换语义中没有查环境的步骤。
:::
::::

:::: exercise 计算搜索空间 {#ex-6-2} ★★
第二次扩展后生成了多少个表达式？
::: solution
每次扩展都包含两个叶结点和上一级的全部有序对。因此先有 $2+2^2=6$，再有 $2+6^2=38$。
```check
same(2+(2+2**2)**2,38)
```
:::
::::

:::: exercise 另一种错误 {#ex-6-3} ★★★
把 $0+0$ 的求和规则改成一步得到 $\lambda x:\mathrm{Int}.x$。哪项证明先失败？
::: solution nocheck
原项仍有一步可走，进展性仍成立。但新项类型是箭头类型，违反保持性。在 $(0+0)+1$ 中，下一次加法就会卡住。
:::
::::

## 自测题 {#quiz}

```quiz
? 哪条定理使整个运行都保持初始类型？
- [x] 反复使用保持性
- [ ] 仅靠进展性
- [ ] 仅靠 α 改名
> 对运行长度做归纳。

? 这里箭头类型的值是什么形式？
- [ ] 数字
- [x] λ 抽象
- [ ] 应用
> 同时检查值的文法和类型规则。

? 安全性论证排除了什么？
- [ ] 极长的运行
- [ ] 错误的业务规则
- [x] 可达的卡住项
> 保持性为再次使用进展性提供了前提。
```
