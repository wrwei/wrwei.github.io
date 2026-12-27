---
title: Fast kernels through tiling and fusion
part: 2
minutes: 90
needs: Module 4; the online softmax (AI Module 6, "FlashAttention and the online softmax")
lead: Move fewer bytes. Tile a matrix product through shared memory, fuse elementwise operations, and count what FlashAttention saves.
goals:
  - Count the memory traffic of a matrix product with and without tiling
  - Explain kernel fusion, and count the bytes it saves
  - Count the memory traffic of standard attention against FlashAttention
---

## Tiling {#tiling}

A kernel is fast when it does many operations for each byte it moves. The roofline of [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) puts the H100's ridge at about 295 FLOP per byte: a kernel with a lower **arithmetic intensity** is limited by memory bandwidth, whatever its arithmetic. Most of what makes kernels fast is reuse, keeping numbers in fast memory while they are needed, so that slow memory is read as rarely as possible.

Take the product $C=AB$ of two $n\times n$ matrices. Each of the $n^3$ multiply-adds needs one number of $A$ and one of $B$. A kernel that fetches both from global memory every time moves about $2n^3$ numbers. A **tiled** kernel splits the matrices into $b\times b$ tiles. A block of threads keeps a tile of $C$ in fast memory and, for each step along the shared dimension, loads one tile of $A$ and one of $B$ into shared memory, where every number is used $b$ times. Each tile of $C$ then needs $2b^2\cdot n/b=2bn$ numbers, and the $(n/b)^2$ tiles together need
$$
\frac{2n^3}{b}\ \text{numbers},
$$
$b$ times fewer. With $b=128$ that is 128 times less traffic. The tiles must fit: three $128\times128$ tiles in bf16 take 96 KB, within the 228 KB of shared memory of an H100 SM.

Each number fetched now takes part in $b$ multiply-adds, and each multiply-add, 2 FLOPs, uses two fetched numbers, so the kernel does about $b$ FLOPs per number it fetches: $b/2$ FLOP per byte in bf16, or 64 for $b=128$, still below the ridge. Production kernels go further: they use rectangular tiles such as $128\times256$, keep the accumulating tile of $C$ in registers, feed the tensor cores, and rely on the L2 cache, shared by neighbouring blocks, to cut the traffic from HBM again.

::: example A tile that fits
Three $128\times128$ tiles of 2-byte numbers take $3\times128^2\times2=98{,}304$ bytes, 96 KB. Without reuse a $4096\times4096$ product moves $2\times4096^3\approx1.37\times10^{11}$ numbers; with tiles of 128 it moves $1.07\times10^9$, 128 times fewer.
```check
same(3*128**2*2, 98304)
same(Rational(98304, 1024), 96)
rounds(2*4096**3, "1.37e11")
rounds(Rational(2*4096**3, 128), "1.07e9")
```
:::

## Fusion {#fusion}

Elementwise operations, such as adding a bias, applying an activation or scaling, have almost no reuse. $y=ax+b$ on bf16 numbers does 2 FLOPs per element and moves 4 bytes, reading $x$ and writing $y$: an intensity of 0.5 FLOP per byte, about 590 times below the H100's ridge. Such kernels run at the speed of memory, and their arithmetic is nearly free.

A chain of elementwise operations run as separate kernels writes each intermediate result to global memory and reads it back for the next. Three operations in a row move 12 bytes per element in bf16. **Kernel fusion** runs the chain as one kernel that reads the input once, keeps intermediates in registers and writes the output once: 4 bytes per element, a third of the traffic and so about a third of the time. Compilers such as `torch.compile` and XLA fuse chains like these automatically, and libraries supply hand-fused kernels for common patterns such as a bias followed by GELU, or the steps of layer normalisation.

::: example One kernel instead of three
On $10^8$ elements in bf16, three separate kernels move 1.2 GB, which takes about 358 μs at 3.35 TB/s. Fused, they move 0.4 GB in about 119 μs.
```check
rounds(10**8*12/Rational(335, 100)/10**12*10**6, "358")
rounds(10**8*4/Rational(335, 100)/10**12*10**6, "119")
rounds(Rational(989, 1)/Rational(335, 100)/Rational(2, 4), "590")
```
:::

## FlashAttention on the hardware {#flash}

[AI Module 6](../ai/module_06_EN.html#s10) proves that the online softmax computes attention exactly, one tile of scores at a time. Here is what that buys on a GPU. For one head with sequence length $N$ and head width $d$, a literal implementation writes the $N\times N$ score matrix $S$ to global memory, reads it to compute the softmax, writes the probabilities $P$, and reads them again to multiply by $V$. With the reads of $Q$, $K$ and $V$ and the write of the output $O$, it moves about
$$
4N^2+4Nd\ \text{numbers}.
$$
At $N=8{,}192$ and $d=128$ in bf16 that is 545 MB per head, 163 μs at 3.35 TB/s, for $4N^2d\approx34.4$ GFLOP of arithmetic that the tensor cores could do in 35 μs. The intensity, 63 FLOP per byte, is below the ridge: standard attention is limited by memory, because of the matrices it writes out.

FlashAttention never writes $S$ or $P$. Each block of threads takes $B_r$ rows of $Q$, streams $K$ and $V$ through shared memory tile by tile, and writes its rows of $O$ once (the loop order of FlashAttention-2; the original algorithm of Dao et al., 2022, keeps $K$ and $V$ in the outer loop and re-reads $Q$ and $O$). It reads $Q$ once and writes $O$ once, but reads $K$ and $V$ once for every block of queries: $2Nd(1+N/B_r)$ numbers in all. With $B_r=128$, if every read went to HBM, that would be 273 MB, only half the standard figure. But one head's $K$ and $V$ take just 4.2 MB, so the repeated reads can be served largely from the 50 MB L2 cache. The blocks running at any moment usually belong to only a few heads, so at best HBM sees one read of $Q$, $K$ and $V$ and one write of $O$: about 8.4 MB, up to 65 times less, and the kernel becomes limited by its arithmetic. The FlashAttention paper counts every re-read as HBM traffic and still measured up to 9 times fewer HBM accesses than standard attention, at $d=64$. The backward pass, which recomputes score tiles instead of saving $P$, gains in the same way.

::: example Where the 65 comes from
One head's $K$ and $V$ hold $2\times8192\times128$ bf16 numbers, $4.2$ MB. Standard attention moves $4N^2+4Nd$ numbers and FlashAttention at best $4Nd$, a ratio of $N/d+1=65$ at $N=8{,}192$ and $d=128$.
```check
rounds(2*8192*128*2/Integer(10)**6, "4.2")
same(Rational(4*8192**2 + 4*8192*128, 4*8192*128), 65)
```
:::

::: compute Words moved
Count the words a $256\times256$ product moves without reuse and with tiles of 16, 32 and 64, checking that the tiled product is still correct; then the bytes of a fused and an unfused chain of three elementwise operations, and the traffic of one attention head at $N=8{,}192$, $d=128$, in bf16.
```python
import numpy as np


def naive_words(n):                          # every multiply-add reads one A and one B value
    return 2 * n ** 3 + n * n                # plus writing C once


def tiled_product(A, B, b):                  # b x b tiles brought into fast memory
    n, words = len(A), 0
    C = np.zeros((n, n))
    for i in range(0, n, b):
        for j in range(0, n, b):
            acc = np.zeros((b, b))           # the C tile stays in fast memory
            for k in range(0, n, b):
                acc += A[i:i + b, k:k + b] @ B[k:k + b, j:j + b]
                words += 2 * b * b           # one tile of A and one of B
            C[i:i + b, j:j + b] = acc
            words += b * b                   # write the C tile once
    return C, words


rng = np.random.default_rng(5)
n = 256
A, B = rng.standard_normal((n, n)), rng.standard_normal((n, n))
print(f"n = {n}, no reuse: {naive_words(n):,} words")
for b in (16, 32, 64):
    C, words = tiled_product(A, B, b)
    print(f"tiles of {b:2d}: {words:,} words, {naive_words(n) / words:4.1f} times fewer, correct: {np.allclose(C, A @ B)}")

elements, chain = 10 ** 8, 3                 # three elementwise operations in bf16
for label, per_element in (("unfused", 4 * chain), ("fused", 4)):
    moved = elements * per_element
    print(f"{label:8s} {per_element:2d} bytes per element, {moved / 1e9:.1f} GB, {1e6 * moved / 3.35e12:4.0f} us at 3.35 TB/s")

N, d, Br, bf16 = 8192, 128, 128, 2           # one attention head
flops = 4 * N * N * d
for label, numbers in (("standard", 4 * N * N + 4 * N * d),
                       ("Flash, K and V re-read", 2 * N * d + 2 * N * d * N // Br),
                       ("Flash, K and V read once", 4 * N * d)):
    moved = numbers * bf16
    print(f"{label:25s} {moved / 1e6:6.1f} MB, {1e6 * moved / 3.35e12:6.1f} us of traffic,"
          f" intensity {flops / moved:6.0f} FLOP/byte")
print(f"the head's {flops / 1e9:.1f} GFLOP take {1e6 * flops / 989e12:.1f} us at 989 TFLOP/s")
```
```output
n = 256, no reuse: 33,619,968 words
tiles of 16: 2,162,688 words, 15.5 times fewer, correct: True
tiles of 32: 1,114,112 words, 30.2 times fewer, correct: True
tiles of 64: 589,824 words, 57.0 times fewer, correct: True
unfused  12 bytes per element, 1.2 GB,  358 us at 3.35 TB/s
fused     4 bytes per element, 0.4 GB,  119 us at 3.35 TB/s
standard                   545.3 MB,  162.8 us of traffic, intensity     63 FLOP/byte
Flash, K and V re-read     272.6 MB,   81.4 us of traffic, intensity    126 FLOP/byte
Flash, K and V read once     8.4 MB,    2.5 us of traffic, intensity   4096 FLOP/byte
the head's 34.4 GFLOP take 34.7 us at 989 TFLOP/s
```
:::

The tiled counts fall almost in proportion to $b$; the $n^2$ words of the output keep them a little above $2n^3/b$. Attention crosses the ridge only when $K$ and $V$ are read once: the saving comes from never writing the score matrix, and from caches that absorb the re-reads that tiling costs.

The cost that fusion removes can be seen on any computer. Each NumPy operation is a separate pass over memory, as unfused GPU kernels are:

```python norun
import time

import numpy as np

x = np.random.default_rng(0).standard_normal(20_000_000).astype(np.float32)   # 80 MB


def best_time(job, repeats=5):
    job()                                    # warm up (each call still allocates its 80 MB result)
    times = []
    for _ in range(repeats):
        start = time.perf_counter()
        job()
        times.append(time.perf_counter() - start)
    return min(times)


for label, job, passes in (("x + 1", lambda: x + 1.0, 1),
                           ("(x + 1) * 2 - 3", lambda: (x + 1.0) * 2.0 - 3.0, 3)):
    t = best_time(job)
    moved = passes * 2 * x.nbytes            # each pass reads one array and writes one
    print(f"{label:16s} {1000 * t:6.1f} ms, {moved / t / 1e9:5.1f} GB/s, {passes * x.size / t / 1e9:5.2f} GFLOP/s")
```

One run on one machine took 18.6 ms for one operation and 70.1 ms for three, at 7 to 9 GB/s and about 1 GFLOP/s on one core: each operation makes its own pass over memory and allocates its own 80 MB result, so three cost three to four times one, and the arithmetic rate is a small fraction of what the processor can do. A fusing compiler would run all three operations in one pass. With PyTorch, compare the same chain with and without `torch.compile` on a GPU, synchronising before reading the clock, as Module 6 explains.

## Elsewhere on this site {#elsewhere}

[AI Module 6](../ai/module_06_EN.html#s10) derives the online softmax behind FlashAttention, and its Lab 3 implements tiled attention. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline and arithmetic intensity. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) puts fused attention, `torch.compile` and fused AdamW into a training step, says what each fuses and how to check that nothing else changed, and counts what fusing AdamW saves: 28 bytes moved per parameter instead of 80. [GPU Kernels with Triton, Module 4](../triton/module_04_EN.html#reuse) writes this tiled product with `tl.dot` and counts what a tile buys, 64 FLOP per byte for a 128 × 128 tile in fp16; [its Module 2](../triton/module_02_EN.html#bytes) counts a softmax over an $R\times C$ matrix written as five eager operators, $8RC+4R$ elements moved against $2RC$ for one fused kernel, and [its Module 7](../triton/module_07_EN.html#cost) writes FlashAttention-2's forward pass and counts its bytes: for one layer of a 124M model over 65,536 tokens, at least 0.406 GB against 6.85 GB for a naive kernel.

## Exercises {#exercises}

:::: exercise The largest tile {#ex-5-1} ★
Three square $b\times b$ tiles of 4-byte numbers must fit in 96 KB of shared memory. What is the largest $b$ that is a power of two?
::: solution
$3b^2\times4\le98{,}304$ gives $b^2\le8{,}192$, so $b\le90.5$. The largest power of two is 64, which uses 48 KB; 128 would need 192 KB.
```check
same(3*64**2*4, 49152)
holds(3*128**2*4 > 98304)
rounds(sqrt(8192), "90.5")
```
:::
::::

:::: exercise Fusing a chain {#ex-5-2} ★★
Five elementwise operations, each reading one bf16 tensor and writing one, run on $2^{24}$ elements. How many bytes does fusing them into one kernel save, and how much time at 3.35 TB/s?
::: solution
Unfused, the chain moves $5\times4=20$ bytes per element, $335{,}544{,}320$ bytes; fused, 4 bytes per element, $67{,}108{,}864$ bytes. Fusion saves $268{,}435{,}456$ bytes, 80% of the traffic, about 80 μs.
```check
e_ = 2**24
same(20*e_, 335544320)
same(4*e_, 67108864)
same(16*e_, 268435456)
rounds(16*e_/Rational(335, 100)/10**6, "80")
```
:::
::::

:::: exercise Matrix times vector {#ex-5-3} ★★★
Show that a product of an $n\times n$ matrix and a vector stays limited by memory bandwidth on an H100, however it is tiled.
::: solution
The product does $2n^2$ FLOPs and must read each of the $n^2$ matrix entries at least once, since each is used in only one multiply-add: no tiling can reuse it. In bf16 that is at least $2n^2$ bytes, an intensity of at most 1 FLOP per byte, about 295 times below the ridge. Tiling can only make the vector's reads cheaper. This is why decoding one token at a time, a series of matrix–vector products, is limited by bandwidth, as AI Module 10 shows, and why serving batches many requests together to turn them into matrix products.
```check
n_ = 4096
flops_, bytes_ = 2*n_**2, 2*n_**2 + 2*2*n_
holds(Rational(flops_, bytes_) < 1)
rounds(295/Rational(flops_, bytes_), "295")
```
:::
::::

## Check yourself {#quiz}

```quiz
? A matrix product uses $b\times b$ tiles in shared memory. By what factor does tiling cut the traffic from global memory?
- [ ] 2
- [x] $b$
- [ ] $b^2$
> Each number brought into shared memory is used $b$ times.

? Why does fusing three elementwise operations make them about three times faster?
- [ ] It reduces the number of FLOPs
- [x] They are limited by memory traffic, and fusion reads the input and writes the output once instead of three times
- [ ] It uses the tensor cores
> At 0.5 FLOP per byte, the time is set by the bytes moved.

? What does FlashAttention avoid writing to global memory?
- [x] The $N\times N$ score and probability matrices
- [ ] The output
- [ ] The keys and values
> It keeps one tile of scores in fast memory at a time, using the online softmax.
```
