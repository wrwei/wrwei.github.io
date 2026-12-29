---
title: 项目：用两条路径核对编译结果
part: 3
minutes: 90
needs: 模块 1–6 和栈
lead: 嵌套条件式中，算术部分可能算对了，跳转却进错了分支。构建编译器和独立的求值器，再寻找能暴露跳转错误的输入。
goals:
  - 把完整源字符串编译成栈指令序列
  - 用指令下标回填向前跳转的目标
  - 陈述模拟不变式并测试两条分支
---

## 选择目标机与约定 {#target}

沿用模块 1–3 的语言。这里将解析名字后的树直接翻译到栈机，作为测试后续优化的基准。与模块 6 的寄存器机不同，栈机按位置选取操作数。`push` 和 `load` 压入一个数。`store` 弹出一个数写入新槽。算术指令先弹出右操作数，再弹出左操作数，最后压入一个结果。

`jz k` 弹出条件值，若为零就跳到绝对指令下标 $k$，否则执行下一条。`jmp k` 无条件跳转。下标从零开始，到达代码长度处即结束。一个表达式的编译约定是执行到该段代码之后的下一条指令，在原栈之上恰好压入源表达式的值。原有栈内容和原先生效的槽都必须保持不变。

## 稍后确定地址 {#patch}

::: example 计算分支目标 nocheck
对 `if 0 then 5 else 8`，在 0 生成 `push 0`，在 1 生成 `jz ?`。真分支从 2 的 `push 5` 开始。在 3 预留 `jmp ?`。此时知道假分支从 4 开始，因此把指令 1 回填为 `jz 4`。在 4 生成 `push 8`，再把指令 3 回填为 `jmp 5`。两条路径抵达位置 5 时都留下一个值。
:::

每次为条件式生成代码的递归调用都单独保存两个回填位置。遇到同样需要两个未知目标的内层条件时，这一点很重要。下载文件包含前端，能够独立运行。如果已经打开前三个模块，可以直接跳到 `source_value`。

::: compute 比较解释执行与编译执行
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

扫描器保留词法单元的区间。取每个词法单元的第二个字段作为下面这个语法分析器的输入。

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

名字解析在执行前完成。即使条件值已知，只要任一分支含有未绑定的名字，编译就应失败。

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

解释器仍在原树上运行，直接按名字查找。因此，槽号分配错误不一定会同时影响两种结果。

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

生成器只接收已完成名字解析的树。在返回指令列表之前，每个预留跳转位置都必须回填。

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

先取指令，再推进程序计数器，最后执行取出的指令。遇到跳转指令时，即使本次不会跳转，也要检查目标下标。短路求值保证 `jmp` 不会弹栈。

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

对比两条路径最终可观察的结果。源解释器使用原始名字，编译器需要解析后的槽号。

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
最后四个例子应得到 16、18、12 和 14。当 $n=1$ 时，外层条件为真，内层条件为假。外层乘法还检查各分支能否保留尚未使用的 2。两种实现共用一个语法分析器，因此这种对比无法查出所有语法分析错误。还要保留模块 2 中独立给定的预期树。
:::

## 提交模拟论证 {#argument}

将约定推广到任意初始栈，要求槽映射在生效声明上与源环境一致。对表达式归纳。字面量或加载操作压入指定值。对于算术结点，先对初始栈用第一个归纳假设，再对含有第一个值的栈用第二个归纳假设。最后一条指令依次弹出第二个值和第一个值，按源程序的操作数顺序运算，再把结果压栈。

对于 `let`，初始化表达式先把求得的值压栈。`store` 弹出该值并写入新槽，恢复原栈，使新槽中的值与主体中新绑定的值一致。外层槽都不变。对于 `if`，条件留下一个值，`jz` 将其弹出，选中的分支从原栈开始。回填的目标使两条路径在后续指令处重新汇合。提交这些情形的论证、一个被拒绝的源程序、嵌套分支的指令清单，以及你找到的能暴露故意偏移的跳转错误的最短输入。

## 练习 {#exercises}

:::: exercise 偏移地址 {#ex-7-1} ★
把例子中的 `jz 4` 改成 `jz 5`。从空栈开始会怎样？
::: solution nocheck
条件为零并被弹出。跳转跳过 `push 8`，因此结束时没有结果，栈长度断言失败。
:::
::::

:::: exercise 计算指令条数 {#ex-7-2} ★★
`let x=2+3 in x*(x-1)` 生成几条指令？
::: solution
两次压栈和一次加法、一次存储、两次加载、一次压入 1、一次减法和一次乘法，共九条。
```check
same(3+1+2+1+2,9)
```
:::
::::

:::: exercise 静态验证合流点 {#ex-7-3} ★★★
设计一种无需执行算术运算的栈高度检查。合流点需要满足什么？
::: solution nocheck
从高度零开始。沿后继边传播各指令的净变化，每次弹栈前检查输入是否足够。本编译器的表达式约定要求合流点的传入高度相等。出口要求高度为一。高度一致无法发现减法操作数颠倒，因此还要保留值测试。
:::
::::

## 自测题 {#quiz}

```quiz
? 哪条指令消耗条件？
- [ ] `jmp`
- [ ] `load`
- [x] `jz`
> 无论哪个分支都会弹出条件。

? 怎样实现嵌套向前跳转？
- [ ] 一个全局回填位置
- [x] 每个条件式自己的局部回填位置
- [ ] 对指令排序
> 每个条件式有自己的两个目标。

? 两种执行方式可能共同犯什么错？
- [x] 共用的语法分析出错
- [ ] 只有机器的程序计数器出错
- [ ] 只有槽号分配器出错
> 两者使用同一棵解析后的树。
```
