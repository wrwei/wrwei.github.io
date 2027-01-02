---
title: Fast kernels through tiling and fusion
part: 2
minutes: 90
needs: Module 4 and the online softmax ([AI Module 6](../ai/module_06_EN.html), "FlashAttention and the online softmax")
lead: Move fewer bytes. Tile a matrix product through shared memory, fuse elementwise operations, and count what FlashAttention saves.
goals:
  - Count the memory traffic of a matrix product with and without tiling
  - Explain kernel fusion, and count the bytes it saves
  - Count the memory traffic of standard attention against FlashAttention
---

## Tiling {#tiling}

The roofline in [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) compares two ideal times, FLOPs divided by peak arithmetic rate and bytes divided by peak bandwidth. For dense bf16 tensor operations on the [H100 SXM](https://www.nvidia.com/en-us/data-center/h100/), use 989 TFLOP/s and 3.35 TB/s as in Module 4. The times match at the ridge, $989/3.35\approx295$ FLOP per byte. Below it, moving the data takes longer in this model. For this comparison, **arithmetic intensity** is the FLOP count divided by the bytes crossing the HBM interface. A high intensity alone does not guarantee speed. A kernel might use different arithmetic units, or have too few blocks to keep the GPU busy.

First count the input values requested from global memory, ignoring caches, sector alignment and output writes. Take the product $C=AB$ of two $n\times n$ matrices. Each of the $n^3$ multiply-adds needs one number of $A$ and one of $B$. A kernel that fetches both from global memory every time reads $2n^3$ numbers. Suppose $b$ divides $n$. A **tiled** kernel splits the matrices into $b\times b$ tiles. A block of threads keeps a tile of $C$ in fast memory and, for each step along the shared dimension, loads one tile of $A$ and one of $B$ into shared memory, where every number is used $b$ times. Each tile of $C$ then needs $2b^2\cdot n/b=2bn$ numbers, and the $(n/b)^2$ tiles together need
$$
\frac{2n^3}{b},
$$
so input reads fall to $1/b$ of the original count. At $b=128$ this is a factor of 128. If we also count a single write of each output, both schemes add $n^2$ values. Assume no old value of $C$ is needed.

Counting two FLOPs per multiply-add, the product does $2n^3$ FLOPs. With bf16 input and output, the tiled count gives $2n^3/[2(2n^3/b+n^2)]=nb/(2n+b)$ FLOP per byte. Ignoring the output gives $b/2$, or 64 at $b=128$. At that tile size both are below 295 if every byte goes to HBM. L2 hits can raise the HBM intensity by cutting repeated reads. [CUTLASS](https://docs.nvidia.com/cutlass/latest/media/docs/cpp/efficient_gemm.html) shows how kernels also use rectangular tiles, accumulate in registers and pipeline loads with tensor core work.

::: example A tile that fits
Three $128\times128$ tiles of 2-byte numbers take $3\times128^2\times2=98{,}304$ bytes, 96 KB. A 4-byte accumulator tile in place of one of them brings the total to 128 KB. Both fit the H100's shared memory budget for one block with [dynamic shared memory opt-in](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html), before padding or extra buffers. For a $4096\times4096$ product, input reads drop from $2\times4096^3\approx1.37\times10^{11}$ numbers to $1.07\times10^9$ with tiles of 128.
```check
same(3*128**2*2, 98304)
same(Rational(98304, 1024), 96)
same(Rational(128**2*(2+2+4), 1024), 128)
rounds(989/Rational(335, 100), "295")
same(Rational(2*4096**3, 2*(2*4096**3//128+4096**2)), Rational(4096*128, 2*4096+128))
rounds(2*4096**3, "1.37e11")
rounds(Rational(2*4096**3, 128), "1.07e9")
```
:::

## Fusion {#fusion}

For $y=ax+b$ with scalar coefficients held in registers, each element costs 2 FLOPs and 4 bytes of bf16 traffic, reading $x$ and writing $y$. That gives 0.5 FLOP per byte. Choose the ridge for the arithmetic units in use. For example, suppose we convert inputs to fp32 and compute on the H100 SXM’s fp32 units. Ignoring conversion costs, the reference ridge is $67/3.35=20$ FLOP per byte, still 40 times our intensity. Large arrays streamed from HBM are good candidates for cutting traffic.

Consider a chain of three kernels, each reading and writing one bf16 array. That costs 12 bytes per element. **Kernel fusion** can keep both intermediates in registers if no other operation needs them. One read and one write cost 4 bytes per element. [TorchInductor in `torch.compile`](https://docs.pytorch.org/tutorials/recipes/recipes/tuning_guide.html#fuse-operations) and [XLA](https://openxla.org/xla/gpu_architecture) can fuse such chains. A threefold drop in requested bytes predicts a threefold speed-up if traffic sets the time and effective bandwidth stays the same. Cache hits, register pressure and launch overhead can change that result.

::: example One kernel instead of three
Assume all traffic reaches HBM at peak bandwidth. On $10^8$ elements in bf16, three separate kernels move 1.2 GB, which takes about 358 μs at 3.35 TB/s. Fused, they move 0.4 GB in about 119 μs.
```check
rounds(10**8*12/Rational(335, 100)/10**12*10**6, "358")
rounds(10**8*4/Rational(335, 100)/10**12*10**6, "119")
same(67/Rational(335, 100)/Rational(2, 4), 40)
```
:::

## FlashAttention on the hardware {#flash}

[AI Module 6](../ai/module_06_EN.html#s10) proves that the online softmax computes attention exactly in real arithmetic, one tile of scores at a time. Floating-point rounding may differ. Consider a dense, noncausal forward pass without dropout. Store the following matrices in bf16, count each input read and output write once per stage and ignore normalisation statistics. For one head with sequence length $N$ and head width $d$, a literal implementation writes the $N\times N$ score matrix $S$ to global memory, reads it to compute the softmax, writes the probabilities $P$, and reads them again to multiply by $V$. With the reads of $Q$, $K$ and $V$ and the write of the output $O$, the total number of bf16 values moved is
$$
4N^2+4Nd.
$$
At $N=8{,}192$ and $d=128$ that is 545 MB per head, or 163 μs if it all crosses HBM at 3.35 TB/s. The two matrix products alone take $4N^2d\approx34.4$ GFLOP, or 35 μs at peak. Their work divided by the total bytes gives 63 FLOP per byte. The bandwidth time is larger in this model, which leaves out the arithmetic of scaling and softmax.

FlashAttention avoids writing the full $S$ or $P$ to global memory. In [FlashAttention-2, Algorithm 1](https://arxiv.org/pdf/2307.08691), each thread block takes $B_r$ rows of $Q$, streams tiles of $K$ and $V$ through shared memory and writes its rows of $O$ once. If $B_r$ divides $N$, this gives $2Nd(1+N/B_r)$ numbers, including one pass over the keys and values per query block.

With $B_r=128$, sending every requested byte to HBM gives 273 MB. One head's $K$ and $V$ occupy 4.2 MB. They could fit in the 50 MB L2, but other heads and blocks compete for it. With perfect reuse and initially cold inputs, HBM sees one read each of $Q$, $K$, $V$ and one write of $O$, just 8.4 MB. This is an optimistic traffic estimate.

The [original FlashAttention paper](https://arxiv.org/pdf/2205.14135) puts the keys and values in the outer loop and revisits the queries and partial outputs. The backward pass recomputes score tiles. Figure 2 measures **forward and backward together** on an A100 at $N=1024$, $d=64$, 16 heads and batch size 64. Standard attention moved 40.3 GB through HBM, about nine times the 4.4 GB of FlashAttention. That measurement and our H100 forward model cover different workloads.

::: example Where the 65 comes from
One head's $K$ and $V$ hold $2\times8192\times128$ bf16 numbers, $4.2$ MB. Compare the uncached standard count of $4N^2+4Nd$ numbers with the perfectly cached FlashAttention count of $4Nd$, a ratio of $N/d+1=65$ at $N=8{,}192$ and $d=128$. This compares bytes under different caching assumptions. It gives no direct speed-up prediction.
```check
rounds(2*8192*128*2/Integer(10)**6, "4.2")
N_, d_, b_ = 8192, 128, 128
f_ = 4*N_**2*d_
s_ = 2*(4*N_**2 + 4*N_*d_)
r_ = 4*N_*d_*(1+N_//b_)
m_ = 8*N_*d_
same(Rational(s_, m_), 65)
same(Rational(s_, r_), 2)
rounds(Rational(s_, 10**6), "545.3")
rounds(Rational(r_, 10**6), "272.6")
rounds(Rational(m_, 10**6), "8.4")
rounds(Rational(f_, 10**9), "34.4")
rounds(Rational(f_, 989*10**6), "34.7")
rounds(Rational(s_, 335*10**4), "162.8")
rounds(Rational(f_, s_), "63")
holds(Rational(N_, 27) > 989/Rational(335, 100))
holds(Rational(N_, 28) < 989/Rational(335, 100))
rounds(Rational(403, 44), "9")
rounds(Rational(r_, 335*10**4), "81.4")
rounds(Rational(m_, 335*10**4), "2.5")
rounds(Rational(f_, r_), "126")
same(Rational(f_, m_), 4096)
```
:::

::: compute Words moved
Count logical reads and writes, including the output, for a $256\times256$ product without reuse and with tiles of 16, 32 and 64. One word means one matrix entry. Use NumPy's float64 to check the product. Then count bf16 bytes for three elementwise operations and for one attention head at $N=8{,}192$, $d=128$. The times below are peak-rate estimates.
```python
import numpy as np


def naive_words(n):                          # every multiply-add reads one A and one B value
    return 2 * n ** 3 + n * n                # plus writing C once


def tiled_product(A, B, b):                  # b x b tiles brought into fast memory
    n, words = len(A), 0
    assert A.shape == B.shape == (n, n) and b > 0 and n % b == 0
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
    assert words == 2 * n**3 // b + n**2
    assert np.allclose(C, A @ B)
    print(f"tiles of {b:2d}: {words:,} words, reduction factor {naive_words(n) / words:4.1f}")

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
tiles of 16: 2,162,688 words, reduction factor 15.5
tiles of 32: 1,114,112 words, reduction factor 30.2
tiles of 64: 589,824 words, reduction factor 57.0
unfused  12 bytes per element, 1.2 GB,  358 us at 3.35 TB/s
fused     4 bytes per element, 0.4 GB,  119 us at 3.35 TB/s
standard                   545.3 MB,  162.8 us of traffic, intensity     63 FLOP/byte
Flash, K and V re-read     272.6 MB,   81.4 us of traffic, intensity    126 FLOP/byte
Flash, K and V read once     8.4 MB,    2.5 us of traffic, intensity   4096 FLOP/byte
the head's 34.4 GFLOP take 34.7 us at 989 TFLOP/s
```
:::

With tiling, input reads fall to $1/b$ of their original count. The $n^2$ output words keep the total above $2n^3/b$. Attention can cross the ridge **without** perfect reuse. If HBM supplies the equivalent of $h$ full passes over $K$ and $V$, from 1 to 64 here, plus one input query read and one output write, bf16 traffic is $4Nd(1+h)$ bytes. The matrix work per byte is $N/(1+h)$. At 26 passes it is about 303 FLOP per byte, above 295. At 27 it is about 293, below the ridge.

This optional CPU experiment compares one NumPy pass with a chain of three. The expressions compute different results, so the comparison illustrates pass costs. A fusion benchmark would run the same expression both ways.

```python norun
import time

import numpy as np

x = np.random.default_rng(0).standard_normal(20_000_000).astype(np.float32)   # 80 MB


def best_time(job, repeats=5):
    job()                                    # warm up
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

On one machine the best of five took 18.6 ms for one pass and 70.1 ms for three. Dividing the logical 160 MB and 480 MB by those times gives 8.6 and 6.8 GB/s. These effective rates include allocation overhead. NumPy can reuse temporary storage and caches can absorb traffic. For a GPU test, compare the same chain with and without `torch.compile`, check outputs, warm up after compilation and synchronise as in Module 6.

## Elsewhere on this site {#elsewhere}

[AI Module 6](../ai/module_06_EN.html#s10) derives the online softmax behind FlashAttention, and its Lab 3 implements tiled attention. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline and arithmetic intensity. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) puts fused attention, `torch.compile` and fused AdamW into a training step, says what each fuses and how to check that nothing else changed, and estimates AdamW traffic for a float32 parameter with weight decay. Fusion cuts that count from 80 to 28 bytes. [GPU Kernels with Triton, Module 4](../triton/module_04_EN.html#reuse) writes this tiled product with `tl.dot` and computes 64 FLOP per byte for a 128 × 128 tile in fp16, counting inputs alone. [Its Module 2](../triton/module_02_EN.html#bytes) counts a softmax over an $R\times C$ matrix written as five eager operators, $8RC+4R$ elements moved against $2RC$ for one fused kernel. [Its Module 7](../triton/module_07_EN.html#cost) writes FlashAttention-2's forward pass and counts its bytes. For one layer of a 124M model on 64 sequences of 1,024 tokens each, the causal kernel moves at least 0.406 GB including log-sum-exp statistics. The naive implementation moves 6.85 GB.

## Exercises {#exercises}

:::: exercise The largest tile {#ex-5-1} ★
Three square $b\times b$ tiles of 4-byte numbers must fit in 96 KB of usable shared memory. What is the largest $b$ that is a power of two?
::: solution
$3b^2\times4\le98{,}304$ gives $b^2\le8{,}192$, so $b\le\lfloor\sqrt{8192}\rfloor=90$. The largest power of two is 64, which uses 48 KB. A side of 128 would need 192 KB.
```check
same(3*64**2*4, 49152)
holds(3*128**2*4 > 98304)
same(floor(sqrt(8192)), 90)
```
:::
::::

:::: exercise Fusing a chain {#ex-5-2} ★★
Five consecutive elementwise operations, each reading one bf16 tensor and writing one, run on $2^{24}$ elements. How many bytes does fusing them into one kernel save, and how much transfer time at 3.35 TB/s if every byte crosses HBM?
::: solution
Unfused, the chain moves $5\times4=20$ bytes per element, $335{,}544{,}320$ bytes. The fused kernel moves 4 bytes per element, $67{,}108{,}864$ bytes. Fusion saves $268{,}435{,}456$ bytes, 80% of the traffic, about 80 μs.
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
A dense $n\times n$ bf16 matrix starts in HBM, outside all caches. Show that multiplying it by one vector stays below the H100 SXM's dense bf16 roofline ridge for any tile size. Assume uncompressed storage and a conventional dense product.
::: solution
The product does $2n^2$ FLOPs and uses each of the $n^2$ matrix entries once. Just reading the matrix costs $2n^2$ bytes. Even with perfect vector reuse the intensity is at most 1 FLOP per byte. This [matrix–vector bound](https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html) helps explain why single-request decoding with large weights often runs into bandwidth limits. Batching requests can turn several such products into a matrix product that reuses the weights. The bound does not predict how close a small kernel will come to peak bandwidth.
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
? In our square product, by what factor do $b\times b$ tiles cut input reads compared with loading both operands per multiply-add?
- [ ] 2
- [x] $b$
- [ ] $b^2$
> Each number brought into shared memory is used $b$ times.

? Why can fusing the three elementwise kernels reduce requested bytes to a third?
- [ ] It reduces the number of FLOPs
- [x] It keeps two intermediates in registers and avoids writing and rereading them
- [ ] It uses the tensor cores
> Three read–write pairs become one. Actual speedup depends on the bottleneck.

? Which large intermediates does FlashAttention avoid writing to global memory?
- [x] The $N\times N$ score and probability matrices
- [ ] The output
- [ ] The keys and values
> It keeps one tile of scores in fast memory at a time, using the online softmax.
```
