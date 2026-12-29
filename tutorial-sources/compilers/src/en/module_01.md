---
title: From characters to tokens
part: 1
minutes: 45
needs: Strings, loops and lists in Python
lead: A variable called letter starts with the keyword let. Design a scanner that keeps the full name and still finds the exact location of a stray character.
goals:
  - Separate the tasks of the scanner, parser and code generator
  - Choose token boundaries using the longest valid prefix
  - Report a lexical error without losing the preceding input
---

## Decide what a program can say {#language}

Our small source language has unsigned decimal literals, names, `+`, `-`, `*` and parentheses. `let x = a in b` evaluates $a$ and binds its value to $x$ in $b$. `if c then a else b` takes the first branch for a nonzero integer and the second for zero. Arithmetic uses mathematical integers. Start with `let x = 2 + 3 in x * (x - 1)`. The intended answer is 20.

A **compiler** translates a source program into a target program. A **scanner** turns characters into tokens. A **parser** groups tokens into a tree. Analysis attaches meaning to names. Later passes can turn the tree into explicit instructions, improve them under stated assumptions and assign them to machine resources. At each boundary we need a way to recognise bad input or a bad translation.

## Who owns the next character? {#longest}

An identifier starts with an ASCII letter or underscore and continues with any of those or an ASCII digit. A numeral is a nonempty string of ASCII digits. A minus sign always forms its own token. Reserve `let`, `in`, `if`, `then` and `else`. Ignore spaces, tabs, carriage returns and newlines between tokens.

::: example A prefix is not a complete name nocheck
At offset zero in `letter-12`, both `let` and `letter` look plausible. Consume the longest name first. Only then check the keyword set. The three half-open spans are $[0,6)$, $[6,7)$ and $[7,9)$. Their lengths sum to nine. A scanner taking `let` first would split one variable into two tokens.
:::

## Never jump over a gap {#spans}

::: compute Pin every match to the current position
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

for text in ["letter-12", "let k2 = 03 in k2", "2 @ 4"]:
    try:
        for token in scan(text):
            print(token)
            _, spelling, lo, hi = token
            assert spelling == text[lo:hi]
    except ValueError as error:
        print(error)
```
```output
('id', 'letter', 0, 6)
('-', '-', 6, 7)
('int', '12', 7, 9)
('let', 'let', 0, 3)
('id', 'k2', 4, 6)
('=', '=', 7, 8)
('int', '03', 9, 11)
('in', 'in', 12, 14)
('id', 'k2', 15, 17)
('int', '2', 0, 1)
unexpected '@' at 2
```
A token stores its kind, original spelling and start and end offsets. The spelling `03` survives even though its numeric value is 3. In `2 @ 4`, the generator yields the token for 2 before reporting the error at offset 2. A search for the next match anywhere could skip the offending character.
:::

Python tries the regular expression alternatives in order and takes the first that succeeds. Here the four branches have disjoint starting characters and each repeated class consumes greedily. Thus the program implements the longest-prefix policy for **this** vocabulary. Adding `==` would require revisiting the order. Every successful match advances the offset, so scanning terminates.

## Exercises {#exercises}

:::: exercise Where is the name? {#ex-1-1} ★
Find the identifier span in `let  a1=8` with two spaces after the keyword.
::: solution
The keyword occupies $[0,3)$ and the spaces $[3,5)$. The two-character name occupies $[5,7)$.
```check
same(len("let  a1"),7)
```
:::
::::

:::: exercise Token or syntax error? {#ex-1-2} ★★
Does the scanner reject `2x + 4`? The language has no implicit multiplication.
::: solution nocheck
The numeral ends before `x`. Both tokens are valid. The parser must reject adjacent operands without an operator.
:::
::::

:::: exercise Extend the punctuation {#ex-1-3} ★★★
How would you scan both `=` and `==` while making `===` two tokens?
::: solution nocheck
Try a two-character match for `==` before the single-character branch. Classify that spelling explicitly as an operator. At the third character only the shorter match remains, giving `==` followed by `=`.
:::
::::

## Check yourself {#quiz}

```quiz
? What kind is `if2`?
- [ ] A keyword
- [x] An identifier
- [ ] An integer
> Classify only after consuming the full name.

? Why keep a source span?
- [ ] To choose integer widths
- [ ] To evaluate an expression
- [x] To point back to the original spelling
> A span records the precise interval of text.

? What ensures termination on valid text?
- [x] Every match consumes input.
- [ ] The keyword set is finite.
- [ ] Spaces have no token.
> The unread suffix gets shorter.
```
