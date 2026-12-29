---
title: From an instruction byte to a running loop
part: 1
minutes: 45
needs: Module 1 and hexadecimal notation
lead: A four-byte program counts down from three in eight instructions. Build a machine that can explain every step.
goals:
  - Specify the visible state of a processor
  - Decode fields and follow conditional branches
  - Relate a loop invariant to dynamic instruction count
---

## An interface for many implementations {#contract}

An **instruction set architecture** (ISA) tells software which state it can observe and how each instruction changes it. Two processors can implement one ISA with different circuits and timings. Our teaching ISA has a four-bit program counter PC, an eight-bit accumulator A, sixteen bytes of data, a separate sixteen-byte program and a halted flag. PC names the next instruction. All arithmetic wraps to the destination width.

## Fetch, decode and execute {#decode}

Fetch program[PC] and advance PC by one. Split the byte into two four-bit fields, also called nibbles. The upper four bits select an operation, the lower four supply an operand $k$. A multiplexer can select which result enters A. A second choice sends either the incremented counter or the branch target to PC.

| Upper nibble | Effect after advancing PC |
| --- | --- |
| 0 | Halt |
| 1 | Set A to the literal $k$ |
| 2 | Add data[$k$] to A |
| 3 | Subtract one from A |
| 4 | If A is nonzero set PC to $k$ |
| 5 | Store A at data[$k$] |

The halt and decrement instructions ignore the lower nibble. Opcodes 6 through 15 are invalid. The interpreter starts with PC, A and data memory zeroed and fills unused program bytes with zeros.

::: example Where does the branch go? nocheck
At address 2, hexadecimal `41` first advances PC to 3. If A contains 2 it then writes 1 to PC, returning to the decrement at address 1. With A equal to 0 the advanced value survives and the next fetch reads address 3.
:::

## Count completed instructions {#trace}

::: compute Trace the countdown
```python
def run(code, limit):
    if len(code) > 16 or any(not isinstance(b, int) or not 0 <= b < 256 for b in code):
        raise ValueError("Expected at most 16 unsigned bytes")
    program = list(code) + [0] * (16 - len(code))
    data = [0] * 16
    pc = acc = 0
    visits = []
    for _ in range(limit):
        visits.append(pc)
        op, k = divmod(program[pc], 16)
        pc = (pc + 1) % 16
        if op == 0:
            return visits, data
        elif op == 1:
            acc = k
        elif op == 2:
            acc = (acc + data[k]) % 256
        elif op == 3:
            acc = (acc - 1) % 256
        elif op == 4:
            if acc:
                pc = k
        elif op == 5:
            data[k] = acc
        else:
            raise ValueError(op)
    raise TimeoutError

for count in [1, 3]:
    trace, _ = run([16+count, 0x30, 0x41, 0], 10)
    assert trace == [0] + [1, 2]*count + [3]
    print(trace)
assert run([0x1E, 0x52, 0], 3)[1][2] == 14
assert len(run([0x10, 0x30, 0x41, 0], 514)[0]) == 514
```
```output
[0, 1, 2, 3]
[0, 1, 2, 1, 2, 1, 2, 3]
```
For starting count $1\le n\le15$, A equals $n-j$ after decrement $j$ until it reaches zero. Every decrement has one branch, including the last. Initialisation and halt bring the count to $2n+2$. A halt on the last allowed instruction succeeds. A timeout means the budget ran out before a halt and does not prove an infinite loop.
:::

## Exercises {#exercises}

:::: exercise Find the operand {#ex-2-1} ★
What does `0x2F` do if A is 250 and data[15] is 9?
::: solution
Opcode 2 reads slot 15. The sum 259 wraps to 3. Adding the address instead would yield 9.
```check
same((250+9)%256,3)
```
:::
::::

:::: exercise Leave a result behind {#ex-2-2} ★★
Write bytes that store 14 in slot 2, then halt.
::: solution nocheck
`1E 52 00` in hexadecimal loads 14 into A, stores A in slot 2, then halts. Check the second return value from `run`.
:::
::::

:::: exercise A zero start {#ex-2-3} ★★★
Run the countdown with `0x10` first. Does it ever halt?
::: solution
The decrement precedes the test. Zero goes to 255 and then counts down, taking 256 decrements in total. Allow 514 instructions to include the last branch and halt.
```check
same(2*256+2,514)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which field selects the operation?
- [ ] Lower nibble
- [ ] Current PC
- [x] Upper nibble
> The upper four bits encode the opcode.

? After fetching address 15, what is the sequential PC?
- [ ] 15
- [x] 0
- [ ] 16
> The four-bit increment wraps.

? What changes with the starting count in this loop?
- [x] Branch execution count
- [ ] Program length
- [ ] Register width
> The same instructions can execute many times.
```
