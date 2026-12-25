---
title: 原子操作、内存顺序与无锁更新
part: 1
minutes: 85
needs: 模块 1；竞态条件与锁（计算机科学基础模块 10）
lead: 深入到锁的下面，看看构成锁的原子操作和内存顺序，以及 AI 训练在哪些地方依赖它们。
goals:
  - 数出丢失更新的交错，并用比较并交换修正这个更新
  - 解释为什么处理器和编译器会对内存操作重新排序，以及“先行发生”保证了什么
  - 解释为什么原子浮点加法会使 GPU 上的归约结果不确定
---

## 交错 {#interleavings}

语句 `x = x + 1` 看起来是一步，但处理器把它分成三步执行：把 `x` **读取**（load）到寄存器中，给寄存器**加** 1（add），再把寄存器**写回**（store）`x`。因此，两个线程各自对共享的 `x = 0` 做一次自增，一共要执行六步，每个线程三步；调度器可以按任何顺序把它们交错（interleave）在一起，只要每个线程自己的步骤保持原有的顺序。[计算机科学基础，模块 10](../cs/module_10_ZH.html#s5) 在它的实验中强制制造了一种坏的交错；这里则把所有交错都数出来。

选定六个位置中哪三个属于第一个线程，就确定了一种交错，所以共有 $\binom63=20$ 种。只有当一个线程在另一个线程写回之后才读取时，结果才是 2；而一个线程的读取是它的第一步，写回是它的最后一步，所以只有当一个线程完全在另一个线程之前运行时才会这样：20 种交错中只有 2 种。在其余 18 种中，两个线程都读到 0，都写回 1，有一次更新丢失了。在真实程序中这种情况多久发生一次取决于时机，这就是为什么竞态条件（race condition）时有时无、难以复现。在有 GIL 的 CPython 中，这个竞态条件真实存在，只是被掩盖了：从 Python 3.10 起，解释器只在某些位置交出 GIL，例如函数调用处或跳回循环开头的地方，所以实际上对整数做的单纯的 `x = x + 1` 不会被拆开。但语言并没有承诺这一点：如果更新中含有一次调用，例如 `x = x + f()`，或者在 Python 3.9 中，或者在自由线程构建中，更新都会丢失。

::: example 数一数交错
两个各有三步的线程有 $\binom63=20$ 种交错，其中 2 种是正确的。三个各有三步的线程有 $9!/(3!)^3=1{,}680$ 种。
```check
same(binomial(6, 3), 20)
same(factorial(9)/factorial(3)**3, 1680)
```
:::

::: widget name=race
在普通更新方式下，手动让两个线程一步一步地执行，直到丢失一次更新。然后分别切换到加锁和比较并交换方式，再试着丢失一次更新。每种修正的代价是什么：谁要等待，谁要重复工作？
:::

## 原子操作与内存顺序 {#atomics}

**锁**（lock）通过把这三步变成一个临界区来修正竞态条件：线程在读取之前获取锁，在写回之后释放锁，在此期间另一个线程等待。锁本身由**原子**（atomic）指令构成，处理器把这样的指令作为一个不可分割的步骤来执行。其中最重要的有两条。**取并加**（fetch-and-add）在一步之内给一个内存位置加上一个数，并返回旧值。**比较并交换**（compare-and-swap，CAS）接受一个位置、一个期望值和一个新值；只有当这个位置仍然保存着期望值时，它才写入新值，并报告是否写入了。

**CAS 循环**不用锁就能完成自增：读取旧值，然后尝试 CAS(旧值 → 旧值 + 1)；如果 CAS 失败，说明另一个线程在这期间改变了值，于是重新读取并重试。不会有更新丢失，因为过时的 CAS 总会失败。也没有哪个线程需要等待另一个线程，而且一次 CAS 失败只可能是因为另一个线程的 CAS 成功了，所以总有某个线程能完成它的更新：这就是**无锁**（lock-free）的含义。如果持有锁的线程被调度器暂停，所有需要这把锁的线程也都会停下来；而处在 CAS 循环中的线程被暂停时，不会阻塞任何人。代价是争用时的重复工作。计数器不需要这个循环：取并加一步就能完成自增，从不重试，而 GPU 的原子加法就是一种取并加。CAS 循环用于没有哪条单独的指令能完成的更新，例如维护一个不断更新的最大值。

::: example 争用下的 CAS 循环
`x` 为 5。线程 A 和 B 都读到 5。A 的 CAS(5 → 6) 成功。B 的 CAS(5 → 6) 失败，因为 `x` 现在是 6，于是 B 读取 6，它的 CAS(6 → 7) 成功。结果是 7，两次自增用了三次 CAS 尝试。
```check
x_ = 5
a_ok = (x_ == 5)
x_ = 6 if a_ok else x_
b_ok_first = (x_ == 5)
holds(a_ok and not b_ok_first)
x_ = x_ + 1
same(x_, 7)
```
:::

即使没有丢失的更新，线程看到彼此写入的顺序也可能出人意料。取 `x = y = 0`，让线程 1 运行 `x = 1; r1 = y`，线程 2 运行 `y = 1; r2 = x`。如果这四个操作按某个单一的顺序发生，那么最先运行的是一次写入，所以至少有一个线程会读到 1：6 种交错中没有一种给出 `r1 = r2 = 0`。然而在普通的 x86 处理器上，这个结果确实会出现。每个核心把它的写入放进一个**存储缓冲区**（store buffer），并在这次写入到达内存之前就让下一次读取先执行，所以两次读取都可能读到 0。编译器也会对内存操作重新排序，原因相同：为了速度。

因此，编程语言定义了**内存模型**（memory model）。只有当一个线程的写入**先行发生于**（happens before）另一个线程的读取时，才能保证这次写入对那次读取可见。先行发生关系来自同步：一个线程在释放锁之前所做的一切，对下一个获取这把锁的线程都是可见的；带*释放*（release）顺序的原子写入被带*获取*（acquire）顺序的原子读取读到时，也是如此。启动线程和等待线程结束（join）也会建立同样的保证。没有这样的联系，一个线程可能很晚才看到另一个线程的写入，或者看到的顺序与写入的顺序不同。*释放*使线程之前的操作留在这次写入之前，*获取*使线程之后的操作留在这次读取之后；两者都不能阻止一次读取越过之前的一次写入，所以它们不能排除 `r1 = r2 = 0`。要排除它，需要*顺序一致*（sequentially consistent）的原子操作，这是 C++ 原子操作和 Java 的 `volatile` 的默认语义，它们在 x86 上会在下一次读取之前清空存储缓冲区。

::: example 存储缓冲：逐一列举
每个线程的两个操作保持原有的顺序，所以共有 $\binom42=6$ 种交错。在每一种交错中，`r1` 和 `r2` 至少有一个是 1。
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

不同步的更新并不总是致命的。**Hogwild!**（Niu、Recht、Ré 和 Wright，2011）在许多线程中运行随机梯度下降，这些线程完全不加锁地更新一个共享的参数向量，所以一个线程计算梯度时所用的值，可能正被其他线程改到一半；只有单个坐标上的每一次加法是原子的。当每个梯度只涉及少数几个坐标时（许多稀疏问题就是这样），这样的冲突很少发生，训练仍然收敛，而且比加锁更快。

在 GPU 上，成千上万个线程常常用原子加法累加到同一块内存中：分散累加（scatter-add）、嵌入梯度的更新、某些归约。每次加法都是原子的，所以没有一次会丢失，但加法的顺序每次运行都不同。浮点加法不满足结合律：在 binary64 中，$(0.1+0.2)+0.3=0.6000000000000001$，而 $0.1+(0.2+0.3)=0.6$。所以和的最后几位每次运行都不同；而训练会把每个结果送入下一步，小的差别可能会放大。PyTorch 的 `torch.use_deterministic_algorithms(True)` 会选用顺序固定、但速度较慢的内核，在没有这种内核的地方则报错。改变 GPU 的数量也会改变 all-reduce 求和的顺序，所以不能指望在不同的布局之间得到逐位相同的结果。

::: compute 交错、比较并交换与求和的顺序
枚举两次普通自增的每一种交错，以及两次 CAS 自增的每一种调度，记录最终的值；然后按 100 种顺序对同样的 1,000 个数求和。
```python
import itertools
import math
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

rng = random.Random(2)
numbers = [rng.random() for _ in range(1000)]
sums = set()
for _ in range(100):
    rng.shuffle(numbers)
    sums.add(sum(numbers))
print(f"1,000 numbers in 100 orders: {len(sums)} different sums, spread {max(sums) - min(sums):.1e},"
      f" correctly rounded sum {math.fsum(numbers)!r}, one of them: {math.fsum(numbers) in sums}")
```
```output
plain increments: 20 interleavings, final values {1: 18, 2: 2}
CAS increments: 6 schedules, final values {2: 6} most attempts by one thread 2
1,000 numbers in 100 orders: 20 different sums, spread 1.6e-12, correctly rounded sum 504.0210525391748, one of them: False
```
:::

每一种 CAS 调度都以 2 结束，代价是其中一些调度要重试一次。100 种顺序给出 20 个不同的和，没有一个是错误的：每一次加法都是正确舍入的，这些顺序的区别只在于它们做了哪些舍入。没有一个和等于 `math.fsum` 计算出的正确舍入的和。

下面用真实线程重现同一个竞态条件，供你自己运行。这里的 `time.sleep(0)` 是一次在读取和写回之间释放 GIL 的调用，所以另一个线程会在这里运行，就像在自由线程构建中，另一个线程可以在任意两步之间运行一样。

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

在一台机器上（四核，CPython 3.11）运行一次，不加锁时 40,000 次自增只计入了 10,004 次，加锁时 40,000 次全部计入。几乎正好是四分之一：每个线程都在 `time.sleep(0)` 处让出，所以四个线程轮流运行，都读到同一个值，每四次自增中有三次丢失。

## 本站相关内容 {#elsewhere}

[计算机科学基础，模块 10](../cs/module_10_ZH.html#s5) 介绍竞态条件、锁和死锁。[AI 与大语言模型的数学基础，模块 7](../ai-maths/module_07_ZH.html#precision) 解释舍入，这正是求和的顺序之所以重要的原因；[模块 19](../ai-maths/module_19_ZH.html#formats) 介绍训练中使用的格式。

## 练习 {#exercises}

:::: exercise 每个线程两步 {#ex-2-1} ★
两个线程都分两步给 `x` 自增：读取 `x`，然后把读到的值加 1 写回。共有多少种交错？其中有多少种给出正确答案？
::: solution
选定四个位置中哪两个属于第一个线程：共 $\binom42=6$ 种交错。只有让一个线程完全在另一个线程之前运行的那两种给出 2。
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
三个线程用 CAS 循环给 `x = 0` 自增。三个线程都先读到 0；然后它们按 A、B、C 的顺序尝试各自的 CAS，每个失败的线程都在下一次尝试之前立即重新读取。跟踪这些尝试。一共有多少次尝试？最终的值是多少？
::: solution
A 的 CAS(0 → 1) 成功；B 和 C 的 CAS(0 → 1) 失败，两者都读取 1。B 的 CAS(1 → 2) 成功；C 的 CAS(1 → 2) 失败，C 读取 2。C 的 CAS(2 → 3) 成功。A 尝试了 1 次，B 2 次，C 3 次：一共 6 次，`x` 最终为 3。在这种最坏情况下，$n$ 个线程的尝试次数为 $1+2+\cdots+n=n(n+1)/2$，所以争用可能使无锁计数器比加锁更慢。
```check
def cas_attempts(n):
    x, waiting, attempts = 0, list(range(n)), 0
    olds = {t: 0 for t in waiting}
    while waiting:
        done = None
        for t in list(waiting):
            attempts += 1
            if olds[t] == x and done is None:
                x, done = x + 1, t
            else:
                olds[t] = None
        waiting.remove(done)
        for t in waiting:
            olds[t] = x
    return attempts, x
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

? 一次失败的比较并交换告诉线程什么？
- [x] 自它读取以来，另一个线程改变了这个值，所以它应当重新读取并重试
- [ ] 这个值不能被改变
- [ ] 锁被另一个线程持有
> 只有当这个位置仍然保存着期望值时，CAS 才会写入。

? 为什么同一个 GPU 步骤运行两次，得到的和可能在最后几位上不同？
- [ ] 原子加法丢失了一些更新
- [x] 加法发生的顺序不同，而浮点加法不满足结合律
- [ ] GPU 每次舍入的方式不同
> 每次原子加法都保留了下来，但顺序每次运行都不同。
```
