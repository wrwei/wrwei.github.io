---
title: Measuring a kernel on a GPU
part: 3
minutes: 90
needs: this series' Modules 1–8; [Systems for AI, Module 6](../ai-systems/module_06_EN.html)
lead: Time a kernel as Triton's do_bench does and know what each of its steps guards against, read the result against the roofline of an A100, an H100 and a B200 for every kernel of Parts 1 and 2, find where the time goes with Proton and Nsight Compute, and count what autotuning costs.
goals:
  - Time a kernel with `triton.testing.do_bench` knowing what Triton 3.9.0 does: one call before any timing, where compilation hides; warm-up and repetitions given in milliseconds; and a 256 MiB L2 flush before every timed run, an estimated 80.1 µs at peak H100 bandwidth, which decides how many runs a short kernel gets and without which an fp32 add of up to 4.4 million elements could be timed from a warm L2
  - Predict every kernel of Parts 1 and 2 on the roofline of three GPUs from modelled counts of bytes and FLOPs, read a measurement as a fraction of that prediction, and know what good is: about 90% of the data-sheet bandwidth for a streaming kernel, 75% to 90% of the tensor-core peak for the best attention and matrix products
  - Summarise repeated timings by their median and quantiles rather than `do_bench`'s default mean, profile with Proton and Nsight Compute, and count what autotuning costs, about 0.12 s of GPU time per configuration and key, and which caches keep you from paying it twice
---

Parts 1 and 2 tested the kernels and modelled their byte traffic and FLOPs to estimate how fast they might run. This lesson is where the kernels meet a GPU's clock, and where a number is easiest to get wrong. A launch can return before the kernel finishes. A new specialisation may need compilation, a repeat may hit warm L2, clocks rise and fall, other processes interrupt, and one slow run moves an average. `triton.testing.do_bench` handles most of this, and the first section reads exactly what it does in Triton 3.9.0. The second predicts each kernel of Parts 1 and 2 on the roofline of an A100, an H100 and a B200, sets published measurements of comparable kernels against the same roofline to show what a good fraction is, and shows how Proton and Nsight Compute find where a slow kernel's time goes. The third summarises repeated timings, counts what autotuning costs and caches, and lists what makes a measurement hard to reproduce. This machine has no GPU. The checked run prints what does not need one: the predictions; Triton's own `do_bench` and autotuner run against a model of a GPU, which shows how many runs they make, what their statistics do and what skipping the flush would do, its times labelled as the model's; and the published figures as fractions of the roofline. The scripts for your own GPU come with them. No timing on this page was measured here.

## What `do_bench` measures {#bench}

A Triton launch, `kernel[grid](...)`, puts the kernel in a queue of GPU work, a **stream**, and returns. For wall time, call `torch.cuda.synchronize()` on the current device just before starting the host timer and again before stopping it. Otherwise the interval may include earlier work or miss the kernel's completion ([Systems for AI, Module 6](../ai-systems/module_06_EN.html#timers) shows the pattern and its traps). **CUDA events** leave the host clock out: `torch.cuda.Event` with `enable_timing=True` creates one, `.record()` puts it in the stream, where the GPU stamps the time when it reaches it, and `start.elapsed_time(end)` returns the milliseconds between two stamps once both have been reached. `triton.testing.do_bench` takes `fn`, a function of no arguments that launches the work, and the keywords `warmup=25`, `rep=100`, `grad_to_none=None`, `quantiles=None` and `return_mode="mean"`. It times with events, and in Triton 3.9.0 ([`python/triton/testing.py`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py#L266-L333)) it does this:

1. It calls `fn()` once and synchronises. Assuming a fixed workload, that call absorbs any compilation for the current specialisation (Module 3), keeping it out of the timed runs.
2. Triton’s [NVIDIA backend](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/driver.py#L370-L379) allocates a 256 MiB int32 buffer with `get_empty_cache_for_benchmark`. Writing it aims to evict cached inputs from L2.
3. It estimates one run's time from one pair of events around five runs, each a flush, `cache.zero_()`, followed by `fn()`. The estimate $\hat t$ includes the flush.
4. `warmup` and `rep` are milliseconds, not counts. It makes $n_\text{w}=\max(1,\lfloor25/\hat t\rfloor)$ warm-up runs and $n_\text{r}=\max(1,\lfloor100/\hat t\rfloor)$ timed runs, with $\hat t$ in milliseconds.
5. It runs `fn()` $n_\text{w}$ times without flushing.
6. For each timed run it sets the `.grad` of the tensors in `grad_to_none` to `None`, flushes, records a start event, calls `fn()` and records an end event. The flush lies outside the pair, so it is not timed.
7. It synchronises once, reads the $n_\text{r}$ times and returns those quantiles of them if `quantiles` is given, interpolated linearly, and otherwise `return_mode`: `"mean"` by default, or `"median"`, `"min"`, `"max"` or `"all"`. Nothing is discarded as an outlier.

Each step guards against one error. On a cache miss the first call pays for compilation, as can any later call whose dtypes, alignment or constexprs make a new specialisation: an integer argument that stops being a multiple of 16 is enough (Module 3). Triton keeps compiled kernels in memory per device, keyed by the specialisation, and on disk in `TRITON_CACHE_DIR` (by default `~/.triton/cache`), which spares a new process the compile; `kernel.warmup`, given a launch's arguments and `grid=`, compiles without launching. A timer of your own around a first call can include the cost of compilation. The warm-up runs absorb the other one-off costs that Systems for AI lists. Because the estimate includes the flush, a short kernel's warm-up lasts well under 25 ms: about a millisecond of kernel time in the first example below.

Repeating work on the same tensors may hit L2 even if the tensors are usually cold inside the model. Other kernels may evict them, or a preceding producer may leave them hot. Zeroing 256 MiB before timing writes more than the L2 capacity of any GPU here. It discourages reuse without guaranteeing a completely cold cache. The model below assumes full eviction and charges 80.1 µs at peak H100 bandwidth. For short kernels this dominates the estimate that determines the run counts.

::: example How many runs `do_bench` makes
In the H100 bandwidth model the flush writes $256\times2^{20}=268{,}435{,}456$ bytes, 80.1 µs at 3.35 TB/s. An fp32 add of $2^{20}$ elements moves $12\times2^{20}$ bytes, 3.76 µs at the roofline, so $\hat t=83.89$ µs: $\lfloor25/0.08389\rfloor=298$ warm-up runs, 1.12 ms of kernel time, and $\lfloor100/0.08389\rfloor=1{,}192$ timed runs, which with their flushes fill 100.0 ms of GPU time, 95.5 ms of it flushing. An add of $2^{26}$ elements takes 240.4 µs, so it gets 77 warm-up and 311 timed runs, and the flush is 25.0% of each. The same flush takes 131.7 µs on an A100 and 34.9 µs on a B200. In the compute block's model of an H100, which adds noise, `do_bench` itself chose exactly these counts for both adds, and 113 and 455 for a 4,096³ matrix product where the formula gives 114 and 456: the estimate is itself measured.
```check
fl_ = Rational(268435456)/(Rational(335, 100)*10**12)
same(256*2**20, 268435456)
rounds(fl_*10**6, "80.1")
k1_ = Rational(12*2**20)/(Rational(335, 100)*10**12)
rounds(k1_*10**6, "3.76")
e1_ = (fl_ + k1_)*1000
rounds(e1_*1000, "83.89")
same(floor(25/e1_), 298)
rounds(298*k1_*1000, "1.12")
same(floor(100/e1_), 1192)
rounds(1192*(fl_ + k1_)*1000, "100.0")
rounds(1192*fl_*1000, "95.5")
k2_ = Rational(12*2**26)/(Rational(335, 100)*10**12)
rounds(k2_*10**6, "240.4")
e2_ = (fl_ + k2_)*1000
same(floor(25/e2_), 77)
same(floor(100/e2_), 311)
rounds(fl_/(fl_ + k2_)*100, "25.0")
rounds(Rational(268435456)/(Rational(2039, 1000)*10**12)*10**6, "131.7")
rounds(Rational(268435456)/(Rational(77, 10)*10**12)*10**6, "34.9")
km_ = Rational(2*4096**3, 989*10**12)
e3_ = (fl_ + km_)*1000
same([floor(25/e3_), floor(100/e3_)], [114, 456])
```
:::

Which kernels would a warm L2 flatter? Most obviously those whose inputs fit, though partial reuse can help too. An fp32 add touches $12n$ bytes, a square fp16 product $6N^2$, and the L2 holds 40 MiB on an A100, 50 MiB on an H100 and 126.5 MiB on a B200 (Luo and others, 2025, give the A100's as 40 MB beside Hopper's 50 MB, which FlashAttention-3's Table 1 gives as 50 MiB, so both are read here as MiB; the B200's is 132,644,864 bytes, Li and others, 2026). The capacity on paper is an upper bound. Li and others, timing the matrix products of a model's decoding step on a B200, saw data lose its place in L2 between half and all of the nominal capacity, and they cite measurements putting the B200's effective capacity at 64.7% of the physical, because copies of cache lines held for the other half of the L2 take up room.

::: example When a kernel fits in L2
An fp32 add fits for $n\le\lfloor L_2/12\rfloor$: up to 3,495,253 elements on an A100, 4,369,066 on an H100 and 11,053,738 on a B200. A square fp16 product fits for $N\le\lfloor\sqrt{L_2/6}\rfloor$: 2,643, 2,956 and 4,701. A 4,096³ product's three matrices take 96 MiB, so only a B200 could hold them all; at 64.7% of its capacity, 81.8 MiB, not even a B200 does. [Li and others](https://arxiv.org/pdf/2612.19167#page=32) measured what this does, with vLLM's kernels in CUDA graphs and the SM clock at its nominal 1,965 MHz throughout. Llama 3.1 8B's gate and up projections form one weight of $2\times14{,}336\times4{,}096$ elements: 224 MiB in bf16, 63 MiB in NVFP4 with its scales. Multiplied by 32 tokens, called again and again on the same weight, the NVFP4 product took 7.09 µs; with the weights cycled through more copies than the L2 can hold, 12.64 µs, 1.78 times as long. The bf16 product, too large for the L2 either way, took 36.28 and 36.73 µs. The fast NVFP4 figure gives itself away: 66,060,288 bytes in 7.09 µs is 9.32 TB/s, more than the B200's 7.7 TB/s of HBM bandwidth, evidence of cache reuse. This effective rate counts weights and scales alone.
```check
L2_ = [40*2**20, 50*2**20, Rational(253, 2)*2**20]
same(L2_[2], 132644864)
same([floor(Rational(c2_, 12)) for c2_ in L2_], [3495253, 4369066, 11053738])
same([floor(sqrt(Rational(c2_, 6))) for c2_ in L2_], [2643, 2956, 4701])
same(3*4096**2*2, 96*2**20)
holds(96*2**20 > L2_[1])
holds(96*2**20 < L2_[2])
rounds(Rational(647, 1000)*Rational(253, 2), "81.8")
holds(96 > Rational(647, 1000)*Rational(253, 2))
gu_ = 2*14336*4096
same(gu_*2, 224*2**20)
same(gu_/2 + gu_/16, 63*2**20)
same(gu_/2 + gu_/16, 66060288)
rounds(Rational(1264, 709), "1.78")
rounds(66060288/(Rational(709, 100)/10**6)/10**12, "9.32")
holds(66060288/(Rational(709, 100)/10**6) > Rational(77, 10)*10**12)
```
:::

The flush has a second effect. The GPU works through it while Python goes on to record the start event and launch the kernel, so the kernel can be queued before the GPU reaches the start event, and the launch then costs nothing in the timing. If launching `fn()` takes longer than the GPU's queued work, though, the GPU stamps the start event and waits, and the interval includes that wait. Li and others found Triton's `do_bench` (version 3.7.1, with a similar timing loop) "launch-bound at about 84 µs" for those 32-token products, whose own times in a CUDA graph were 4 to 37 µs. For such kernels, `do_bench_cudagraph` captures as many calls of `fn` as fit in `rep` milliseconds, 20 by default, in one **CUDA graph**, replays it ten times and returns the time per call, amortising graph submission over many calls. There is no flush, so inputs may stay warm. `do_bench_proton` times the kernels alone with Proton, flushing between runs, and its docstring says it is "generally more accurate than `do_bench` for short kernels that are affected by CPU overhead".

On a GPU, the harness below times eight of the series' kernels and their PyTorch counterparts at the sizes of the next section's table, and prints for each the median with its 20th and 80th percentiles, as Triton's tutorials report them, the achieved bandwidth or FLOP/s, and the fraction of the roofline it reaches, which the next section explains. It ends with a small add timed both ways. It was not run here.

Use a CUDA build on a supported GPU with ample free memory (the full example targets at least 80 GB). Check the device variant and its peaks. Both sides use the same reference counts, including five products for attention backward, so these are effective rates. For cross-entropy, `K.cross_entropy_forward` overwrites its argument and synchronises to count valid targets. For comparable inputs both paths below clone the original logits on each call. That extra copy is timed, so report it explicitly. To isolate just the kernel, restore outside each timed interval and move the valid-count calculation outside as well.

```python norun
# bench.py. Run on a GPU as TRITON_INTERPRET=0 python bench.py, with the project's kernels.py importable and the
# first block of this lesson's compute box (GPUS, roofline, the byte and FLOP counters) pasted above this code.
import torch
import torch.nn.functional as F
import kernels as K

gpu = next(g for g in GPUS if g in torch.cuda.get_device_name())   # "NVIDIA H100 80GB HBM3" -> "H100"
torch.manual_seed(0)
cuda, bf16, fp16 = "cuda", torch.bfloat16, torch.float16
N_ADD, N_SWIGLU, R, V, d = 2**26, 4096 * 14336, 65536, 50304, 768
x, y = torch.randn(N_ADD, device=cuda), torch.randn(N_ADD, device=cuda)
a, b = (torch.randn(N_SWIGLU, device=cuda, dtype=bf16) for _ in range(2))
logits, targets = torch.randn(R, V, device=cuda, dtype=bf16), torch.randint(0, V, (R,), device=cuda)
# cross_entropy_forward overwrites its input, so the case below supplies a new copy each time
def torch_ce_grad():
    lg = logits.clone().requires_grad_()
    return torch.autograd.grad(F.cross_entropy(lg.float(), targets), lg)

h, w = torch.randn(R, d, device=cuda), torch.ones(d, device=cuda)
A, Bm = (torch.randn(4096, 4096, device=cuda, dtype=fp16) for _ in range(2))
q, k, v = (torch.randn(4, 16, 4096, 128, device=cuda, dtype=fp16) for _ in range(3))
o, lse = K.flash_attention_forward(q, k, v)
do = torch.randn_like(o)
qr, kr, vr = (t.detach().requires_grad_() for t in (q, k, v))
out = F.scaled_dot_product_attention(qr, kr, vr, is_causal=True)

cases = [   # name, Triton, PyTorch doing the same work, the counters' bytes and FLOPs
    ("add", lambda: K.add(x, y), lambda: x + y, add_bytes(N_ADD, 4), 0),
    ("SwiGLU fwd", lambda: K.swiglu_forward(a, b), lambda: F.silu(a) * b, swiglu_bytes(N_SWIGLU, 2), 0),
    ("softmax", lambda: K.softmax_looped(logits, 4096), lambda: torch.softmax(logits, -1),
     softmax_bytes(R, V, 2, "looped"), 0),
    ("RMSNorm fwd", lambda: K.rmsnorm_forward(h, w), lambda: F.rms_norm(h, (d,), w, 1e-5), norm_bytes(R, d, 4), 0),
    ("matmul", lambda: K.matmul(A, Bm, 128, 128, 64), lambda: A @ Bm, matmul_bytes(4096, 4096, 4096, 2),
     matmul_flops(4096, 4096, 4096)),
    # PyTorch's loss and gradient need tens of GB in addition to the bf16 logits. Use an 80 GB GPU or reduce R.
    ("cross-entropy", lambda: K.cross_entropy_forward(logits.clone(), targets),           # loss and gradient
     torch_ce_grad, cross_entropy_bytes(R, V, 2), 0),
    ("attention fwd", lambda: K.flash_attention_forward(q, k, v),
     lambda: F.scaled_dot_product_attention(q, k, v, is_causal=True),
     attention_bytes(4, 16, 16, 4096, 128, 2), attention_flops(4, 16, 4096, 128)),
    ("attention bwd", lambda: K.flash_attention_backward(do, q, k, v, o, lse),
     lambda: torch.autograd.grad(out, (qr, kr, vr), do, retain_graph=True),
     attention_bwd_bytes(4, 16, 16, 4096, 128, 2), attention_bwd_flops(4, 16, 4096, 128, products=5)),
]
for name, triton_fn, torch_fn, nbytes, flops in cases:
    floor = roofline(nbytes, flops, gpu)["seconds"]
    for impl, fn in (("Triton", triton_fn), ("PyTorch", torch_fn)):
        p50, p20, p80 = triton.testing.do_bench(fn, quantiles=[0.5, 0.2, 0.8])   # ms; flushed; after warm-up
        rate = f"{flops / p50 / 1e9:5.0f} TFLOP/s" if flops else f"{nbytes / p50 / 1e9:5.2f} TB/s"
        print(f"{name:14s} {impl:8s} {p50 * 1e3:9.1f} us ({p20 * 1e3:.1f} to {p80 * 1e3:.1f}), {rate}, "
              f"{floor / (p50 * 1e-3):.0%} of the roofline on the {gpu}")

xs, ys = x[:2**16], y[:2**16]                    # 768 KiB, well inside the L2
for label, bench in (("do_bench (flushed, events per call)", triton.testing.do_bench),
                     ("do_bench_cudagraph (warm L2, no launches)", triton.testing.do_bench_cudagraph)):
    print(f"add of 2^16, {label:42s} {bench(lambda: K.add(xs, ys), return_mode='median') * 1e3:.2f} us; "
          f"roofline {roofline(add_bytes(2**16, 4), 0, gpu)['seconds'] * 1e6:.2f} us")
```

## Reading a measurement against the roofline {#roofline}

A time means little on its own. Divide the bytes a kernel must move by it for the **achieved bandwidth**, or its FLOPs for the **achieved FLOP/s**, and compare with the GPU's peaks. Or, the same thing in one number, divide the kernel's roofline time by it. With $Q$ bytes, $W$ FLOPs, bandwidth $\beta$ and peak $\pi$,
$$
\begin{aligned}
t_\text{roof}&=\max(Q/\beta,\ W/\pi),\\
f&=t_\text{roof}/t.
\end{aligned}
$$
$f$ is the **fraction of the roofline**: 1 at the modelled limit ([Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) derives the roofline). Count $Q$ as the series' counters do: each tensor read or written once by every pass the algorithm needs, so the looped softmax and the cross-entropy read their rows twice and attention's dK/dV and dQ kernels each read $Q$, $K$, $V$ and $dO$ (Modules 2, 6 and 8). Extra traffic can depress $f$. Cache hits can make actual HBM traffic smaller than $Q$ and even push $f$ above 1. Check the assumed traffic and peak before inferring headroom.

The compute block's first table models representative kernels of Parts 1 and 2 on the three GPUs, at sizes from the series' running examples. Eight of the thirteen rows are memory-bound by a wide margin. Elementwise kernels, norms, the softmax and the cross-entropy do a few FLOPs per element on the ordinary cores, whose ridge points are 9.6, 20.0 and 9.7 FLOP per byte on the three GPUs (19.5, 67 and 75 TFLOP/s of FP32, the figures of PyTorch 2.16's table of devices in Inductor's `device_info.py`), and they need far fewer. Even their main per-element exponentials, modelled on the special-function units at 3.86 TFLOP/s on an H100 (16 per SM per clock, Shah and others, 2024), would take up to 28.9% of the memory time (the looped softmax and the cross-entropy use two per element plus scalar rescaling omitted here). So the table counts only their bytes. Their floors scale with bandwidth alone, 2.3 times lower on a B200 than on an H100: SwiGLU's activation for 4,096 tokens of Llama 3 8B needs at least 172.8 µs on an A100, 105.2 µs on an H100 and 45.8 µs on a B200; the looped softmax and the cross-entropy over one micro-batch of the 124M model's logits need 5.90 ms each on an H100. The matrix product and attention are compute-bound: a 4,096³ product at 1,365 FLOP per byte and the causal attention forward pass at FlashAttention-2's benchmark shape (batch 4, 16 heads, $T=4{,}096$, $d_h=128$) at 1,020, against ridges of 153, 295 and 292. Module 8's backward pass does 3.5 times the forward FLOPs, because its dQ kernel recomputes the scores and dP that the dK/dV kernel has already computed; FlashAttention-2 counts five products where the library does seven, 2.5 times the forward, and that floor on an H100 is 695.0 µs against the library's 973.0 µs.

Published measurements of comparable kernels show what fraction is good. The table converts each to a fraction of its GPU's peak (compute block, part 6); FA-2 and FA-3 are FlashAttention-2 and -3.

| Kernel and GPU | Published | Fraction |
|---|---|---|
| HBM probe, H100 | 3.0 TB/s | 89.6% of 3.35 TB/s |
| HBM probe, B200 | 6.72 TB/s | 87.3% of 7.7 TB/s |
| Gluon copy, GB200 | 6.590 TiB/s | 90.6% of 8 TB/s |
| Tutorial 03 matmul, A100 | 245 TFLOP/s | 78.5% of 312 |
| FA-2 forward, A100 | 230 TFLOP/s | 73.7% of 312 |
| FA-2 fwd + bwd, H100 | 335 TFLOP/s | 33.9% of 989 |
| FA-3 forward, H100 | 740 TFLOP/s | 74.8% of 989 |

A memory-bound kernel that reaches 85% to 90% of the data-sheet bandwidth is as fast as a copy. Li and others' streaming probes reach 3.0 TB/s on an H100 and 6.72 TB/s on a B200, and the best copy in Triton's Gluon tutorials, a lower-level language that ships with Triton, prints 6.590 TB/s on a GB200. Its helper divides the bytes by $2^{40}$, so that is 7.25 TB/s in the decimal units of a data sheet, 91% of the 8 TB/s the tutorial cites as the GPU's peak: check the units of any bandwidth you compare, because a binary terabyte is 10% larger. For compute-bound kernels, Shah and others (2024) put optimised matrix products at 80% to 90% of an H100's peak; tutorial 03's matmul reaches 79% on an A100, and 71% with row-major ordering (Module 4). The best attention forward passes reach about three quarters: FlashAttention-2's 230 TFLOP/s on an A100 80GB, "73% of the theoretical maximum" (Dao, 2023), and FlashAttention-3's 740 TFLOP/s in fp16 on an H100 SXM5. Backward passes do less well: FlashAttention-2 reaches "up to 63%" of the A100's peak there. The same FlashAttention-2 code on an H100, without its new instructions, reaches 335 TFLOP/s forward and backward, 34%: a kernel tuned for one GPU is not tuned for the next (Module 11).

Other published figures compare two implementations instead of a kernel with its roofline. Liger Kernel's Triton kernels, timed on one A100 80GB as the median of ten runs with the 20th and 80th percentiles (Hsu and others, 2024), ran about 3 times as fast as their baselines for the cross-entropy at a vocabulary of 163,840, about 7 times for RMSNorm at a hidden size of 16,384, with about 30% less time for LayerNorm, and at parity for SwiGLU. On an A100, FlashAttention-2 ran 1.3 to 1.5 times as fast as "FlashAttention in Triton" forward and about twice as fast backward; on an H100, FlashAttention-3 ran up to 1.5 times as fast as FlashAttention-2 in Triton, which uses the H100's own instructions. A speed-up says nothing about how close either side is to its roofline. Convert both sides to fractions when you can.

::: example FlashAttention-3 at 661 TFLOP/s
Shah and others (2024) ablate FlashAttention-3 at batch 4, 8,448 tokens, 16 heads and $d_h=128$, non-causal, in fp16 on an H100 SXM5 with its clock fixed at 1,830 MHz. The forward pass does $4\times4\times16\times8{,}448^2\times128=2{,}338{,}609{,}692{,}672$ FLOPs and moves 555,810,816 bytes at least: 165.9 µs at 3.35 TB/s, an intensity of 4,208 FLOP per byte, so it is compute-bound and its floor is 2.36 ms at 989 TFLOP/s. Their 3.538 ms is 661 TFLOP/s, $f=66.8\%$. Without warp specialisation the same kernel took 4.105 ms, 570 TFLOP/s, $f=57.6\%$, and without the overlap of the matrix products with the softmax 4.021 ms, 582 TFLOP/s. The [ablation](https://arxiv.org/pdf/2407.08608#page=11) gives a 16% throughput gain over the pipelined version without warp specialisation. The two comparisons share a baseline and their gains cannot simply be added.
```check
fa_ = 4*4*16*8448**2*128
same(fa_, 2338609692672)
fb_ = 4*4*16*8448*128*2 + 4*4*16*8448
same(fb_, 555810816)
rounds(fb_/(Rational(335, 100)*10**12)*10**6, "165.9")
rounds(Rational(fa_, fb_), "4208")
rounds(fa_/(989*10**12)*1000, "2.36")
rounds(fa_/(Rational(3538, 1000)/1000)/10**12, "661")
rounds(fa_/(989*10**12)/(Rational(3538, 1000)/1000)*100, "66.8")
rounds(fa_/(Rational(4105, 1000)/1000)/10**12, "570")
rounds(fa_/(989*10**12)/(Rational(4105, 1000)/1000)*100, "57.6")
rounds(fa_/(Rational(4021, 1000)/1000)/10**12, "582")
rounds(Rational(4105, 3538), "1.16")
```
:::

::: example A decoding step's matrix product on a B200
The bf16 product of the earlier example multiplies 32 tokens by Llama 3.1 8B's gate and up weight: $M=32$, $K=4{,}096$, $N=28{,}672$. It moves at least 236,978,176 bytes and does 7,516,192,768 FLOPs, an intensity of 31.7 FLOP per byte, far below the B200's ridge of 292: memory-bound, with a floor of 30.8 µs at 7.7 TB/s; its FLOPs alone would take 3.3 µs. Li and others measured 36.73 µs once the weights came from HBM: 6.45 TB/s, $f=83.8\%$, close to the 87% their streaming probe reaches. That kernel has little left to gain. The same arithmetic turns the Gluon copy's 6.590 TiB/s into 7.25 TB/s, 90.6% of 8 TB/s, and the H100 probe's 3.0 TB/s into 89.6% of 3.35 TB/s.
```check
db_ = (32*4096 + 4096*28672 + 32*28672)*2
same(db_, 236978176)
df_ = 2*32*4096*28672
same(df_, 7516192768)
rounds(Rational(df_, db_), "31.7")
rounds(Rational(2250, Rational(77, 10)), "292")
rounds(db_/(Rational(77, 10)*10**12)*10**6, "30.8")
rounds(df_/(2250*10**12)*10**6, "3.3")
rounds(db_/(Rational(3673, 100)/10**6)/10**12, "6.45")
rounds(db_/(Rational(77, 10)*10**12)/(Rational(3673, 100)/10**6)*100, "83.8")
rounds(Rational(672, 100)/Rational(77, 10)*100, "87")
rounds(Rational(6590, 1000)*2**40/10**12, "7.25")
rounds(Rational(6590, 1000)*2**40/(8*10**12)*100, "90.6")
rounds(Rational(3, 1)/Rational(335, 100)*100, "89.6")
rounds(Rational(2**40, 10**12), "1.10")
rounds(2*4096**3/(312*Rational(10)**12)*10**6, "441")
rounds(2*4096**3/(989*Rational(10)**12)*10**6, "139")
rounds(2*4096**3/(2250*Rational(10)**12)*10**6, "61.1")
rounds(Rational(245, 312)*100, "78.5")
rounds(db_/10**6, "237.0")
rounds(df_/Rational(10)**9, "7.52")
```
:::

::: widget name=occupancy
Part B places a kernel on the roofline from its bytes and FLOPs. It opens on the A100 with the 4,096³ fp16 matmul: compute-bound at 1,365 FLOP per byte, at best 312 TFLOP/s, at least 441 µs; tutorial 03's 245 TFLOP/s on an A100 is 78.5% of that roof. Switch to the H100 and the B200 and watch the floor fall to 139 and 61.1 µs. Choose the causal FlashAttention forward pass: at 1,020 FLOP per byte it is compute-bound on all three GPUs. Then choose Custom and enter the decoding step's product on the B200, 237.0 MB and 7.52 GFLOP. Where does it land, and what fraction of the roofline does Li and others' 36.73 µs achieve?
:::

When a kernel reaches a poor fraction, a profiler says where its time goes. **Proton**, Triton's own profiler, `triton.profiler`, comes with Triton and needs a GPU. It records the time of every kernel, grouped under scopes that you name, and its viewer, `proton-viewer`, derives the achieved bandwidth (`tbyte/s`) and FLOP/s (`tflop16/s` for 16-bit work) from bytes and FLOPs that you attach. Attached to a kernel itself, by a function passed to `@triton.jit` as `launch_metadata` and with `hook="triton"` given to `proton.start`, they also give `util`, which the viewer defines as the larger of FLOPs over peak FLOP/s and bytes over peak bandwidth, divided by the time: $f$, against peaks that Proton derives from the device's properties (its `specs.py`). With `backend="cupti"` and `mode="pcsampling"`, Proton samples the program counters of running warps and counts, for each line of the kernel, the samples at which a warp was stalled and why: `stalled_long_scoreboard`, `stalled_barrier`, `stalled_math_pipe_throttle` and others, its names for the stall reasons NVIDIA's CUPTI reports. Start with lines with many stall samples. Frequently executed lines can also attract many samples, so check the stall reason and test a change before declaring a bottleneck. **Nsight Compute** (`ncu`), NVIDIA's kernel profiler, collects hardware counters for chosen launches, replaying a kernel as often as its counters require. With `--set full` it reports memory and compute throughput as fractions of the GPU's peaks, traffic and hit rates at each level of the memory hierarchy (Triton's Gluon tutorials quote its "L2 Hit Rate" line), achieved occupancy beside the theoretical occupancy that Module 3 computes, and why warps stalled, by source line when `--import-source yes` is given and the kernel carries line information, which Triton includes unless `TRITON_DISABLE_LINE_INFO=1`. Profilers slow what they watch: Li and others saw a profiled serving engine lose 28% to 54% of its throughput. Find where the time goes with a profiler, and time with `do_bench`.

In a fresh process, run the same cases under Proton, attaching the counts to each scope. For separate command-line sampling, omit the script's `proton.start` and `proton.finalize` calls and let the CLI own the session. Neither profiling run was made here.

```python norun
# bench_profile.py: bench.py's definitions (everything above its timing loop), then this, on a GPU.
import triton.profiler as proton

session = proton.start("lesson9")           # writes lesson9.hatchet; on NVIDIA GPUs the backend is cupti
for name, triton_fn, torch_fn, nbytes, flops in cases:
    metrics = {"bytes": nbytes, "flops16": flops} if flops else {"bytes": nbytes}
    for impl, fn in (("triton", triton_fn), ("torch", torch_fn)):
        for _ in range(10):
            with proton.scope(f"{name}/{impl}", metrics):   # a scope's metrics add up over its calls
                fn()
proton.finalize(session)
```

Run the script once with `TRITON_INTERPRET=0 python bench_profile.py` to produce the profile. Then use the viewer and, separately, command-line sampling and Nsight Compute. The `ncu` flags are those of Triton 3.9.0's own Gluon examples and of PyTorch 2.16's Inductor benchmark wrapper:

```bash norun
proton-viewer -m time/us,tbyte/s lesson9.hatchet                  # time and achieved bandwidth per scope
proton-viewer -m time/us,tflop16/s -i ".*(matmul|attention).*" lesson9.hatchet
TRITON_INTERPRET=0 proton -n samples -b cupti -m pcsampling bench_profile.py   # program-counter samples
proton-viewer --list samples.hatchet                              # the metrics recorded, stall reasons among them
proton-viewer -m num_samples/%,stalled_long_scoreboard -f function_line samples.hatchet
TRITON_INTERPRET=0 ncu --target-processes all --set full --import-source yes \
    --kernel-name-base function --kernel-name regex:matmul_kernel --launch-count 1 -o matmul python bench.py
ncu --import matmul.ncu-rep | grep "L2 Hit Rate"
```

## Repeated timings, autotuning and reproducibility {#variation}

Repeated times often have a long right tail: an interruption, another process or a lower clock can slow a run, but nothing makes one much faster. The mean, `do_bench`'s default, moves with every slow run; the median is less sensitive; the 20th and 80th percentiles show the spread. That is why Triton's tutorials and its autotuner ask for `quantiles=[0.5, 0.2, 0.8]`, and Liger's benchmarks report the same three. (Triton 3.7.1's docstring still promised "the median runtime"; the code returned the mean then as well.) `_quantile`, which its comment calls a pure-Python implementation of `np.quantile`, sorts the times and interpolates linearly at the point $q(n-1)$. It and `_summarize_statistics` are plain Python and run here. The minimum may be the least disturbed run: fair for comparing two kernels at their best, optimistic as a time to plan with. To compare two versions, time them alternately within one session and summarise the ratios of the pairs ([Systems for AI, Module 6](../ai-systems/module_06_EN.html#variation)).

::: example Eight timings, one outlier
Eight timings in milliseconds, one of them disturbed: 0.110, 0.104, 0.103, 0.105, 0.250, 0.104, 0.106 and 0.103. Sorted, the median lies halfway between the fourth and fifth, $(0.104+0.105)/2=0.1045$. The 20th percentile sits at the point $0.2\times7=1.4$, four tenths of the way from 0.103 to 0.104: 0.1034; the 80th at $0.8\times7=5.6$, six tenths of the way from 0.106 to 0.110: 0.1084. The mean is 0.123125, 17.8% above the median and above seven of the eight timings. Without the outlier the mean is 0.105 and the median 0.104: the median moved by 0.0005, the mean by 0.018. The compute block gets the same numbers from Triton's own functions.
```check
s_ = sorted([Rational(x_, 1000) for x_ in (110, 104, 103, 105, 250, 104, 106, 103)])
same((s_[3] + s_[4])/2, Rational(1045, 10000))
same(s_[1] + Rational(4, 10)*(s_[2] - s_[1]), Rational(1034, 10000))
same(s_[5] + Rational(6, 10)*(s_[6] - s_[5]), Rational(1084, 10000))
same(sum(s_)/8, Rational(123125, 1000000))
rounds((sum(s_)/8/Rational(1045, 10000) - 1)*100, "17.8")
same(len([x_ for x_ in s_ if x_ < sum(s_)/8]), 7)
c_ = s_[:7]
same(sum(c_)/7, Rational(105, 1000))
same(c_[3], Rational(104, 1000))
same(Rational(1045, 10000) - Rational(104, 1000), Rational(5, 10000))
rounds(sum(s_)/8 - Rational(105, 1000), "0.018")
```
:::

The model GPU of the compute block adds 50% to each run's duration with probability 1%, and there `do_bench`'s mean sits 0.4% to 0.8% above its median at every size: the outliers' share times their excess, 0.5% on average. A median from one session is reproducible only as far as the GPU is. Peak FLOP/s is proportional to the clock. The A100's 312 TFLOP/s is 108 SMs times 2,048 FLOPs per clock times 1,410 MHz (the rate per clock from the formula in `triton.testing.set_gpu_clock`, the clock from Luo and others' table for the A100 PCIe, the same chip): 311.9. The H100's 989 is the figure for 1,830 MHz (Shah and others, 2024), 132 SMs times 4,096 FLOPs per clock: 989.4. Power limits can reduce the operating frequency (Li and others, 2026), so a compute-bound kernel's time can drift through a long benchmark. FlashAttention-3's benchmarks fix the clock at 1,830 MHz "to reduce variability" and average 100 repetitions. Triton ships `set_gpu_clock` in `triton.testing`, a context manager that locks the SM and memory clocks with `nvidia-smi --lock-gpu-clocks` and `--lock-memory-clocks`, at 1,350 and 1,215 MHz by default, and resets them afterwards; its formulas assume an A100's 108 SMs, for which 1,350 MHz gives 298.6 TFLOP/s. The [helper](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py#L682-L707) targets physical GPU 0, changes persistence mode too and resets settings without restoring prior values. Leave shared devices alone. Record clock policy and compare under deployment conditions. On a B200, Li and others found the L2's bandwidth falling in proportion to the locked SM clock, 49% lower at 1,005 MHz, and advise matching the deployment working set and clock. Their own figures give the spread to expect: five measurements of each point within 0.6% of one another, and a second GPU of the same model within 5.3%. Over whole training runs it is wider: FlashAttention's BERT-large runs took 17.4 ± 1.4 minutes against the baseline's 20.0 ± 1.5, averaged over 10 runs each on 8 A100s (Dao and others, 2022). Report the GPU, its clock policy, the software versions and the statistic with every number, as these sources do.

Autotuning multiplies all this. On a GPU, `triton.autotune` times each configuration with `do_bench` at its defaults, asking for `quantiles=(0.5, 0.2, 0.8)`, and keeps the configuration with the smallest of those lists, which compares the medians first. On a cache miss each configuration may require a compile, at its first call inside `do_bench`, and about a tenth of a second of GPU time: five estimating runs, warm-up and timed runs sized from the 25 ms and 100 ms targets. A long kernel may exceed a target even in one run. The autotuner remembers its choice in memory for each key, the values of the `key` arguments with the dtypes of the tensor arguments, for the life of the process (`Autotuner.cache`): in the compute block's model, a repeated key launches the cached configuration once and times nothing, and a new key times all eight again. Across processes, compiled kernels come from the cache in `TRITON_CACHE_DIR`, but timings do not, unless `cache_results=True` is passed to `triton.autotune` or `TRITON_CACHE_AUTOTUNING=1` is set. For a nonempty tuning key, [the autotuner](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/autotuner.py#L174-L211) writes the timings to a file `<kernel>.autotune.json` in the same directory, under a hash of Triton's version, the backend, the kernel's source, the environment variables that change compilation, the key and the list of configurations, so a change to any of them tunes again. If any configuration has a `pre_hook`, which cannot be saved, nothing is written and every tuning times again; under the interpreter nothing is written either. `TRITON_PRINT_AUTOTUNING=1` prints each tuning's wall time, compiles included. The choice is only as good as the timings: configurations whose medians differ by less than the medians' own spread swap from one tuning to the next (Exercise 9.3).

::: example What tuning costs
On an H100, a configuration that runs for 180 µs gets $\hat t=260.1$ µs, so 96 warm-up and 384 timed runs, and costs 0.119 s of GPU time; at 5 µs it costs 0.102 s, at 2 ms 0.136 s. Sixteen configurations that each run near 180 µs cost 1.9 s per key before any compiling, and a model that calls the kernel with ten different shapes pays it ten times, 19 s, in every new process unless the timings are cached. In the compute block's model, `triton.autotune` timed eight configurations of a 4,096³ product in 0.962 s of GPU time, against 0.957 s by the formula, and chose the fastest.
```check
fh_ = Rational(268435456)/(Rational(335, 100)*10**12)
def plan_(k_run):
    est = (fh_ + k_run)*1000
    n_w, n_r = max(1, floor(25/est)), max(1, floor(100/est))
    return n_w, n_r, k_run + 5*(fh_ + k_run) + n_w*k_run + n_r*(fh_ + k_run)
k_ = Rational(180, 10**6)
rounds((fh_ + k_)*10**6, "260.1")
same(plan_(k_)[:2], (96, 384))
rounds(plan_(k_)[2], "0.119")
rounds(plan_(Rational(5, 10**6))[2], "0.102")
rounds(plan_(Rational(2, 1000))[2], "0.136")
rounds(16*plan_(k_)[2], "1.9")
rounds(160*plan_(k_)[2], "19")
```
:::

::: compute Predictions, and Triton's do_bench and autotuner on a model GPU
The first block is the project's library as this lesson uses it: the roofline and the byte and FLOP counters of `kernels.py` for Lessons 1 to 8, with four changes. `GPUS` holds the A100, the H100 and the B200 with their L2 sizes, where `kernels.py` has only the H100. `swiglu_bwd_bytes` and `attention_bwd_flops` are new and `attention_bwd_bytes` is Module 8's, as the library counts no backward pass of SwiGLU or attention. `do_bench_plan` is `do_bench`'s arithmetic. And `SimEvent`, `SimGPU` and `SimKernel` are a model of a GPU that provides exactly what `do_bench` and the autotuner ask of Triton's driver, so that Triton 3.9.0's own `do_bench` and `triton.autotune` run here unchanged, against simulated time. Its docstring says what it models; its jitter, its outliers and the eight configurations' efficiencies are invented, and its times are the model's, not a GPU's. The second block prints (1) the roofline of every kernel of Parts 1 and 2 on the three GPUs; (2) what fits in each L2; (3) the flush and the run counts, by formula and by `do_bench` itself on the model H100, with the statistics of its runs and the same runs without the flush; (4) `do_bench`'s statistics on the eight timings of the example; (5) autotuning's cost, by formula and by `triton.autotune` on the model; and (6) published measurements as fractions of the roofline. It runs no kernel, prints no timing of this machine and takes a few seconds.
```python
# GPU Kernels with Triton, Lesson 9: the project's library as this lesson uses it (kernels.py: the roofline and the
# byte and FLOP counters of Lessons 1 to 8), with the GPUs' figures, do_bench's arithmetic and a model GPU for
# Triton's own do_bench and autotuner. Triton 3.9.0, PyTorch 2.16.
import os

# Read when triton and NumPy are imported, so they come first (as in every lesson).
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import math
import random

import torch
import triton
import triton.testing
from triton.testing import _quantile, _summarize_statistics   # do_bench's statistics: plain Python

MiB = 2**20

# -------------------------------------------------------------------------------- speed by arithmetic

GPUS = {   # HBM bandwidth (bytes/s), dense bf16/fp16 tensor-core FLOP/s, FP32 FLOP/s without tensor cores (PyTorch's
          # device_info.py), L2 bytes (the A100's "40 MB" read as MiB), SMs
    "A100": {"bandwidth": 2.039e12, "flops": 312e12, "fp32": 19.5e12, "l2": 40 * MiB, "sms": 108},
    "H100": {"bandwidth": 3.35e12, "flops": 989e12, "fp32": 67e12, "l2": 50 * MiB, "sms": 132,
             "l2_bandwidth": 9.4e12},   # L2 bandwidth measured by Li and others (2026); used only by the model GPU
    "B200": {"bandwidth": 7.7e12, "flops": 2250e12, "fp32": 75e12, "l2": 126.5 * MiB, "sms": 148},
}


def roofline(nbytes, flops=0, gpu="H100"):
    """The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full tensor-core
    rate, whichever is longer. Elementwise FLOPs run on the ordinary cores, but such kernels are memory-bound."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


# ------------------------------------------------------- the byte and FLOP counters of Lessons 1 to 8 (kernels.py)

def add_bytes(n, elem):
    return 3 * n * elem   # read x and y, write the sum


def swiglu_bytes(n, elem, fused=True):
    """Fused: read a, b, write out. Eager (swiglu_ref): sigmoid reads 1 writes 1, each product reads 2 writes 1."""
    return (3 if fused else 2 + 3 + 3) * n * elem


def swiglu_bwd_bytes(n, elem):
    """New here (Module 5's count): the backward kernel reads a, b and dout and writes da and db."""
    return 5 * n * elem


def softmax_bytes(rows, cols, elem, kind="fused"):
    """Bytes moved: "fused" reads the matrix once and writes it once; "looped" reads it twice; "eager" counts
    tutorial 02's naive_softmax, five PyTorch kernels that read 5RC + 2R and write 3RC + 2R elements."""
    n = {"fused": 2 * rows * cols, "looped": 3 * rows * cols, "eager": 8 * rows * cols + 4 * rows}[kind]
    return n * elem


def norm_bytes(rows, cols, elem, params=1):
    """A norm's forward pass: read x, write y (rows x cols each), read `params` vectors of cols (w; w and b),
    write one or two fp32 numbers per row (1/rms; mean and 1/std)."""
    return 2 * rows * cols * elem + params * cols * elem + params * 4 * rows


def rmsnorm_bwd_bytes(rows, cols, elem, programs):
    """Read dy and x, write dx (rows x cols each), read w, read 1/rms (fp32, a row each); two-stage dweight writes
    and rereads `programs` fp32 rows of partial sums and writes dweight."""
    return 3 * rows * cols * elem + cols * elem + 4 * rows + 2 * programs * cols * 4 + cols * elem


def matmul_flops(M, N, K):
    return 2 * M * N * K


def matmul_bytes(M, N, K, elem):
    """The least traffic: read A and B once, write C once."""
    return (M * K + K * N + M * N) * elem


def cross_entropy_bytes(n_tokens, vocab, elem):
    """The fused kernel's traffic: the logits read twice (the log-sum-exp pass, the gradient pass) and the
    gradient written once over them; a target, a loss and a log-sum-exp per token."""
    return 3 * n_tokens * vocab * elem + n_tokens * (8 + 4 + 4)


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)


def attention_bwd_flops(B, H, T, D, causal=True, products=7):
    """New here. The backward pass's matrix products, each as large as one of the forward pass's two: the
    library's dK/dV kernel recomputes S and does P^T dO, dO V^T and dS^T Q (4), its dQ kernel recomputes S
    and dP and does dS K (3): 7, 3.5 times the forward FLOPs. FlashAttention-2 counts 5 (2.5 times)."""
    return attention_flops(B, H, T, D, causal) * products // 2


def attention_bwd_bytes(B, H, H_kv, T, D, elem):
    """As in Module 8. The library's three backward kernels, each reading what it needs once: the preprocess reads
    O and dO and writes D; dK/dV reads Q, dO, K, V, the log-sum-exp and D and writes dK, dV; dQ reads Q, dO,
    K, V, the log-sum-exp and D and writes dQ. The per-query numbers are fp32."""
    return (7 * B * H + 6 * B * H_kv) * T * D * elem + (4 + 8 + 8) * B * H * T


# ------------------------------------------------------------- what triton.testing.do_bench does (Triton 3.9.0)

FLUSH_BYTES = 256 * MiB   # do_bench zeroes a 256 MiB buffer before every timed run (get_empty_cache_for_benchmark)


def do_bench_plan(kernel_s, flush_s, warmup=25, rep=100):
    """Warm-up and timed runs as do_bench chooses them, and the GPU time it spends, for a kernel that always takes
    kernel_s seconds after a flush of flush_s: one first call; five flushed runs to estimate; n_warmup runs
    without flushes; n_repeat flushed runs. warmup and rep are milliseconds."""
    estimate_ms = (flush_s + kernel_s) * 1e3
    n_warmup = max(1, int(warmup / estimate_ms))
    n_repeat = max(1, int(rep / estimate_ms))
    gpu_s = kernel_s + 5 * (flush_s + kernel_s) + n_warmup * kernel_s + n_repeat * (flush_s + kernel_s)
    return n_warmup, n_repeat, gpu_s


# ------------------------------------------- a model GPU, to run Triton's do_bench and autotuner without one

class SimEvent:
    """A CUDA event of the model GPU: record() reads the stream's clock; elapsed_time() is in milliseconds."""
    def __init__(self, gpu):
        self.gpu, self.t = gpu, None

    def record(self):
        self.t = self.gpu.clock

    def elapsed_time(self, end):
        return (end.t - self.t) * 1e3


class SimGPU:
    """A model of one stream of a GPU, not a measurement. Launches advance the stream's clock by the kernel's
    roofline time, at the L2's bandwidth when the kernel's bytes fit in L2 and are still there from its last run,
    else at HBM's. do_bench's flush (zeroing 256 MiB at HBM bandwidth) empties the L2. Every run is jittered by
    a lognormal factor (sigma 1%), and one run in 100 is slowed by half, as if another process shared the GPU:
    both are invented, to show what the statistics do. The host launches instantly here; on a real GPU it does not.
    It provides what do_bench and the autotuner ask of Triton's driver: the device interface (Event,
    synchronize), the flush buffer and clear_cache, and the benchmarker."""
    def __init__(self, gpu="H100", seed=0, flush=True, jitter=0.01, outliers=0.01, slow=1.5):
        self.g, self.flush = GPUS[gpu], flush
        self.jitter, self.outliers, self.slow = jitter, outliers, slow
        self.rng = random.Random(seed)
        self.clock = self.flush_s = 0.0
        self.launches = self.flushes = 0
        self.resident = None   # the kernel whose bytes are in L2

    def Event(self, enable_timing=False):
        return SimEvent(self)

    def synchronize(self):
        pass

    def get_device_interface(self):
        return self

    def get_empty_cache_for_benchmark(self):
        return FLUSH_BYTES

    def clear_cache(self, cache):
        self.flushes += 1
        if self.flush:
            self.clock += cache / self.g["bandwidth"]
            self.flush_s += cache / self.g["bandwidth"]
            self.resident = None

    def get_benchmarker(self):
        return triton.testing.do_bench

    def launch(self, name, nbytes, flops=0.0):
        warm = self.resident == name
        t = max(nbytes / self.g["l2_bandwidth" if warm else "bandwidth"], flops / self.g["flops"])
        t *= math.exp(self.rng.gauss(0.0, self.jitter))
        if self.rng.random() < self.outliers:
            t *= self.slow
        self.clock += t
        self.launches += 1
        self.resident = name if nbytes <= self.g["l2"] else None


def bench_model(sim, name, nbytes, flops=0.0, **kwargs):
    """triton.testing.do_bench itself, timing a launch on the model GPU."""
    triton.runtime.driver.set_active(sim)
    try:
        return triton.testing.do_bench(lambda: sim.launch(name, nbytes, flops), **kwargs)
    finally:
        triton.runtime.driver.set_active(None)   # back to Triton's own lookup, which finds no GPU here


class SimKernel:
    """Stands in for a compiled kernel in triton.autotune: a launch takes the time `times_us` gives its
    configuration (BM, BN, BK) on the model GPU. Only the cost and the bookkeeping of tuning are real here."""
    arg_names = ["a_ptr", "M"]

    def __init__(self, sim, times_us):
        self.sim, self.times_us, self.launches = sim, times_us, 0

        def matmul_kernel(a_ptr, M):   # the autotuner looks for the Python function behind a kernel
            pass
        self.fn = matmul_kernel

    def run(self, *args, grid, warmup, **meta):
        self.launches += 1
        us = self.times_us[(meta["BM"], meta["BN"], meta["BK"])]
        self.sim.launch("matmul", 0.0, us * 1e-6 * self.sim.g["flops"])
```
```python
def us(seconds):
    return f"{seconds * 1e6:,.1f} us" if seconds < 1e-3 else f"{seconds * 1e3:,.2f} ms"


print("1. The roofline of every kernel of Parts 1 and 2 (each pass's compulsory traffic; FLOPs on the tensor cores)")
R, V, d, n_swiglu = 65536, 50304, 768, 4096 * 14336   # 64 x 1,024 tokens; GPT-2's vocabulary; Llama 3 8B's MLP
B, H, T, D = 4, 16, 4096, 128                         # FlashAttention-2's benchmark shape at T = 4,096
kernels = [
    ("add, fp32, n = 2^26", add_bytes(2**26, 4), 0),
    ("SwiGLU fwd, bf16, 4,096 x 14,336", swiglu_bytes(n_swiglu, 2), 0),
    ("SwiGLU bwd, bf16, 4,096 x 14,336", swiglu_bwd_bytes(n_swiglu, 2), 0),
    ("softmax looped, bf16, 65,536 x 50,304", softmax_bytes(R, V, 2, "looped"), 0),
    ("RMSNorm fwd, fp32, 65,536 x 768", norm_bytes(R, d, 4, 1), 0),
    ("LayerNorm fwd, fp32, 65,536 x 768", norm_bytes(R, d, 4, 2), 0),
    ("RMSNorm bwd, fp32, 65,536 x 768", rmsnorm_bwd_bytes(R, d, 4, 64), 0),
    ("matmul 4,096^3, fp16", matmul_bytes(4096, 4096, 4096, 2), matmul_flops(4096, 4096, 4096)),
    ("cross-entropy, bf16, 65,536 x 50,304", cross_entropy_bytes(R, V, 2), 0),
    ("attention fwd, fp16, causal", attention_bytes(B, H, H, T, D, 2), attention_flops(B, H, T, D, True)),
    ("attention fwd, fp16, not causal", attention_bytes(B, H, H, T, D, 2), attention_flops(B, H, T, D, False)),
    ("attention bwd, fp16, causal, 7 products", attention_bwd_bytes(B, H, H, T, D, 2),
     attention_bwd_flops(B, H, T, D, True, 7)),
    ("attention bwd, causal, FA-2's 5 products", attention_bwd_bytes(B, H, H, T, D, 2),
     attention_bwd_flops(B, H, T, D, True, 5)),
]
print(f"   {'kernel':40s} {'bytes':>15s} {'GFLOP':>7s} {'FLOP/B':>6s}   {'A100':>11s} {'H100':>11s} {'B200':>11s}")
for name, nbytes, flops in kernels:
    cells = []
    for gpu in GPUS:
        r = roofline(nbytes, flops, gpu)
        cells.append(f"{us(r['seconds']):>9s} {r['bound'][0]}")
    fl = f"{flops / 1e9:7.1f}" if flops else "      -"
    it = f"{flops / nbytes:6.0f}" if flops else "     -"
    print(f"   {name:40s} {nbytes:15,d} {fl} {it}   " + " ".join(cells))
for gpu, g in GPUS.items():
    print(f"   {gpu}: ridge {g['flops'] / g['bandwidth']:.0f} FLOP/byte on the tensor cores, "
          f"{g['fp32'] / g['bandwidth']:.1f} on FP32 without them")
bound = [(flops / nbytes) / (GPUS[g]["flops"] / GPUS[g]["bandwidth"]) for _, nbytes, flops in kernels if flops
         for g in GPUS]
print(f"   compute-bound rows: intensity {min(bound):.1f} to {max(bound):.1f} times the ridge; memory-bound rows: "
      f"B200 floor {GPUS['B200']['bandwidth'] / GPUS['H100']['bandwidth']:.2f} times lower than the H100's")
sfu = 16 * GPUS["H100"]["sms"] * 1.83e9   # H100 special-function units: 16 per SM per clock (FlashAttention-3)
for name, exps, nbytes in (("SwiGLU fwd", n_swiglu, swiglu_bytes(n_swiglu, 2)),
                           ("softmax looped and cross-entropy, 2 per element", 2 * R * V, softmax_bytes(R, V, 2, "looped"))):
    print(f"   H100, {name}: exponentials at {sfu / 1e12:.2f} TFLOP/s take {us(exps / sfu)}, "
          f"{exps / sfu / roofline(nbytes)['seconds']:.1%} of the memory time")
fa_fwd = attention_flops(B, H, T, D, True)
print(f"   causal attention backward / forward FLOPs: {attention_bwd_flops(B, H, T, D, True, 7) / fa_fwd:.1f} here, "
      f"{attention_bwd_flops(B, H, T, D, True, 5) / fa_fwd:.1f} counted as FlashAttention-2 does")

print("\n2. What fits in L2 (the bytes a kernel touches against the L2's capacity)")
for gpu, g in GPUS.items():
    l2 = g["l2"]
    print(f"   {gpu}: {l2 / MiB:g} MiB = {int(l2):,} bytes; fp32 add up to n = {int(l2 // 12):,}; "
          f"fp16 N x N matmul (A, B, C) up to N = {math.isqrt(int(l2 // 6)):,}; "
          f"4,096^3 fp16 ({matmul_bytes(4096, 4096, 4096, 2) / MiB:g} MiB) fits: "
          f"{matmul_bytes(4096, 4096, 4096, 2) <= l2}")
eff = 0.647 * GPUS["B200"]["l2"]
print(f"   B200 at 64.7% of its L2 ({eff / MiB:.1f} MiB): fp32 add up to n = {int(eff // 12):,}, "
      f"fp16 matmul up to N = {math.isqrt(int(eff // 6)):,}")
gate_up = 2 * 14336 * 4096   # Llama 3.1 8B's gate and up projections, one weight matrix
print(f"   Llama 3.1 8B gate-up weight: bf16 {gate_up * 2 / MiB:g} MiB, NVFP4 {gate_up // 2 / MiB:g} MiB "
      f"+ scales {gate_up // 16 / MiB:g} MiB = {(gate_up // 2 + gate_up // 16) / MiB:g} MiB, "
      f"against the B200's {GPUS['B200']['l2'] / MiB:g} MiB")
print(f"   attention fwd working set at the shape above: {attention_bytes(B, H, H, T, D, 2) / MiB:,.0f} MiB")

print("\n3. triton.testing.do_bench (Triton 3.9.0): its flush and its run counts")
for gpu, g in GPUS.items():
    flush = FLUSH_BYTES / g["bandwidth"]
    plans = []
    for k in (5e-6, 20e-6, 1e-3):
        n_w, n_r, gpu_s = do_bench_plan(k, flush)
        plans.append(f"{us(k)}: {n_w:,} + {n_r:,} runs, {gpu_s * 1e3:.1f} ms")
    print(f"   {gpu}: flush {us(flush)};  " + ";  ".join(plans))
print("   do_bench itself on the model H100 (jitter 1%, 1 run in 100 slowed by half; times are the model's):")
cases = [("add, fp32, n = 2^18", add_bytes(2**18, 4), 0),
         ("add, fp32, n = 2^20", add_bytes(2**20, 4), 0),
         ("add, fp32, n = 2^26", add_bytes(2**26, 4), 0),
         ("matmul 4,096^3, fp16", matmul_bytes(4096, 4096, 4096, 2), matmul_flops(4096, 4096, 4096))]
for name, nbytes, flops in cases:
    roof = roofline(nbytes, flops, "H100")["seconds"]
    n_w, n_r, _ = do_bench_plan(roof, FLUSH_BYTES / GPUS["H100"]["bandwidth"])
    sim = SimGPU("H100", seed=1)
    t = bench_model(sim, name, nbytes, flops, return_mode="all")
    model_w = sim.launches - 6 - len(t)
    mean, median = _summarize_statistics(t, None, "mean"), _summarize_statistics(t, None, "median")
    p20, p80 = _quantile(t, [0.2, 0.8])
    print(f"   {name}: roofline {us(roof)}; formula {n_w:,} warm-up + {n_r:,} timed runs, "
          f"model {model_w:,} + {len(t):,}")
    print(f"      mean {mean * 1e3:.3f} us, median {median * 1e3:.3f}, p20 {p20 * 1e3:.3f}, p80 {p80 * 1e3:.3f}, "
          f"min {min(t) * 1e3:.3f}, max {max(t) * 1e3:.3f}; mean / median {mean / median:.4f}")
    print(f"      GPU time {sim.clock * 1e3:.1f} ms, {sim.flush_s / sim.clock:.1%} of it flushing")
    nf = SimGPU("H100", seed=1, flush=False)
    m = bench_model(nf, name, nbytes, flops, return_mode="median")
    print(f"      without the flush: median {m * 1e3:.3f} us, {median / m:.2f} times faster, "
          f"{nf.launches:,} launches")

print("\n4. Eight recorded timings (ms) through do_bench's own statistics")
samples = [0.110, 0.104, 0.103, 0.105, 0.250, 0.104, 0.106, 0.103]
print("   quantiles (0.5, 0.2, 0.8):", [round(v, 6) for v in _quantile(samples, [0.5, 0.2, 0.8])])
for mode in ("mean", "median", "min", "max"):
    print(f"   return_mode={mode!r}: {_summarize_statistics(samples, None, mode):.6f}")
clean = [s for s in samples if s < 0.2]
print(f"   without the outlier: mean {_summarize_statistics(clean, None, 'mean'):.6f}, "
      f"median {_summarize_statistics(clean, None, 'median'):.6f}")

print("\n5. Autotuning's cost: do_bench per configuration and key")
flush = FLUSH_BYTES / GPUS["H100"]["bandwidth"]
for k in (5e-6, 180e-6, 2e-3):
    print(f"   H100, a kernel of {us(k)}: {do_bench_plan(k, flush)[2]:.3f} s of GPU time per configuration")
configs = [triton.Config({"BM": 128, "BN": 256, "BK": 64}, num_stages=3, num_warps=8),
           triton.Config({"BM": 64, "BN": 256, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 128, "BN": 128, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 128, "BN": 64, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 64, "BN": 128, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 128, "BN": 32, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 64, "BN": 32, "BK": 32}, num_stages=5, num_warps=2),
           triton.Config({"BM": 32, "BN": 64, "BK": 32}, num_stages=5, num_warps=2)]
efficiency = [0.78, 0.74, 0.76, 0.70, 0.66, 0.60, 0.52, 0.50]   # invented: a fraction of the 139.0 us roofline
roof = roofline(matmul_bytes(4096, 4096, 4096, 2), matmul_flops(4096, 4096, 4096), "H100")["seconds"]
times_us = {(c.kwargs["BM"], c.kwargs["BN"], c.kwargs["BK"]): roof * 1e6 / e for c, e in zip(configs, efficiency)}
sim = SimGPU("H100", seed=3)
kernel = SimKernel(sim, times_us)
tuned = triton.autotune(configs, key=["M"])(kernel)
a = torch.empty(16, dtype=torch.float16)   # only its dtype matters: the autotuner adds it to the key
triton.runtime.driver.set_active(sim)
try:
    tuned[(1,)](a, 4096)
    first = (sim.clock, sim.flush_s, kernel.launches)
    predicted = sum(do_bench_plan(t * 1e-6, flush)[2] for t in times_us.values()) + times_us[(128, 256, 64)] * 1e-6
    print(f"   model, 8 configurations of a 4,096^3 matmul: {first[0]:.3f} s of GPU time "
          f"(formula {predicted:.3f} s), {first[1] / first[0]:.1%} flushing, {first[2]:,} launches")
    best = tuned.best_config.kwargs
    print(f"   chosen: {best['BM']} x {best['BN']} x {best['BK']}; the medians it compared (us):",
          ", ".join(f"{v[0] * 1e3:.1f}" for v in tuned.configs_timings.values()))
    tuned[(1,)](a, 4096)
    print(f"   same key again: {kernel.launches - first[2]} launch, the cached configuration's; nothing timed")
    before = kernel.launches
    tuned[(1,)](a, 8192)
    print(f"   a new key (M = 8,192): {kernel.launches - before:,} launches; keys cached: {list(tuned.cache)}")
finally:
    triton.runtime.driver.set_active(None)
print(f"   16 configurations near 180 us: {16 * do_bench_plan(180e-6, flush)[2]:.1f} s per key, "
      f"{10 * 16 * do_bench_plan(180e-6, flush)[2]:.0f} s for ten keys")

print("\n6. Published measurements against the roofline")
fa3 = attention_flops(4, 16, 8448, 128, False)   # FlashAttention-3's ablation: batch 4, 8,448 tokens, 16 heads
fa3_bytes = attention_bytes(4, 16, 16, 8448, 128, 2)
print(f"   FA-3 ablation: {fa3:,} FLOPs, {fa3_bytes:,} bytes, intensity {fa3 / fa3_bytes:,.0f}; "
      f"3.538 ms is {fa3 / 3.538e-3 / 1e12:.0f} TFLOP/s, {fa3 / 3.538e-3 / 989e12:.1%} of 989; "
      f"roofline {us(roofline(fa3_bytes, fa3)['seconds'])}; 4.105 ms is {fa3 / 4.105e-3 / 1e12:.0f} TFLOP/s, "
      f"4.021 ms {fa3 / 4.021e-3 / 1e12:.0f}")
for label, value, peak in (("FA-2 forward, A100", 230, 312), ("FA-2 forward + backward, H100", 335, 989),
                           ("FA-3 forward fp16, H100", 740, 989), ("tutorial 03 matmul, A100", 245, 312),
                           ("tutorial 03 row-major, A100", 220, 312)):
    print(f"   {label}: {value} of {peak} TFLOP/s = {value / peak:.1%}")
for label, tib, peak in (("Gluon memcpy, GB200", 6.590, 8e12), ("Gluon memcpy R=1, GB200", 6.574, 8e12),
                         ("Gluon add, warp-specialised, GB200", 5.98, 8e12)):
    print(f"   {label}: {tib:.3f} 'TB/s' = {tib:.3f} x 2^40 B/s = {tib * 2**40 / 1e12:.2f} TB/s, "
          f"{tib * 2**40 / peak:.1%} of 8 TB/s")
for label, tbs, gpu in (("H100 streaming probe", 3.0, "H100"), ("B200 streaming probe", 6.72, "B200")):
    print(f"   {label}: {tbs} TB/s = {tbs * 1e12 / GPUS[gpu]['bandwidth']:.1%} of {GPUS[gpu]['bandwidth'] / 1e12:g} TB/s")
dec_bytes, dec_flops = matmul_bytes(32, 28672, 4096, 2), matmul_flops(32, 28672, 4096)
dec = roofline(dec_bytes, dec_flops, "B200")
print(f"   decode GEMM, bf16, M = 32, K = 4,096, N = 28,672 on a B200: {dec_bytes:,} bytes, {dec_flops:,} FLOPs, "
      f"intensity {dec['intensity']:.1f}, {dec['bound']}-bound, roofline {us(dec['seconds'])}")
print(f"      streaming 36.73 us: {dec_bytes / 36.73e-6 / 1e12:.2f} TB/s, {dec['seconds'] / 36.73e-6:.1%} of the roofline;"
      f" hot 36.28 us: {dec['seconds'] / 36.28e-6:.1%}")
nv = gate_up // 2 + gate_up // 16
print(f"   NVFP4 gate-up weights and scales {nv:,} bytes: hot 7.09 us = {nv / 7.09e-6 / 1e12:.2f} TB/s, "
      f"streaming 12.64 us = {nv / 12.64e-6 / 1e12:.2f} TB/s; HBM roofline {us(nv / GPUS['B200']['bandwidth'])}")
print(f"   peaks from clocks: A100 108 x 2,048 x 1,410 MHz = {108 * 2048 * 1.41e9 / 1e12:.1f} TFLOP/s; "
      f"H100 132 x 4,096 x 1,830 MHz = {132 * 4096 * 1.83e9 / 1e12:.1f}")
print(f"   triton.testing.set_gpu_clock() defaults (1,350 and 1,215 MHz): "
      f"{1e-6 * 2 * 108 * 4 * 256 * 1350:.1f} TFLOP/s and {640 * 2 * 1215 * 1e-3:.1f} GB/s")
```
```output
1. The roofline of every kernel of Parts 1 and 2 (each pass's compulsory traffic; FLOPs on the tensor cores)
   kernel                                             bytes   GFLOP FLOP/B          A100        H100        B200
   add, fp32, n = 2^26                          805,306,368       -      -    395.0 us m  240.4 us m  104.6 us m
   SwiGLU fwd, bf16, 4,096 x 14,336             352,321,536       -      -    172.8 us m  105.2 us m   45.8 us m
   SwiGLU bwd, bf16, 4,096 x 14,336             587,202,560       -      -    288.0 us m  175.3 us m   76.3 us m
   softmax looped, bf16, 65,536 x 50,304     19,780,337,664       -      -     9.70 ms m   5.90 ms m   2.57 ms m
   RMSNorm fwd, fp32, 65,536 x 768              402,918,400       -      -    197.6 us m  120.3 us m   52.3 us m
   LayerNorm fwd, fp32, 65,536 x 768            403,183,616       -      -    197.7 us m  120.4 us m   52.4 us m
   RMSNorm bwd, fp32, 65,536 x 768              604,641,280       -      -    296.5 us m  180.5 us m   78.5 us m
   matmul 4,096^3, fp16                         100,663,296   137.4   1365    440.5 us c  139.0 us c   61.1 us c
   cross-entropy, bf16, 65,536 x 50,304      19,781,386,240       -      -     9.70 ms m   5.90 ms m   2.57 ms m
   attention fwd, fp16, causal                  269,484,032   274.9   1020    881.2 us c  278.0 us c  122.2 us c
   attention fwd, fp16, not causal              269,484,032   549.8   2040     1.76 ms c  555.9 us c  244.3 us c
   attention bwd, fp16, causal, 7 products      877,658,112   962.3   1096     3.08 ms c  973.0 us c  427.7 us c
   attention bwd, causal, FA-2's 5 products     877,658,112   687.4    783     2.20 ms c  695.0 us c  305.5 us c
   A100: ridge 153 FLOP/byte on the tensor cores, 9.6 on FP32 without them
   H100: ridge 295 FLOP/byte on the tensor cores, 20.0 on FP32 without them
   B200: ridge 292 FLOP/byte on the tensor cores, 9.7 on FP32 without them
   compute-bound rows: intensity 2.7 to 13.3 times the ridge; memory-bound rows: B200 floor 2.30 times lower than the H100's
   H100, SwiGLU fwd: exponentials at 3.86 TFLOP/s take 15.2 us, 14.4% of the memory time
   H100, softmax looped and cross-entropy, 2 per element: exponentials at 3.86 TFLOP/s take 1.71 ms, 28.9% of the memory time
   causal attention backward / forward FLOPs: 3.5 here, 2.5 counted as FlashAttention-2 does

2. What fits in L2 (the bytes a kernel touches against the L2's capacity)
   A100: 40 MiB = 41,943,040 bytes; fp32 add up to n = 3,495,253; fp16 N x N matmul (A, B, C) up to N = 2,643; 4,096^3 fp16 (96 MiB) fits: False
   H100: 50 MiB = 52,428,800 bytes; fp32 add up to n = 4,369,066; fp16 N x N matmul (A, B, C) up to N = 2,956; 4,096^3 fp16 (96 MiB) fits: False
   B200: 126.5 MiB = 132,644,864 bytes; fp32 add up to n = 11,053,738; fp16 N x N matmul (A, B, C) up to N = 4,701; 4,096^3 fp16 (96 MiB) fits: True
   B200 at 64.7% of its L2 (81.8 MiB): fp32 add up to n = 7,151,768, fp16 matmul up to N = 3,782
   Llama 3.1 8B gate-up weight: bf16 224 MiB, NVFP4 56 MiB + scales 7 MiB = 63 MiB, against the B200's 126.5 MiB
   attention fwd working set at the shape above: 257 MiB

3. triton.testing.do_bench (Triton 3.9.0): its flush and its run counts
   A100: flush 131.7 us;  5.0 us: 182 + 731 runs, 101.5 ms;  20.0 us: 164 + 659 runs, 104.0 ms;  1.00 ms: 22 + 88 runs, 128.2 ms
   H100: flush 80.1 us;  5.0 us: 293 + 1,174 runs, 101.8 ms;  20.0 us: 249 + 998 runs, 105.4 ms;  1.00 ms: 23 + 92 runs, 128.8 ms
   B200: flush 34.9 us;  5.0 us: 627 + 2,508 runs, 103.3 ms;  20.0 us: 455 + 1,822 runs, 109.4 ms;  1.00 ms: 24 + 96 runs, 129.5 ms
   do_bench itself on the model H100 (jitter 1%, 1 run in 100 slowed by half; times are the model's):
   add, fp32, n = 2^18: roofline 0.9 us; formula 308 warm-up + 1,233 timed runs, model 308 + 1,233
      mean 0.943 us, median 0.939, p20 0.931, p80 0.948, min 0.910, max 1.430; mean / median 1.0043
      GPU time 100.5 ms, 98.7% of it flushing
      without the flush: median 0.335 us, 2.81 times faster, 372,977 launches
   add, fp32, n = 2^20: roofline 3.8 us; formula 298 warm-up + 1,192 timed runs, model 298 + 1,192
      mean 3.774 us, median 3.757, p20 3.723, p80 3.791, min 3.642, max 5.720; mean / median 1.0044
      GPU time 100.8 ms, 95.1% of it flushing
      without the flush: median 1.339 us, 2.81 times faster, 93,248 launches
   add, fp32, n = 2^26: roofline 240.4 us; formula 77 warm-up + 311 timed runs, model 77 + 311
      mean 242.260 us, median 240.463, p20 238.419, p80 242.475, min 233.376, max 363.487; mean / median 1.0075
      GPU time 120.8 ms, 21.0% of it flushing
      without the flush: median 240.363 us, 1.00 times faster, 524 launches
   matmul 4,096^3, fp16: roofline 139.0 us; formula 114 warm-up + 456 timed runs, model 113 + 455
      mean 139.630 us, median 138.864, p20 137.711, p80 140.133, min 134.913, max 210.129; mean / median 1.0055
      GPU time 117.1 ms, 31.5% of it flushing
      without the flush: median 138.957 us, 1.00 times faster, 903 launches

4. Eight recorded timings (ms) through do_bench's own statistics
   quantiles (0.5, 0.2, 0.8): [0.1045, 0.1034, 0.1084]
   return_mode='mean': 0.123125
   return_mode='median': 0.104500
   return_mode='min': 0.103000
   return_mode='max': 0.250000
   without the outlier: mean 0.105000, median 0.104000

5. Autotuning's cost: do_bench per configuration and key
   H100, a kernel of 5.0 us: 0.102 s of GPU time per configuration
   H100, a kernel of 180.0 us: 0.119 s of GPU time per configuration
   H100, a kernel of 2.00 ms: 0.136 s of GPU time per configuration
   model, 8 configurations of a 4,096^3 matmul: 0.962 s of GPU time (formula 0.957 s), 23.1% flushing, 3,458 launches
   chosen: 128 x 256 x 64; the medians it compared (us): 178.2, 187.8, 182.9, 198.7, 210.6, 231.3, 267.4, 278.1
   same key again: 1 launch, the cached configuration's; nothing timed
   a new key (M = 8,192): 3,461 launches; keys cached: [(4096, 'torch.float16'), (8192, 'torch.float16')]
   16 configurations near 180 us: 1.9 s per key, 19 s for ten keys

6. Published measurements against the roofline
   FA-3 ablation: 2,338,609,692,672 FLOPs, 555,810,816 bytes, intensity 4,208; 3.538 ms is 661 TFLOP/s, 66.8% of 989; roofline 2.36 ms; 4.105 ms is 570 TFLOP/s, 4.021 ms 582
   FA-2 forward, A100: 230 of 312 TFLOP/s = 73.7%
   FA-2 forward + backward, H100: 335 of 989 TFLOP/s = 33.9%
   FA-3 forward fp16, H100: 740 of 989 TFLOP/s = 74.8%
   tutorial 03 matmul, A100: 245 of 312 TFLOP/s = 78.5%
   tutorial 03 row-major, A100: 220 of 312 TFLOP/s = 70.5%
   Gluon memcpy, GB200: 6.590 'TB/s' = 6.590 x 2^40 B/s = 7.25 TB/s, 90.6% of 8 TB/s
   Gluon memcpy R=1, GB200: 6.574 'TB/s' = 6.574 x 2^40 B/s = 7.23 TB/s, 90.4% of 8 TB/s
   Gluon add, warp-specialised, GB200: 5.980 'TB/s' = 5.980 x 2^40 B/s = 6.58 TB/s, 82.2% of 8 TB/s
   H100 streaming probe: 3.0 TB/s = 89.6% of 3.35 TB/s
   B200 streaming probe: 6.72 TB/s = 87.3% of 7.7 TB/s
   decode GEMM, bf16, M = 32, K = 4,096, N = 28,672 on a B200: 236,978,176 bytes, 7,516,192,768 FLOPs, intensity 31.7, memory-bound, roofline 30.8 us
      streaming 36.73 us: 6.45 TB/s, 83.8% of the roofline; hot 36.28 us: 84.8%
   NVFP4 gate-up weights and scales 66,060,288 bytes: hot 7.09 us = 9.32 TB/s, streaming 12.64 us = 5.23 TB/s; HBM roofline 8.6 us
   peaks from clocks: A100 108 x 2,048 x 1,410 MHz = 311.9 TFLOP/s; H100 132 x 4,096 x 1,830 MHz = 989.4
   triton.testing.set_gpu_clock() defaults (1,350 and 1,215 MHz): 298.6 TFLOP/s and 1555.2 GB/s
```
:::

Every prediction follows from the counters and the three GPUs' peaks. Of the thirteen rows, the eight memory-bound kernels differ only in their bytes, and the B200's floor is 2.3 times lower than the H100's for each of them; the matrix product and the attention passes are compute-bound on every GPU, their intensities 2.7 to 13 times the ridge. Run against the model, Triton's own `do_bench` chose the run counts the formula gives, one fewer where its five-run estimate came out high, spent almost all of its 100 ms flushing when the kernel was short, and reported means 0.4% to 0.8% above its medians. Without the flush, the kernels that fit in the model's L2 looked 2.81 times faster and the others did not change: 2.81 is the model's L2 bandwidth over its HBM bandwidth, 9.4 over 3.35 TB/s, where Li and others measured 1.78 for a real product whose weights fit in a B200's L2. The autotuner on the model spent the GPU time the formula predicts, cached its choice for the key and tuned again for a new one. None of this says how fast the series' kernels run on your GPU: that is what the harness above is for, and the fractions it prints are the numbers to compare with the table of published ones.

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 6](../ai-systems/module_06_EN.html#timers) explains synchronisation, warm-up and repeated runs for any timing, [summarises them with medians and paired intervals](../ai-systems/module_06_EN.html#variation) and [turns a step time into MFU](../ai-systems/module_06_EN.html#mfu), useful model FLOP/s as a fraction of peak compute; [its Module 4](../ai-systems/module_04_EN.html#occupancy) defines the occupancy that Nsight Compute reports. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#measure) measures a training step's throughput and MFU and counts FLOPs as PaLM does. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) derives the roofline and its ridge, and [its Module 18](../ai-maths/module_18_EN.html#paired) the paired comparisons behind a speed-up's interval. In this series, Module 3 computes theoretical occupancy and keeps line information out of printed PTX, Module 4 autotunes the matmul with a cost model in place of the GPU's clock, Modules 7 and 8 write the attention passes whose floors the table gives, Module 10 puts kernels inside PyTorch and `torch.compile`, Module 11 turns to FP8 and Blackwell, and Module 12 benchmarks the 124M model with the series' kernels.

## Exercises {#exercises}

:::: exercise `do_bench` on an A100 {#ex-9-1} ★
(a) How long does `do_bench`'s flush take on an A100 at its 2,039 GB/s, and how many warm-up and timed runs does it give a kernel of 20 µs? (b) What share of the timed loop's GPU time goes to flushing? (c) For which square fp16 products do $A$, $B$ and $C$ fit together in the A100's 40 MiB L2? Would `do_bench_cudagraph`, which does not flush, flatter a 2,048³ product much?
::: solution
(a) 268,435,456 bytes at 2,039 GB/s take 131.7 µs, so $\hat t=151.7$ µs: $\lfloor25/0.1517\rfloor=164$ warm-up runs and $\lfloor100/0.1517\rfloor=659$ timed runs, as the compute block's part 3 prints. (b) Each timed run is 131.7 µs of flush and 20 µs of kernel: 86.8% of the loop flushes. (c) $6N^2\le41{,}943{,}040$ gives $N\le2{,}643$. A 2,048³ product touches 24 MiB, which fits, so without a flush its inputs might come from L2. But it is compute-bound: at 683 FLOP per byte, far above the A100's ridge of 153, its FLOPs need 55.1 µs at 312 TFLOP/s and its bytes only 12.3 µs at 2,039 GB/s. In this ideal model faster loads leave the compute floor unchanged. Test whether a real implementation behaves that way.
```check
fA_ = Rational(268435456)/(Rational(2039, 1000)*10**12)
rounds(fA_*10**6, "131.7")
eA_ = (fA_ + Rational(20, 10**6))*1000
rounds(eA_*1000, "151.7")
same([floor(25/eA_), floor(100/eA_)], [164, 659])
rounds(fA_/(fA_ + Rational(20, 10**6))*100, "86.8")
same(floor(sqrt(Rational(40*2**20, 6))), 2643)
same(6*2048**2, 24*2**20)
rounds(Rational(2*2048**3, 6*2048**2), "683")
rounds(Rational(312, Rational(2039, 1000)), "153")
rounds(Rational(2*2048**3, 312*10**12)*10**6, "55.1")
rounds(Rational(6*2048**2)/(Rational(2039, 1000)*10**12)*10**6, "12.3")
```
:::
::::

:::: exercise Units of a bandwidth {#ex-9-2} ★★
Triton's Gluon tutorial 01 copies $2^{31}$ fp32 numbers on a GB200 and prints "Throughput: 666.24 GB/s", computing gigabytes as the bytes shifted right by 30 bits; tutorial 02's best copy prints "6.590 TB/s", the bytes divided by $2^{40}$. (a) Convert both to decimal units and to fractions of the 8 TB/s the tutorials cite. (b) Triton's vector-add tutorial computes GB/s as $3\,n\,e\times10^{-9}$ divided by the time in seconds, and `triton.testing.get_dram_gbps` computes a GPU's peak from its memory clock and bus width in decimal GB/s. Which convention can be divided by a data sheet's peak? (c) Why are the two copies so far apart?
::: solution
(a) The first copy reads and writes $2\times2^{31}\times4=17{,}179{,}869{,}184$ bytes, 16 GiB. 666.24 GiB/s is $666.24\times2^{30}\approx 715.4\times10^9$ bytes per second, 8.9% of 8 TB/s. The second, $6.590\times2^{40}$ bytes per second, is 7.25 TB/s, 90.6%. (b) Decimal units, as in the vector-add tutorial and `get_dram_gbps`; a binary figure must first be multiplied by $2^{30}/10^9\approx 1.074$ or $2^{40}/10^{12}\approx 1.100$, or it understates the fraction by 7% or 9%. (c) Not the units. The first kernel runs one warp per program and loops over its block an element at a time, as the tutorial says next ("each CTA copies 1 element at a time"); the second loads and stores whole tiles in a layout chosen for them (tutorial 02). The roofline is the same for both, and the fraction says how far each is from it.
```check
same(2*2**31*4, 17179869184)
same(Rational(17179869184, 2**30), 16)
rounds(Rational(66624, 100)*2**30/10**9, "715.4")
rounds(Rational(66624, 100)*2**30/(8*10**12)*100, "8.9")
rounds(Rational(6590, 1000)*2**40/10**12, "7.25")
rounds(Rational(6590, 1000)*2**40/(8*10**12)*100, "90.6")
rounds(Rational(2**30, 10**9), "1.074")
rounds(Rational(2**40, 10**12), "1.100")
rounds((1 - Rational(10**9, 2**30))*100, "7")
rounds((1 - Rational(10**12, 2**40))*100, "9")
```
:::
::::

:::: exercise When noise picks the configuration {#ex-9-3} ★★★
Two configurations of the 4,096³ product take 178.2 µs and $178.2(1+\delta)$ µs on an H100. (a) How many timed runs does `do_bench` give each? (b) If every run is the true time times an independent lognormal factor with log mean zero and log standard deviation $\sigma=1\%$, the median of $n$ runs has a relative standard error of about $1.2533\,\sigma/\sqrt n$. For which $\delta$ does the slower configuration win 5% of tunings? (c) Simulate 400 tunings at $\delta$ of 0.05%, 0.1%, 0.15% and 0.5% and compare. (d) Suppose the GPU's clock falls by 1% between the two configurations' timings, as when a compute-bound kernel heats the GPU. What happens when the second configuration is truly 0.5% faster, and what would fix it?
::: solution
(a) The first gets $\lfloor100/0.2583\rfloor=387$ timed runs in the ideal model. With $u=2^{28}/(3.35\times10^6)$ µs for the flush, the second gets $\lfloor100000/(u+178.2(1+\delta))\rfloor$, or 386, 386, 386 and 385 for the four gaps. The simulation holds both counts at 387 to isolate timing noise. (b) The relative standard error is $1.2533\times1\%/\sqrt{387}\approx0.064\%$ per median. The standard error of the log ratio is about $\sqrt2$ times that, 0.090%. For small gaps, $\log(1+\delta)\approx\delta$. A one-sided normal tail of 5% therefore gives $\delta\approx1.645\times0.090\%=0.148\%$. (c) The slower configuration won 30.0%, 11.0%, 4.2% and 0% of the 400 tunings, against predictions of 28.9%, 13.4%, 4.8% and 0.0%. At a win rate near 13%, simulation noise is about 2 percentage points. The threshold scales as $1/\sqrt n$. Passing a `do_bench` with `rep=400` to `triton.autotune` as its `do_bench` roughly halves it. (d) A 1% clock drop increases compute time by about 1% (the simulation uses a factor of 1.01), erasing the second configuration’s 0.5% advantage. It lost every simulated tuning. More repeats cannot remove systematic drift. Interleave the configurations and vary their order.
```python
import math
import statistics

import numpy as np

rng = np.random.default_rng(9)
true_us, sigma, n = 178.2, 0.01, math.floor(100 / ((268435456 / 3.35e12 + 178.2e-6) * 1e3))
print(f"timed runs per configuration: {n}")
se = 1.2533 * sigma / math.sqrt(n)
print(f"standard error of a median {se:.3%}, of a difference {se * math.sqrt(2):.3%}; "
      f"5% wrong at delta = {1.645 * se * math.sqrt(2):.3%}")


def wrong_choices(delta, clock_drop=0.0, tunings=400):
    """Share of tunings in which the autotuner keeps the slower configuration: config 0 takes true_us,
    config 1 true_us * (1 + delta), timed second, while the clock is clock_drop lower."""
    wrong = 0
    for _ in range(tunings):
        t0 = true_us * np.exp(rng.normal(0, sigma, n))
        t1 = true_us * (1 + delta) * (1 + clock_drop) * np.exp(rng.normal(0, sigma, n))
        first_wins = statistics.median(t0) <= statistics.median(t1)
        wrong += first_wins if delta < 0 else not first_wins
    return wrong / tunings


for delta in (0.0005, 0.001, 0.0015, 0.005):
    z = delta / (se * math.sqrt(2))
    normal = 0.5 * math.erfc(z / math.sqrt(2))
    print(f"delta {delta:.2%}: slower kept in {wrong_choices(delta):.1%} of 400 tunings (normal approximation {normal:.1%})")
print(f"second truly 0.5% faster, clock 1% lower while it is timed: slower kept in {wrong_choices(-0.005, 0.01):.0%}")
```
```output
timed runs per configuration: 387
standard error of a median 0.064%, of a difference 0.090%; 5% wrong at delta = 0.148%
delta 0.05%: slower kept in 30.0% of 400 tunings (normal approximation 28.9%)
delta 0.10%: slower kept in 11.0% of 400 tunings (normal approximation 13.4%)
delta 0.15%: slower kept in 4.2% of 400 tunings (normal approximation 4.8%)
delta 0.50%: slower kept in 0.0% of 400 tunings (normal approximation 0.0%)
second truly 0.5% faster, clock 1% lower while it is timed: slower kept in 100%
```
```check
e9_ = (Rational(268435456)/(Rational(335, 100)*10**12) + Rational(1782, 10**7))*1000
rounds(e9_*1000, "258.3")
same(floor(100/e9_), 387)
se9_ = Rational(12533, 10000)*Rational(1, 100)/sqrt(387)
rounds(se9_*100, "0.064")
rounds(se9_*sqrt(2)*100, "0.090")
rounds(Rational(1645, 1000)*se9_*sqrt(2)*100, "0.148")
same(sqrt(Rational(400, 100)), 2)
rounds(sqrt(Rational(13, 100)*Rational(87, 100)/400)*100, "2")
holds(Rational(1, 100) > Rational(5, 1000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does `triton.testing.do_bench(fn)` return with no other arguments?
- [ ] The median of 100 timed runs after 25 warm-up runs
- [x] The mean kernel-call time in milliseconds after warm-up, with run counts estimated from 25 ms and 100 ms budgets including the flush
- [ ] The fastest of the timed runs
> `warmup` and `rep` are milliseconds, and `return_mode` defaults to `"mean"`. Ask for `quantiles=[0.5, 0.2, 0.8]` or `return_mode="median"` to reduce sensitivity to a slow run.

? A kernel whose tensors total 12 MiB looks much faster under `do_bench_cudagraph` than under `do_bench` on an H100. The likeliest reason?
- [ ] CUDA graphs make kernels run faster
- [x] `do_bench_cudagraph` does not flush the L2, and 12 MiB fits in the H100's 50 MiB, so its runs may read their inputs from L2
- [ ] `do_bench` includes the compile in its first timed run
> `do_bench` zeroes 256 MiB before every timed run and compiles in a call before any timing. A CUDA graph also amortises submission overhead, which matters for kernels shorter than their launch.

? A memory-bound kernel must move 1.0 GB and takes 0.37 ms on an H100. How good is that?
- [ ] Poor: 2.7 TB/s is a tiny fraction of 989 TFLOP/s
- [x] About 81% of its roofline, close to the 87% to 90% that streaming probes reach, so there is little left to gain
- [ ] Impossible: no kernel can move data that fast
> 1.0 GB in 0.37 ms is 2.70 TB/s against 3.35 TB/s. A memory-bound kernel is judged by bandwidth, not FLOP/s.
```
