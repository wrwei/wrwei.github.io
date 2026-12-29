---
title: Project — add pairs without breaking safety
part: 3
minutes: 80
needs: The proofs and implementation in Modules 5–6
lead: A function must return both a result and a counter. Extend the language with pairs, then change one rule to see what the safety proof was protecting.
goals:
  - Specify products, projections and their evaluation order
  - Build and test an executable fragment of the extension
  - Extend progress and preservation to the new rules
---

## Two projections and their contracts {#design}

Add the product type $A\times B$, an expression $(a,b)$ and projections $\mathrm{fst}\ p$ and $\mathrm{snd}\ p$. If $a$ has type $A$ and $b$ has type $B$, the pair $(a,b)$ has type $A\times B$. Projection requires a product. Its result type is $A$ for the first projection and $B$ for the second. Nesting makes it possible to tell the two fields apart even with only one base type.

Use eager pairs. Step the first component until it is a value, then the second. A pair of values is itself a value. A projection steps its operand until that operand is a value, then selects its indicated field. Thus $\mathrm{fst}\,(7,1+2)$ takes a step to $\mathrm{fst}\,(7,3)$ before it can produce 7.

## Keep the two traversals separate {#model}

The reference model isolates literals, addition, pairing and projections. To integrate it with Module 5, encode arrow types as `("arrow", A, B)` in annotations and in the result of the lambda rule. At a call, check the `"arrow"` tag, match the argument type against field 1 and return field 2. At a projection, require the `"product"` tag. A tuple alone can now represent either type.

::: compute Recheck the type after each transition
```python
def infer(e):
    if type(e) is int:
        return "Int"
    tag, *args = e
    types = [infer(x) for x in args]
    if tag == "pair" and len(types) == 2:
        return ("product", *types)
    if tag == "add" and types == ["Int", "Int"]:
        return "Int"
    if tag in ("fst", "snd") and len(types) == 1:
        if isinstance(types[0], tuple) and types[0][0] == "product":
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
The `trace` function checks the initial expression before calling `step` on a well-typed non-value. Try `("pair", 7)` or `("fst", 4, 5)` to test the arity checks. In the integrated language, pass a lambda to `fst` to test the product tag.
:::

## Submit a proof with a failing variant {#proof}

For **progress**, add the canonical fact that a product-typed value is a pair of values. A pair can step in its first unfinished child or is a value. A projection can step inside its operand or, using the canonical fact, select a field. For **preservation**, rebuilding a pair or projection after a child step keeps its type. When a projection selects a field, read the product typing rule backwards. It supplies exactly the type promised by the projection.

Extend substitution componentwise, using the induction hypothesis once per immediate child. There are no new binders. Submit a trace, a rejected program and these proof cases. Finally swap the two projection results in `step` without changing `infer`. Report the first expression where the saved type disagrees with the new one.

## Exercises {#exercises}

:::: exercise Predict the result {#ex-7-1} ★
What are the type and value of $\mathrm{fst}\,(\mathrm{snd}\,(0,(2,5)))$?
::: solution nocheck
The inner projection produces $(2,5)$ of type $\mathrm{Int}\times\mathrm{Int}$. The outer projection returns 2 of type $\mathrm{Int}$.
:::
::::

:::: exercise Expose the swap {#ex-7-2} ★★
Why might $\mathrm{fst}\,(2,5)$ miss the bug if the test checks only types? Supply a better test.
::: solution nocheck
Both fields are integers. Use $\mathrm{fst}\,(7,(3,9))$. A reversed implementation steps to $(3,9)$ of product type where the saved type is $\mathrm{Int}$.
:::
::::

:::: exercise A tempting shortcut {#ex-7-3} ★★★
Suppose an extension introduces a well-typed, diverging integer expression $d$. Can $\mathrm{fst}\,(a,b)$ always be optimised to $a$ under eager evaluation?
::: solution nocheck
Take $a=7$ and $b=d$. The original demands $d$ before selecting a field. The replacement returns 7. The two terms have the same type but different termination behaviour.
:::
::::

## Check yourself {#quiz}

```quiz
? Which condition exactly characterises a pair that is already a value?
- [ ] Any pair
- [x] A pair of values
- [ ] A pair whose first field is a value
> Both fields are evaluated eagerly.

? What justifies taking the first field of a product-typed value?
- [ ] Its printed length
- [ ] The size of its type
- [x] The canonical forms argument
> A value of product type has the required shape.

? If two fields have the same type, which projection error can a type check miss?
- [x] The selected field
- [ ] The number of component types in a pair
- [ ] Whether a numeral is a lambda
> Two fields can have one type and different values.
```
