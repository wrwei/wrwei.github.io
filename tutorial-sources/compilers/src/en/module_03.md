---
title: Resolve each use to its declaration
part: 1
minutes: 50
needs: The syntax trees of Module 2 and lexical scope
lead: The same name can refer to different declarations on one line. Give each declaration its own number before generating code.
goals:
  - Implement lexical scope with a symbol table
  - Explain the visibility of a name in its own initializer
  - Separate static rejection from a failure at run time
---

## A name table at each point {#scope}

Parsing verifies the shape of `let x = x + 1 in x`. Is the first use of `x` meaningful? Our bindings are **nonrecursive**. A declaration takes effect only in the body after `in`. The `x` in the initializer must refer to a visible outer declaration of that name. We reject any unresolved name in a program, even in an unchosen branch.

Use a **symbol table** mapping each visible name to the slot of its innermost enclosing declaration. Give a fresh slot to every declaration. During this pass a slot is a logical identifier. A later allocator can assign several slots to the same physical location if their lifetimes permit it.

## A binding inside an operand {#shadow}

::: example Follow three uses of x nocheck
In `let x = 7 in (let x = x + 1 in x * 2) + x` give the outer declaration slot 0. The initializer of the inner binding reads slot 0 and gives 8. The inner body reads slot 1 and gives 16. The last use returns to slot 0. The answer is $16+7=23$. Leaking the inner binding would give 24.
:::

::: compute Keep the incoming table intact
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
The initializer is visited with the old map, even though a fresh slot has already been reserved. The final case of `visit` visits all children, including the two branches of `if`. We are checking the source here. Execution will choose only one branch.
:::

## Explain why lookup works {#invariant}

At entry to `visit`, the table records exactly the innermost active declaration of each visible name. This holds at the root with the empty table. Ordinary child calls preserve it. A binding visits its initializer under unchanged assumptions, then extends a copy for the body. On return the caller still holds its own copy. Induction on the traversal establishes the property at every lookup.

Copying a dictionary of $d$ entries costs work proportional to $d$. With deeply nested, distinct declarations, copying can cost quadratic time. An alternative is one stack per name. Push the new slot on entry to the body and pop it on exit, including error exits.

## Exercises {#exercises}

:::: exercise Locate the error {#ex-3-1} ★
Is `let n = n in 0` valid at the root?
::: solution nocheck
No. The initializer uses `n` before the new binding takes effect. The initializer must be valid even if the body ignores `n`.
:::
::::

:::: exercise Restore the previous name {#ex-3-2} ★★
What value does `let a = 4 in (let a = 3 in a) * a` produce?
::: solution
The product uses the inner 3 on the left and the outer 4 on the right, giving 12. A single map modified without restoration would incorrectly give 9.
```check
same(3*4,12)
```
:::
::::

:::: exercise Account for copies {#ex-3-3} ★★★
Nest $n$ declarations with distinct names and literal initializers, starting from an empty table. How many existing entries are copied in total?
::: solution nocheck
The incoming sizes are $0,1,\ldots,n-1$. Each pair of terms equidistant from the ends sums to $n-1$, so the total is $n(n-1)/2$. The $n$ new entries are additional.
:::
::::

## Check yourself {#quiz}

```quiz
? Which structure tracks active declarations?
- [x] The symbol table
- [ ] The input buffer
- [ ] A list of integer results
> Each lookup needs the current scope.

? When does the new binding become visible?
- [ ] At the start of the file
- [ ] In its initializer
- [x] In its body
> The source language chose nonrecursive bindings.

? Which branches must be resolved?
- [ ] Only the branch taken
- [x] Both
- [ ] Neither until execution
> A program with any unresolved name fails the static rule.
```
