---
title: 诚实地测量性能
part: 2
minutes: 75
needs: 模块 5；标准误（AI 与大语言模型的数学基础模块 18）
lead: 给代码计时，让得到的数字有意义，并把每步时间换算成模型 FLOPs 利用率。
goals:
  - 避免三种常见的计时错误（不预热、不对异步的 GPU 工作做同步、只运行一次）
  - 用中位数概括重复计时的结果，并给出加速比的区间
  - 由测得的每步时间计算 MFU，并解读性能剖析
---

## 计时器测量什么 {#timers}

`time.perf_counter()` 读取的是挂钟时间（wall-clock time）：它测量经过的时间，包括所有等待的时间。`time.process_time()` 统计进程的 CPU 时间（CPU time），对进程的所有线程求和，不包括等待。对于在四个核心上运行的 NumPy 矩阵乘积，CPU 时间约为挂钟时间的四倍；对于等待磁盘的程序，CPU 时间则少得多。该用哪一个取决于问题，但要回答“这要花多长时间”，用的是挂钟时间。

大多数测量都坏在三个错误上。

- **不预热。** 最初几次运行要付出一次性的代价：首次访问的内存、冷缓存、延迟初始化，以及 `torch.compile` 的编译或 cuDNN 的算法选择。计时之前先把代码运行几次，并说明这样做了。预热也可能美化内核的表现：用同样的输入反复调用，会把输入留在 50 MB 的 L2 缓存中，所以 Triton 的 `do_bench` 等工具会在两次调用之间清空缓存；只运行几微秒的内核，最好在两次同步之间连续调用许多次来计时。
- **为异步工作计时。** PyTorch 把 GPU 内核放入队列后立即返回。包住一次调用的计时器测到的是启动，只有几微秒，而不是内核本身；内核的时间稍后会出现在下一个等待 GPU 的调用中。每次读取时钟之前都要调用 `torch.cuda.synchronize()`，或者在流上记录 CUDA 事件。
- **只运行一次。** 计时结果会随其他进程、时钟频率变化、中断和缓存而波动。要重复测量，并报告一个摘要及其离散程度。

::: example 为一次启动计时
一个矩阵乘积在 GPU 上需要 5 ms，它的启动在 20 μs 后返回。不做同步的计时器报告 0.02 ms，短了 250 倍，而下一次对结果调用 `.item()` 或 `print` 看起来要花 5 ms。
```check
same(Rational(5, Rational(2, 100)), 250)
```
:::

下面是在 GPU 上计时的写法。没有 GPU 时它退回到 CPU 上运行，在那里不需要同步。它需要 PyTorch，本页没有运行它。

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

## 波动 {#variation}

重复计时得到的是一个分布，常常带有一条长尾，由机器上其他事情造成的慢速运行组成。**中位数**（median）是比均值更好的摘要，因为一次被打断的运行就能把均值拉偏很远；**四分位距**（interquartile range），即从第 25 百分位数到第 75 百分位数的范围，显示离散程度。

要比较两个版本，就把它们交替成对地运行，A B、B A、A B、……，使机器的一段慢速时期同时影响两者，也没有哪一个总是先运行；再对每一对取比值。要概括的是各对的比值，而不是两个各自的平均值。加速比的区间可以通过**自助法**（bootstrap），即对各对结果重抽样得到；如果对数比大致服从正态分布，也可以先求它们均值的 $t$ 区间，再取指数变换回去：所用的是 [AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html#paired) 中的配对标准误，只是用自由度为 $n-1$ 的 Student $t$ 值代替 1.96（[数学基础，模块 26](../math/module_26_ZH.html#s1)）。如果区间包含 1，这些测量就没有显示出加速。

::: compute 概括计时结果
模拟一个内核的两个版本 A 和 B 的 23 对调用，其间机器状态漂移，使两者同样变慢；每个版本的前三次调用都付出了预热的代价，A 的一次调用被另一个进程拖慢。版本 B 实际上快 1.25 倍。概括这些计时结果，然后用配对比值中位数的自助法区间来估计加速比。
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

只看第一次调用得到 1.20，用均值得到 1.30，后者被 A 那一次被打断的调用拉高了。配对比值的中位数是 1.255，区间从 1.23 到 1.29，包含真实值 1.25。漂移让两个版本一起变化，在每个比值中相互抵消；分别对 A 和 B 重抽样，得到的区间是 1.11 到 1.45，宽了六倍多。

同样的做法在任何计算机上用 NumPy 也适用：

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

在一台四核机器上，这个脚本运行两次，中位数分别为 90.2 ms 和 80.2 ms，CPU 时间是挂钟时间的四倍，速率约为 180 到 200 GFLOP/s。同一个脚本两次运行之间的差异本身就是教训：要在同一次会话中交替比较各个版本，永远不要和昨天的数字比较。

## 利用率 {#mfu}

**模型 FLOPs 利用率**（model FLOPs utilisation，MFU）在 [AI 系列模块 8](../ai/module_08_ZH.html#s1) 中与硬件 FLOPs 利用率一起定义，并在 [AI 系列模块 10](../ai/module_10_ZH.html#s1) 中用于服务。它把模型每秒需要的 FLOPs 除以硬件的峰值：
$$
{\rm MFU}=\frac{\text{每步模型 FLOPs}/\text{每步时间}}{\text{设备数}\times\text{峰值 FLOP/s}}.
$$
训练时，每步的模型 FLOPs 通常用简便公式 $6ND$ 估算，即每个参数每个词元约 6 次 FLOPs；如 AI 系列模块 6 所指出的，它不包括注意力本身的代价。**硬件 FLOPs 利用率**（hardware FLOPs utilisation）统计 GPU 实际运行的全部 FLOPs，包括为激活检查点所做的重算，所以对同一步，它高于 MFU。调优良好的大规模训练通常报告 35% 到 50% 的 MFU。

**性能剖析**（profile）显示其余的部分去了哪里。`torch.profiler` 或 NVIDIA Nsight Systems 这样的性能剖析器会画出一条时间线（timeline），显示每个 GPU 流上的内核、启动它们的 CPU 调用、数据拷贝和通信。常见的发现包括：内核之间的空隙，出现在 CPU 启动工作不够快的时候；许多小内核，融合可以把它们合并（模块 5）；通信在关键路径上等待，而没有与计算重叠（模块 8）；以及数据流水线追赶时 GPU 处于空闲（模块 3）。

::: example 解读一条时间线
对一个 500 ms 的步做性能剖析，显示内核运行了 340 ms，短内核之间有 100 ms 的空隙，最后一个内核之后还有 60 ms 的 all-reduce。内核占这一步的 68%；如果它们运行时达到峰值的 60%，MFU 约为 41%。融合这些短内核，或把它们捕获到一个 CUDA 图中，最多能挽回这一步的 20%；让 all-reduce 重叠起来，最多挽回 12%。对单个内核，NVIDIA Nsight Compute 会报告模块 4 中每次请求的扇区数和实际达到的占用率。
```check
same(340 + 100 + 60, 500)
rounds(Rational(340, 500)*Rational(60, 100), "0.41")
same([Rational(100, 500), Rational(60, 500)], [Rational(1, 5), Rational(3, 25)])
```
:::

::: example 百分之四十
一个 70 亿参数的模型在 64 块 H100 上训练，每步一百万个词元。用简便公式 $6ND$，一步需要 $6\times7\times10^9\times10^6=4.2\times10^{16}$ 次 FLOPs。测得一步为 1.66 s，达到 $2.53\times10^{16}$ FLOP/s，而峰值为 $64\times989\times10^{12}=6.33\times10^{16}$：MFU 为 40%。
```check
C = 6*7*10**9*10**6
rounds(C, "4.2e16")
rounds(C/Rational(166, 100), "2.53e16")
rounds(64*989*10**12, "6.33e16")
rounds(C/Rational(166, 100)/(64*989*10**12), "0.40")
```
:::

## 本站相关内容 {#elsewhere}

[AI 系列模块 10](../ai/module_10_ZH.html#s12) 用百分位数和负载测试测量延迟，[AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html#paired) 推导配对比较及其区间。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#flops) 统计 MFU 背后的 FLOPs。[预训练实战，模块 3](../pretrain/module_03_ZH.html#measure) 按本课的方法测量一个训练步每秒处理的词元数和 MFU，像 PaLM 那样统计 FLOPs，并区分模型 FLOPs 和硬件 FLOPs；同一个已发表的 GPT-2 训练步，按不同的统计方式，MFU 在 42.5% 到 49.0% 之间。[用 Triton 编写 GPU kernel，模块 9](../triton/module_09_ZH.html#bench) 用这种方法给单个内核计时：它读懂 `triton.testing.do_bench` 做了什么，从把编译排除在计时之外的第一次调用，到每次运行前对 L2 做的 256 MiB 清空；它用中位数而不是 `do_bench` 默认返回的均值来概括[重复计时](../triton/module_09_ZH.html#variation)，并[对照内核的屋顶线解读每个时间](../triton/module_09_ZH.html#roofline)。

## 练习 {#exercises}

:::: exercise 由每步时间求 MFU {#ex-6-1} ★
一个 130 亿参数的模型在 128 块 H100 上训练，每步 200 万个词元，一步需要 2.5 s。它的 MFU 是多少？
::: solution
这一步需要 $6\times13\times10^9\times2\times10^6=1.56\times10^{17}$ 次 FLOPs，实际速率为 $6.24\times10^{16}$ FLOP/s，而峰值为 $128\times989\times10^{12}\approx1.27\times10^{17}$：MFU 约为 49%。
```check
C = 6*13*10**9*2*10**6
rounds(C, "1.56e17")
rounds(C/Rational(5, 2)/(128*989*10**12), "0.49")
```
:::
::::

:::: exercise 加速比的区间 {#ex-6-2} ★★
16 次配对运行给出时间的对数比 $\ln(t_A/t_B)$，均值为 0.20，标准差为 0.08。利用自由度为 15 的 Student $t$ 分位数 $t_{0.975,15}=2.131$，给出加速比及其 95% 区间。
::: solution
对数比均值的标准误为 $0.08/\sqrt{16}=0.02$，所以均值的区间为 $0.20\pm2.131\times0.02=0.20\pm0.043$，即从 0.157 到 0.243。取指数，得到加速比 $e^{0.20}\approx1.22$，区间从 1.17 到 1.27。
```check
se = Rational(8, 100)/4
rounds(Rational(2131, 1000)*se, "0.043")
rounds(exp(Rational(1, 5)), "1.22")
rounds(exp(Rational(1, 5) - Rational(2131, 1000)*se), "1.17")
rounds(exp(Rational(1, 5) + Rational(2131, 1000)*se), "1.27")
```
:::
::::

:::: exercise 一步可能误导人 {#ex-6-3} ★★★
一个训练步在 4 个各需 400 ms 的微批量上累积梯度，只在最后一个微批量之后对梯度做 all-reduce，这又增加了 300 ms，而且没有被重叠。一位工程师剖析了第一个微批量，再乘以 4。这会把 MFU 高估多少？
::: solution
估计值为每步 $4\times400=1.6$ s；真实的一步为 $1.6+0.3=1.9$ s。MFU 与每步时间成反比，所以估计值是真实值的 $1.9/1.6\approx1.19$ 倍，高了 19%。性能剖析必须覆盖完整的步，而且要覆盖好几步，因为通信、检查点和评估这样的工作并不在每个微批量或每一步中都发生。
```check
rounds(Rational(19, 10)/Rational(16, 10), "1.19")
```
:::
::::

## 自测 {#quiz}

```quiz
? 用 `time.perf_counter()` 为从 PyTorch 启动的 GPU 内核计时，而且不做同步。测到的是什么？
- [x] 主要是启动，而不是内核
- [ ] 恰好是内核本身
- [ ] 内核加上它的启动
> PyTorch 把 GPU 工作放入队列后立即返回；读取时钟之前要先同步。

? 十次计时中有一次运行被另一个进程拖慢。哪种摘要最能描述典型的一次运行以及各次运行的波动程度？
- [ ] 均值
- [x] 中位数，加上四分位距
- [ ] 只看最快的一次
> 中位数不受单个离群值影响；四分位距显示离散程度。

? MFU 用什么除以硬件的峰值？
- [ ] GPU 实际运行的 FLOPs，包括重算
- [x] 模型每秒的 FLOPs，由模型和每步时间估算
- [ ] 所用的内存带宽
> 把重算也计入，得到的就是硬件 FLOPs 利用率。
```
