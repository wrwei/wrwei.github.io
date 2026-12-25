---
title: Python 中的线程、进程与 asyncio
part: 1
minutes: 80
needs: Python；进程与线程（计算机科学基础模块 10）
lead: 为一项 Python 工作在线程、进程和事件循环之间做出选择，并预测它能快多少。
goals:
  - 解释全局解释器锁（GIL）阻止了什么，以及为什么 NumPy 和 PyTorch 仍然能使用多个核心
  - 为做计算的任务或需要等待的任务选择线程、进程或 asyncio
  - 用阿姆达尔定律给加速比定界，用古斯塔夫森定律给扩展加速比定界
---

## 全局解释器锁 {#gil}

如[计算机科学基础，模块 10](../cs/module_10_ZH.html#s1) 所述，**进程**（process）是一个拥有自己内存的运行中的程序；它的**线程**（thread）共享这块内存，并由操作系统调度。在有多个核心的机器上，同一个进程的几个线程可以在同一时刻运行。标准 CPython，即通常使用的 Python 解释器，限制了这一点：线程必须持有**全局解释器锁**（global interpreter lock，GIL）才能运行 Python 字节码，所以同一时刻只有一个线程在运行 Python 代码。想要这把锁的线程在 5 ms 的切换间隔（`sys.getswitchinterval()`）之后请求它，正在运行的线程在它的下一个切换点交出锁，所以线程是轮流运行，而不是一起运行。

这把锁保护的是解释器自身的内部数据，例如对象的引用计数。原生代码在工作时如果不触及 Python 对象，就可以释放这把锁，但释放与否由代码自己决定：标准库在等待文件、网络应答或计时器时会释放它，`hashlib` 在计算哈希时也会释放它，但 `re` 在匹配时一直持有它。NumPy 在大型数组运算内部会释放它。它的矩阵乘法在一个会自己启动线程的线性代数库中运行；它的逐元素运算（例如 `np.exp`）只在一个核心上运行，但你自己的线程可以同时运行好几个这样的运算。PyTorch 也会释放这把锁，并在多个核心上运行大型运算。所以，一个把时间花在 NumPy 矩阵乘法或 PyTorch 中的程序已经在使用多个核心，而一个由普通 Python 算术构成的循环，无论用多少个线程运行，都只使用一个核心。

从 Python 3.13 起，CPython 还提供一种可选的**自由线程构建**（free-threaded build，PEP 703），其中没有 GIL；它在 3.13 中是实验性的，从 3.14 起得到正式支持。在这种构建中，线程可以同时在多个核心上运行 Python 代码。它不是默认构建，运行单线程代码时稍慢一些，而且扩展模块必须专门为它构建；没有标记为安全的扩展模块在导入时会重新启用 GIL。

## 同时做几件事的三种方式 {#models}

Python 提供三种模型，各自适合不同类型的工作。

- **线程**（`threading`、`concurrent.futures.ThreadPoolExecutor`）共享内存，启动的代价很小。它们适合需要等待的工作，以及在会释放 GIL 的原生代码中完成的工作。共享数据需要加锁，模块 2 会说明这一点。
- **进程**（`multiprocessing`、`ProcessPoolExecutor`）各有自己的解释器和自己的 GIL，所以它们能同时在多个核心上运行 Python 代码。它们的代价更高：启动一个进程需要时间，而且参数和结果要通过 pickle（把它们转换成字节）在进程之间复制。
- **asyncio** 在一个线程中运行许多任务。每个任务只能在 `await` 处交出控制权，通常是在等待网络的时候，再由事件循环（event loop）恢复已经就绪的任务。它能用很少的内存同时处理成千上万个等待，但一个长时间计算、中间没有 await 的任务会阻塞其他所有任务。

由此得出经验法则：等待，用 asyncio 或线程；纯 Python 计算，用进程；NumPy 的矩阵乘法和 PyTorch，库自己的线程通常就够了；NumPy 的逐元素运算，线程有帮助。

::: example 进程的代价
八个任务各需 2 s 的纯 Python 计算，依次执行共需 16 s。四个进程至少需要 4 s。假设启动一个工作进程需要 0.3 s，发送每个任务的数据需要 0.05 s。每个工作进程启动一次并运行两个任务，所以它要忙 $0.3+2\times(0.05+2)=4.4$ s，加速比为 $16/4.4\approx3.64$，而不是 4。
```check
same(Rational(3, 10) + 2*(Rational(5, 100) + 2), Rational(44, 10))
rounds(16/Rational(44, 10), "3.64")
```
:::

下面把同样的比较做成一个真实实验，在一台四核机器上运行了一次。一个用纯 Python 统计素数个数的函数代表计算，`time.sleep` 代表等待。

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

在一台机器上（四核，CPython 3.11）运行一次，得到了下面这些时间；你的结果会有所不同，但规律不会变。

| 任务 | 依次执行 | 4 个线程 | 4 个进程 | 10 个线程 | asyncio |
|---|---|---|---|---|---|
| 统计素数，8 个任务 | 1.41 s | 1.43 s | 0.39 s | | |
| 等待 0.2 s，40 次 | 8.01 s | | | 0.80 s | 0.20 s |

由于 GIL，线程完全没有加快计算。进程在四个核心上使计算快了 3.6 倍，由于进程的代价而略低于 4。对于等待，十个线程每次重叠十个等待，而 asyncio 把全部四十个等待重叠在一起。

## 能快多少 {#limits}

假设一个程序运行时间中比例为 $f$ 的部分可以分给 $p$ 个工作者，其余的 $1-f$ 不能。时间从 1 降到 $(1-f)+f/p$，所以**加速比**（speed-up）为
$$
S(p)=\frac{1}{(1-f)+f/p}.
$$
这就是**阿姆达尔定律**（Amdahl's law，1967）。无论增加多少个工作者，$S$ 都低于 $1/(1-f)$：不能分摊的部分设定了一个上限。

阿姆达尔定律固定了问题的规模。而实际上，更大的机器常常被用来解决更大的问题：在同样的时间内处理更多数据。如果并行部分随 $p$ 增长，而串行部分保持不变，那么在 $p$ 个工作者上的时间仍然是 $(1-f)+f$，而同样的工作在一个工作者上需要 $(1-f)+fp$，所以**扩展加速比**（scaled speed-up）为
$$
S_{\rm scaled}(p)=(1-f)+fp .
$$
这就是**古斯塔夫森定律**（Gustafson's law，1988）。它解释了为什么训练任务会随着所运行的集群一起变大：并行部分增长时，串行部分就不那么重要了。

::: example 百分之九十五可并行
取 $f=0.95$，八个核心给出 $S=1/(0.05+0.95/8)\approx5.93$，而无论多少个核心都不会超过 $1/0.05=20$。如果问题随核心数增长，八个核心给出的扩展加速比为 $0.05+0.95\times8=7.65$。
```check
f = Rational(95, 100)
rounds(1/((1 - f) + f/8), "5.93")
same(1/(1 - f), 20)
same((1 - f) + f*8, Rational(765, 100))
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

即使 $f=0.99$，64 个核心也只给出约 39，远远不到 64：百分之一的串行部分浪费了机器近百分之四十的算力。阿姆达尔极限是一个要远远低于的上限，而不是一个目标。

## 本站相关内容 {#elsewhere}

[计算机科学基础，模块 10](../cs/module_10_ZH.html#s1) 介绍进程、线程和调度，其中关于[竞态条件](../cs/module_10_ZH.html#s5)的一节引出模块 2。[AI 智能体系列](../agent/module_15_ZH.html#s4)用 asyncio 同时服务许多请求。

## 练习 {#exercises}

:::: exercise 十六个核心 {#ex-1-1} ★
一个程序 90% 可并行。16 个核心能给出多大的加速比？
::: solution
$S=1/(0.1+0.9/16)=1/0.15625=6.4$，与 16 相去甚远。
```check
same(1/(Rational(1, 10) + Rational(9, 10)/16), Rational(32, 5))
```
:::
::::

:::: exercise 快十倍 {#ex-1-2} ★★
一个程序必须有多大比例可并行，16 个核心才能让它快 10 倍？
::: solution
解 $1/((1-f)+f/16)=10$：$1-\tfrac{15}{16}f=0.1$，所以 $f=0.9\times\tfrac{16}{15}=0.96$。
```check
f_ = symbols('f_')
same(solve(Eq(1/((1 - f_) + f_/16), 10), f_), [Rational(24, 25)])
```
:::
::::

:::: exercise 解读实测的加速比 {#ex-1-3} ★★★
一个程序在 8 个核心上快 6 倍，在 16 个核心上快 9 倍。假设阿姆达尔定律成立，由每次测量估计串行比例 $e$。两者的差别说明了什么？
::: solution
串行比例为 $e$ 时，阿姆达尔定律为 $1/S=e+(1-e)/p$，所以 $e=(1/S-1/p)/(1-1/p)$，这就是 **Karp–Flatt 指标**。在 8 个核心上 $e=(1/6-1/8)/(7/8)=1/21\approx0.048$；在 16 个核心上 $e=(1/9-1/16)/(15/16)=7/135\approx0.052$。真正的串行比例每次都会给出同样的 $e$。这里 $e$ 随核心数增长，这说明存在一种随核心数增长的开销，例如通信或同步，而不是一个固定的串行部分。
```check
def karp_flatt(S, p):
    return (1/Integer(S) - Rational(1, p))/(1 - Rational(1, p))
same(karp_flatt(6, 8), Rational(1, 21))
same(karp_flatt(9, 16), Rational(7, 135))
holds(karp_flatt(9, 16) > karp_flatt(6, 8))
```
:::
::::

## 自测 {#quiz}

```quiz
? 在标准 CPython 中，一个纯 Python 的 CPU 密集型函数在一台四核机器上用 4 个线程运行。你应该预期多大的加速比？
- [x] 几乎没有：同一时刻只有一个线程运行 Python 字节码
- [ ] 约 4，每个核心一个线程
- [ ] 约 2，因为有开销
> GIL 使线程轮流运行；纯 Python 计算应当使用进程。

? 1,000 个大部分时间都在等待的网络请求，适合用哪种模型？
- [ ] 每个请求一个进程
- [x] asyncio，或者一个线程池
- [ ] 一个线程，逐个处理请求
> 等待时会释放 GIL，而 asyncio 能在一个线程中重叠成千上万个等待。

? 一个程序 90% 可并行。无论有多少个核心，能给出的最大加速比是多少？
- [ ] 90
- [ ] 9
- [x] 10
> $1/(1-0.9)=10$。
```
