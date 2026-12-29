---
title: Small steps and evaluation order
part: 2
minutes: 55
needs: Capture-free substitution from Module 2
lead: A function ignores its argument. Should its caller wait for the argument to finish? Try an argument that never returns.
goals:
  - Select the next reducible expression under two strategies
  - Trace successful, stuck and infinite evaluations
  - Explain when substitution duplicates work
---

## A rule needs a location {#rules}

Write $e\to e'$ for **one** evaluation step. Values are integer literals and lambdas. Evaluation never enters a lambda body until the function is applied. On integer operands addition takes one step to their sum. For functions the central action is **beta reduction** $(\lambda x.b)\,a\to b[x:=a]$. A strategy specifies when this action may fire.

In left-to-right **call by value**, step the function position until it is a value, then the argument until it too is a value. Only then may a lambda take its argument. In **call by name**, step the function position and pass the argument expression directly to the lambda. Both strategies evaluate addition from left to right, demanding integers on both sides.

## Count the steps {#duplicate}

::: example Double a computation nocheck
For $(\lambda x.x+x)\,(1+2)$, call by value gives $(\lambda x.x+x)\,3\to3+3\to6$ after the first step. Call by name gives $(1+2)+(1+2)\to3+(1+2)\to3+3\to6$ after its first step. Count the initial step as well. The totals are three and four.
:::

**Call by need** delays the argument and remembers its result after the first demand. In this pure example it performs the inner addition once. We count arithmetic and beta steps here. A real implementation also pays for storage and lookup.

::: compute Count demands separately from evaluations
```python
def trial(mode, uses):
    evaluations = 0
    def argument():
        nonlocal evaluations
        evaluations += 1
        return 1 + 2

    saved = argument() if mode == "value" else None
    total = 0
    for _ in range(uses):
        if mode == "name":
            total += argument()
        else:
            if saved is None:
                saved = argument()
            total += saved
    return total, evaluations

for uses in (0, 1, 3):
    answers = [trial(m, uses) for m in ("value", "name", "need")]
    assert all(x == 3 * uses for x, _ in answers)
    print(uses, answers)
```
```output
0 [(0, 1), (0, 0), (0, 0)]
1 [(3, 1), (3, 1), (3, 1)]
3 [(9, 1), (9, 3), (9, 1)]
```
The function body sums the requested copies, starting at zero. Each pair reports the total and how often the argument was computed. The function `argument` models delayed code. Python itself still calls functions by evaluating the arguments first.
:::

::: widget name=demand-cost
Set the number of uses to zero, then to four. Which strategy always evaluates the argument exactly once? The bars count only the argument's own arithmetic operations.
:::

## A value, a dead end or more work? {#outcomes}

Take $\Delta=\lambda x.x\,x$ and $\Omega=\Delta\,\Delta$. One beta step reproduces $\Omega$ exactly. This gives an infinite sequence of steps under either strategy. In $(\lambda x.7)\,\Omega$, call by name reaches 7 in one step. Call by value keeps stepping the argument forever. This example lives in the untyped language.

A **stuck** expression has no step and is not a value. For example $2\,3$ is stuck because an integer has no application rule. A timeout alone cannot distinguish an infinite run from a long calculation. For $\Omega$ we have a stronger argument, a repeat of the complete deterministic configuration.

## Exercises {#exercises}

:::: exercise One step {#ex-3-1} ★
Reduce $(\lambda t.1)\,(2+4)$ once under call by value and call by name.
::: solution nocheck
By value the next term is $(\lambda t.1)\,6$. By name it is 1 since the body has no use of $t$.
:::
::::

:::: exercise A quiet lambda {#ex-3-2} ★★
Classify $\lambda z.\Omega$, $1\,2$ and $\Omega$ under our rules.
::: solution nocheck
The first is a value because evaluation stops at a lambda. The second is stuck. The third diverges by self-reproduction.
:::
::::

:::: exercise A family of costs {#ex-3-3} ★★★
An argument evaluates to an integer in exactly five addition steps. A body adds three copies of its parameter together with two further additions. Count additions and beta steps under each of the first two strategies.
::: solution
By value the cost is $5+1+2=8$. By name each copy needs five additions, so the cost is $1+3\cdot5+2=18$. Both counts assume the argument goes straight to an integer using only those additions.
```check
same((5+1+2,1+3*5+2),(8,18))
```
:::
::::

## Check yourself {#quiz}

```quiz
? When may beta reduction fire by value?
- [ ] At every application
- [ ] Only when the body is an integer
- [x] When the function is a lambda and its argument a value at the evaluation position
> The evaluation order selects a single position.

? Why can the constant function return by name on $\Omega$?
- [x] Its body does not demand the argument.
- [ ] It detects a cycle.
- [ ] It evaluates both terms in parallel.
> The substitution inserts no copies.

? What distinguishes call by need from call by name here?
- [ ] It evaluates unused arguments.
- [x] It shares a computed result.
- [ ] It changes the meaning of addition.
> Later demands can reuse the saved value.
```
