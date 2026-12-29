---
title: Intermediate code and control flow
part: 2
minutes: 60
needs: Resolved names from Module 3 and directed graphs
lead: Either branch can supply the value of a conditional expression. Make the path explicit so that a later pass can tell which definition reached a use.
goals:
  - Lower expression trees into three-address instructions
  - Divide a program into basic blocks and connect their exits
  - Choose an incoming value using the predecessor edge
---

## Name every intermediate result {#lower}

An **intermediate representation** (IR) is a language used between translation passes. For an arithmetic tree, emit instructions for the left subtree and then for the right. Each returns an operand, either an immediate integer or a temporary name. Emit one instruction assigning a fresh name to the binary operation. The instruction refers to at most three addresses, including the destination.

::: example Lower the running example nocheck
For `let x = 2 + 3 in x * (x - 1)` emit `t0 = 2 + 3` and associate the resolved slot for `x` with `t0`. Then emit `t1 = t0 - 1` and `t2 = t0 * t1`. The sequence computes 5, 4 and 20. The two uses of `x` share a single evaluation of its initializer.
:::

## Where can execution go? {#blocks}

A **basic block** has one entry and a straight-line body ending in a transfer of control. Draw an edge to each possible successor to obtain a **control-flow graph**. Consider `(if n then n + 1 else 7) * 2` with `n` supplied by an enclosing binding. Label the four blocks E, T, F and J.

| Block | Instruction or action | Successors |
| --- | --- | --- |
| E | Branch on `n != 0` | T, F |
| T | `a = n + 1` | J |
| F | `b = 7` | J |
| J | `r = phi(T:a, F:b)` then return `r * 2` | None |

In **static single assignment** form (SSA) each result name has one defining instruction. At J the **phi** instruction chooses the operand associated with the edge actually taken. It performs no comparison of the values. Evaluating both arguments as ordinary function arguments would try to read a name from a block that did not run.

## Check the definition along a path {#path}

::: compute Record the block that produced the argument
```python
def execute(n):
    values = {}
    if n != 0:
        values["a"] = n + 1
        previous = "T"
    else:
        values["b"] = 7
        previous = "F"
    incoming = {"T": "a", "F": "b"}
    chosen = incoming[previous]
    assert len(values) == 1 and chosen in values
    r = values[chosen]
    print(n, ["E", previous, "J"], chosen, r, r * 2)
    return r * 2

for n in (0, 6, -1):
    assert execute(n) == (n + 1 if n != 0 else 7) * 2
```
```output
0 ['E', 'F', 'J'] b 7 14
6 ['E', 'T', 'J'] a 7 14
-1 ['E', 'T', 'J'] a 0 0
```
Inputs 0 and 6 both return 14, but different edges supply 7. Input $-1$ takes T because the condition tests `n`, even though its branch result is zero. The edge tells us which definition was executed.
:::

A block A **dominates** B if every path from the entry to B passes through A. Each block dominates itself. For an ordinary use in a reachable SSA block, the defining block must dominate the block of the use. Within a single block, the definition must precede the use. Phi operands count as uses on their respective incoming edges. Thus T can supply `a` on the edge from T to J even though T does not dominate J.

## Exercises {#exercises}

:::: exercise Trace a negative input {#ex-4-1} ★
Find the path and result for $n=-4$.
::: solution
The nonzero condition selects T. The path is E, T, J. The selected value is $-3$ and the final answer is $-6$.
```check
same((-4+1)*2,-6)
```
:::
::::

:::: exercise Bypass the join? {#ex-4-2} ★★
Can we always return `a * 2` at J? Give a failing input and explain the error.
::: solution nocheck
With $n=0$ the path is E, F, J. No definition of `a` ran. No definition reaches this use of `a`, even if a register happens to contain 7 from an earlier operation.
:::
::::

:::: exercise Remove phi before machine code {#ex-4-3} ★★★
Suppose the target has mutable locations and no phi instruction. Show a translation for this graph. Why does it work?
::: solution nocheck
Choose a fresh location R. Copy `a` into R at the end of T and `b` into R at the end of F, before the jumps. Read R at J. Each predecessor has only J as successor, and exactly one copy runs on each path. The target need no longer be in SSA form.
:::
::::

## Check yourself {#quiz}

```quiz
? What selects a phi operand?
- [x] The incoming edge
- [ ] The larger value
- [ ] The alphabetically first name
> The selector depends on control flow.

? Which block dominates J apart from J itself?
- [ ] T
- [ ] F
- [x] E
> Every path starts at E. The path through T skips F, and the path through F skips T.

? What does static single assignment restrict?
- [ ] The number of executions of a block
- [x] The number of defining instructions for each name
- [ ] The number of paths
> A loop could execute one defining instruction many times.
```
