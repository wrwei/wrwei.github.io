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

Add the product type $A\times B$, an expression $(a,b)$ and projections $\mathrm{fst}\ p$ and $\mathrm{snd}\ p$. The constructor accepts any well-typed components and returns a product in that order. Projection requires a product. Its result type is $A$ for the first projection and $B$ for the second. Nesting makes it possible to tell the two fields apart even with only one base type.

Use eager pairs. Step the first component until it is a value, then the second. A pair of values is itself a value. A projection steps its operand until that operand is a value, then selects its indicated field. Thus $\mathrm{fst}\,(7,1+2)$ takes a step to $\mathrm{fst}\,(7,3)$ before it can produce 7.

## Keep the two traversals separate {#model}

The reference model isolates literals, addition, pairing and projections so every intermediate term can be printed. Leave the lambda cases from Module 5 unchanged when integrating it into the full checker. Tag products and arrows separately. A bare two-tuple could now mean either type.

::: compute Recheck the type after each transition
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
The projection check in this fragment can use `isinstance(..., tuple)` because products are its only compound type. In the integrated language inspect the type tag too. For a meaningful negative test, pass a lambda to `fst`.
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
? Which pair counts as a value?
- [ ] Any pair
- [x] A pair of values
- [ ] A pair whose first field is a value
> Both fields are evaluated eagerly.

? What justifies taking the first field of a product-typed value?
- [ ] Its printed length
- [ ] The size of its type
- [x] The canonical forms argument
> A value of product type has the required shape.

? What can equal-type projections still get wrong?
- [x] The selected field
- [ ] The number of component types in a pair
- [ ] Whether a numeral is a lambda
> Two fields can have one type and different values.
```
