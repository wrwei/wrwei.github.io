---
title: Project — a compiler with two paths to the answer
part: 3
minutes: 90
needs: Modules 1–6 and stacks
lead: A nested conditional has a correct arithmetic result but jumps into the wrong branch. Build a compiler and a separate evaluator, then find inputs that distinguish them if the jump is wrong.
goals:
  - Compile a complete source string to a stack instruction sequence
  - Patch forward jumps using instruction indices
  - State a simulation invariant and test both branches
---

## Choose a target and a contract {#target}

Use the language of Modules 1–3. Here we lower the resolved tree directly to a stack machine as a baseline for testing later optimisation passes. Unlike the register target in Module 6, a stack machine chooses operands by position. `push` and `load` append a number. `store` pops one into a fresh slot. Arithmetic pops the right operand first and then the left, and pushes one result.

Write `jz k` for an instruction that pops a condition and jumps to absolute instruction index $k$ on zero. Otherwise continue at the next instruction. `jmp k` always jumps. Indexing starts at zero. Reaching the length of the code means completion. The contract for one compiled expression is to reach the next instruction after its code with the source value on top of the original stack. The original stack contents and all previously active slots must remain unchanged.

## Discover an address later {#patch}

::: example Work out the branch targets nocheck
For `if 0 then 5 else 8` emit `push 0` at 0 and `jz ?` at 1. The true branch starts at 2 with `push 5`. Reserve `jmp ?` at 3. We now know the false branch starts at 4, so patch instruction 1 to `jz 4`. Emit `push 8` there and patch instruction 3 to `jmp 5`. When execution reaches instruction index 5, either path has left one value on the stack.
:::

Each recursive call that emits a conditional keeps its own two patch positions. This matters when an inner conditional also needs two unknown targets. The download includes the front end so you can run it on its own. If you already have the first three modules open, skip to `source_value`.

::: compute Compare interpretation with compiled execution
```python
import re

word = re.compile(r"[A-Za-z_][A-Za-z_0-9]*|[0-9]+|[()+*=-]|[ \t\r\n]+")
keywords = {"let", "in", "if", "then", "else"}

def scan(text):
    i = 0
    while i < len(text):
        match = word.match(text, i)
        if not match:
            raise ValueError(f"unexpected {text[i]!r} at {i}")
        s = match.group()
        if not s.isspace():
            kind = ("int" if s.isdigit() else s if s in keywords or
                    s in "()+*=-" else "id")
            yield kind, s, i, match.end()
        i = match.end()
```

The scanner preserves token spans. Take the second field of each token as the input to this parser.

```python
def parse(tokens):
    i = 0

    def peek():
        return tokens[i] if i < len(tokens) else None

    def take(want=None):
        nonlocal i
        t = peek()
        if t is None or (want is not None and t != want):
            raise SyntaxError(f"expected {want or 'operand'} at token {i}")
        i += 1
        return t

    def name(t):
        return t.isidentifier() and t not in {"let","in","if","then","else"}

    def atom():
        t = take()
        if t == "(":
            x = expr()
            take(")")
            return x
        if t.isdigit():
            return int(t)
        if name(t):
            return t
        raise SyntaxError(f"invalid atom at token {i-1}")

    def chain(child, ops):
        x = child()
        while peek() in ops:
            x = (take(), x, child())
        return x

    def expr():
        if peek() == "let":
            take()
            x = take()
            if not name(x):
                raise SyntaxError(f"expected name at token {i-1}")
            take("=")
            rhs = expr()
            take("in")
            return ("let", x, rhs, expr())
        if peek() == "if":
            take()
            c = expr()
            take("then")
            yes = expr()
            take("else")
            return ("if", c, yes, expr())
        return chain(lambda: chain(atom, {"*"}), {"+", "-"})

    tree = expr()
    if peek() is not None:
        raise SyntaxError(f"trailing input at token {i}")
    return tree
```

The resolver runs before execution. An unbound name in either branch must prevent compilation even when the condition is known.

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
```

Keep the interpreter on the original tree. It looks up ordinary names, so a slot allocation mistake need not affect both answers.

```python
def source_value(e, env):
    if type(e) is int:
        return e
    if isinstance(e, str):
        return env[e]
    tag, *p = e
    if tag == "let":
        x, rhs, body = p
        return source_value(body, {**env, x: source_value(rhs, env)})
    if tag == "if":
        return source_value(p[1] if source_value(p[0], env) else p[2], env)
    a, b = (source_value(child, env) for child in p)
    if tag == "+":
        return a + b
    if tag == "-":
        return a - b
    assert tag == "*"
    return a * b
```

The generator receives only resolved trees. Each reserved jump is replaced before the instruction list is returned.

```python
def generate(tree):
    code = []
    def emit(e):
        if type(e) is int:
            code.append(("push", e))
            return
        tag, *p = e
        if tag == "get":
            code.append(("load", p[0]))
        elif tag == "let":
            emit(p[1])
            code.append(("store", p[0]))
            emit(p[2])
        elif tag == "if":
            emit(p[0])
            zero = len(code)
            code.append(None)
            emit(p[1])
            done = len(code)
            code.append(None)
            code[zero] = ("jz", len(code))
            emit(p[2])
            code[done] = ("jmp", len(code))
        else:
            emit(p[0])
            emit(p[1])
            code.append((tag, None))
    emit(tree)
    return code
```

Fetch an instruction, advance the program counter, then execute it. Check the target of every jump encountered, even if the branch is not taken. Short-circuit evaluation keeps `jmp` from popping the stack.

```python
def machine(code):
    stack, slots, pc = [], {}, 0
    while pc < len(code):
        op, arg = code[pc]
        pc += 1
        if op == "push":
            stack.append(arg)
        elif op == "store":
            slots[arg] = stack.pop()
        elif op == "load":
            stack.append(slots[arg])
        elif op in ("jz", "jmp"):
            assert pc <= arg <= len(code)
            if op == "jmp" or stack.pop() == 0:
                pc = arg
        else:
            b, a = stack.pop(), stack.pop()
            if op == "+":
                stack.append(a + b)
            elif op == "-":
                stack.append(a - b)
            else:
                assert op == "*"
                stack.append(a * b)
    assert len(stack) == 1
    return stack[0]
```

Compare the two paths at the observable result. The source interpreter needs the original names and the compiler needs resolved slots.

```python
def compare(text):
    tree = parse([s for _, s, _, _ in scan(text)])
    code = generate(resolve(tree))
    actual = machine(code)
    assert actual == source_value(tree, {})
    return actual

print(compare("let x=2+3 in x*(x-1)"))
print(compare("let x=7 in (let x=x+1 in x*2)+x"))
for n in range(4):
    text = f"let n={n} in 2*(if n then if n-1 then n+4 else 9 else 8)"
    print(n, compare(text))
```
```output
20
23
0 16
1 18
2 12
3 14
```
The final four cases should give 16, 18, 12 and 14. In the case $n=1$ the outer condition is true while the inner condition is false. The surrounding product also checks that the pending 2 survives each branch. Both implementations share a parser, so these comparisons cannot detect every parsing error. Keep the independent tree fixtures from Module 2.
:::

## Submit a simulation argument {#argument}

Strengthen the contract to an arbitrary incoming stack and a slot map agreeing with the source environment on active declarations. Induct on the expression. A literal or load pushes the specified value. For an arithmetic node apply the first hypothesis to the incoming stack, then the second to the stack containing the first value. The final instruction pops the second value and then the first, applies the operator in source order and pushes the result.

For `let`, the initializer pushes its value. `store` pops that value, restores the incoming stack and makes the fresh slot agree with the new binding in the body. No outer slot changes. For `if`, the condition leaves one value, `jz` consumes it and the selected branch starts with the original stack. The patched targets rejoin at the next instruction. Submit these cases with one rejected source, the instruction listing of a nested branch and the shortest input you found exposing a deliberately shifted jump.

## Exercises {#exercises}

:::: exercise Shift an address {#ex-7-1} ★
In the worked example change `jz 4` to `jz 5`. What happens from an empty stack?
::: solution nocheck
The condition is zero and gets popped. The jump skips `push 8`, so execution ends with no result and fails the length assertion.
:::
::::

:::: exercise Count instructions {#ex-7-2} ★★
How many instructions does `let x=2+3 in x*(x-1)` generate?
::: solution
Two pushes and one sum, one store, two loads, a push of 1, subtraction and multiplication give nine instructions.
```check
same(3+1+2+1+2,9)
```
:::
::::

:::: exercise Verify a join statically {#ex-7-3} ★★★
Design a check on stack heights without running the arithmetic. What must be true at a join?
::: solution nocheck
Start at height zero. Propagate each instruction's net change along its successor edges and check that enough inputs exist before each pop. Require equal incoming heights at a join for this compiler's expression discipline. At exit require one. A consistent height cannot detect swapped subtraction operands, so keep value tests too.
:::
::::

## Check yourself {#quiz}

```quiz
? Which instruction consumes the condition?
- [ ] `jmp`
- [ ] `load`
- [x] `jz`
> It pops on both paths.

? What permits nested forward jumps?
- [ ] One global patch position
- [x] Local patch positions per conditional
- [ ] Sorting the instructions
> Each conditional has its own two targets.

? What can both evaluators get wrong together?
- [x] A shared parse
- [ ] Only the machine's program counter
- [ ] Only the slot allocator
> Both consume the same parsed tree.
```
