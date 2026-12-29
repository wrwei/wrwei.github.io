---
title: Optimisation under an explicit contract
part: 2
minutes: 60
needs: Three-address code and branches from Module 4
lead: Two paths produce a result. Decide whether replacing it with 7 is safe, then work backwards to remove computations nobody uses.
goals:
  - Propagate constants through reachable inputs to a join
  - Compute live names for straight-line code
  - Find a counterexample when a rewrite ignores an effect
---

## Prove the value first {#constants}

**Constant folding** evaluates an operation with known operands during compilation. **Constant propagation** passes a known value to its uses. In `t0 = 2 + 3`, `t1 = t0 - 1`, `t2 = t0 * t1`, first fold the sum to 5. Substitute 5 into the next operations. Folding again gives 4 and then 20. Mathematical integers have the same arithmetic at compile time and at run time in our model.

::: example Agreement at a join nocheck
In Module 4 the incoming values were $n+1$ and 7. Knowing only that $n$ is an integer leaves the result unknown. With $n=6$ the T edge alone is reachable and its value is 7. If a source contract guarantees $n\in\{0,6\}$, both edges can be taken, yet each supplies 7. In that case return 14 directly. Check $n=1$ to see why the contract matters.
:::

## Start from an observation {#live}

A name is **live** at a point if some path from there uses its current value before replacing it. In a straight-line block ending in a return, we can compute liveness while deleting dead code. Track the names needed by the instructions we keep, starting with the returned name. Scan instructions backwards. If the destination is needed, keep its definition, remove the destination from the needed set and add the operands that are names. If the destination is unused and the operation is pure and total, delete it without adding its operands.

::: compute Compare original and shortened blocks
```python
from operator import add, sub, mul

ops = {"+": add, "-": sub, "*": mul}
code = [("a", "+", "n", 1), ("b", "*", "a", 9),
        ("c", "-", "a", 3), ("d", "+", "b", 2),
        ("result", "*", "c", 2)]

def prune(block):
    needed = {"result"}
    kept = []
    for dst, op, x, y in reversed(block):
        if dst in needed:
            kept.append((dst, op, x, y))
            needed.remove(dst)
            needed.update(v for v in (x, y) if isinstance(v, str))
    return kept[::-1]

def run(block, n):
    env = {"n": n}
    def get(v):
        return env[v] if isinstance(v, str) else v
    for dst, op, x, y in block:
        env[dst] = ops[op](get(x), get(y))
    return env["result"]

short = prune(code)
print(short)
for n in range(-20, 21):
    assert run(short, n) == run(code, n) == 2 * (n - 2)
print(run(short, 8))
```
```output
[('a', '+', 'n', 1), ('c', '-', 'a', 3), ('result', '*', 'c', 2)]
12
```
In the original code `b` is live immediately before the definition of `d`. The scan deletes that instruction, removing the only use of `b`, so its definition can go too. The retained chain computes $2((n+1)-3)$ for every integer $n$. The algebra supplies a general argument beyond the 41 tested inputs.
:::

## What else could be observed? {#boundaries}

Suppose a new `read` instruction advances an input stream. Delete an unused first read from a program returning its second read. On stream `[8, 3]` the result changes from 3 to 8. Similarly, deleting a possibly failing division can remove an observable error. The pass above is limited to valid straight-line input and total integer operations. Branches require combining successor information, and loops can require repeated analysis.

## Exercises {#exercises}

:::: exercise Dead or alive? {#ex-5-1} ★
Which names are needed immediately before `c` is defined in the pruned program?
::: solution nocheck
Only `a`. The definition of `c` consumes `a` and the literal 3. The final multiply requires only `c` and a literal.
:::
::::

:::: exercise A false constant {#ex-5-2} ★★
For the join example, how large is the error from returning 14 on input 1?
::: solution
The nonzero path returns $(1+1)\cdot2=4$. The replacement is 10 too high.
```check
same(14-(1+1)*2,10)
```
:::
::::

:::: exercise Transfer across a branch {#ex-5-3} ★★★
A value is needed on one outgoing edge and unused on another. Should a conservative liveness analysis take the union or intersection of the sets of live names on these edges?
::: solution nocheck
Take the union. One possible future use is enough to keep the value. Intersection could erase the only definition available to the first successor. Account for phi uses on the corresponding incoming edges.
:::
::::

## Check yourself {#quiz}

```quiz
? What is folding?
- [x] Evaluating an operation at compile time when its operands are known
- [ ] Renaming a variable
- [ ] Choosing a path randomly
> Here the compiler can evaluate a binary operation once both operands are known.

? Which direction finds unused results here?
- [ ] Alphabetical order
- [ ] Source line length order
- [x] Backwards from the return
> A later use makes an earlier result necessary.

? Which deletion needs extra justification?
- [ ] Unused pure addition
- [x] Unused stream read
- [ ] Unused pure multiplication
> The read changes later observations.
```
