---
title: 选择适合寄存器数量的计算顺序
part: 3
minutes: 65
needs: 二叉表达式树与活跃值
lead: 目标机只有两个寄存器，一次减法看似需要三个。寻找一种指令顺序，使两个中间结果都能保留。
goals:
  - 规定寄存器机的代价模型
  - 推导寄存器峰值需求的递推式
  - 先计算右子树时仍能保持减法的操作数次序
---

## 指令选择决定问题的条件 {#model}

**指令选择**把源运算对应到目标指令。这里固定一台简单机器。每个叶结点都要装入一个寄存器。二元运算读取两个不同的寄存器，并可用结果覆盖其中任一个。加载指令可以装入字面量，但算术指令不能直接使用立即数。也不允许融合运算、把中间值暂存到内存或重复计算。数值为数学整数，运算没有副作用，左右子树相互独立。只考虑算完一棵子树再开始另一棵的调度。

::: example 先计算右侧 nocheck
对于 $9-(2+3)$，若先装入 9，它就占用一个寄存器，而加法还需要两个。先装入 2 和 3，把和写回原来存 2 的寄存器，另一个寄存器就可用于 9。最后用 9 **减去**保存的和，得到 4。若最后一步颠倒操作数，就会得到 $-4$。
:::

## 两种候选峰值 {#recurrence}

用 $L,R$ 表示左右子树各自的最小需求。一个叶结点需要一个寄存器。若先算左边，峰值至少为 $\max(L,1+R)$，因为计算右侧时左侧结果始终占一个寄存器。使用最优子树调度就能达到这一界。交换左右角色可得另一候选峰值，所以二元结点的最小需求为

$$

\min\{\max(L,1+R),\ \max(R,1+L)\}.

$$

当 $L>R$ 时，计数是整数，因此 $L\ge R+1$，先算左边恰好需要 $L$ 个。对称地，$R>L$ 时先算右边。两者相等时，不论顺序都多需要一个。对树做结构归纳即可证明这个策略在本调度模型下最优。

::: widget name=register-order
调整两棵子树各自的寄存器需求。哪些组合只有一种计算次序能用三个寄存器完成？每一行表示计算一棵子树时的寄存器用量。取两行用量中的较大值，就得到这种次序的峰值。
:::

## 生成调度 {#emit}

::: compute 调度后追踪操作数位置
```python
def need(e):
    if type(e) is int:
        return 1
    _, a, b = e
    left, right = need(a), need(b)
    return max(left, right) + (left == right)

def emit(e, pool, code):
    if type(e) is int:
        code.append(("load", pool[0], e))
        return pool[0]
    op, a, b = e
    reverse = need(a) < need(b)
    first, second = (b, a) if reverse else (a, b)
    x = emit(first, pool, code)
    y = emit(second, [r for r in pool if r != x], code)
    left, right = (y, x) if reverse else (x, y)
    code.append((op, x, left, right))
    return x

tree = ("-", 9, ("+", 2, 3))
program = []
result = emit(tree, list(range(need(tree))), program)
reg = {}
for item in program:
    print(item)
    op, dst, *args = item
    if op == "load":
        reg[dst] = args[0]
    else:
        x, y = (reg[r] for r in args)
        assert op in ("+", "-")
        reg[dst] = x + y if op == "+" else x - y
print(need(tree), reg[result])
assert reg[result] == 4 and len(reg) == 2
```
```output
('load', 0, 2)
('load', 1, 3)
('+', 0, 0, 1)
('load', 1, 9)
('-', 0, 1, 0)
2 4
```
脚本支持加法和减法。递归调用的先后次序可变，但 `left` 和 `right` 仍保持原意。为方便展示，这里反复计算 `need`。实际编译器可以自底向上遍历一次，为每个结点标注需求。
:::

当机器的寄存器太少时，可以把一个活跃结果暂存到内存，稍后重新装入，称为**寄存器溢出处理**。这改变了代价问题。如果两棵子树共享结果或有副作用，首先要检查调度是否保持依赖关系。

## 练习 {#exercises}

:::: exercise 平衡树 {#ex-6-1} ★
$(1+2)+(3+4)$ 需要几个寄存器？
::: solution
两次内层加法各需要两个寄存器。两棵子树的需求相等，所以最小峰值是三个寄存器。
```check
same(min(max(2,1+2),max(2,1+2)),3)
```
:::
::::

:::: exercise 换一台机器 {#ex-6-2} ★★
若二元运算必须写入与两个输入都不同的第三个寄存器，两个寄存器还能计算 $1+2$ 吗？
::: solution nocheck
不能。运算本身同时需要三个寄存器。原递推式允许覆盖输入，所以没有这一约束。
:::
::::

:::: exercise 任意长的链 {#ex-6-3} ★★★
证明在原模型中，由 $n\ge2$ 个叶结点以左结合加法形成的链只需两个寄存器。
::: solution nocheck
两个叶结点时需要两个寄存器。再接一个叶结点，子树需求为 2 和 1，先算左侧仍然最优，峰值仍为两个寄存器。归纳即可覆盖所有更长的链。
:::
::::

## 自测题 {#quiz}

```quiz
? 若 $L=2,R=4$ 应先算哪边？
- [ ] 左边
- [x] 右边
- [ ] 两种峰值相同。
> 先右峰值为四，先左为五。

? 寄存器溢出处理使用什么？
- [x] 临时内存位置
- [ ] 新的源程序参数
- [ ] 额外的算术运算符
> 活跃结果稍后可以重新装入。

? 改变调度后必须保持什么？
- [ ] 访问次序
- [ ] 零号寄存器
- [x] 操作数的逻辑位置
> 减法区分左右操作数。
```
