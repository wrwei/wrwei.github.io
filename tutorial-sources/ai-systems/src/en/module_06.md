---
title: Measuring performance honestly
part: 2
minutes: 75
needs: Module 5 and standard errors ([Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html))
lead: Time code so that the numbers mean something, and turn a step time into model FLOPs utilisation.
goals:
  - Avoid three common timing errors (no warm-up, no synchronisation of asynchronous GPU work, single runs)
  - Summarise repeated timings with a median and an interval for a speed-up
  - Compute MFU from a measured step time, and read a profile
---

## What a timer measures {#timers}

Use differences between readings of [`time.perf_counter()`](https://docs.python.org/3/library/time.html#time.perf_counter) to measure elapsed (wall) time, including waits. [`time.process_time()`](https://docs.python.org/3/library/time.html#time.process_time) adds up user and system CPU time for the process across its threads. Time asleep does not count, but a busy wait does. A NumPy matrix product keeping four cores busy can use about four CPU seconds per elapsed second. A program blocked on a disk can use very little. For “how long will this take?” use elapsed time.

Watch for three common mistakes.

- **Skipping warm-up.** First calls may include lazy initialisation, page faults, compilation or algorithm selection. Warm up before measuring steady state. If startup matters, time it separately. Reusing small inputs can also leave them in L2. Match the cache conditions to the question. For example, [Triton 3.9.0's `do_bench`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py) calls a cache routine before each timed repetition. Its [NVIDIA backend](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/driver.py) zeros a 256 MiB buffer to encourage eviction. This does not guarantee a cold cache.
- **Stopping the clock before the work finishes.** [PyTorch normally queues GPU work asynchronously](https://docs.pytorch.org/docs/2.16/notes/cuda.html#asynchronous-execution). For an isolated call on one GPU, run `torch.cuda.synchronize()` before starting the host clock and again before stopping it. This waits for earlier work in all streams on the selected device and includes host launch costs in the timed interval. Alternatively, record two timing-enabled [CUDA events](https://docs.pytorch.org/docs/2.16/generated/torch.cuda.Event.html) around the work on its stream and wait for the end event before reading elapsed time. Work on other streams needs explicit dependencies. For short kernels, time a batch of launches and divide by its size to estimate time per call at steady throughput.
- **Single runs.** Timings vary with other processes, clock-frequency changes, interrupts and caches. Repeat, and report a summary with its spread.

::: example Timing a launch
Suppose a matrix product takes 5 ms on the GPU and the host call returns after 20 μs. A host timer that stops there reports 0.02 ms, just 1/250 of the device time. Immediately reading one entry with `result[0, 0].item()` may then appear to take about 5 ms because it waits for the product.
```check
same(Rational(5, Rational(2, 100)), 250)
```
:::

This optional PyTorch example measures isolated calls including result allocation. It falls back to the CPU, where this matrix product completes before the call returns. One synchronisation after warm-up and one after each timed call also leave the device ready for the next start, assuming no other work is submitted.

```python norun
import statistics
import time

import torch

device = "cuda" if torch.cuda.is_available() else "cpu"
A = torch.randn(4096, 4096, device=device, dtype=torch.float32)


def sync():
    if device == "cuda":
        torch.cuda.synchronize()             # wait until the queued kernels have finished


for _ in range(3):                           # warm up
    A @ A
sync()
times = []
for _ in range(20):
    start = time.perf_counter()
    A @ A
    sync()
    times.append(time.perf_counter() - start)
print(f"median {1000 * statistics.median(times):.2f} ms over {len(times)} runs on {device}")
```

## Variation {#variation}

An interruption can pull the mean far above the typical time. The **median** is less sensitive to isolated extremes. For 20 sorted times it is the average of the 10th and 11th. The 25th and 75th percentiles $Q_1$ and $Q_3$ bracket the middle half. Their difference $Q_3-Q_1$ is the **interquartile range** (IQR). Keep the mean if you need expected total cost, and inspect high percentiles if slow requests matter.

To compare A and B, pair calls close together on the same workload. Randomise or alternate the order, A B, B A, …, so neither always runs first. The speed-up of B over A is $r_i=t_{A,i}/t_{B,i}$ for pair $i$. A ratio above 1 favours B. Decide what to estimate. The median of these ratios describes a typical paired speed-up. Dividing the two medians answers a different question, as the lab shows.

For a **paired bootstrap**, [resample whole pairs](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html) with replacement, recompute the chosen statistic and take its 2.5th and 97.5th bootstrap percentiles for an approximate 95% interval. The pairs should be independent and representative. If consecutive pairs share lasting effects, collect independent sessions and resample by session. A small or highly dependent sample can give a misleading interval.

For the geometric mean speed-up, use $z_i=\ln r_i$. With independent, approximately normal log ratios, form a [Student interval](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm) for their mean, $\bar z\pm t_{0.975,n-1}s_z/\sqrt n$, where $s_z$ is the sample standard deviation across $n$ pairs. Exponentiate both endpoints. See the paired standard error in [Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html#paired) and the interval in [Mathematical Foundations, Module 26](../math/module_26_EN.html#s1). An interval containing 1 is compatible with no speed-up.

::: compute Summarising timings
Simulate 23 pairs of calls with a common multiplicative drift and a baseline speed-up of $12/9.6=1.25$. Set aside three warm-up pairs. One later call of A is interrupted. Estimate the median paired ratio, then compare two ways of resampling the **same** statistic, the ratio of medians. The drift and interruption are scripted. These intervals illustrate the method. Checking their coverage would require repeated experiments.
```python
import numpy as np

rng = np.random.default_rng(6)
runs = 23
slow = np.exp(0.15 * np.sin(np.arange(runs) / 3))  # shared drift
a = 12.0 * slow * np.exp(rng.normal(0, 0.03, runs))  # version A, milliseconds per call
b = 9.6 * slow * np.exp(rng.normal(0, 0.03, runs))   # version B
a[:3] *= (3.0, 1.6, 1.2)                           # the first calls pay for warm-up
b[:3] *= (3.2, 1.5, 1.1)
a[10] *= 1.8                                       # something else ran during one call of A

print(f"first calls only: A {a[0]:.1f} ms, B {b[0]:.1f} ms, speed-up {a[0] / b[0]:.2f}")
a, b = a[3:], b[3:]                                # drop the warm-up calls
for name, t in (("A", a), ("B", b)):
    q1, q3 = np.percentile(t, [25, 75])
    print(f"{name}: mean {t.mean():.2f} ms, median {np.median(t):.2f} ms,"
          f" Q1 {q1:.3f}, Q3 {q3:.3f}, IQR {q3-q1:.3f} ms")
print(f"ratio of means {a.mean() / b.mean():.3f}, ratio of medians {np.median(a) / np.median(b):.3f}")
draw = rng.integers(a.size, size=(10000, a.size))
other = rng.integers(b.size, size=draw.shape)
assert np.all(a > 0) and np.all(b > 0)
r = a / b
assert r.shape == (20,)
boot = np.median(r[draw], axis=1)
low, high = np.percentile(boot, [2.5, 97.5])
print(f"median ratio {np.median(r):.3f}, 95% bootstrap interval {low:.3f} to {high:.3f}")
for method, idx in (("paired", draw), ("independent", other)):
    samples = np.median(a[draw], axis=1) / np.median(b[idx], axis=1)
    lo, hi = np.percentile(samples, [2.5, 97.5])
    print(f"ratio of medians ({method}): {lo:.3f} to {hi:.3f}")
```
```output
first calls only: A 37.2 ms, B 31.0 ms, speed-up 1.20
A: mean 12.77 ms, median 12.53 ms, Q1 10.980, Q3 13.773, IQR 2.793 ms
B: mean 9.82 ms, median 9.92 ms, Q1 8.560, Q3 10.805, IQR 2.245 ms
ratio of means 1.301, ratio of medians 1.263
median ratio 1.255, 95% bootstrap interval 1.234 to 1.285
ratio of medians (paired): 1.201 to 1.356
ratio of medians (independent): 1.107 to 1.446
```
:::

The first calls suggest 1.20. The interrupted call of A pulls the ratio of means up to 1.301. The common drift cancels in each pair's ratio. Their median is 1.255, with an interval of 1.234 to 1.285 that includes 1.25.

The ratio of medians is 1.263. For this statistic `draw` selects matching times for both versions, while `other` breaks their pairing. Breaking the pairing loses information about shared conditions. Here the interval widens by a factor of about $0.339/0.155\approx2.2$. The effect depends on the correlation within pairs.

This optional NumPy experiment compares elapsed and CPU time. Record the hardware, NumPy version, BLAS library and thread count alongside your results.

```python norun
import statistics
import time

import numpy as np

rng = np.random.default_rng(0)
A, B = rng.standard_normal((2000, 2000)), rng.standard_normal((2000, 2000))

walls, cpus = [], []
for _ in range(12):
    w, c = time.perf_counter(), time.process_time()
    A @ B
    walls.append(time.perf_counter() - w)
    cpus.append(time.process_time() - c)

print(f"first run   {1000 * walls[0]:6.1f} ms wall, {1000 * cpus[0]:6.1f} ms of CPU time")
later = walls[2:]                            # drop two warm-up runs
print(f"later runs  median {1000 * statistics.median(later):6.1f} ms wall,"
      f" range {1000 * min(later):.1f} to {1000 * max(later):.1f} ms,"
      f" CPU time / wall time {statistics.median(c / w for c, w in zip(cpus[2:], later)):.1f}")
print(f"rate        {2 * 2000 ** 3 / statistics.median(later) / 1e9:6.1f} GFLOP/s")
```

On one four-core machine, two sessions gave medians of 90.2 and 80.2 ms. CPU time was about four times elapsed time. Dividing the conventional $2\times2000^3$ FLOPs by each median gives 177 and 200 GFLOP/s. Even the same script can vary between sessions. Compare versions within sessions and repeat across sessions.

## Utilisation {#mfu}

For a training step let $C$ be the model FLOPs across all devices and $t$ the elapsed seconds for the complete step. Suppose there are $g$ identical devices, each with a peak of $P$ FLOP/s for the chosen precision and arithmetic. [PaLM, Section 4.1 and Appendix B](https://arxiv.org/pdf/2204.02311) defines **model FLOPs utilisation** (MFU). See also [AI Module 8](../ai/module_08_EN.html#s1) and the serving example in [AI Module 10](../ai/module_10_EN.html#s1).
$$
{\rm MFU}=\frac{C/t}{gP}.
$$
For a dense Transformer with $N$ parameters and $D$ tokens **globally** per step, a shortcut is $C\approx6ND$. Each dense weight contributes roughly two FLOPs per token in the forward pass and four in the backward pass. This counts attention projections but omits the products that form attention scores and mix values, which can matter at long sequence lengths. Specify the counting rule, the [device peak](https://www.nvidia.com/en-us/data-center/h100/) and which overheads the timing includes.

MFU excludes extra work such as recomputing activations. **Hardware FLOPs utilisation** (HFU) uses the FLOPs actually executed, including recomputation. If this is the only extra cost, the two figures coincide without recomputation and HFU rises above MFU with it. For example, the PaLM paper reports 46.2% MFU including self-attention and estimates 57.8% HFU for PaLM 540B on TPU v4.

A **profile** helps explain a low MFU. A timeline from [`torch.profiler`](https://docs.pytorch.org/docs/2.16/profiler.html) or NVIDIA Nsight Systems can show GPU streams, kernels, CPU calls, copies and communication. Inspect gaps for slow launches or data stalls (Module 3), groups of small kernels for possible fusion (Module 5), and communication on the critical path (Module 8). A gap in one stream can overlap useful work in another. Count elapsed time on the critical path, avoiding a sum that double counts overlaps.

::: example Reading a timeline
Suppose all devices follow the same timeline. A 500 ms step has three non-overlapping parts, 340 ms of compute kernels, 100 ms of gaps and 60 ms of exposed all-reduce. If the **model** FLOP rate during compute averages 60% of peak, then MFU is $0.68\times0.60=40.8\%$. Kernel time alone gives only the 68% time share.

If all the gaps come from launching short kernels, removing that delay by fusion or CUDA graph replay could save at most 20% of step time, holding everything else fixed. Hiding all the communication would save 12%, but only if independent work can overlap it. For a single kernel, [Nsight Compute](https://docs.nvidia.com/nsight-compute/ProfilingGuide/index.html) reports sectors per request and achieved occupancy (Module 4).
```check
same(340 + 100 + 60, 500)
same(Rational(340, 500)*Rational(60, 100), Rational(408, 1000))
same([Rational(100, 500), Rational(60, 500)], [Rational(1, 5), Rational(3, 25)])
```
:::

::: example Forty per cent
A 7-billion-parameter model trains on a total of one million tokens per step across 64 H100 SXMs in dense bf16. With the $6ND$ shortcut one step needs $6\times7\times10^9\times10^6=4.2\times10^{16}$ FLOPs. A measured step of 1.66 s achieves $2.53\times10^{16}$ FLOP/s, against a peak of $64\times989\times10^{12}\approx6.33\times10^{16}$ FLOP/s, an MFU of 40%.
```check
C = 6*7*10**9*10**6
rounds(C, "4.2e16")
rounds(C/Rational(166, 100), "2.53e16")
rounds(64*989*10**12, "6.33e16")
rounds(C/Rational(166, 100)/(64*989*10**12), "0.40")
```
:::

## Elsewhere on this site {#elsewhere}

[AI Module 10](../ai/module_10_EN.html#s12) measures latency with percentiles and load tests, and [Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html#paired) derives paired comparisons and their intervals. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#flops) counts the FLOPs behind MFU. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#measure) measures a training step's tokens per second and MFU this way, counts FLOPs as PaLM does and tells model FLOPs from hardware FLOPs. One published GPT-2 step reads as 42.5% to 49.0% MFU depending on the count. [GPU Kernels with Triton, Module 9](../triton/module_09_EN.html#bench) explains how to time a single kernel and shows what `triton.testing.do_bench` does, from a first call that keeps compilation out of the timing to a 256 MiB write meant to evict L2 data before each timed call. It summarises [repeated timings](../triton/module_09_EN.html#variation) by their median, explains the default mean returned by `do_bench` and [reads each time against the kernel's roofline](../triton/module_09_EN.html#roofline).

## Exercises {#exercises}

:::: exercise MFU from a step time {#ex-6-1} ★
A 13-billion-parameter model trains in dense bf16 on a total of 2 million tokens per step across 128 H100 SXMs, and a step takes 2.5 s. Estimate its MFU using $6ND$.
::: solution
The step needs $6\times13\times10^9\times2\times10^6=1.56\times10^{17}$ FLOPs, achieved at $6.24\times10^{16}$ FLOP/s, against a peak of $128\times989\times10^{12}\approx1.27\times10^{17}$ FLOP/s, an MFU of about 49%.
```check
C = 6*13*10**9*2*10**6
rounds(C, "1.56e17")
rounds(C/Rational(5, 2), "6.24e16")
rounds(128*989*10**12, "1.27e17")
rounds(C/Rational(5, 2)/(128*989*10**12), "0.49")
```
:::
::::

:::: exercise An interval for a speed-up {#ex-6-2} ★★
Sixteen independent pairs give approximately normal log ratios $\ln(t_A/t_B)$ with mean 0.20 and sample standard deviation 0.08. Estimate the geometric mean speed-up and a 95% interval using the [Student quantile](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3672.htm) $t_{0.975,15}\approx2.131$.
::: solution
The standard error of the mean log ratio is $0.08/\sqrt{16}=0.02$, so the interval for the mean is $0.20\pm2.131\times0.02\approx0.20\pm0.043$, from 0.157 to 0.243. Exponentiating before rounding gives a geometric mean speed-up of $e^{0.20}\approx1.22$ with an interval from 1.17 to 1.27.
```check
se = Rational(8, 100)/4
rounds(Rational(2131, 1000)*se, "0.043")
rounds(Rational(1, 5) - Rational(2131, 1000)*se, "0.157")
rounds(Rational(1, 5) + Rational(2131, 1000)*se, "0.243")
rounds(exp(Rational(1, 5)), "1.22")
rounds(exp(Rational(1, 5) - Rational(2131, 1000)*se), "1.17")
rounds(exp(Rational(1, 5) + Rational(2131, 1000)*se), "1.27")
```
:::
::::

:::: exercise One micro-batch can mislead {#ex-6-3} ★★★
A training step accumulates gradients over four micro-batches of 400 ms each. A final all-reduce adds 300 ms with no overlap. There are no other costs. An engineer measures the first micro-batch and multiplies its time by four. By what percentage does that overestimate MFU?
::: solution
The estimate is $4\times400=1600$ ms, or 1.6 s. The full step takes $1.6+0.3=1.9$ s. For the same model FLOPs the estimated MFU is $1.9/1.6=1.1875$ times the true value, a relative overestimate of 18.75%. Profile several complete steps and state how you account for occasional work such as checkpointing or evaluation.
```check
same(4*400 + 300, 1900)
same(Rational(1900,1600), Rational(11875,10000))
same(100*(Rational(1900,1600)-1), Rational(1875,100))
```
:::
::::

## Check yourself {#quiz}

```quiz
? A warmed-up PyTorch call asynchronously queues a GPU kernel, then returns. With no synchronisation, what does `time.perf_counter()` around the call usually measure?
- [x] Mostly host dispatch and launch time
- [ ] The kernel exactly
- [ ] The kernel plus its launch
> The call can return while the kernel is still running or queued. Synchronise before both clock readings to include completion.

? Ten timings include one run slowed by another process. Which summary best describes a typical run and how much runs vary?
- [ ] The mean
- [x] The median, with the interquartile range
- [ ] The fastest run alone
> The median resists isolated outliers. The interquartile range measures the spread of the middle half.

? What does MFU divide by the hardware's peak?
- [ ] The GPUs' executed FLOPs per second, including recomputation
- [x] The model's FLOPs per second, estimated from the model and the step time
- [ ] The memory bandwidth used
> MFU counts model work. Counting all executed work, including recomputation, gives hardware FLOPs utilisation.
```
