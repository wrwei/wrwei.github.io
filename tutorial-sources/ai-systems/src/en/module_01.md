---
title: Threads, processes and asyncio in Python
part: 1
minutes: 80
needs: Python; processes and threads (Computer Science Fundamentals 10)
lead: Choose between threads, processes and an event loop for a Python job, and predict how much faster it can get.
goals:
  - Explain what the global interpreter lock (GIL) protects and when NumPy and PyTorch can use several cores
  - Choose threads, processes or asyncio for a task that computes or one that waits
  - Distinguish Amdahl's fixed-size speed-up from Gustafson's scaled speed-up
---

## The global interpreter lock {#gil}

A **process** has its own address space. Its **threads** share that address space and are scheduled by the operating system, as [Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s1) explains. Threads of one process can run simultaneously on different cores. In a CPython interpreter with the **global interpreter lock** (GIL) enabled, only the thread holding that interpreter's GIL can execute Python bytecode. Other threads can still be doing native work.

The [switch interval](https://docs.python.org/3/library/sys.html#sys.setswitchinterval) is a target duration for a thread's turn. Inspect it in seconds with `sys.getswitchinterval()`. A value of 0.005 means 5 ms. A blocking operation may give up the GIL sooner, and a long native call holding it may delay a switch. The operating system decides which ready thread runs next.

The GIL protects interpreter internals such as reference counts. CPython normally [releases it around blocking I/O](https://docs.python.org/3/c-api/threads.html). A native routine can also release it during computation, subject to the rules for accessing Python objects. The details matter. For example, [`hashlib`](https://docs.python.org/3/library/hashlib.html) releases it when a constructor or a single `update` call receives more than 2,047 bytes.

Separate two questions. Can other Python threads run during a call? Does that call itself use multiple cores? [Many NumPy operations](https://numpy.org/doc/stable/reference/thread_safety.html) on numeric arrays release the GIL, while operations on arrays of Python objects generally keep it. Independent calls such as `np.exp` on separate numeric arrays can then overlap. A matrix product may itself use a [multithreaded BLAS library](https://numpy.org/doc/stable/reference/global_state.html). PyTorch also supports [parallel work within a CPU operation](https://docs.pytorch.org/docs/2.9/generated/torch.set_num_threads.html). The operation, array size, backend and thread settings determine how much parallelism you actually get.

CPython 3.13 introduced an optional **free-threaded** build (PEP 703), [officially supported from 3.14](https://peps.python.org/pep-0779/). With the GIL disabled, several threads can execute Python code in parallel. A compatible extension build is needed, and importing an extension that has not declared support can enable the GIL again. On CPython 3.13 and later, check [`sys._is_gil_enabled()`](https://docs.python.org/3/howto/free-threading-python.html) after imports. The examples below assume one GIL-enabled interpreter per process.

## Three ways to do several things {#models}

Here are three common ways to organise concurrent work in Python.

- **Threads** (`threading`, `concurrent.futures.ThreadPoolExecutor`) share memory and are cheap to start. They suit work that waits, and work done in native code that releases the GIL. Coordinate conflicting accesses to shared data, for example with the lock in Module 2.
- **Processes** (`multiprocessing`, `ProcessPoolExecutor`) can execute Python bytecode on several cores. Starting workers takes time. [Process pools](https://docs.python.org/3/library/concurrent.futures.html#processpoolexecutor) normally serialise arguments and results with pickle for transport between address spaces. The callable must also be picklable.
- **asyncio** uses [cooperative scheduling](https://docs.python.org/3/library/asyncio-task.html#task-object). One event loop runs one task at a time on its thread. When a task suspends, for instance on `await` of a pending network result, the loop can run another ready task. Using `await` on an already completed result need not suspend. A long synchronous computation or a blocking call such as `time.sleep` holds up that loop even if it releases the GIL.

For waiting, try asyncio with nonblocking APIs or a thread pool for blocking calls. For substantial pure-Python computation, try processes. For NumPy or PyTorch, measure one call first. Adding workers outside a multithreaded routine can create [more runnable threads than cores](https://docs.pytorch.org/docs/2.9/notes/multiprocessing.html#cpu-oversubscription). Even independent elementwise operations may compete for memory bandwidth.

::: example What processes cost
Eight tasks of 2 s of pure-Python computation each take 16 s one after another. On four equally fast cores, a balanced split needs 4 s of computation. Suppose starting a worker costs 0.3 s and sending each task's data costs 0.05 s. Assume the four workers start in parallel and their transfers do not contend. Each worker starts once and runs two tasks, so it is busy for $0.3+2\times(0.05+2)=4.4$ s, a speed-up of $16/4.4\approx3.64$.
```check
same(Rational(3, 10) + 2*(Rational(5, 100) + 2), Rational(44, 10))
rounds(16/Rational(44, 10), "3.64")
```
:::

Save the following experiment as a Python file and run it as a script. The main guard keeps worker processes that import the file from starting their own pools. A prime count represents computation and `time.sleep` represents blocking waits. For the event loop, use `asyncio.sleep` so that each timer can suspend its task.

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

One run on a four-core machine with CPython 3.11 gave these times. The timers include task submission and waiting for results. They exclude pool construction and shutdown, but can include starting workers on demand. Small jobs, process start methods and machine load can change even the ranking.

| Job | One after another | 4 threads | 4 processes | 10 threads | asyncio |
|---|---|---|---|---|---|
| Counting primes, 8 tasks | 1.41 s | 1.43 s | 0.39 s | | |
| Waiting 0.2 s, 40 times | 8.01 s | | | 0.80 s | 0.20 s |

Threads gave no computational speed-up here, as expected under the GIL. The process pool achieved $1.41/0.39\approx3.6$ times the sequential rate. For the timers, ten threads handle four waves of ten waits, giving an ideal time of $4\times0.2=0.8$ s. The event loop starts all forty waits in one wave. A real service may limit concurrent requests.

```check
rounds(Rational(141, 39), "3.6")
same(ceiling(Rational(40, 10))*Rational(2, 10), Rational(4, 5))
```

## How much faster can it get {#limits}

Fix the workload and normalise its single-worker time to 1. Let $f$ be the fraction of that time spent on work we can divide evenly among $p$ equally fast workers. Assume no extra overhead or resource contention. The time becomes $(1-f)+f/p$, so the **speed-up** is
$$
S(p)=\frac{1}{(1-f)+f/p}.
$$
This is **Amdahl's law** ([1967](https://www.cs.cmu.edu/~18742/papers/Amdahl1967.pdf)). For $0<f<1$, the speed-up approaches $1/(1-f)$ from below. If $f=0$ there is no gain, and if $f=1$ the ideal speed-up is $p$.

Now fix the time budget and grow the workload. In this second model $f$ denotes the fraction of the **parallel run's elapsed time** spent in its parallel phase. With the total time on $p$ workers normalised to 1, the serial phase takes $1-f$ and the parallel phase takes $f$. Doing that larger job on one worker takes $(1-f)+fp$, so the **scaled speed-up** is
$$
S_{\rm scaled}(p)=(1-f)+fp .
$$
This is **Gustafson's law** ([1988](https://doi.org/10.1145/42411.42415)). It applies when the parallel phase can do proportionally more work in the same time. The two laws use different baselines for $f$.

::: example Ninety-five per cent parallel
With $f=0.95$, eight cores give $S=1/(0.05+0.95/8)\approx5.93$, and no number of cores gives more than $1/0.05=20$. For a scaled run with 95% of its elapsed time in the parallel phase, eight cores give a scaled speed-up of $0.05+0.95\times8=7.65$.
```check
f = Rational(95, 100)
rounds(1/((1 - f) + f/8), "5.93")
same(1/(1 - f), 20)
same((1 - f) + f*8, Rational(765, 100))
rounds(1/(Rational(1, 100) + Rational(99, 100)/64), "39.26")
rounds(100/(64*Rational(1, 100) + Rational(99, 100)), "61.35")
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

With $f=0.99$ in the fixed-size model, 64 cores give a speed-up of about 39.26. Parallel efficiency $S(p)/p$ is then about 61.35%. During the serial phase only one core contributes to this job.

## Elsewhere on this site {#elsewhere}

[Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s1) introduces processes, threads and scheduling, and its section on [race conditions](../cs/module_10_EN.html#s5) leads into Module 2. The [AI Agents series](../agent/module_15_EN.html#s4) uses an asyncio semaphore to limit concurrent lookups.

## Exercises {#exercises}

:::: exercise Sixteen cores {#ex-1-1} ★
A fixed job spends 90% of its single-core time on parallelisable work. What speed-up does Amdahl's law predict on 16 cores?
::: solution
$S=1/(0.1+0.9/16)=1/0.15625=6.4$, far from 16.
```check
same(1/(Rational(1, 10) + Rational(9, 10)/16), Rational(32, 5))
```
:::
::::

:::: exercise Ten times faster {#ex-1-2} ★★
Under Amdahl's law, what fraction of the single-core time must be parallelisable for 16 cores to give a speed-up of 10?
::: solution
Rearranging $1/((1-f)+f/16)=10$ gives $1-\tfrac{15}{16}f=0.1$, so $f=0.9\times\tfrac{16}{15}=0.96$.
```check
f_ = symbols('f_')
same(solve(Eq(1/((1 - f_) + f_/16), 10), f_), [Rational(24, 25)])
```
:::
::::

:::: exercise Reading a measured speed-up {#ex-1-3} ★★★
For the same job relative to one core, the measured speed-up is 6 on 8 cores and 9 on 16. Assuming Amdahl's law, estimate the serial fraction $e$ from each measurement. What does the difference suggest?
::: solution
Amdahl's law with serial fraction $e$ is $1/S=e+(1-e)/p$, so $e=(1/S-1/p)/(1-1/p)$, the [Karp–Flatt metric](https://doi.org/10.1145/78607.78614). On 8 cores $e=(1/6-1/8)/(7/8)=1/21\approx0.048$. On 16 cores $e=(1/9-1/16)/(15/16)=7/135\approx0.052$. The ideal fixed-work model predicts the same $e$ both times. These effective fractions can reflect overhead, uneven work distribution and measurement noise. Repeat the timings before attributing the small increase to communication or synchronisation.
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

## Check yourself {#quiz}

```quiz
? Four threads share one GIL-enabled CPython interpreter on a four-core machine. What speed-up should you expect for pure-Python arithmetic?
- [x] Little or none, because only one thread runs Python bytecode at a time
- [ ] About 4, one thread per core
- [ ] About 2, because of overhead
> The GIL makes these threads take turns. For a large pure-Python calculation, try processes.

? Which model suits 1,000 network requests that spend most of their time waiting?
- [ ] One process per request
- [x] asyncio, or a pool of threads
- [ ] One thread, one request after another
> A thread can release the GIL during network I/O. With nonblocking clients, one event loop can manage many outstanding requests.

? A fixed job is 90% parallel. What speed-up does Amdahl's law approach as the number of cores grows without bound?
- [ ] 90
- [ ] 9
- [x] 10
> $1/(1-0.9)=10$.
```
