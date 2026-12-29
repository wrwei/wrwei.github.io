---
title: Closures and lexical scope
part: 2
minutes: 55
needs: Modules 2–3 and Python dictionaries
lead: A call returns a function. Which bindings must that function keep so its variables still refer to the right values after the call ends?
goals:
  - Represent a binding environment as a finite map
  - Evaluate a nested function with a closure
  - Distinguish definition-time scope from caller lookup
---

## Stop copying bodies {#environment}

Substitution gives an executable idea but copies syntax. An **environment** $\rho$ records how to interpret free names. Write $\rho[x\mapsto v]$ for a fresh map with the same bindings except that $x$ now denotes $v$. We keep the old environment too. A **closure** packages a parameter, a body and the environment at the point of definition.

Write $\rho\vdash e\Downarrow v$ when evaluation of $e$ in $\rho$ returns $v$. Such a **big-step** judgement relates the start to the finish. A variable returns its binding and a lambda returns a closure. For $f\,a$ evaluate $f$ in $\rho$ to a closure $(x,b,\sigma)$, then $a$ in $\rho$ to a value $u$. Evaluate $b$ in $\sigma[x\mapsto u]$. Notice exactly where $\sigma$ replaces $\rho$.

## The two different x bindings {#trace}

Use `let x = a in b` as shorthand for $(\lambda x.b)\,a$. Define $x=10$, then $f=\lambda y.x+y$, then a new $x=100$. Evaluate $f\,x$. The argument is 100 in the caller. The occurrence of $x$ inside $f$ refers to 10 under **lexical scope**, giving 110. Looking up the body in the caller instead implements **dynamic scope** for this call and gives 200.

::: compute Switch just the environment of the body
```python
def run(e, env, lexical):
    if type(e) is int:
        return e
    if isinstance(e, str):
        return env[e]
    tag, a, b = e
    if tag == "lam":
        return a, b, env
    x = run(a, env, lexical)
    y = run(b, env, lexical)
    if tag == "add":
        return x + y
    assert tag == "call"
    param, body, saved = x
    base = saved if lexical else env
    return run(body, {**base, param: y}, lexical)

for lexical in (True, False):
    f = run(("lam", "y", ("add", "x", "y")), {"x": 10}, lexical)
    caller = {"x": 100, "f": f}
    print(lexical, run(("call", "f", "x"), caller, lexical))
    assert caller["x"] == 100
```
```output
True 110
False 200
```
The script assumes well-formed calls on functions and additions of integers. Dictionary expansion creates a fresh map. Mutating a saved dictionary in place could silently turn a binding intended to be stable into a changing one.
:::

## How much must escape? {#keep}

For $\lambda y.x+y$, storing the entire environment works but may keep irrelevant data alive. It suffices to save the bindings of the names in $FV(\lambda y.x+y)=\{x\}$. Any lookup during this body's evaluation is either for its parameter or for the captured $x$. For nested lambdas, count names their bodies will eventually need even when the outer call only returns another closure.

With mutable variables the language may require capturing a shared storage location. Our argument assumes immutable bindings and pure operations. A missing big-step result by itself does not distinguish a bad lookup from nontermination. Small steps from Module 3 help diagnose that difference.

## Exercises {#exercises}

:::: exercise Change the argument {#ex-4-1} ★
Replace the argument `"x"` by 1 in the last call. Predict both answers.
::: solution
The definition has $x=10$, so lexical evaluation gives 11. The caller has $x=100$, so dynamic evaluation gives 101.
```check
same([10+1,100+1],[11,101])
```
:::
::::

:::: exercise A second function {#ex-4-2} ★★
What must $\lambda x.\lambda y.x+z$ capture when created? What does its returned function capture after a call with 4?
::: solution nocheck
Only $z$ is free at creation. The returned lambda needs both the original $z$ and the new $x=4$. The unused $y$ is its own parameter.
:::
::::

:::: exercise Distinguish two saved environments {#ex-4-3} ★★★
Create two functions by applying $\lambda x.\lambda y.x+y$ to 2 and to 9. Give a test that detects an implementation reusing one mutable slot for both values of $x$.
::: solution nocheck
After both creations call the first function on 0 and then the second on 0. Expect 2 and 9. Aliasing the slot and overwriting it at the second creation produces 9 twice. Testing each function only when created would miss the error.
:::
::::

## Check yourself {#quiz}

```quiz
? Where is the argument evaluated?
- [ ] In the saved environment
- [x] In the caller
- [ ] In an empty environment
> Only the body switches to the saved environment.

? What does a closure store here?
- [ ] Just the result
- [ ] Just the function name
- [x] A parameter, a body and an environment
> The environment supplies free names when the call occurs.

? What is `let` in this model?
- [x] A shorthand for application
- [ ] An assignment to a shared cell
- [ ] A loop
> Applying a lambda introduces a fresh binding.
```
