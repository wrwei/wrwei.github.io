---
title: Threads, processes and asyncio in Python
part: 1
minutes: 80
needs: Python; processes and threads (Computer Science Fundamentals 10)
lead: Choose between threads, processes and an event loop for a Python job, and predict how much faster it can get.
goals:
  - Explain what the global interpreter lock (GIL) blocks, and why NumPy and PyTorch still use several cores
  - Choose threads, processes or asyncio for a task that computes or one that waits
  - Bound the speed-up with Amdahl's law, and the scaled speed-up with Gustafson's
---

## The global interpreter lock {#gil}

A **process** is a running program with its own memory; its **threads** share that memory and are scheduled by the operating system, as [Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s1) explains. On a machine with several cores, threads of one process can run at the same moment. Standard CPython, the usual Python interpreter, limits this: a thread must hold the **global interpreter lock** (GIL) to run Python bytecode, so only one thread runs Python code at a time. A thread that wants the lock asks for it after 5 ms (`sys.getswitchinterval()`), and the running thread gives it up at its next switch point, so threads take turns rather than run together.

The lock protects the interpreter's own bookkeeping, such as the reference counts of objects. Native code can release it while it works without touching Python objects, but the code decides: the standard library releases it while it waits for a file, a network reply or a timer, and `hashlib` while it hashes, but `re` keeps it while it matches. NumPy releases it inside large array operations. Its matrix products run in a linear-algebra library that starts threads of its own; its elementwise operations, such as `np.exp`, run on one core, but your own threads can run several at once. PyTorch releases the lock too, and runs large operations on several cores. So a program that spends its time in NumPy's matrix products or in PyTorch already uses several cores, while a loop of plain Python arithmetic uses one, however many threads run it.

Since Python 3.13, CPython also comes in an optional **free-threaded** build without the GIL (PEP 703), experimental in 3.13 and officially supported since 3.14. In it, threads run Python code on several cores at once. It is not the default build, it runs single-threaded code somewhat slower, and an extension module must be built for it; one not marked as safe turns the GIL back on when imported.

## Three ways to do several things {#models}

Python offers three models, each suited to a different kind of work.

- **Threads** (`threading`, `concurrent.futures.ThreadPoolExecutor`) share memory and are cheap to start. They suit work that waits, and work done in native code that releases the GIL. Shared data needs locks, as Module 2 shows.
- **Processes** (`multiprocessing`, `ProcessPoolExecutor`) each have their own interpreter and their own GIL, so they run Python code on several cores at once. They cost more: starting a process takes time, and arguments and results are copied between processes by pickling them (turning them into bytes).
- **asyncio** runs many tasks in one thread. Each task can give up control only at an `await`, typically while it waits for the network, and an event loop resumes whichever task is ready. It handles thousands of waits at once with little memory, but a task that computes for a long time without awaiting blocks all the others.

The rule of thumb follows: for waiting, use asyncio or threads; for pure-Python computation, use processes; for NumPy's matrix products and for PyTorch, the library's own threads usually suffice; for NumPy's elementwise work, threads help.

::: example What processes cost
Eight tasks of 2 s of pure-Python computation each take 16 s one after another. Four processes need at least 4 s. Suppose starting a worker costs 0.3 s and sending each task's data costs 0.05 s. Each worker starts once and runs two tasks, so it is busy for $0.3+2\times(0.05+2)=4.4$ s, a speed-up of $16/4.4\approx3.64$ instead of 4.
```check
same(Rational(3, 10) + 2*(Rational(5, 100) + 2), Rational(44, 10))
rounds(16/Rational(44, 10), "3.64")
```
:::

Here is the same comparison as a real experiment, run once on a four-core machine. A function that counts primes in pure Python stands in for computation, and `time.sleep` stands in for waiting.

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

One run on one machine (four cores, CPython 3.11) gave these times; yours will differ, but not in shape.

| Job | One after another | 4 threads | 4 processes | 10 threads | asyncio |
|---|---|---|---|---|---|
| Counting primes, 8 tasks | 1.41 s | 1.43 s | 0.39 s | | |
| Waiting 0.2 s, 40 times | 8.01 s | | | 0.80 s | 0.20 s |

Threads did not speed up the computation at all, because of the GIL. Processes made it 3.6 times faster on four cores, a little below 4 because of their costs. For waiting, ten threads overlap ten waits at a time, and asyncio overlaps all forty.

## How much faster can it get {#limits}

Suppose a fraction $f$ of a program's running time can be shared among $p$ workers and the rest, $1-f$, cannot. The time falls from 1 to $(1-f)+f/p$, so the **speed-up** is
$$
S(p)=\frac{1}{(1-f)+f/p}.
$$
This is **Amdahl's law** (1967). However many workers you add, $S$ stays below $1/(1-f)$: the part that cannot be shared sets a ceiling.

Amdahl fixes the size of the problem. Often a larger machine is used for a larger problem instead: more data in the same time. If the parallel part grows with $p$ while the serial part stays the same, the time on $p$ workers is still $(1-f)+f$ and the same work would take $(1-f)+fp$ on one, so the **scaled speed-up** is
$$
S_{\rm scaled}(p)=(1-f)+fp .
$$
This is **Gustafson's law** (1988). It explains why training runs grow with the clusters they run on: the serial part matters less when the parallel part grows.

::: example Ninety-five per cent parallel
With $f=0.95$, eight cores give $S=1/(0.05+0.95/8)\approx5.93$, and no number of cores gives more than $1/0.05=20$. If the problem grows with the cores, eight cores give a scaled speed-up of $0.05+0.95\times8=7.65$.
```check
f = Rational(95, 100)
rounds(1/((1 - f) + f/8), "5.93")
same(1/(1 - f), 20)
same((1 - f) + f*8, Rational(765, 100))
```
:::

::: compute Speed-up tables
Print Amdahl's speed-up for several parallel fractions and numbers of cores, with the limit for unlimited cores, and Gustafson's scaled speed-up for $f=0.95$.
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

Even at $f=0.99$, 64 cores give about 39, well short of 64: a serial part of one per cent wastes almost forty per cent of the machine. Amdahl's limit is a ceiling to stay well below, not a target.

## Elsewhere on this site {#elsewhere}

[Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s1) introduces processes, threads and scheduling, and its section on [race conditions](../cs/module_10_EN.html#s5) leads into Module 2. The [AI Agents series](../agent/module_15_EN.html#s4) uses asyncio to serve many requests at once.

## Exercises {#exercises}

:::: exercise Sixteen cores {#ex-1-1} ★
A program is 90% parallel. What speed-up can 16 cores give?
::: solution
$S=1/(0.1+0.9/16)=1/0.15625=6.4$, far from 16.
```check
same(1/(Rational(1, 10) + Rational(9, 10)/16), Rational(32, 5))
```
:::
::::

:::: exercise Ten times faster {#ex-1-2} ★★
What fraction of a program must be parallel for 16 cores to make it 10 times faster?
::: solution
Solve $1/((1-f)+f/16)=10$: $1-\tfrac{15}{16}f=0.1$, so $f=0.9\times\tfrac{16}{15}=0.96$.
```check
f_ = symbols('f_')
same(solve(Eq(1/((1 - f_) + f_/16), 10), f_), [Rational(24, 25)])
```
:::
::::

:::: exercise Reading a measured speed-up {#ex-1-3} ★★★
A program runs 6 times faster on 8 cores and 9 times faster on 16. Assuming Amdahl's law, estimate the serial fraction $e$ from each measurement. What does the difference suggest?
::: solution
Amdahl's law with serial fraction $e$ is $1/S=e+(1-e)/p$, so $e=(1/S-1/p)/(1-1/p)$, the **Karp–Flatt metric**. On 8 cores $e=(1/6-1/8)/(7/8)=1/21\approx0.048$; on 16 cores $e=(1/9-1/16)/(15/16)=7/135\approx0.052$. A truly serial fraction would give the same $e$ every time. Here $e$ grows with the number of cores, which points to an overhead that grows with them, such as communication or synchronisation, rather than a fixed serial part.
```check
def karp_flatt(S, p):
    return (1/Integer(S) - Rational(1, p))/(1 - Rational(1, p))
same(karp_flatt(6, 8), Rational(1, 21))
same(karp_flatt(9, 16), Rational(7, 135))
holds(karp_flatt(9, 16) > karp_flatt(6, 8))
```
:::
::::

## Check yourself {#quiz}

```quiz
? In standard CPython, a pure-Python, CPU-bound function runs on 4 threads of a 4-core machine. What speed-up should you expect?
- [x] About none: only one thread runs Python bytecode at a time
- [ ] About 4, one thread per core
- [ ] About 2, because of overhead
> The GIL makes the threads take turns; use processes for pure-Python computation.

? Which model suits 1,000 network requests that spend most of their time waiting?
- [ ] One process per request
- [x] asyncio, or a pool of threads
- [ ] One thread, one request after another
> Waiting releases the GIL, and asyncio can overlap thousands of waits in one thread.

? A program is 90% parallel. What is the largest speed-up any number of cores can give?
- [ ] 90
- [ ] 9
- [x] 10
> $1/(1-0.9)=10$.
```
