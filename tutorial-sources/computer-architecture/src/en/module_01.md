---
title: One adder, two interpretations
part: 1
minutes: 45
needs: Binary place value and Python loops
lead: A sensor reports 127 followed by an increment of one. Why might the display read −128 while the carry lamp stays dark?
goals:
  - Construct an adder from a one-bit truth table
  - Decode the same bits as unsigned or signed data
  - Detect carry and signed overflow independently
---

## Pass a bit to the next column {#bits}

Wire values in our model are 0 or 1. AND returns 1 when both inputs are 1, OR when either or both are 1, XOR when exactly one is 1. Add two bits $a,b$ and a carry $c$ from the column on the right. A **full adder** must produce the low bit $s$ and the outgoing carry $d$ such that $a+b+c=s+2d$. Grouping input rows by how many wires are high gives the whole truth table.

| Ones | $s$ | $d$ |
| --- | --- | --- |
| 0 | 0 | 0 |
| 1 | 1 | 0 |
| 2 | 0 | 1 |
| 3 | 1 | 1 |

This makes $s$ the XOR of all three inputs. A carry is generated if $a$ and $b$ are both set, or propagated if exactly one is set and $c=1$. Wire each carry to the next higher column. In a ripple-carry adder the signal may travel the whole chain, for instance when incrementing a word of ones. A **register** holds a fixed-width value between clock edges. It captures the result after the combinational logic has had time to settle.

## What fits in eight bits? {#width}

Multiplying each column equation by its place value and adding cancels all internal carries. With initial carry zero, the unsigned input sum equals the stored result plus 256 times the last carry. Discarding that carry implements arithmetic modulo 256.

For **two’s complement**, change the weight of the top bit from 128 to −128. Decode an unsigned pattern $u\ge128$ as $u-256$ and leave smaller values alone. The range becomes −128 through 127. Changing an operand by a multiple of 256 leaves the low bits of the sum intact, so the same gates work for both readings.

::: example Two warning lamps nocheck
127 + 1 gives `10000000` with carry 0. Two nonnegative operands have produced a negative signed reading. In contrast, `11111111` plus 1 gives zero with carry 1, exactly right for −1 + 1. Opposite signs cannot overflow a signed addition because the mathematical sum lies between the operands. With like signs a reversal of sign detects precisely the unrepresentable sums.
:::

## Check the circuit against arithmetic {#check}

::: compute Test all pairs of input bytes
```python
def add(a, b):
    carry = word = 0
    for i in range(8):
        x, y = (a >> i) & 1, (b >> i) & 1
        word |= (x ^ y ^ carry) << i
        carry = (x & y) | ((x ^ y) & carry)
    overflow = (a < 128) == (b < 128) != (word < 128)
    return word, carry, overflow

def signed(x):
    return x if x < 128 else x - 256

for x in range(256):
    for y in range(256):
        z, c, v = add(x, y)
        exact = signed(x) + signed(y)
        assert z + 256*c == x + y
        assert v == (not -128 <= exact <= 127)

for pair in [(127, 1), (255, 1), (128, 128)]:
    print(pair, add(*pair))
```
```output
(127, 1) (128, 0, True)
(255, 1) (0, 1, False)
(128, 128) (0, 1, True)
```
The chained comparison tests equal input signs and a different output sign. Python integers provide an independent, unbounded reference. This checks the Boolean function on every pair of bytes. No measurement here bounds the time a physical carry takes.
:::

## Exercises {#exercises}

:::: exercise Recover the value {#ex-1-1} ★
Decode `11010110` both ways.
::: solution
Read as unsigned, the set bits contribute $128+64+16+4+2=214$. Replacing the leading weight gives $214-256=-42$.
```check
same(0b11010110-256,-42)
```
:::
::::

:::: exercise Both lights {#ex-1-2} ★★
Find equal inputs with carry and signed overflow together.
::: solution
Use 128 twice. The unsigned sum 256 leaves zero with carry 1. Signed, −128 + (−128) is too small and wraps to zero, flipping the sign bit.
```check
same(divmod(128+128,256),(1,0))
```
:::
::::

:::: exercise Negation at the boundary {#ex-1-3} ★★★
Invert all eight bits of $u$ and add one, keeping only eight bits. Why is this negation and which nonzero pattern is its own negative?
::: solution
Inverting the bits gives $255-u$. Adding one gives $256-u\equiv -u\pmod{256}$. For this to equal $u$ modulo 256 requires $2u$ divisible by 256. In range only 0 and 128 work. Positive 128 cannot be stored as a signed byte.
```check
same(sum((2*j)%256==0 for j in range(256)),2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Three high inputs produce which sum bit and carry?
- [x] 1 and 1
- [ ] 1 and 0
- [ ] 0 and 1
> Three is one plus twice one.

? Which signed sum fits eight bits?
- [ ] −90 − 40
- [x] −90 + 89
- [ ] 120 + 10
> The exact result −1 lies in range.

? What does the final carry report here?
- [ ] Negative result
- [ ] Register timing error
- [x] Unsigned sum above 255
> The carry has weight 256.
```
