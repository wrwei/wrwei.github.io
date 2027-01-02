---
title: 诚实地测量性能
part: 2
minutes: 75
needs: 模块 5 和标准误（[AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html)）
lead: 给代码计时，让得到的数字有意义，并把每步时间换算成模型 FLOPs 利用率。
goals:
  - 避免三种常见的计时错误（不预热、不对异步的 GPU 工作做同步、只运行一次）
  - 用中位数概括重复计时的结果，并给出加速比的区间
  - 由测得的每步时间计算 MFU，并解读性能剖析
---

## 计时器测量什么 {#timers}

[`time.perf_counter()`](https://docs.python.org/3/library/time.html#time.perf_counter) 两次读数之差是实际经过的时间，即挂钟时间（wall time），包括等待时间。[`time.process_time()`](https://docs.python.org/3/library/time.html#time.process_time) 累计进程所有线程在用户态和内核态消耗的 CPU 时间。休眠不计入其中，忙等却要计入。若 NumPy 的矩阵乘法让四个核心一直忙碌，每经过一秒就可能消耗约四秒的 CPU 时间。若程序阻塞在磁盘读取上，消耗的 CPU 时间可能很少。要回答“这要花多长时间”，就用挂钟时间。

注意三种常见的错误。

- **不预热。** 最初的调用可能包含延迟初始化、缺页处理、编译或算法选择。测量稳态性能前要先预热。如果关心启动时间，则单独测量。反复使用小输入也可能使数据留在 L2 中，应按测量目的选择缓存条件。例如，[Triton 3.9.0 的 `do_bench`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py) 在每次正式计时前调用处理缓存的例程。其 [NVIDIA 后端](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/driver.py) 给一个 256 MiB 的缓冲区写零，促使原有数据被逐出缓存，但不保证缓存一定处于冷态。
- **工作没完成就停止计时。** [PyTorch 通常异步提交 GPU 工作](https://docs.pytorch.org/docs/2.16/notes/cuda.html#asynchronous-execution)。测量单个 GPU 上一次独立调用的挂钟时间时，在主机端开始和结束计时之前各调用一次 `torch.cuda.synchronize()`。它会等待所选设备所有流中先前提交的工作完成。这样测得的时间包含主机端的启动开销。也可以在执行工作的流上，在这段工作的前后各记录一个开启计时的 [CUDA 事件](https://docs.pytorch.org/docs/2.16/generated/torch.cuda.Event.html)，等结束事件完成后再读取经过的时间。若还要计入其他流的工作，就需要显式设置依赖。对于很短的内核，可以给一批连续启动的调用计时，再除以调用次数，估计达到稳定吞吐量时每次调用分摊的时间。
- **只运行一次。** 计时结果会随其他进程、时钟频率变化、中断和缓存而波动。要重复测量，并报告一个摘要及其离散程度。

::: example 为一次启动计时
假设矩阵乘法在 GPU 上需要 5 ms，主机端调用在 20 μs 后返回。主机计时器如果此时停止，只会报出 0.02 ms，即设备耗时的 1/250。紧接着用 `result[0, 0].item()` 读取一个元素，看起来却可能要花约 5 ms，因为它需要等矩阵乘法完成。
```check
same(Rational(5, Rational(2, 100)), 250)
```
:::

下面的可选 PyTorch 示例测量单次独立调用的时间，包含分配结果的开销。没有可用的 CUDA 设备时，代码退回到 CPU 上运行，这一矩阵乘法会在调用返回前完成。预热后同步一次，每次正式调用后再同步一次。只要没有其他工作提交，这样也就保证了下次开始计时时设备已完成先前的工作。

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

## 波动 {#variation}

一次中断就可能把均值拉到远高于典型耗时的位置。**中位数**（median）对个别极端值不那么敏感。若有 20 个耗时，排序后取第 10 和第 11 个的平均值。第 25 和第 75 百分位数 $Q_1$ 和 $Q_3$ 之间是中间一半的数据，两者之差 $Q_3-Q_1$ 就是**四分位距**（interquartile range，IQR）。若关心预计的总开销，还应保留均值。若在意慢请求，则要查看较高的百分位数。

比较 A、B 时，使用相同工作负载，把时间相近的两次调用配成一对。每对内随机安排先后，或按 A B、B A、……交替运行，避免某个版本总在前面。第 $i$ 对中 B 相对 A 的加速比为 $r_i=t_{A,i}/t_{B,i}$，大于 1 表示 B 更快。先确定要估计什么。各对比值的中位数描述典型的配对加速比。两个中位数相除回答的是另一个问题，下面的实验会展示这种差别。

用**配对自助法**（paired bootstrap）时，[整对地有放回重抽样](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html)，每次重新计算选定的统计量，再对重抽样产生的统计量取第 2.5 和第 97.5 百分位数，得到近似的 95% 区间。各对之间应相互独立且有代表性。若某些影响在连续多对测量中持续存在，可采集相互独立的多次会话，按会话重抽样。样本太小或依赖性过强都可能使区间产生误导。

若要估计加速比的几何均值，令 $z_i=\ln r_i$。当对数比相互独立且近似服从正态分布时，先为其均值构造 [Student 区间](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm) $\bar z\pm t_{0.975,n-1}s_z/\sqrt n$，其中 $s_z$ 是 $n$ 对数据的对数比的样本标准差。再对两个端点分别取指数。配对标准误见 [AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html#paired)，区间见[数学基础，模块 26](../math/module_26_ZH.html#s1)。若区间包含 1，数据就不足以排除两者速度相同的可能。

::: compute 概括计时结果
模拟 23 对调用，让两种耗时都乘以同一个随时间变化的因子，基准加速比为 $12/9.6=1.25$。预先留出前三对用于预热。之后 A 有一次调用受到干扰。先估计配对比值的中位数，再针对**同一个**统计量（两个中位数之比）比较两种重抽样方式。漂移和干扰是预设的，这些区间用于演示方法，实际覆盖率还需另行检验。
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

只看第一次调用，得到 1.20。A 受到干扰的那次调用把均值之比拉高到 1.301。每对耗时相除时，共同的漂移因子相消。配对比值的中位数为 1.255，区间从 1.234 到 1.285，包含 1.25。

两个中位数之比是 1.263。计算这个统计量时，共用 `draw` 会抽到同一对中的两次耗时，给 B 改用 `other` 就打破了配对，丢失了共同运行条件的信息。这里区间宽度变为原来的约 $0.339/0.155\approx2.2$ 倍。这一影响取决于每对耗时的相关性。

下面的可选 NumPy 实验比较挂钟时间和 CPU 时间。记录结果时也要记下硬件、NumPy 版本、BLAS 库和线程数。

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

在一台四核机器上，两次会话的中位数分别为 90.2 和 80.2 ms，CPU 时间约为挂钟时间的四倍。按常用约定，以 $2\times2000^3$ 次运算分别除以这两个中位数，得到 177 和 200 GFLOP/s。即使脚本相同，不同会话的结果也会有差别。应在每次会话内比较各个版本，并跨会话重复实验。

## 利用率 {#mfu}

对一个训练步，设 $C$ 为所有设备合计的模型运算量，$t$ 为完整一步经过的秒数。假设有 $g$ 台相同的设备，每台在选定精度和运算类型下的峰值为 $P$ FLOP/s。[PaLM 的第 4.1 节和附录 B](https://arxiv.org/pdf/2204.02311) 给出了**模型 FLOPs 利用率**（model FLOPs utilisation，MFU）的定义。另见 [AI 系列模块 8](../ai/module_08_ZH.html#s1) 以及 [AI 系列模块 10](../ai/module_10_ZH.html#s1) 的推理服务示例。
$$
{\rm MFU}=\frac{C/t}{gP}.
$$
对于有 $N$ 个参数的稠密 Transformer，若每步**全局合计**处理 $D$ 个词元，常用 $C\approx6ND$ 估算。按每个词元计算，稠密矩阵中的每个权重在前向传播中约参与两次运算，在反向传播中约参与四次运算。这个估算计入了注意力中的投影，却忽略了计算注意力分数和对值加权求和的矩阵乘法。序列很长时，这部分开销可能很大。报告时要说明计数规则、[设备峰值](https://www.nvidia.com/en-us/data-center/h100/)和计时包含哪些开销。

MFU 不计入重新计算激活值等额外工作。**硬件 FLOPs 利用率**（hardware FLOPs utilisation，HFU）按实际执行的运算量计算，包括重算。若额外开销只有重算一项，无重算时两者相等，有重算时 HFU 更高。例如 PaLM 论文报告，PaLM 540B 在 TPU v4 上计入自注意力运算时的 MFU 为 46.2%，估计 HFU 为 57.8%。

**性能剖析**（profile）能帮助解释 MFU 偏低的原因。[`torch.profiler`](https://docs.pytorch.org/docs/2.16/profiler.html) 或 NVIDIA Nsight Systems 生成的时间线可以展示 GPU 流、内核、CPU 调用、拷贝和通信。检查空隙是否由启动慢或等待数据造成（模块 3），成组的小内核能否融合（模块 5），通信是否位于关键路径上（模块 8）。一个流的空隙可能与另一流的有效工作重叠。要按关键路径统计经过的时间，避免将重叠部分重复相加。

::: example 解读一条时间线
假设各设备的时间线相同。500 ms 的一步由三段互不重叠的时间组成，计算内核占 340 ms，空隙占 100 ms，未被其他工作掩盖的 all-reduce 占 60 ms。若计算期间**模型**运算速率平均达到峰值的 60%，则 MFU 为 $0.68\times0.60=40.8\%$。仅从内核耗时只能得出 68% 的时间占比。

如果所有空隙都来自短内核的启动，且其他条件不变，通过融合或重放 CUDA 图来消除这部分延迟，最多能省下每步时间的 20%。若能完全隐藏通信，可以省下原来每步时间的 12%，但前提是有相互独立的工作可以与之重叠。对于单个内核，[Nsight Compute](https://docs.nvidia.com/nsight-compute/ProfilingGuide/index.html) 会报告每次请求的扇区数和实际达到的占用率（模块 4）。
```check
same(340 + 100 + 60, 500)
same(Rational(340, 500)*Rational(60, 100), Rational(408, 1000))
same([Rational(100, 500), Rational(60, 500)], [Rational(1, 5), Rational(3, 25)])
```
:::

::: example 百分之四十
一个 70 亿参数的模型在 64 块 H100 SXM 上用稠密 bf16 训练，每步共处理一百万个词元。用简便公式 $6ND$，一步需要 $6\times7\times10^9\times10^6=4.2\times10^{16}$ 次浮点运算。测得一步为 1.66 s，达到 $2.53\times10^{16}$ FLOP/s，而峰值为 $64\times989\times10^{12}\approx6.33\times10^{16}$ FLOP/s，MFU 为 40%。
```check
C = 6*7*10**9*10**6
rounds(C, "4.2e16")
rounds(C/Rational(166, 100), "2.53e16")
rounds(64*989*10**12, "6.33e16")
rounds(C/Rational(166, 100)/(64*989*10**12), "0.40")
```
:::

## 本站相关内容 {#elsewhere}

[AI 系列模块 10](../ai/module_10_ZH.html#s12) 用百分位数和负载测试测量延迟，[AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html#paired) 推导配对比较及其区间。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#flops) 统计 MFU 背后的 FLOPs。[预训练实战，模块 3](../pretrain/module_03_ZH.html#measure) 按本课的方法测量一个训练步每秒处理的词元数和 MFU，像 PaLM 那样统计 FLOPs，并区分模型 FLOPs 和硬件 FLOPs。同一个已发表的 GPT-2 训练步，按不同的统计方式，MFU 在 42.5% 到 49.0% 之间。[用 Triton 编写 GPU kernel，模块 9](../triton/module_09_ZH.html#bench) 分析了单个内核的计时工具，介绍 `triton.testing.do_bench` 做了什么，从把编译排除在计时之外的第一次调用，到每次计时前写入 256 MiB 以促使 L2 逐出数据。它用中位数取代 `do_bench` 默认返回的均值来概括[重复计时](../triton/module_09_ZH.html#variation)，并[对照内核的屋顶线解读每个时间](../triton/module_09_ZH.html#roofline)。

## 练习 {#exercises}

:::: exercise 由每步时间求 MFU {#ex-6-1} ★
一个 130 亿参数的模型在 128 块 H100 SXM 上用稠密 bf16 训练，每步共处理 200 万个词元，一步需要 2.5 s。用 $6ND$ 估算 MFU 是多少？
::: solution
这一步需要 $6\times13\times10^9\times2\times10^6=1.56\times10^{17}$ 次浮点运算，实际速率为 $6.24\times10^{16}$ FLOP/s，而峰值为 $128\times989\times10^{12}\approx1.27\times10^{17}$ FLOP/s，MFU 约为 49%。
```check
C = 6*13*10**9*2*10**6
rounds(C, "1.56e17")
rounds(C/Rational(5, 2), "6.24e16")
rounds(128*989*10**12, "1.27e17")
rounds(C/Rational(5, 2)/(128*989*10**12), "0.49")
```
:::
::::

:::: exercise 加速比的区间 {#ex-6-2} ★★
16 对测量结果相互独立，得到近似服从正态分布的对数比 $\ln(t_A/t_B)$，均值为 0.20，样本标准差为 0.08。利用 [Student 分位数](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3672.htm) $t_{0.975,15}\approx2.131$，估计加速比的几何均值及其 95% 区间。
::: solution
对数比均值的标准误为 $0.08/\sqrt{16}=0.02$，所以均值的区间为 $0.20\pm2.131\times0.02\approx0.20\pm0.043$，即从 0.157 到 0.243。对未舍入的数值取指数，得到加速比的几何均值 $e^{0.20}\approx1.22$，区间从 1.17 到 1.27。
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

:::: exercise 只测一个微批次会怎样 {#ex-6-3} ★★★
一个训练步在四个微批次上累积梯度，每个微批次需要 400 ms。最后的 all-reduce 另需 300 ms，与计算没有重叠。假设没有其他开销。一位工程师只测了第一个微批次，把它的耗时乘以四来估算每步时间。这样会把 MFU 高估百分之几？
::: solution
估计值为每步 $4\times400=1600$ ms，即 1.6 s。完整的一步需要 $1.6+0.3=1.9$ s。模型运算量相同时，估计的 MFU 是真实值的 $1.9/1.6=1.1875$ 倍，相对高估了 18.75%。应剖析多个完整的训练步，并说明如何处理保存检查点或评估等间歇性工作。
```check
same(4*400 + 300, 1900)
same(Rational(1900,1600), Rational(11875,10000))
same(100*(Rational(1900,1600)-1), Rational(1875,100))
```
:::
::::

## 自测 {#quiz}

```quiz
? 预热后，一次 PyTorch 调用异步提交 GPU 内核后就返回。若不做同步，用 `time.perf_counter()` 给该调用计时通常测到什么？
- [x] 主要是主机端的分派和启动耗时
- [ ] 恰好是内核本身
- [ ] 内核加上它的启动
> 调用返回时，内核可能仍在运行或排队。两次读时钟前都先同步，才能把等待内核完成的时间也计入。

? 十次计时中有一次运行被另一个进程拖慢。哪种摘要最能描述典型的一次运行以及各次运行的波动程度？
- [ ] 均值
- [x] 中位数，加上四分位距
- [ ] 只看最快的一次
> 中位数受个别离群值的影响较小，四分位距衡量中间一半数据的离散程度。

? MFU 用什么除以硬件的峰值？
- [ ] GPU 每秒实际执行的运算量，包括重算
- [x] 模型每秒的 FLOPs，由模型和每步时间估算
- [ ] 所用的内存带宽
> MFU 统计模型所需的运算量。若计入包括重算在内的全部实际运算量，就得到硬件 FLOPs 利用率。
```
