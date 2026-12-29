---
title: Choose an order that fits the registers
part: 3
minutes: 65
needs: Binary expression trees and live values
lead: A target has only two registers. A subtraction seems to need three. Find an instruction order that keeps both intermediate results available.
goals:
  - Specify the cost model for a register machine
  - Derive a recurrence for the peak number of registers
  - Keep subtraction operands in order when scheduling the right subtree first
---

## Instruction selection sets the rules {#model}

**Instruction selection** matches source operations to target instructions. Fix one simple machine. Each leaf must load into one register. A binary operation reads two distinct registers and may overwrite either input with the result. A load can supply a literal, but arithmetic instructions cannot use immediate operands. We also exclude fused operations, memory spills and recomputation. Values are pure mathematical integers and the two subtrees are independent. We consider schedules that finish one child before starting the other.

::: example Evaluate right first nocheck
For $9-(2+3)$, loading 9 first ties up a register while the addition needs two more. Load 2 and 3 first, add into the register holding 2 and reuse the other register for 9. Subtract the saved sum **from** 9 and obtain 4. Reversing operand order at the last step would give $-4$.
:::

## Two possible peaks {#recurrence}

Let $L,R$ denote the minimum needs of the left and right subtrees. A leaf needs one. A left-first schedule peaks at least at $\max(L,1+R)$ because the left result occupies a register throughout the second computation. Optimal child schedules attain that bound. Exchanging the roles gives the other possible peak, so the minimum for a binary node is

$$

\min\{\max(L,1+R),\ \max(R,1+L)\}.

$$

When $L>R$, integer counts imply $L\ge R+1$ so the first order needs exactly $L$. Symmetrically start with the right when $R>L$. Equal counts require one extra register either way. This argument proves optimality within our scheduling model by structural induction.

::: widget name=register-order
Choose the two child requirements. Which combinations fit three registers in only one order? Each row shows register use during one subtree. The larger of the two row counts gives the peak for that order.
:::

## Generate a schedule {#emit}

::: compute Track operand positions after scheduling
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
The script supports addition and subtraction. The order of recursive calls can change while `left` and `right` retain their original meanings. Repeatedly computing `need` is convenient here. A compiler can instead label each node once in a bottom-up pass.
:::

When the machine has too few registers, **spilling** stores a live result in a temporary memory location and reloads it later. That changes the cost problem. If two subtrees share a result or contain effects, first check whether the chosen schedule preserves their dependencies.

## Exercises {#exercises}

:::: exercise Balance the tree {#ex-6-1} ★
How many registers does $(1+2)+(3+4)$ need?
::: solution
Each inner sum needs two. The equal child requirements force a peak of three.
```check
same(min(max(2,1+2),max(2,1+2)),3)
```
:::
::::

:::: exercise A different machine {#ex-6-2} ★★
If a binary operation must write to a third distinct register, can two registers still evaluate $1+2$?
::: solution nocheck
No. The operation itself requires three simultaneously. The previous recurrence omitted that constraint because it allowed overwriting an input.
:::
::::

:::: exercise A chain of arbitrary length {#ex-6-3} ★★★
Prove that a left-associated chain of $n\ge2$ leaves joined by addition needs two registers under the original model.
::: solution nocheck
The two-leaf case needs two. Appending a leaf gives requirements 2 and 1, so the optimal left-first peak stays two. Induction covers every longer chain.
:::
::::

## Check yourself {#quiz}

```quiz
? Which subtree should run first when $L=2,R=4$?
- [ ] Left
- [x] Right
- [ ] Both need the same peak.
> Right first peaks at four and left first at five.

? What does a spill use?
- [x] A temporary memory location
- [ ] A new source parameter
- [ ] An extra arithmetic operator
> A live result can be reloaded later.

? What must survive reordering?
- [ ] Order of visits
- [ ] Register number zero
- [x] Logical positions of operands
> Subtraction distinguishes left from right.
```
