---
title: Python 中的线程、进程与 asyncio
part: 1
minutes: 80
needs: Python；进程与线程（计算机科学基础模块 10）
lead: 为一项 Python 工作在线程、进程和事件循环之间做出选择，并预测它能快多少。
goals:
  - 解释全局解释器锁（GIL）保护什么，以及 NumPy 和 PyTorch 在什么情况下能用到多个核心
  - 为做计算的任务或需要等待的任务选择线程、进程或 asyncio
  - 区分阿姆达尔定律的固定规模加速比和古斯塔夫森定律的扩展加速比
---

## 全局解释器锁 {#gil}

**进程**（process）有自己的地址空间。同一进程的**线程**（thread）共享这个地址空间，由操作系统调度，详见[计算机科学基础，模块 10](../cs/module_10_ZH.html#s1)。同一进程的线程可以在不同核心上同时运行。在启用了**全局解释器锁**（global interpreter lock，GIL）的 CPython 解释器中，只有持有该解释器 GIL 的线程才能执行 Python 字节码。其他线程此时仍可以执行原生代码。

[切换间隔](https://docs.python.org/3/library/sys.html#sys.setswitchinterval)是线程轮流执行时每轮的目标时长。用 `sys.getswitchinterval()` 可以查看它，单位为秒。若返回 0.005，就表示 5 ms。阻塞操作可能提前释放 GIL，长时间持锁的原生调用也可能推迟切换。接下来运行哪个就绪线程由操作系统决定。

GIL 保护引用计数等解释器内部数据。CPython 通常会[在阻塞式 I/O 期间释放它](https://docs.python.org/3/c-api/threads.html)。原生例程在遵守 Python 对象访问规则的前提下，也可以在计算期间释放它。具体条件因函数而异。例如，[`hashlib`](https://docs.python.org/3/library/hashlib.html) 在构造函数或单次 `update` 调用接收超过 2,047 字节的数据时会释放 GIL。

要分开考虑两个问题。调用期间，其他 Python 线程能运行吗？这次调用本身会使用多个核心吗？[许多 NumPy 运算](https://numpy.org/doc/stable/reference/thread_safety.html)处理数值数组时会释放 GIL，处理由 Python 对象组成的数组时一般仍会持有它。因此，在不同数值数组上分别调用 `np.exp` 等函数，有机会重叠执行。一次矩阵乘法本身就可能调用[多线程 BLAS 库](https://numpy.org/doc/stable/reference/global_state.html)。PyTorch 也支持[在一次 CPU 运算内部并行计算](https://docs.pytorch.org/docs/2.9/generated/torch.set_num_threads.html)。实际并行程度取决于运算、数组规模、后端和线程设置。

CPython 3.13 引入了可选的**自由线程构建**（free-threaded build，PEP 703），[从 3.14 起得到正式支持](https://peps.python.org/pep-0779/)。禁用 GIL 后，多个线程可以并行执行 Python 代码。扩展模块需要兼容这种构建，导入未声明支持自由线程的扩展可能重新启用 GIL。在 CPython 3.13 及之后的版本中，可在导入后用 [`sys._is_gil_enabled()`](https://docs.python.org/3/howto/free-threading-python.html) 检查。下面的例子假设每个进程使用一个启用 GIL 的解释器。

## 同时做几件事的三种方式 {#models}

下面介绍在 Python 中组织并发工作的三种常用方式。

- **线程**（`threading`、`concurrent.futures.ThreadPoolExecutor`）共享内存，启动的代价很小。它们适合需要等待的工作，以及在会释放 GIL 的原生代码中完成的工作。要协调对共享数据的冲突访问，例如使用模块 2 介绍的锁。
- **进程**（`multiprocessing`、`ProcessPoolExecutor`）可以在多个核心上并行执行 Python 字节码。启动工作进程需要时间。[进程池](https://docs.python.org/3/library/concurrent.futures.html#processpoolexecutor)通常用 pickle 序列化参数和结果，以便在不同地址空间之间传输。提交的可调用对象也必须能被 pickle 序列化。
- **asyncio** 使用[协作式调度](https://docs.python.org/3/library/asyncio-task.html#task-object)。一个事件循环（event loop）在自己的线程中一次运行一个任务。任务挂起时，例如用 `await` 等待尚未就绪的网络结果时，事件循环可以运行另一个就绪任务。对已完成的结果使用 `await` 未必会挂起。长时间的同步计算或 `time.sleep` 这样的阻塞调用即使释放了 GIL，仍会阻塞所在的事件循环。

等待为主时，可让 asyncio 配合非阻塞接口，或用线程池处理阻塞调用。大量纯 Python 计算可尝试多进程。使用 NumPy 或 PyTorch 时，先测一次调用的表现。若例程内部已经使用多线程，外层再增加工作线程，可能导致[可运行线程多于核心](https://docs.pytorch.org/docs/2.9/notes/multiprocessing.html#cpu-oversubscription)。即使是相互独立的逐元素运算，也可能争用内存带宽。

::: example 进程的代价
八个任务各需 2 s 的纯 Python 计算，依次执行共需 16 s。在四个同样快的核心上均分任务，计算需要 4 s。假设启动一个工作进程需要 0.3 s，发送每个任务的数据需要 0.05 s。假设四个工作进程并行启动，数据传输之间也没有争用。每个工作进程启动一次并运行两个任务，所以它要忙 $0.3+2\times(0.05+2)=4.4$ s，加速比为 $16/4.4\approx3.64$。
```check
same(Rational(3, 10) + 2*(Rational(5, 100) + 2), Rational(44, 10))
rounds(16/Rational(44, 10), "3.64")
```
:::

将下面的实验保存为 Python 文件，并以脚本形式运行。主程序入口的条件判断可以防止工作进程导入文件时再启动自己的进程池。这里用统计素数模拟计算，用 `time.sleep` 模拟阻塞等待。事件循环中改用 `asyncio.sleep`，使各个计时任务可以挂起。

```python norun
import asyncio
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor


def count_primes(n):                       # pure-Python computation
    return sum(all(k % d for d in range(2, int(k ** 0.5) + 1)) for k in range(2, n))


def wait(seconds):                          # stands in for a download or a disk read
    time.sleep(seconds)


def timed(label, job):
    start = time.perf_counter()
    job()
    print(f"{label:28s} {time.perf_counter() - start:5.2f} s")


async def wait_all(waits):
    await asyncio.gather(*(asyncio.sleep(s) for s in waits))


if __name__ == "__main__":
    jobs, waits = [100_000] * 8, [0.2] * 40
    timed("compute, one after another", lambda: [count_primes(n) for n in jobs])
    with ThreadPoolExecutor(4) as pool:
        timed("compute, 4 threads", lambda: list(pool.map(count_primes, jobs)))
    with ProcessPoolExecutor(4) as pool:
        timed("compute, 4 processes", lambda: list(pool.map(count_primes, jobs)))
    timed("wait, one after another", lambda: [wait(s) for s in waits])
    with ThreadPoolExecutor(10) as pool:
        timed("wait, 10 threads", lambda: list(pool.map(wait, waits)))
    timed("wait, asyncio", lambda: asyncio.run(wait_all(waits)))
```

在一台四核机器上用 CPython 3.11 运行一次，得到了以下时间。计时包括提交任务和等待结果，不包括构造和关闭池的时间，但可能包括按需启动工作者的时间。任务大小、进程启动方式和机器负载甚至可能改变快慢顺序。

| 任务 | 依次执行 | 4 个线程 | 4 个进程 | 10 个线程 | asyncio |
|---|---|---|---|---|---|
| 统计素数，8 个任务 | 1.41 s | 1.43 s | 0.39 s | | |
| 等待 0.2 s，40 次 | 8.01 s | | | 0.80 s | 0.20 s |

在这次实验中，线程没有加快计算，符合启用 GIL 时的预期。进程池的处理速度约为串行的 $1.41/0.39\approx3.6$ 倍。对于计时任务，十个线程分四轮处理，每轮并发处理十个等待任务，理想用时为 $4\times0.2=0.8$ s。事件循环则在同一轮启动全部四十次等待。实际服务可能限制同时处理的请求数。

```check
rounds(Rational(141, 39), "3.6")
same(ceiling(Rational(40, 10))*Rational(2, 10), Rational(4, 5))
```

## 能快多少 {#limits}

固定工作量，把单个工作者的运行时间归一化为 1。其中有比例为 $f$ 的时间用于可在 $p$ 个同样快的工作者之间均分的工作。假设没有额外开销或资源争用，所需时间变为 $(1-f)+f/p$，因此**加速比**（speed-up）为
$$
S(p)=\frac{1}{(1-f)+f/p}.
$$
这就是**阿姆达尔定律**（Amdahl's law，[1967](https://www.cs.cmu.edu/~18742/papers/Amdahl1967.pdf)）。当 $0<f<1$ 时，加速比从下方趋近 $1/(1-f)$。若 $f=0$，则没有加速。若 $f=1$，理想加速比就是 $p$。

现在固定时间预算，让工作量增长。在第二个模型中，$f$ 表示**并行运行的总耗时**中并行阶段所占的比例。将 $p$ 个工作者的总耗时归一化为 1，串行阶段用时 $1-f$，并行阶段用时 $f$。由一个工作者完成同样大的任务需要 $(1-f)+fp$ 的时间，因此**扩展加速比**（scaled speed-up）为
$$
S_{\rm scaled}(p)=(1-f)+fp .
$$
这就是**古斯塔夫森定律**（Gustafson's law，[1988](https://doi.org/10.1145/42411.42415)）。它适用于并行阶段能在相同时间内按比例增加工作量的情形。两条定律中的 $f$ 以不同的运行时间为基准。

::: example 百分之九十五可并行
取 $f=0.95$，八个核心给出 $S=1/(0.05+0.95/8)\approx5.93$，而无论多少个核心都不会超过 $1/0.05=20$。若扩大任务规模后并行阶段占总耗时的 95%，八个核心给出的扩展加速比为 $0.05+0.95\times8=7.65$。
```check
f = Rational(95, 100)
rounds(1/((1 - f) + f/8), "5.93")
same(1/(1 - f), 20)
same((1 - f) + f*8, Rational(765, 100))
rounds(1/(Rational(1, 100) + Rational(99, 100)/64), "39.26")
rounds(100/(64*Rational(1, 100) + Rational(99, 100)), "61.35")
```
:::

::: compute 加速比表
对几个并行比例和核心数打印阿姆达尔加速比，以及核心数不受限制时的极限，再打印 $f=0.95$ 时古斯塔夫森的扩展加速比。
```python
def amdahl(f, p):
    return 1 / ((1 - f) + f / p)


def gustafson(f, p):
    return (1 - f) + f * p


cores = [2, 4, 8, 16, 64]
print("f     " + "".join(f"{p:>8d}" for p in cores) + "   limit")
for f in (0.5, 0.9, 0.95, 0.99):
    print(f"{f:<5} " + "".join(f"{amdahl(f, p):8.2f}" for p in cores) + f"{1 / (1 - f):8.0f}")
print("Gustafson, f = 0.95:", [round(gustafson(0.95, p), 2) for p in cores])
```
```output
f            2       4       8      16      64   limit
0.5       1.33    1.60    1.78    1.88    1.97       2
0.9       1.82    3.08    4.71    6.40    8.77      10
0.95      1.90    3.48    5.93    9.14   15.42      20
0.99      1.98    3.88    7.48   13.91   39.26     100
Gustafson, f = 0.95: [1.95, 3.85, 7.65, 15.25, 60.85]
```
:::

在固定规模模型中，取 $f=0.99$，64 个核心的加速比约为 39.26。此时并行效率 $S(p)/p$ 约为 61.35%。在串行阶段，只有一个核心在为这项任务做计算。

## 本站相关内容 {#elsewhere}

[计算机科学基础，模块 10](../cs/module_10_ZH.html#s1) 介绍进程、线程和调度，其中关于[竞态条件](../cs/module_10_ZH.html#s5)的一节引出模块 2。[AI 智能体系列](../agent/module_15_ZH.html#s4)用 asyncio 信号量限制并发查询数。

## 练习 {#exercises}

:::: exercise 十六个核心 {#ex-1-1} ★
固定工作量的任务在单核上有 90% 的时间用于可并行的工作。按阿姆达尔定律，用 16 个核心的加速比是多少？
::: solution
$S=1/(0.1+0.9/16)=1/0.15625=6.4$，与 16 相去甚远。
```check
same(1/(Rational(1, 10) + Rational(9, 10)/16), Rational(32, 5))
```
:::
::::

:::: exercise 快十倍 {#ex-1-2} ★★
按阿姆达尔定律，单核运行时间中有多大比例必须可以并行化，才能在 16 个核心上达到 10 的加速比？
::: solution
整理 $1/((1-f)+f/16)=10$，得 $1-\tfrac{15}{16}f=0.1$，所以 $f=0.9\times\tfrac{16}{15}=0.96$。
```check
f_ = symbols('f_')
same(solve(Eq(1/((1 - f_) + f_/16), 10), f_), [Rational(24, 25)])
```
:::
::::

:::: exercise 解读实测的加速比 {#ex-1-3} ★★★
对同一任务，以单核运行时间为基准，实测 8 个核心的加速比为 6，16 个核心的加速比为 9。假设阿姆达尔定律成立，由每次测量估计串行比例 $e$。两者的差别说明了什么？
::: solution
串行比例为 $e$ 时，阿姆达尔定律为 $1/S=e+(1-e)/p$，所以 $e=(1/S-1/p)/(1-1/p)$，这就是 [Karp–Flatt 指标](https://doi.org/10.1145/78607.78614)。在 8 个核心上 $e=(1/6-1/8)/(7/8)=1/21\approx0.048$。在 16 个核心上 $e=(1/9-1/16)/(15/16)=7/135\approx0.052$。固定工作量的理想模型预测两次的 $e$ 相同。实测得到的等效串行比例还可能受额外开销、负载不均和测量噪声影响。应先重复计时，再判断这点增幅是否与通信或同步有关。
```check
def karp_flatt(S, p):
    return (1/Integer(S) - Rational(1, p))/(1 - Rational(1, p))
same(karp_flatt(6, 8), Rational(1, 21))
same(karp_flatt(9, 16), Rational(7, 135))
rounds(karp_flatt(6, 8), "0.048")
rounds(karp_flatt(9, 16), "0.052")
holds(karp_flatt(9, 16) > karp_flatt(6, 8))
```
:::
::::

## 自测 {#quiz}

```quiz
? 一台四核机器上的四个线程共用一个启用了 GIL 的 CPython 解释器。对纯 Python 算术运算，应预期多大的加速比？
- [x] 几乎没有，因为同一时刻只有一个线程运行 Python 字节码
- [ ] 约 4，每个核心一个线程
- [ ] 约 2，因为有开销
> GIL 使这些线程轮流执行。大量纯 Python 计算可尝试使用多进程。

? 1,000 个大部分时间都在等待的网络请求，适合用哪种模型？
- [ ] 每个请求一个进程
- [x] asyncio，或者一个线程池
- [ ] 一个线程，逐个处理请求
> 线程在网络 I/O 期间可以释放 GIL。使用非阻塞客户端时，一个事件循环就可以管理许多尚未完成的请求。

? 固定工作量的任务有 90% 可并行。按阿姆达尔定律，核心数无限增加时，加速比趋近多少？
- [ ] 90
- [ ] 9
- [x] 10
> $1/(1-0.9)=10$。
```
