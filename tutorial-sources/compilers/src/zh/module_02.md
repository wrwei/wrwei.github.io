---
title: 知道何时停下的语法分析器
part: 1
minutes: 65
needs: 模块 1 与递归调用
lead: 分析 8 − 3 − 2 时，必须决定每个操作数到哪里结束。只向前看一个词法单元，就能决定下一步做什么。
goals:
  - 用文法表达优先级和结合性
  - 实现不含左递归的递归下降分析
  - 区分合法前缀和完整程序
---

## 让选择只依赖局部信息 {#grammar}

使用下列产生式。引号**外**的星号表示重复零次或多次，引号内的星号是乘法记号。开始分析表达式时，先看第一个词法单元是 `let`、`if`，还是能引出算术表达式的记号。若要把绑定或条件表达式直接用作算术操作数，需要加括号。

```text
expr   = "let" id "=" expr "in" expr | "if" expr "then" expr "else" expr | sum
sum    = term (("+" | "-") term)*
term   = atom ("*" atom)*
atom   = int | id | "(" expr ")"
```

直接实现以 `sum = sum "-" term` 开头的规则，会在读入任何内容之前就调用自身。上面的循环先读一个完整的项。每次重复都会读入运算符和一个新项。把已有结果放在左边就实现了左结合。

## 手工画出语法树 {#trace}

::: example 三个运算符 nocheck
在 `8 - 3 - 2 * 4` 中，第一次减法合并 8 和 3。下一次项分析读完整个 `2 * 4`，所以根结点连接 `8 - 3` 与 `2 * 4`。结果是 $5-8=-3$。如果所有运算符优先级相同，按左结合计算就会得到 $(5-2)\cdot4=12$。
:::

## 明确每个过程应读到哪里 {#consume}

下面的分析器接收已经过词法检查的词法单元的**原始拼写**序列。每个过程成功时恰好读完自己的构造，把后面的第一个记号留给调用者。`chain` 实现两个循环。`expr` 允许留下 `in` 之类的分隔符供调用者处理。只有 `parse` 要求输入完全耗尽。

::: compute 构造树或报告出错的记号位置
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

for text in ["8 - 3 - 2 * 4", "let x = 2 in x * x", "1 2", "( 4 + 1"]:
    try:
        print(parse(text.split()))
    except SyntaxError as error:
        print(error)
assert parse(["9", "-", "2", "-", "1"]) == ("-", ("-", 9, 2), 1)
```
```output
('-', ('-', 8, 3), ('*', 2, 4))
('let', 'x', 2, ('*', 'x', 'x'))
trailing input at token 1
expected ) at token 4
```
这些测试输入刻意在各记号间留了空格，因此可用 `split`。处理一般输入时，用模块 1 的扫描器，调用 `parse([s for _, s, _, _ in scan(text)])`。位置从零开始计数，四个记号的输入若在位置四报错，说明应在末尾补上缺失的记号。
:::

每次循环都读入一个运算符和一个项或原子。每次递归进入 `expr` 前都已读入一个引导记号，例如 `(`、`let` 或 `then`。若处理单个词法单元的时间为常数，总工作量就与词法单元数成正比。实际处理较长的拼写需要更多时间。脚本假设数字串长度在 Python 的十进制转换限制之内，嵌套深度也不超过调用栈的容量。

## 练习 {#exercises}

:::: exercise 先做哪次减法？ {#ex-2-1} ★
画出 `8 - (3 - 2) * 4` 的树。
::: solution
根结点从 8 中减去 `("*", ("-", 3, 2), 4)`。值为 $8-(3-2)\cdot4=4$。括号改变了乘法的第一个子结点。
```check
same(8-(3-2)*4,4)
```
:::
::::

:::: exercise 定位第一处失败 {#ex-2-2} ★★
处理 `let x = 2 x + 1` 时哪里先失败？
::: solution nocheck
初始化表达式读完 2 就停下。调用者在位置 4 需要 `in`，看到的却是 `x`。加法尚未读入。
:::
::::

:::: exercise 处理前缀减号 {#ex-2-3} ★★★
扩展文法以接受 `-2 * -3`，让一元负号比乘法结合得更紧。如何保证连续多个负号的处理会终止？
::: solution nocheck
插入 `unary = "-" unary | atom`，将乘积规则改为 `term = unary ("*" unary)*`。递归前先读掉负号。可使用独立的一元结点，也可转换为从零中减去操作数。每次递归都少一个前导负号。
:::
::::

## 自测题 {#quiz}

```quiz
? 分析带括号的表达式时，哪个过程负责读入右括号这个词法单元？
- [ ] 扫描器
- [x] 读入左括号的原子分析过程
- [ ] 最外层的剩余输入检查
> 配对的括号属于同一个构造。

? 乘法为何优先？
- [x] 加法合并前会先读完整个乘积。
- [ ] 乘号比较短。
- [ ] 数字先转换为整数。
> 文法把乘积嵌在加法内部。

? 若省去对剩余词法单元的检查，分析器会错误地接受哪个输入？
- [ ] 一个整数
- [ ] 空文件
- [x] 两个相邻整数
> 分析器读完第一个整数就能得到完整表达式，此时第二个整数还没读入。
```
