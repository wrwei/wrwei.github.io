---
title: A parser with a stopping rule
part: 1
minutes: 65
needs: Module 1 and recursive calls
lead: A parser reading 8 − 3 − 2 must decide where each operand ends. Use one token of lookahead to choose the next operation.
goals:
  - Encode precedence and associativity in a grammar
  - Implement recursive descent without left recursion
  - Distinguish a valid prefix from a complete program
---

## Make the choices local {#grammar}

Use these productions. A star **outside** quotes means zero or more repetitions. The quoted star is the multiplication token. The prediction at the beginning of an expression depends on whether the first token is `let`, `if` or the start of an arithmetic expression. Only parentheses allow a binding or a conditional directly inside an arithmetic operand.

```text
expr   = "let" id "=" expr "in" expr | "if" expr "then" expr "else" expr | sum
sum    = term (("+" | "-") term)*
term   = atom ("*" atom)*
atom   = int | id | "(" expr ")"
```

A rule beginning `sum = sum "-" term` would call itself before consuming input in a direct implementation. The loop in the grammar instead starts with one complete term. Each repetition consumes an operator and a new term. Accumulate the result on the left to implement left association.

## Draw the tree by hand {#trace}

::: example Three operators nocheck
In `8 - 3 - 2 * 4` the first subtraction combines 8 and 3. The next term parser reads all of `2 * 4`, so the root joins `8 - 3` and `2 * 4`. The result is $5-8=-3$. If every operator had the same precedence the left fold would instead give $(5-2)\cdot4=12$.
:::

## Give each procedure a contract {#consume}

The parser below takes the **spellings** of already validated tokens. On success each procedure consumes exactly its construct and leaves the first following token unread. `chain` implements both loops. `expr` permits a delimiter such as `in` to remain for the calling procedure. Only `parse` insists that nothing remains.

::: compute Build a tree or report a token position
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
These fixtures put spaces around every token, so `split` suffices here. For general input use `parse([s for _, s, _, _ in scan(text)])` with the scanner from Module 1. Positions start at zero. An error at position four in a four-token input means that the missing token belongs at the end.
:::

Each iteration consumes an operator and a term or atom. Each recursive descent into `expr` follows a token already consumed, such as `(`, `let` or `then`. This gives linear work in the number of tokens if token operations take constant time. In practice, long spellings cost more to process. The scripts assume numerals fit Python's decimal conversion limit and nesting fits its call stack.

## Exercises {#exercises}

:::: exercise Which subtraction comes first? {#ex-2-1} ★
Draw the tree for `8 - (3 - 2) * 4`.
::: solution
The root subtracts `("*", ("-", 3, 2), 4)` from 8. The value is $8-(3-2)\cdot4=4$. Parentheses change the first child of multiplication.
```check
same(8-(3-2)*4,4)
```
:::
::::

:::: exercise Locate the first failure {#ex-2-2} ★★
What fails on `let x = 2 x + 1`?
::: solution nocheck
The expression for the initializer stops after 2. Its caller requests `in` at token 4 and finds `x`. The addition has not yet been read.
:::
::::

:::: exercise Handle a prefix minus {#ex-2-3} ★★★
Extend the grammar to accept `-2 * -3` with unary minus binding more tightly than multiplication. How can repeated signs terminate?
::: solution nocheck
Insert `unary = "-" unary | atom` and change the product rule to `term = unary ("*" unary)*`. Consume the sign before recursing. Use a separate unary node, or lower it to subtraction from zero. Each recursive call has one fewer leading sign.
:::
::::

## Check yourself {#quiz}

```quiz
? When parsing a parenthesised expression, which procedure consumes the closing token?
- [ ] The scanner
- [x] The atom parser that consumed the opening parenthesis
- [ ] The top-level trailing-input check
> A matching pair belongs to the same construct.

? Why does multiplication bind tighter?
- [x] A full product is read before a sum combines it.
- [ ] It has a shorter spelling.
- [ ] Numbers are converted to integers first.
> The grammar nests products inside sums.

? Which input would this parser wrongly accept without its trailing-input check?
- [ ] A single integer
- [ ] An empty file
- [x] Two adjacent integers
> The parser can finish an expression after the first integer, leaving the second unread.
```
