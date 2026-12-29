---
title: Names, scope and capture-free substitution
part: 1
minutes: 50
needs: Module 1 and finite sets
lead: Substituting y for x can change which variable a function uses. Trace each occurrence before and after the rewrite.
goals:
  - Read abstraction and application in the lambda calculus
  - Compute free variables under nested binders
  - Rename a binder before substitution when capture threatens
---

## One argument at a time {#terms}

The **lambda calculus** starts with three forms. A variable $x$ refers to a name. An abstraction $\lambda x.e$ is a function with parameter $x$ and body $e$. An application $f\,a$ calls $f$ with argument $a$. Application groups to the left and a lambda body extends as far right as possible. Thus $\lambda x.f\,x\,y$ means $\lambda x.((f\,x)\,y)$. We will also use integers and addition when doing arithmetic examples.

The parameter **binds** occurrences of its name in its body until another parameter of the same name intervenes. In $(\lambda x.x)\,x$ the $x$ in the body is bound. The argument lies outside that scope, so it is **free**. An expression is **closed** when no occurrence is free.

## Subtract a name at the boundary {#free}

Write $FV(x)=\{x\}$ and $FV(f\,a)=FV(f)\cup FV(a)$. A binder discharges its own name, so $FV(\lambda x.e)=FV(e)\setminus\{x\}$. A literal contributes the empty set and addition takes the union. The union deliberately forgets multiplicities.

::: compute Locate the lost dependency
```python
def free(term):
    if isinstance(term, str):
        return {term}
    if term[0] == "lam":
        _, name, body = term
        return free(body) - {name}
    _, f, arg = term
    return free(f) | free(arg)

body = ("lam", "y", ("app", "x", "y"))
wrong = ("lam", "y", ("app", "y", "y"))
fixed = ("lam", "z", ("app", "y", "z"))
for term in (body, wrong, fixed):
    print(sorted(free(term)))
assert free(("app", ("lam", "x", "x"), "x")) == {"x"}
```
```output
['x']
[]
['y']
```
The script handles just variables, abstractions and applications. The three examples show the original term and two attempts to substitute `y` for `x`. The middle candidate unexpectedly needs nothing from its environment. Why should replacing one free name by another close the function?
:::

## Protect the incoming argument {#substitute}

Write $e[x:=a]$ for replacing free occurrences of $x$ in $e$ by $a$. Descend into both children of an application. At $\lambda x.b$ stop because the inner parameter shields its body. At $\lambda y.b$ with $y\ne x$, do nothing if $x$ is absent from $FV(b)$. Otherwise check whether $y$ is free in $a$.

If so, choose a fresh name $z$ absent from both terms and distinct from $x$. Rename the parameter and exactly the occurrences it binds. This **alpha-renaming** preserves binding. Continue under the renamed lambda. If there is no risk, descend without renaming. There are always fresh names because terms are finite and our supply of names is infinite.

::: example Keep the external function free nocheck
In $(\lambda y.x\,y)[x:=y]$, first rename the binder to $z$. The result $\lambda z.y\,z$ applies an external function $y$ to its argument. Blind replacement gives $\lambda y.y\,y$, which applies the argument to itself. The inserted occurrence has been **captured**.
:::

## Exercises {#exercises}

:::: exercise Read the scope {#ex-2-1} ★
Compute $FV((\lambda x.f\,x)\,(x\,y))$.
::: solution nocheck
The function contributes $\{f\}$ and the argument $\{x,y\}$. Their union is $\{f,x,y\}$.
:::
::::

:::: exercise Shadowed names {#ex-2-2} ★★
Rename the outer parameter in $\lambda x.x\,(\lambda x.x)$ to $w$.
::: solution nocheck
Obtain $\lambda w.w\,(\lambda x.x)$. The inner lambda starts its own scope, so the outer rename stops there.
:::
::::

:::: exercise A rule for auditing substitutions {#ex-2-3} ★★★
Suppose $x\in FV(e)$. Express $FV(e[x:=a])$ in terms of the original sets. What changes if the assumption fails?
::: solution nocheck
Every other free name survives and at least one copy of $a$ is inserted without capture. The set is $(FV(e)\setminus\{x\})\cup FV(a)$. If no copy is inserted the result is just $FV(e)$, even when $a$ has many free names.
:::
::::

## Check yourself {#quiz}

```quiz
? How does $f\,a\,b$ group?
- [x] $(f\,a)\,b$
- [ ] $f\,(a\,b)$
- [ ] It has two readings by convention.
> Application associates to the left.

? Which term is closed?
- [ ] $\lambda x.y$
- [ ] $(\lambda x.x)\,x$
- [x] $\lambda x.\lambda y.x$
> The outer binder covers the occurrence inside the second function.

? What should alpha-renaming preserve?
- [ ] Every letter
- [x] Which binder owns each occurrence
- [ ] The length of the text
> It can change spelling while preserving scope.
```
