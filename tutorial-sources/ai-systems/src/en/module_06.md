---
title: Measuring performance honestly
part: 2
minutes: 75
needs: Module 5; standard errors (Maths for AI 18)
lead: Time code so that the numbers mean something, and turn a step time into model FLOPs utilisation.
goals:
  - Avoid three common timing errors (no warm-up, no synchronisation of asynchronous GPU work, single runs)
  - Summarise repeated timings with a median and an interval for a speed-up
  - Compute MFU from a measured step time, and read a profile
---

## What a timer measures {#timers}

`time.perf_counter()` reads a wall clock: it measures elapsed time, including any time spent waiting. `time.process_time()` counts the CPU time of the process, summed over its threads, and excludes waiting. For a NumPy matrix product that runs on four cores, CPU time is about four times the wall time; for a program that waits on a disk, it is far less. Which one you want depends on the question, but for "how long will this take" it is the wall clock.

Three mistakes spoil most measurements.

- **No warm-up.** The first runs pay one-off costs: memory touched for the first time, cold caches, lazy initialisation, and compilation, by `torch.compile` or by cuDNN choosing algorithms. Run the code a few times before timing it, and say so. Warming up can also flatter a kernel: repeated calls on the same inputs keep them in the 50 MB L2 cache, so tools such as Triton's `do_bench` clear the cache between calls; a kernel of a few microseconds is better timed as many calls between two synchronisations.
- **Timing asynchronous work.** PyTorch queues GPU kernels and returns at once. A timer around a call measures the launch, a few microseconds, not the kernel, and the kernel's time turns up later in whatever call next waits for the GPU. Call `torch.cuda.synchronize()` before reading the clock each time, or record CUDA events on the stream.
- **Single runs.** Timings vary with other processes, clock-frequency changes, interrupts and caches. Repeat, and report a summary with its spread.

::: example Timing a launch
A matrix product takes 5 ms on the GPU, and its launch returns after 20 μs. A timer that does not synchronise reports 0.02 ms, a time 250 times too short, and the next `.item()` or `print` of a result appears to take 5 ms.
```check
same(Rational(5, Rational(2, 100)), 250)
```
:::

This is the timing pattern on a GPU. It falls back to the CPU, where synchronising is unnecessary. It needs PyTorch and was not run for this page.

```python norun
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
times.sort()
print(f"median {1000 * times[len(times) // 2]:.2f} ms over {len(times)} runs on {device}")
```

## Variation {#variation}

Repeated timings form a distribution, often with a long tail of slow runs caused by something else on the machine. The **median** is a better summary than the mean, which one interrupted run can pull far off, and the **interquartile range**, from the 25th to the 75th percentile, shows the spread.

To compare two versions, run them in alternating pairs, A B, B A, A B, …, so that a slow period of the machine affects both and neither always runs first, and take the ratio of each pair. The ratios of the pairs, rather than the two separate averages, are what to summarise. An interval for the speed-up comes from resampling the pairs (a **bootstrap**), or, for roughly normal log ratios, from a $t$ interval for their mean, exponentiated back: the paired standard error of [Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html#paired), with Student's $t$ for $n-1$ degrees of freedom in place of 1.96 ([Mathematical Foundations, Module 26](../math/module_26_EN.html#s1)). If the interval includes 1, the measurements do not show a speed-up.

::: compute Summarising timings
Twenty-three paired calls of two versions of a kernel, A and B, are simulated, while the machine drifts and slows both alike; the first three calls of each paid for warm-up, and one call of A was slowed by another process. Version B is in fact 1.25 times faster. Summarise the timings, then estimate the speed-up with a bootstrap interval for the median paired ratio.
```python
import numpy as np

rng = np.random.default_rng(6)
runs = 23
slow = np.exp(0.15 * np.sin(np.arange(runs) / 3))  # the machine drifts, slowing both alike
a = 12.0 * slow * np.exp(rng.normal(0, 0.03, runs))  # version A, milliseconds per call
b = 9.6 * slow * np.exp(rng.normal(0, 0.03, runs))   # version B
a[:3] *= (3.0, 1.6, 1.2)                           # the first calls pay for warm-up
b[:3] *= (3.2, 1.5, 1.1)
a[10] *= 1.8                                       # something else ran during one call of A

print(f"first calls only: A {a[0]:.1f} ms, B {b[0]:.1f} ms, speed-up {a[0] / b[0]:.2f}")
a, b = a[3:], b[3:]                                # drop the warm-up calls
for name, t in (("A", a), ("B", b)):
    q1, q3 = np.percentile(t, [25, 75])
    print(f"{name}: mean {t.mean():.2f} ms, median {np.median(t):.2f} ms, interquartile range {q1:.2f} to {q3:.2f} ms")
print(f"speed-up from the means {a.mean() / b.mean():.3f}, from the medians {np.median(a) / np.median(b):.3f}")
logs = np.log(a / b)                               # one ratio per pair of calls
boot = [np.exp(np.median(rng.choice(logs, logs.size))) for _ in range(10000)]
low, high = np.percentile(boot, [2.5, 97.5])
print(f"paired speed-up {np.exp(np.median(logs)):.3f}, 95% bootstrap interval {low:.3f} to {high:.3f}")
unpaired = [np.median(rng.choice(a, a.size)) / np.median(rng.choice(b, b.size)) for _ in range(10000)]
low, high = np.percentile(unpaired, [2.5, 97.5])
print(f"resampling A and B separately instead: {low:.3f} to {high:.3f}")
```
```output
first calls only: A 37.2 ms, B 31.0 ms, speed-up 1.20
A: mean 12.77 ms, median 12.53 ms, interquartile range 10.98 to 13.77 ms
B: mean 9.82 ms, median 9.92 ms, interquartile range 8.56 to 10.80 ms
speed-up from the means 1.301, from the medians 1.263
paired speed-up 1.255, 95% bootstrap interval 1.234 to 1.285
resampling A and B separately instead: 1.110 to 1.447
```
:::

The first calls alone suggest 1.20, and the means 1.30, pulled up by the one interrupted call of A. The median of the paired ratios is 1.255, with an interval from 1.23 to 1.29 that contains the true 1.25. The drift moves both versions together and cancels in each ratio; resampling A and B separately gives an interval from 1.11 to 1.45, more than six times wider.

The same habits on any computer, with NumPy:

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

On one machine with four cores, two runs of this script gave medians of 90.2 and 80.2 ms, with CPU time four times the wall time and about 180 to 200 GFLOP/s. The difference between the two runs of the same script is itself the lesson: compare versions within one session, alternately, never against a number from yesterday.

## Utilisation {#mfu}

**Model FLOPs utilisation** (MFU), defined, with hardware FLOPs utilisation, in [AI Module 8](../ai/module_08_EN.html#s1) and used for serving in [AI Module 10](../ai/module_10_EN.html#s1), divides the FLOPs a model needs per second by the hardware's peak:
$$
{\rm MFU}=\frac{\text{model FLOPs per step}/\text{step time}}{\text{number of devices}\times\text{peak FLOP/s}}.
$$
For training, the model FLOPs per step are usually estimated with the $6ND$ shortcut, about 6 FLOPs per parameter per token, which leaves out attention's own cost, as AI Module 6 notes. **Hardware FLOPs utilisation** counts all the FLOPs the GPUs actually run, including recomputation for activation checkpointing, so it is higher than MFU for the same step. Well-tuned large training runs typically report an MFU of 35 to 50%.

A **profile** shows where the rest goes. A profiler such as `torch.profiler` or NVIDIA Nsight Systems draws a timeline of the kernels on each GPU stream, the CPU calls that launched them, copies and communication. The common findings: gaps between kernels, when the CPU cannot launch work fast enough; many small kernels, which fusion would merge (Module 5); communication that waits on the critical path instead of overlapping with computation (Module 8); and a GPU idling while the data pipeline catches up (Module 3).

::: example Reading a timeline
A profile of one 500 ms step shows kernels running for 340 ms, 100 ms of gaps between short kernels, and a 60 ms all-reduce after the last kernel. The kernels fill 68% of the step; if they reach 60% of peak while they run, the MFU is about 41%. Fusing the short kernels, or capturing them in a CUDA graph, can win back up to 20% of the step; overlapping the all-reduce, up to 12%. For one kernel, NVIDIA Nsight Compute reports the sectors per request and the achieved occupancy of Module 4.
```check
same(340 + 100 + 60, 500)
rounds(Rational(340, 500)*Rational(60, 100), "0.41")
same([Rational(100, 500), Rational(60, 500)], [Rational(1, 5), Rational(3, 25)])
```
:::

::: example Forty per cent
A 7-billion-parameter model trains on a million tokens per step on 64 H100s. With the $6ND$ shortcut one step needs $6\times7\times10^9\times10^6=4.2\times10^{16}$ FLOPs. A measured step of 1.66 s achieves $2.53\times10^{16}$ FLOP/s, against a peak of $64\times989\times10^{12}=6.33\times10^{16}$: an MFU of 40%.
```check
C = 6*7*10**9*10**6
rounds(C, "4.2e16")
rounds(C/Rational(166, 100), "2.53e16")
rounds(64*989*10**12, "6.33e16")
rounds(C/Rational(166, 100)/(64*989*10**12), "0.40")
```
:::

## Elsewhere on this site {#elsewhere}

[AI Module 10](../ai/module_10_EN.html#s12) measures latency with percentiles and load tests, and [Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html#paired) derives paired comparisons and their intervals. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#flops) counts the FLOPs behind MFU. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#measure) measures a training step's tokens per second and MFU this way, counts FLOPs as PaLM does and tells model FLOPs from hardware FLOPs; one published GPT-2 step reads as 42.5% to 49.0% MFU depending on the count. [GPU Kernels with Triton, Module 9](../triton/module_09_EN.html#bench) times a single kernel this way: it reads what `triton.testing.do_bench` does, from a first call that keeps compilation out of the timing to a 256 MiB flush of the L2 before every run, summarises [repeated timings](../triton/module_09_EN.html#variation) by their median rather than the mean `do_bench` returns by default, and [reads each time against the kernel's roofline](../triton/module_09_EN.html#roofline).

## Exercises {#exercises}

:::: exercise MFU from a step time {#ex-6-1} ★
A 13-billion-parameter model trains on 2 million tokens per step on 128 H100s, and a step takes 2.5 s. What is its MFU?
::: solution
The step needs $6\times13\times10^9\times2\times10^6=1.56\times10^{17}$ FLOPs, achieved at $6.24\times10^{16}$ FLOP/s, against a peak of $128\times989\times10^{12}\approx1.27\times10^{17}$: an MFU of about 49%.
```check
C = 6*13*10**9*2*10**6
rounds(C, "1.56e17")
rounds(C/Rational(5, 2)/(128*989*10**12), "0.49")
```
:::
::::

:::: exercise An interval for a speed-up {#ex-6-2} ★★
Sixteen paired runs give log ratios of times, $\ln(t_A/t_B)$, with mean 0.20 and standard deviation 0.08. Give the speed-up and a 95% interval for it, using $t_{0.975,15}=2.131$, Student's $t$ quantile for 15 degrees of freedom.
::: solution
The standard error of the mean log ratio is $0.08/\sqrt{16}=0.02$, so the interval for the mean is $0.20\pm2.131\times0.02=0.20\pm0.043$, from 0.157 to 0.243. Exponentiating gives a speed-up of $e^{0.20}\approx1.22$ with an interval from 1.17 to 1.27.
```check
se = Rational(8, 100)/4
rounds(Rational(2131, 1000)*se, "0.043")
rounds(exp(Rational(1, 5)), "1.22")
rounds(exp(Rational(1, 5) - Rational(2131, 1000)*se), "1.17")
rounds(exp(Rational(1, 5) + Rational(2131, 1000)*se), "1.27")
```
:::
::::

:::: exercise One step can mislead {#ex-6-3} ★★★
A training step accumulates gradients over 4 micro-batches of 400 ms each, and only after the last one all-reduces the gradients, which adds 300 ms that is not overlapped. An engineer profiles the first micro-batch and multiplies by 4. By how much does that overestimate the MFU?
::: solution
The estimate is $4\times400=1.6$ s per step; the true step is $1.6+0.3=1.9$ s. MFU is inversely proportional to the step time, so the estimate is $1.9/1.6\approx1.19$ times the true value, 19% too high. A profile must cover whole steps, and several of them, since work such as communication, checkpoints and evaluation does not happen in every micro-batch or every step.
```check
rounds(Rational(19, 10)/Rational(16, 10), "1.19")
```
:::
::::

## Check yourself {#quiz}

```quiz
? A GPU kernel launched from PyTorch is timed with `time.perf_counter()` and no synchronisation. What is measured?
- [x] Mostly the launch, not the kernel
- [ ] The kernel exactly
- [ ] The kernel plus its launch
> PyTorch queues GPU work and returns at once; synchronise before reading the clock.

? Ten timings include one run slowed by another process. Which summary best describes a typical run and how much runs vary?
- [ ] The mean
- [x] The median, with the interquartile range
- [ ] The fastest run alone
> The median ignores a single outlier; the interquartile range shows the spread.

? What does MFU divide by the hardware's peak?
- [ ] The FLOPs the GPUs actually ran, including recomputation
- [x] The model's FLOPs per second, estimated from the model and the step time
- [ ] The memory bandwidth used
> Counting recomputation as well gives hardware FLOPs utilisation instead.
```
