---
title: 原子操作、内存顺序与无锁更新
part: 1
minutes: 85
needs: 模块 1；竞态条件与锁（计算机科学基础模块 10）
lead: 看看线程怎样丢失一次更新、原子操作提供什么保证，以及求和顺序为什么会影响 AI 训练。
goals:
  - 数出丢失更新的交错，并用比较并交换修正这个更新
  - 解释为什么处理器和编译器会对内存操作重新排序，以及“先行发生”保证了什么
  - 解释为什么在 GPU 上用原子加法进行浮点求和，多次运行的结果可能不同
---

## 交错 {#interleavings}

我们把 `x = x + 1` 建模为三步。先把 `x` **读取**（load）到线程私有的寄存器中，在那里**加** 1（add），再把结果**写回**（store）`x`。从 `x = 0` 开始，让两个线程各自做一次自增。一种**交错**（interleaving）把六步排成一个序列，并保持各线程内部的顺序。假设每次读取都得到序列中最近一次写回的值，若还没有写回就读到初值。这样可以分析竞态，无须假定处理器实际用了几条指令。[计算机科学基础，模块 10](../cs/module_10_ZH.html#s5) 的实验强制制造了一种会丢失更新的交错。

选定六个位置中哪三个属于第一个线程，就确定了一种交错，所以共有 $\binom63=20$ 种。要使结果为 2，一个线程必须等另一个线程写回之后才读取。每个线程第一步读取，最后一步写回，因此一个线程必须执行完毕，另一个线程才能开始。20 种交错中只有 2 种满足这个条件。在其余 18 种中，两个线程都读到 0，都写回 1，有一次更新丢失了。要把这些计数换成概率，还得知道如何选择调度顺序。

在 Python 中，[GIL 不保证复合更新具有原子性](https://docs.python.org/3/faq/library.html#what-kinds-of-global-value-mutation-are-thread-safe)。某次运行是否丢失更新，取决于解释器、具体操作和执行时机。即使测试时碰巧得到预期结果，也应保护整个更新过程。

::: example 数一数交错
两个各有三步的线程有 $\binom63=20$ 种交错，其中 2 种是正确的。三个各有三步的线程有 $9!/(3!)^3=1{,}680$ 种。
```check
same(binomial(6, 3), 20)
same(factorial(3)**2/factorial(6), Rational(1, 20))
same(factorial(9)/factorial(3)**3, 1680)
```
:::

::: widget name=race
在普通更新方式下，让 A 走一步，B 走一步，再依次让 A、B 执行完毕。分别切换到加锁和比较并交换方式重试。谁要等待，谁要重试？每次尝试获取锁却未成功，算作等待一步。**随机调度**每一步都从未完成的线程中选择，因此普通更新的 20 种交错并非等概率出现。在普通更新方式下，再试试**均匀抽取交错**。每一步按两个线程各自剩余的指令数之比选择线程，因此每种完整交错的概率都是 $3!3!/6!=1/20$。
:::

例如，若两个线程都没完成时每一步都独立地等概率选择，前三次全选 A 或全选 B 才能保留两次更新，概率是 $2(1/2)^3=1/4$。如果从完整交错中等概率抽取一种，这个概率才是 $2/20=1/10$。
```check
same(2*Rational(1, 2)**3, Rational(1, 4))
same(Rational(2, 20), Rational(1, 10))
```

## 原子操作与内存顺序 {#atomics}

**锁**（lock）可以保护临界区。在本例中，每个线程必须在读取前获取同一把锁，写回后才能释放。其他线程要等待才能进入。**原子**（atomic）操作则保证对共享对象的作用不可分割，底层实现可能用到多条机器指令。**取并加**（fetch-and-add）在一次原子操作中返回旧值并加上一个数。**比较并交换**（compare-and-swap，CAS）将指定位置的值与期望值比较，相等时写入新值，并报告成功或失败。这里使用整数上的强 CAS。

演示里的 **CAS 循环**先读取旧值，再尝试 CAS(旧值 → 旧值 + 1)。失败就重新读取并重试。假设计数器只会增加且不会回绕，那么每次不匹配都说明另一次自增已经成功。CAS 只比较值，所以从 A 变成 B 又变回 A 的过程可能不会被察觉。这就是 **ABA 问题**。

假设底层[原子操作](https://eel.is/c++draft/intro.progress)保证系统整体能取得进展，这个循环就是**无锁**（lock-free）的。只要还有线程不断执行自增操作的步骤，即使某个线程暂停，也一定有自增操作能完成。演示中只有两次自增，最多只会失败一次。若自增请求源源不断，某个不走运的线程仍可能一直重试。**无等待**（wait-free）算法的保证更强，每个操作只要执行有限个自己的步骤就能完成。用取并加可以省去手写循环，底层实现仍可能需要重试。

::: example 争用下的 CAS 循环
`x` 为 5。线程 A 和 B 都读到 5。A 的 CAS(5 → 6) 成功。B 的 CAS(5 → 6) 失败，因为 `x` 现在是 6，于是 B 读取 6，它的 CAS(6 → 7) 成功。结果是 7，两次自增用了三次 CAS 尝试。
```check
x_ = 5
a_ok = (x_ == 5)
x_ = 6 if a_ok else x_
b_ok_first = (x_ == 5)
holds(a_ok and not b_ok_first)
b_ok_retry = (x_ == 6)
holds(b_ok_retry)
x_ = 7 if b_ok_retry else x_
same([a_ok, b_ok_first, b_ok_retry], [True, False, True])
same(x_, 7)
```
:::

下面是 C++17 版本。保存为 `counter.cpp`，在支持 POSIX 线程的系统上用 `c++ -std=c++17 -pthread counter.cpp -o counter` 编译。C++ 的[比较并交换](https://eel.is/c++draft/atomics.types.operations)失败时，会把观察到的值写入 `old`，下次尝试时就有了新的起点。弱版本还允许在值相等时偶尔失败。

```cpp
#include <atomic>
#include <cassert>
#include <thread>

std::atomic<int> count{0};

void increment() {
    int old = count.load(std::memory_order_relaxed);
    while (!count.compare_exchange_strong(old, old + 1,
                                          std::memory_order_relaxed)) {
        // Failure updates old. Recompute old + 1 on the next attempt.
    }
}

int main() {
    std::thread a(increment), b(increment);
    a.join();
    b.join();
    assert(count.load() == 2);
}
```

这个独立计数器用宽松顺序就够了。两次更新都是原子操作，主线程在两次 [join](https://eel.is/c++draft/thread.thread.member) 返回后才读取结果。这段代码只通过计数器交流，没有借它传递其他共享数据。即使这里的 `std::atomic<int>` 实现不是无锁的，结果也正确。对于普通 C++ 整数，如果不同线程的冲突访问中至少有一次写入，且两次访问之间没有先行发生关系，就会引起[数据竞争和未定义行为](https://eel.is/c++draft/intro.races)。前面枚举的是模型中的交错，不能用来限定这种 C++ 程序的结果。

现在将两个**原子**变量 `x` 和 `y` 初始化为零，各线程用私有变量保存读取结果。先用伪代码表示，暂不指定内存顺序。线程 1 执行 `x = 1; r1 = y`，线程 2 执行 `y = 1; r2 = x`。若所有操作按一个保持各线程内部程序顺序的总序执行，最先发生的写入一定早于另一个线程的读取，至少有一个结果为 1。[x86-TSO 模型](https://www.cl.cam.ac.uk/~pes20/weakmemory/cacm.pdf)解释了为什么对不同地址使用普通机器读写指令时可能读到两个零。每个硬件线程读取另一个位置时，自己的写入可能还在**存储缓冲区**（store buffer）中，而另一个线程的写入也还不可见。

存储缓冲让处理器可以在写入尚未完成时继续工作。编译器也可以把相互独立的指令提前执行，减少等待。这些优化必须让[可观察行为](https://eel.is/c++draft/intro.abstract)符合语言规定。C++ **内存模型**（memory model）规定了另一个线程可以观察到哪些效果。**先行发生**（happens-before）关系由线程内的先后顺序和线程间的同步关系构成，并具有传递性。例如，[释放互斥锁](https://eel.is/c++draft/thread.mutex.requirements.mutex)与随后成功获取同一把锁的操作之间存在同步关系。

以发布一次结果为例。生产者先写入普通数据，再用带*释放*（release）顺序的写入设置原子标志。若消费者用带*获取*（acquire）顺序的读取读到了这次写入的标志值，数据写入就先行发生于消费者接下来的数据读取。若没有其他写入者，消费者就能安全使用这份数据。若读到的仍是标志的初值，这次同步就没有发生，此时不能访问数据。仅靠对标志的宽松原子读写也无法安全发布这份数据。

在两个变量的例子中，即使用释放写入和获取读取，仍有可能读到两个零，因为此时两个线程都没读到对方的写入。让**四个操作全部**采用[顺序一致性](https://eel.is/c++draft/atomics.order)即可排除这种结果。这是 C++ 原子读写的默认顺序，此时四个操作须服从一个保持各线程内部顺序的总序。

::: example 存储缓冲：逐一列举
在顺序一致性下，每个线程的两个操作保持原有的顺序，所以共有 $\binom42=6$ 种交错。在每一种交错中，`r1` 和 `r2` 至少有一个是 1。
```check
def outcomes():
    ops = {0: [("x", None), (None, "y")], 1: [("y", None), (None, "x")]}
    seen = set()
    for first in itertools.combinations(range(4), 2):
        mem, reg, pos = {"x": 0, "y": 0}, {}, {0: 0, 1: 0}
        for slot in range(4):
            t = 0 if slot in first else 1
            store, load = ops[t][pos[t]]
            if store:
                mem[store] = 1
            else:
                reg[t] = mem[load]
            pos[t] += 1
        seen.add((reg[0], reg[1]))
    return seen
import itertools
same(len(list(itertools.combinations(range(4), 2))), 6)
holds((0, 0) not in outcomes())
same(sorted(outcomes()), [(0, 1), (1, 0), (1, 1)])
```
:::

## AI 训练中的原子操作 {#ai}

[Hogwild!](https://arxiv.org/abs/1106.5730)（Niu、Recht、Ré 和 Wright，2011）研究多个线程并发更新共享参数向量的随机梯度下降。其模型假定每个坐标上的加法是原子的，但计算一次梯度时读到的各个坐标仍可能有新有旧。如果梯度稀疏且很少涉及相同坐标，线程就可能少花些时间争用资源。收敛性分析还有其他假设，包括目标函数的强凸性和更新滞后程度有上界。仅凭稀疏性无法保证收敛或加速。

在 GPU 上，多个线程可以用 [CUDA 原子加法](https://docs.nvidia.com/cuda/archive/12.6.0/cuda-c-programming-guide/index.html#atomicadd)更新同一个标量累加器，例如执行分散累加（scatter-add）。当原子操作的作用域覆盖所有相关线程时，每次加法都会生效，但顺序可能改变。舍入仍然会影响结果。对采用就近舍入的 binary64 数，用通常的简短十进制形式显示时，$(0.1+0.2)+0.3=0.6000000000000001$，而 $0.1+(0.2+0.3)=0.6$。即使没有丢失更新，顺序改变也可能让结果发生变化。

[PyTorch 的确定性模式](https://docs.pytorch.org/docs/2.9/generated/torch.use_deterministic_algorithms.html)会在有确定性实现时选用该实现。对于已知的非确定性运算，若无替代实现，默认会报错。用 `torch.use_deterministic_algorithms(True)` 开启这一模式。它可能带来性能开销，单靠它无法复现整个训练过程。改变 GPU 布局也可能改变归约顺序。

::: compute 交错、比较并交换与求和的顺序
枚举两次普通自增的每一种交错，以及两次 CAS 自增的每一种调度，记录最终的值。然后按 100 种顺序对同样的 1,000 个数求和。这里显式逐项相加。Python 3.12 [改变了 `sum` 对浮点数的求和算法](https://docs.python.org/3/library/functions.html#sum)，直接调用 `sum` 可能掩盖这种现象。作为对照，先用有理数精确累加已经存储的浮点值，最后只舍入一次。
```python
import itertools
from fractions import Fraction
import random
from collections import Counter


def run_plain(order):                       # each thread: load, add, store
    x, reg, step = 0, {0: None, 1: None}, {0: 0, 1: 0}
    for t in order:
        if step[t] == 0:
            reg[t] = x
        elif step[t] == 1:
            reg[t] += 1
        else:
            x = reg[t]
        step[t] += 1
    return x


orders = set(itertools.permutations([0, 0, 0, 1, 1, 1]))
results = Counter(run_plain(o) for o in orders)
print("plain increments:", len(orders), "interleavings, final values", dict(sorted(results.items())))


def schedules(x, pcs, olds, attempts):      # each thread: load, then CAS; a failed CAS loads again
    if all(pc == "done" for pc in pcs):
        yield x, attempts
        return
    for t in (0, 1):
        if pcs[t] == "done":
            continue
        pcs2, olds2, att2 = list(pcs), list(olds), list(attempts)
        if pcs[t] == "load":
            olds2[t], pcs2[t] = x, "cas"
            yield from schedules(x, pcs2, olds2, att2)
        else:
            att2[t] += 1
            if x == olds[t]:
                pcs2[t] = "done"
                yield from schedules(x + 1, pcs2, olds2, att2)
            else:
                pcs2[t] = "load"
                yield from schedules(x, pcs2, olds2, att2)


runs = list(schedules(0, ["load", "load"], [None, None], [0, 0]))
print("CAS increments:", len(runs), "schedules, final values", dict(Counter(x for x, _ in runs)),
      "most attempts by one thread", max(max(a) for _, a in runs))

assert results == {1: 18, 2: 2}
assert Counter(sum(a) for _, a in runs) == {2: 2, 3: 4}
assert all(x == 2 for x, _ in runs)
assert (0.1 + 0.2) + 0.3 == 0.6000000000000001
assert 0.1 + (0.2 + 0.3) == 0.6

rng = random.Random(2)
numbers = [rng.random() for _ in range(1000)]
reference = float(sum(map(Fraction, numbers)))
sums = set()
for _ in range(100):
    rng.shuffle(numbers)
    total = 0.0
    for value in numbers:
        total += value
    sums.add(total)
print(f"1,000 numbers in 100 orders: {len(sums)} different sums, spread {max(sums) - min(sums):.1e},"
      f" rounded reference {reference!r}, one of them: {reference in sums}")
```
```output
plain increments: 20 interleavings, final values {1: 18, 2: 2}
CAS increments: 6 schedules, final values {2: 6} most attempts by one thread 2
1,000 numbers in 100 orders: 20 different sums, spread 1.6e-12, rounded reference 504.0210525391748, one of them: False
```
:::

每一种 CAS 调度都以 2 结束。四种需要重试一次，两种无需重试。100 种求和顺序给出 20 个不同的和。每次加法都会对部分和舍入，顺序改变时，舍入误差的累积过程也会改变。本次实验的 20 个结果中，没有一个等于只在最后舍入一次的参考值。

接下来用真实线程试试同一个更新。在 CPython 中，[`time.sleep(0)`](https://docs.python.org/3/library/time.html#time.sleep) 让其他线程有机会在读取和写回之间运行，但不能保证一定会切换，更不能指定下一个运行的线程。

```python norun
import threading
import time

N, THREADS = 10_000, 4
count = 0
lock = threading.Lock()


def plain():
    global count
    for _ in range(N):
        value = count
        time.sleep(0)                       # let another thread run between the load and the store
        count = value + 1


def locked():
    global count
    for _ in range(N):
        with lock:
            value = count
            time.sleep(0)
            count = value + 1


for worker in (plain, locked):
    count = 0
    threads = [threading.Thread(target=worker) for _ in range(THREADS)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    print(f"{worker.__name__:7s} {count:,} of {N * THREADS:,}")
```

在一台四核机器上用 CPython 3.11 运行一次，40,000 次自增中，不加锁时只计入了 10,004 次，加锁时全部计入。未加锁的计数可能因运行而异。几个线程可能读到同一个值，一次延迟的写回甚至能覆盖更大的计数。仅凭最终数字无法推断事件的先后顺序。

## 本站相关内容 {#elsewhere}

[计算机科学基础，模块 10](../cs/module_10_ZH.html#s5) 介绍竞态条件、锁和死锁。[AI 与大语言模型的数学基础，模块 7](../ai-maths/module_07_ZH.html#precision) 解释了舍入为何会让求和顺序影响结果。[模块 19](../ai-maths/module_19_ZH.html#formats) 介绍训练中使用的格式。

## 练习 {#exercises}

:::: exercise 每个线程两步 {#ex-2-1} ★
从 `x = 0` 开始，两个线程各自读取 `x`，然后把读到的值加 1 写回。共有多少种交错？其中有多少种给出正确答案？
::: solution
从四个位置中为第一个线程选两个，共有 $\binom42=6$ 种交错。只有让一个线程完全在另一个线程之前运行的那两种给出 2。
```check
import itertools
def two_steps(order):
    x, reg = 0, {}
    for t in order:
        if t in reg:
            x = reg[t] + 1
        else:
            reg[t] = x
    return x
orders = set(itertools.permutations([0, 0, 1, 1]))
same(len(orders), 6)
same(sum(1 for o in orders if two_steps(o) == 2), 2)
```
:::
::::

:::: exercise 三个线程与 CAS 循环 {#ex-2-2} ★★
三个线程用 CAS 循环给 `x = 0` 自增。三个线程都先读到 0。随后每一轮中，尚未成功的线程按 A、B、C 的顺序各尝试一次强 CAS。失败的线程立即重新读取，下一轮再试。跟踪这些尝试。一共有多少次尝试？最终的值是多少？
::: solution
A 的 CAS(0 → 1) 成功。B 和 C 的 CAS(0 → 1) 失败，两者都读取 1。B 的 CAS(1 → 2) 成功。C 的 CAS(1 → 2) 失败，C 读取 2。C 的 CAS(2 → 3) 成功。A 尝试了 1 次，B 尝试了 2 次，C 尝试了 3 次，共 6 次。`x` 最终为 3。

有 $n$ 个线程时，每次成功的自增对其余每个尚未完成的线程至多使一次尝试失效。计入成功的尝试，总次数至多为 $1+2+\cdots+n=n(n+1)/2$。本题的调度恰好达到这个上界。无锁算法仍可能需要许多次重试。
```check
def cas_attempts(n):
    x, waiting, attempts = 0, list(range(n)), 0
    olds = {t: 0 for t in waiting}
    while waiting:
        done = None
        for t in list(waiting):
            attempts += 1
            if olds[t] == x:
                x, done = x + 1, t
            else:
                olds[t] = x
        waiting.remove(done)
    return attempts, x
same(cas_attempts(1), (1, 1))
same(cas_attempts(2), (3, 2))
same(cas_attempts(3), (6, 3))
same(cas_attempts(5)[0], 15)
```
:::
::::

:::: exercise 三次自增 {#ex-2-3} ★★★
三个线程都以读取、相加、写回三步对 `x = 0` 执行 `x = x + 1`。证明在 1,680 种交错中，恰好有 6 种给出 3。
::: solution
每个线程写回的是它读到的值加 1，所以最终值是最后一个写回的线程读到的值加 1。要使最终值为 3，这个线程必须读到 2，而 2 是另一个线程在读到 1 之后写回的，1 又是剩下的那个线程在读到 0 之后写回的。所以每个线程的读取都在前一个线程的写回之后，三个线程依次运行。三个线程的 $3!=6$ 种顺序都可以，其他交错都不行。
```check
import itertools
def final(order):
    x, reg, step = 0, {}, {0: 0, 1: 0, 2: 0}
    for t in order:
        if step[t] == 0:
            reg[t] = x
        elif step[t] == 2:
            x = reg[t] + 1
        step[t] += 1
    return x
orders = set(itertools.permutations([0, 0, 0, 1, 1, 1, 2, 2, 2]))
same(len(orders), 1680)
same(sum(1 for o in orders if final(o) == 3), 6)
```
:::
::::

## 自测 {#quiz}

```quiz
? 从 `x = 0` 开始，两个线程都以读取、相加、写回三步执行 `x = x + 1`。20 种交错中有多少种给出 2？
- [ ] 18
- [ ] 10
- [x] 2
> 只有让一个线程完全在另一个线程之前运行的那两种。

? 在演示的自增操作中，一次失败的强比较并交换告诉线程什么？
- [x] 自它读取以来，另一个线程改变了这个值，所以它应当重新读取并重试
- [ ] 这个值不能被改变
- [ ] 锁被另一个线程持有
> 只有当这个位置仍然保存着期望值时，CAS 才会写入。

? 为什么同一个 GPU 步骤运行两次，得到的和可能在最后几位上不同？
- [ ] 原子加法丢失了一些更新
- [x] 加法发生的顺序不同，而浮点加法不满足结合律
- [ ] GPU 每次舍入的方式不同
> 每次原子加法都会生效。顺序可能改变，而每个中间结果都要舍入。
```
