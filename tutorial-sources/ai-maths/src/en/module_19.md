---
title: Number formats and mixed precision
part: 8
minutes: 75
needs: Module 7
lead: Read a format's range and precision from its bits, and see why training mixes formats.
goals:
  - Read the largest value, the smallest normal value and the relative spacing of fp32, fp16, bf16 and the two fp8 formats from their exponent and mantissa bits
  - Explain why fp16 training often needs loss scaling and bf16 usually does not
  - Explain why small updates vanish when added to large low-precision weights, and how fp32 master weights reduce this risk
---

## Bits for range, bits for precision {#formats}

A floating-point number stores a sign, an exponent field of $e$ bits holding an integer $q$, and a mantissa $f$ of $m$ bits; a normal number is $\pm(1.f)_2\times2^{q-\text{bias}}$. The exponent bits set the **range**; the mantissa bits set the **precision**. In a normal interval $[2^E,2^{E+1})$ neighbouring representable values are $2^{E-m}$ apart, so the relative spacing is about $2^{-m}$: the gap above 1, which [Module 7](module_07_EN.html#precision) shows is $2^{-52}$ in binary64. For the formats in the table, with $e$ exponent bits the bias is $2^{e-1}-1$. In the standard layout (with one exception below), the all-zeros exponent field is kept for zero and the **subnormal** numbers, and the all-ones field for infinity and NaN ("not a number"). Normal numbers use fields 1 to $2^e-2$, so the smallest positive normal is $2^{1-\text{bias}}$ and the largest $(2-2^{-m})\times2^{2^e-2-\text{bias}}$. Below the smallest normal value, subnormals keep the spacing $2^{1-\text{bias}-m}$ down to zero, with less relative precision.

| Format | Sign / exponent / mantissa | Largest finite | Smallest positive normal | Gap above 1 |
|---|---|---|---|---|
| fp32 | 1 / 8 / 23 | $3.4\times10^{38}$ | $1.2\times10^{-38}$ | $2^{-23}\approx1.2\times10^{-7}$ |
| fp16 | 1 / 5 / 10 | 65,504 | $6.1\times10^{-5}$ | $2^{-10}\approx9.8\times10^{-4}$ |
| bf16 | 1 / 8 / 7 | $3.4\times10^{38}$ | $1.2\times10^{-38}$ | $2^{-7}\approx7.8\times10^{-3}$ |
| fp8 E4M3FN | 1 / 4 / 3 | 448 | $2^{-6}\approx1.6\times10^{-2}$ | $2^{-3}=0.125$ |
| fp8 E5M2 | 1 / 5 / 2 | 57,344 | $6.1\times10^{-5}$ | $2^{-2}=0.25$ |

bf16 keeps fp32's eight exponent bits, and so its normal exponent range, but only seven mantissa bits. fp16 spends its bits the other way: three more mantissa bits than bf16, but a range that ends at 65,504. The fp8 format E4M3, in the finite-only convention (E4M3FN) of AI Modules 8 and 10, has no infinities, and the two patterns with all exponent and mantissa bits set are NaNs, one for each sign. Its top exponent field therefore holds ordinary numbers, up to $1.75\times2^{15-7}=448$; the general rule would stop at $1.875\times2^{7}=240$. Its partner E5M2 trades precision for range, and is often used for gradients. Training often uses a separate scale per fp8 tensor or per block.

::: example The largest fp16 value
fp16 has a bias of 15 and a largest exponent of $30-15=15$, so its largest value is $(2-2^{-10})\times2^{15}=65{,}504$. Its smallest normal value is $2^{-14}\approx6.1\times10^{-5}$ and its smallest subnormal $2^{-24}\approx6.0\times10^{-8}$. bf16's largest value is $(2-2^{-7})\times2^{127}\approx3.39\times10^{38}$.
```check
same((2 - Rational(1, 2**10))*2**15, 65504)
rounds(Rational(1, 2**14), "6.1e-5")
rounds(Rational(1, 2**24), "6.0e-8")
rounds((2 - Rational(1, 2**7))*Integer(2)**127, "3.39e38")
same((2 - Rational(1, 2**2))*2**15, 57344)
same(Rational(7, 4)*2**(15 - 7), 448)
same(Rational(15, 8)*2**7, 240)
same(Integer(2)**(1 - 15 - 10), Rational(1, 2**24))
```
:::

## How mixed-precision training works {#mixed}

Training in low precision runs into two problems. The first is **underflow**. Late in training many gradients are tiny, and fp16 with subnormals and rounding to nearest rounds any magnitude below half its smallest positive subnormal to zero. **Loss scaling** multiplies the loss by a factor $S$, often a power of two, before the backward pass. In exact arithmetic each gradient is multiplied by $S$. Choose $S$ large enough to rescue small gradients but small enough to keep the largest scaled magnitudes and intermediates representable. The optimiser divides the gradients by $S$ in higher precision before the update. One **dynamic loss scaling** scheme halves $S$ and skips the step when any gradient is nonfinite (infinity or NaN), and doubles $S$ after a run of clean steps. Because bf16 shares fp32's exponent range, bf16 training usually needs no loss scaling.

The second problem is **lost updates**. Just above 1, bf16 values are $2^{-7}\approx0.0078$ apart. An update of $0.001$ is less than half that spacing, so $1+0.001$ rounds back to $1$ on every step, and the weight never moves. A common mixed-precision scheme therefore keeps **fp32 master weights** and optimiser states. Matrix products take bf16 inputs and accumulate their sums in fp32, and the update is applied to the fp32 copy, from which the next bf16 weights are rounded.

::: example A gradient that disappears
A gradient of $2\times10^{-8}$ is below half of fp16's smallest subnormal, $2^{-25}\approx3.0\times10^{-8}$, so it rounds to zero. With $S=2^{16}=65{,}536$ applied in higher precision it becomes $0.00131072$, which rounds to a normal fp16 number. Scaling must happen before the gradient is rounded away.
```check
holds(2*Rational(1, 10**8) < Rational(1, 2**25))
rounds(Rational(1, 2**25), "3.0e-8")
rounds(2*Rational(1, 10**8)*2**16, "1.31e-3")
holds(2*Rational(1, 10**8)*2**16 > Rational(1, 2**14))
```
:::

::: compute Round like the hardware
Here Python's floats are fp64. The bf16 conversion below first rounds these finite inputs to fp32. Use `struct` to round a value to fp16, fp32 and bf16, then repeat the two problems above.
```python
import struct

def fp16(x):
    return struct.unpack("<e", struct.pack("<e", x))[0]

def fp32(x):
    return struct.unpack("<f", struct.pack("<f", x))[0]

def bf16(x):
    bits = struct.unpack("<I", struct.pack("<f", x))[0]
    bits = (bits + 0x7FFF + ((bits >> 16) & 1)) & 0xFFFF0000  # round to nearest, ties to even
    return struct.unpack("<f", struct.pack("<I", bits))[0]

print("fp16(2e-8) =", fp16(2e-8))
print("scaled by 65536:", fp16(2e-8 * 65536))

w_bf16, w_master = 1.0, 1.0
for _ in range(1000):
    w_bf16 = bf16(w_bf16 + 0.001)
    w_master = fp32(w_master + 0.001)
print("bf16 weight after 1000 updates:", w_bf16)
print("fp32 master weight:", round(w_master, 4), "-> bf16 copy:", bf16(w_master))
```
```output
fp16(2e-8) = 0.0
scaled by 65536: 0.0013103485107421875
bf16 weight after 1000 updates: 1.0
fp32 master weight: 2.0 -> bf16 copy: 2.0
```
:::

## In the AI series {#ai}

[Module 2](../ai/module_02_EN.html#s12) of the AI series introduces the floating-point formats and mixed precision for small networks. [Module 8](../ai/module_08_EN.html#s7) gives the formats table for large-scale training and explains in "Mixed precision as it is run" why the master weights are kept in fp32.

[Module 12 of the Foundation Models and Pre-training series](../llm/module_12_EN.html#memory) counts mixed-precision AdamW's 16 bytes per parameter and shows an update that bf16 cannot hold.

[Module 11 of the GPU Kernels with Triton series](../triton/module_11_EN.html#scales) scales FP8 matrix products per tensor, per row and per block: on activations with LLaMA2-7B's outliers, one scale per tensor leaves 22.8% of the entries below E4M3's normal range, and one scale per 1 × 128 tile 0.01%. [The same lesson](../triton/module_11_EN.html#testing) shows Triton's interpreter adding bf16 numbers as 16-bit integers, so that $1+1$ gives $1.7\times10^{38}$.

## Exercises {#exercises}

:::: exercise A format from its bits {#ex-19-1} ★
A format has 1 sign bit, 6 exponent bits and 9 mantissa bits, with the general rule for its largest value. Find its bias, its largest value and its gap above 1.
::: solution
The bias is $2^5-1=31$, the largest exponent is $62-31=31$, so the largest value is $(2-2^{-9})\times2^{31}\approx4.29\times10^9$. The gap above 1 is $2^{-9}\approx1.95\times10^{-3}$.
```check
bias = 2**5 - 1
same(bias, 31)
largest = (2 - Rational(1, 2**9))*Integer(2)**(62 - bias)
rounds(largest, "4.29e9")
rounds(Rational(1, 2**9), "1.95e-3")
```
:::
::::

:::: exercise The smallest loss scale {#ex-19-2} ★★
Under round-to-nearest, ties to even, which power of two is the smallest loss scale that turns a gradient of $10^{-8}$ into a normal fp16 number?
::: solution
The smallest normal value is $2^{-14}$. Under round-to-nearest, ties to even, the midpoint $2^{-14}-2^{-25}$ also rounds to it. We therefore need $S\times10^{-8}\ge2^{-14}-2^{-25}$. The smallest power of two is $2^{13}=8{,}192$; $2^{12}=4{,}096$ falls short.
```check
need = (Rational(1, 2**14) - Rational(1, 2**25))*10**8
rounds(need, "6100.5")
holds(2**13 >= need)
holds(2**12 < need)
```
:::
::::

:::: exercise Updates that never land {#ex-19-3} ★★★
A bf16 weight of $4$ receives updates of $+0.01$. Do they change it? Under round-to-nearest with ties to even, how large must a positive update be to change it? What about an update of $-0.01$?
::: solution
Between 4 and 8 the bf16 spacing is $4\times2^{-7}=2^{-5}=0.03125$. An update smaller than half of that, $0.015625$, rounds back to 4, so $+0.01$ never lands. A positive update must exceed $0.015625$. Just above that threshold the weight rounds up to $4.03125$. Exactly half a spacing is a tie, which rounds to the even neighbour, 4. Immediately below 4 the spacing is $2^{-6}=0.015625$, so $-0.01$ exceeds half a spacing in magnitude and does change the weight. $3.99$ rounds to $3.984375$.
```check
spacing = 4*Rational(1, 2**7)
same(spacing, Rational(1, 32))
same(spacing/2, Rational(1, 64))
holds(Rational(1, 100) < spacing/2)
rounds(spacing/2, "0.015625")
below = 2*Rational(1, 2**7)
same(below, Rational(1, 64))
holds(Rational(1, 100) > below/2)
holds(abs(4 - Rational(1, 100) - (4 - below)) < abs(4 - Rational(1, 100) - 4))
same(4 - below, Rational(255, 64))
rounds(4 - below, "3.984375")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which part of a floating-point format primarily determines its range?
- [x] The exponent bits
- [ ] The mantissa bits
- [ ] The sign bit
> The mantissa sets the precision, the relative spacing of neighbouring values.

? Why does bf16 training usually need no loss scaling?
- [ ] bf16 has more mantissa bits than fp16
- [x] bf16 has fp32's exponent range, so small gradients are much less likely to underflow than in fp16
- [ ] bf16 rounds towards zero
> bf16 keeps eight exponent bits; fp16 has five.

? Why are master weights kept in fp32?
- [ ] fp32 matrix products are faster
- [x] Small updates added to a low-precision weight can round away completely
- [ ] bf16 cannot store negative numbers
> With bf16's spacing of $2^{-7}$ just above 1, an update of $0.001$ rounds back to the old weight.
```
