---
title: Type judgements and a checker
part: 3
minutes: 60
needs: Modules 2–4 and functions with domain and codomain
lead: Reject an attempt to call an integer before it runs. Decide which information the checker can recover and which information the author must supply.
goals:
  - Construct a typing derivation under assumptions
  - Check an explicitly annotated higher-order function
  - Locate the first rule whose premises fail
---

## What can replace a name? {#judgement}

Our types are $\mathrm{Int}$ and $A\to B$ for any two types $A,B$. Arrows group to the right. A **typing context** $\Gamma$ maps variable names to types. By contrast the environment of Module 4 stores values. The judgement $\Gamma\vdash e:T$ says that $e$ has type $T$ under these assumptions. Write $\varnothing$ for the empty context.

A literal has type $\mathrm{Int}$. For $x$ use $\Gamma(x)$, rejecting an absent name. Addition requires two integers and returns an integer. Annotate each parameter with its input type. The two remaining rules are

$$

\frac{\Gamma[x\mapsto A]\vdash b:B}{\Gamma\vdash(\lambda x:A.b):A\to B}\qquad

\frac{\Gamma\vdash f:A\to B\quad\Gamma\vdash a:A}{\Gamma\vdash f\,a:B}.

$$

Above the line are the obligations. Below it is the conclusion. In the application rule the same $A$ occurs twice. This enforces agreement between the declared input and the actual argument.

## Apply a function twice {#derive}

::: example Work from the body outwards nocheck
Take $\lambda f:(\mathrm{Int}\to\mathrm{Int}).\lambda x:\mathrm{Int}.f\,(f\,x)$. In the innermost context $x$ is an integer, so $f\,x$ is an integer. That supplies precisely the input type for the outer call to $f$. Discharging $x$ gives $\mathrm{Int}\to\mathrm{Int}$. Discharging $f$ gives $(\mathrm{Int}\to\mathrm{Int})\to(\mathrm{Int}\to\mathrm{Int})$.
:::

::: compute Represent an arrow type by a pair
```python
I = "Int"

def infer(e, ctx):
    if type(e) is int:
        return I
    if isinstance(e, str):
        if e not in ctx:
            raise TypeError("unbound variable")
        return ctx[e]
    tag, *args = e
    if tag == "lam":
        x, a, body = args
        return (a, infer(body, {**ctx, x: a}))
    u, v = (infer(arg, ctx) for arg in args)
    if tag == "add" and u == v == I:
        return I
    if tag == "call" and isinstance(u, tuple) and u[0] == v:
        return u[1]
    raise TypeError("invalid " + tag)

twice = ("lam", "f", (I,I), ("lam", "x", I,
         ("call", "f", ("call", "f", "x"))))
inc = ("lam", "n", I, ("add", "n", 1))
for term in (twice, ("call", twice, inc), ("call", twice, 2)):
    try:
        print(infer(term, {}))
    except TypeError as error:
        print(error)
assert infer(("call", ("call", twice, inc), 7), {}) == I
```
```output
(('Int', 'Int'), ('Int', 'Int'))
('Int', 'Int')
invalid call
```
The checker assumes the input tree already obeys the grammar, including the grammar of annotations. In the last printed case the argument 2 has type `Int`. The parameter expects a function of type $\mathrm{Int}\to\mathrm{Int}$, encoded by the pair `("Int","Int")`. The body need never run to expose this mismatch.
:::

## A precise boundary {#limits}

The outer constructor determines exactly one rule. Recursive checks are on smaller terms, so checking terminates in the mathematical model. If a result is returned, the successful subcalls give the premises of a derivation. Conversely a derivation specifies which subcalls must succeed. These observations give a structural proof that the checker implements these rules. We still owe a separate argument relating types to execution.

## Exercises {#exercises}

:::: exercise Read the arrow {#ex-5-1} ★
For $g:\mathrm{Int}\to\mathrm{Int}\to\mathrm{Int}$, what is the type of $g\,2$?
::: solution nocheck
The codomain of the first arrow is $\mathrm{Int}\to\mathrm{Int}$. Supplying one argument leaves one function.
:::
::::

:::: exercise Type-correct but wrong {#ex-5-2} ★★
A function should triple a number. Give a function with the required type that fails the requirement, and one distinguishing input.
::: solution nocheck
$\lambda x:\mathrm{Int}.x+x$ has type $\mathrm{Int}\to\mathrm{Int}$. On 1 it returns 2 where 3 was requested. The arrow alone specifies no multiplier.
:::
::::

:::: exercise Type self-application? {#ex-5-3} ★★★
Can any finite type $A$ make $\lambda x:A.x\,x$ well typed here?
::: solution nocheck
The argument has type $A$. In function position the same variable must have type $A\to B$, requiring $A=A\to B$. The right tree strictly contains the left one, so their sizes differ. No finite type in this grammar works.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $\Gamma$ contain?
- [x] Types for names
- [ ] Values for names
- [ ] Evaluation traces
> A typing assumption describes what a name can denote.

? What must an application check?
- [ ] The argument is an integer.
- [ ] The body uses the parameter.
- [x] The argument type matches the domain of an arrow.
> The codomain is then the result type.

? What does a successful check directly give?
- [ ] A running time
- [x] A typing derivation
- [ ] A proof of the user's requirement
> Each successful branch corresponds to a typing rule.
```
