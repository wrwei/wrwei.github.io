---
title: Machine descriptions and universal simulation
part: 2
minutes: 65
needs: Turing machines, finite words and counting
lead: Put two machines on one tape, one as the interpreter and one as the data. How can a fixed alphabet cope with a simulated machine that has thousands of symbols?
goals:
  - Design a uniquely readable binary description of a machine
  - Simulate a transition using finite operations on records
  - Distinguish a finite simulation bound from an eventual answer
---

## A programme can be an input {#encoding}

An interpreter reads a finite description of another machine and acts on its behalf. To make this idea precise we need a way to separate fields, reject malformed data and locate one transition. We use binary input words even if the simulated tape alphabet is much larger.

Encode a nonnegative integer $k$ by $c(k)=1^k0$. Count the ones up to the next zero and consume that zero. This rule recovers even consecutive zeros correctly. To pair two binary words write

$$
\langle u,v\rangle=c(|u|)\,u\,v.
$$

After decoding the first field take exactly $|u|$ bits for $u$. The rest is $v$. Reject a missing zero or insufficient bits. For example $\langle 01,1\rangle=110011$, whereas $\langle0,11\rangle=10011$.

## An explicit machine format {#format}

Number the working states $0,\ldots,r-1$ with start 0, followed by accept $r$ and reject $r+1$. Number the tape symbols $0,\ldots,g-1$ with symbols 0 and 1 for input and 2 for blank. Require $r\ge1$ and $g\ge3$. An initial halt, if needed, can be implemented by one transition.

Write $c(r)c(g)$ followed by exactly $rg$ triples in increasing order of state and then scanned symbol. Each triple consists of three integer codes for the new state, the written symbol and a direction numbered 0, 1 or 2 for left, stay or right. Verify all ranges and require that no bits remain. Denote the resulting description by $\langle M\rangle$. A paired input $\langle M,w\rangle$ abbreviates $\langle\langle M\rangle,w\rangle$.

::: compute One machine reads the first symbol
The example has one working state. It accepts exactly the inputs beginning with 1. Try deleting the final bit or adding a complete extra field.
```python
def code(n):
    return '1'*n + '0'

def parse(bits):
    if set(bits) - {'0', '1'} or not bits.endswith('0'):
        return None
    values = list(map(len, bits[:-1].split('0')))
    if len(values) < 2:
        return None
    r, g, *fields = values
    if r < 1 or g < 3 or len(fields) != 3*r*g:
        return None
    rows = list(zip(*[iter(fields)]*3))
    if any(q > r+1 or a >= g or d >= 3 for q, a, d in rows):
        return None
    return rows

description = ''.join(map(code, [1, 3, 2, 0, 1, 1, 1, 1, 2, 2, 1]))
print(description, len(description))
print(parse(description))
print(parse(description[:-1]), parse(description + code(0)))
for word in ['', '0', '101']:
    scanned = int(word[0]) if word else 2
    print(repr(word), parse(description)[scanned][0] == 1)
```
```output
10111011001010101011011010 26
[(2, 0, 1), (1, 1, 1), (2, 2, 1)]
None None
'' False
'0' False
'101' True
```
:::

## How one fixed interpreter suffices {#universal}

Keep the table, a current state number and a finite sequence of encoded cells. Mark one cell as scanned. The sequence initially holds the input, or one blank on empty input. Outside the sequence all simulated cells are blank. Internal delimiters and head marks use a fixed number of additional symbols belonging to the interpreter.

1. With simulated state $q$ and symbol $a$, copy the triple at zero-based index $qg+a$. Count off $q$ whole rows of $g$ triples and then $a$ entries. Unary counters can be copied and decremented by marking symbols during scans.
2. Rewrite the scanned code and the state number. Shift a finite suffix when a record grows or shrinks. Move the mark as prescribed and append or prepend a blank record when the mark would leave the represented interval.
3. Accept or reject if the new state is halting, otherwise repeat.

Each edit can be performed by scans with a finite set of instructions. For example, to open one extra space mark the insertion point, find the right end, then copy symbols one cell to the right, working backwards up to that point. The number of scans may grow, but each simulated transition finishes.

Induct on simulated steps. The initial record represents the initial configuration. Lookup and rewriting preserve the agreement at the next step, including the previously unrepresented blank cells. This constructs a **universal machine** $U$ with exactly the same acceptance, rejection or infinite execution as $M$ on $w$ for valid pairs. We specify rejection for malformed pairs.

For any given $t$, running $t$ simulated steps or stopping earlier at a halt decides whether $M$ halts **within** $t$ steps. At the boundary count a halt on transition $t$. The procedure alone gives no stopping rule for a search over all $t$.

## Exercises {#exercises}

:::: exercise Recover two words {#ex-5-1} ★
Decode $111001101$. What is the overhead in bits?
::: solution
The prefix $1110$ gives length three. The next three bits are $011$, leaving $01$. The overhead is $3+1=4$ bits.
```check
same(len('111001101')-len('011')-len('01'),4)
```
:::
::::

:::: exercise Locate an instruction {#ex-5-2} ★★
With 7 working states and 5 symbols, which triple handles state 4 and symbol 2? How many integer fields are in the full description?
::: solution
The index is $4\cdot5+2=22$, the 23rd triple. There are $2+3\cdot7\cdot5=107$ integer fields.
```check
same(4*5+2,22)
same(2+3*7*5,107)
```
:::
::::

:::: exercise Shortest descriptions {#ex-5-3} ★★★
What is the minimum length of a valid machine description in this convention? Does it have to describe a halting machine?
::: solution
Every field costs at least one bit. Take $r=1,g=3$ for the shortest header of length six and the fewest triples. Use zero in every triple field. The length is $6+9=15$. The machine keeps moving left in state 0, so it never halts.
```check
same((1+1)+(3+1)+3*1*3,15)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which field encodes zero?
- [x] $0$
- [ ] $10$
- [ ] $\varepsilon$
> The terminator is necessary even with no ones.

? Why can the interpreter use a fixed alphabet?
- [ ] Every simulated machine has the same number of symbols.
- [ ] It discards all large symbols.
- [x] It represents a symbol number by a variable-length record.
> The record can grow while the alphabet stays fixed.

? An input halts on transition 12. What does the bounded test with limit 11 report?
- [ ] The run is infinite.
- [x] No halt within 11 steps.
- [ ] The machine accepts.
> A finite bound settles only the stated interval.
```
