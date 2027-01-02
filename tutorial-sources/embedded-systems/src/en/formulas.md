---
title: Timing sheet and formulas
lead: Check which clock, which two events and which assumptions belong to a number before you use it.
---

## The greenhouse logger {#logger}

| Quantity | Value used in the course |
| --- | --- |
| Sample period $T$ | 100 ms |
| `stop`, `sample` | 2 ms, 3 ms of processor time |
| `store` | 1 ms to start a write, 1 ms to finish it |
| `report` | 1 ms per character, and 30 ms of calculation in Module 5 |
| Flash write | At most 20 ms, except one in any two seconds that may take 250 ms |
| Event records | At most 6 in any second |
| Converter | 12 bits, reference 2,048 mV, step 0.5 mV or 0.05 °C |
| Millisecond clock | 16 bits, wraps every 65.536 s |

| ID | Requirement |
| --- | --- |
| R1 | Sample $k$ starts from $100k$ to $100k+20$ ms after logging begins, on the logger’s own clock. |
| R2 | Each time the vent reaches its end stop, the motor output switches off no later than 10 ms after the contact first closes. |
| R3 | Codes 0 and 4,095 and temperatures outside −10 to 50 °C are invalid. Averages leave them out and say how many. |
| R4 | Records are numbered when made. Made = stored + in hand + counted as dropped. Stored records keep their order. |
| R5 | As long as arrivals and writes have kept the promises above since the ring was last empty, no record is dropped. |

## Time {#time}

With release $r$, start $s$ and finish $f$, the start delay is $s-r$ and the response time $f-r$. A loop that pauses for $T$ after a job of length $c$ has the period $T+c$ and is $kc$ late at sample $k$. [See it drift](module_01_EN.html#drift).

In a loop in which every job takes at most one step per pass, with longest steps $c_1,\ldots,c_n$ and sum $P$, job $i$ starts within $P-c_i$ and ends its step within $P$. [Assumptions](module_04_EN.html#bound).

Job $j$ needs at most $C_j$ of processor time, and its releases are at least $T_j$ apart. Utilisation is $U=\sum C_j/T_j$.

Take fixed priorities, free pre-emption and one lock with priority inheritance. Let $C$ be the execution time of the job in question and $H$ the set of more urgent jobs. Let $B$ be the longest that a less urgent job works inside the lock, if the job in question or a more urgent one uses it, and zero otherwise. The worst-case response time is at most the smallest $R$ with

$$
R=C+B+\sum_{j\in H}\left\lceil\frac{R}{T_j}\right\rceil C_j .
$$

Iterate from $C+B$. The result counts only if it does not exceed the deadline and the deadline does not exceed the period. [Assumptions](module_05_EN.html#assumptions). With free pre-emption, $n$ independent jobs, deadlines equal to periods and shorter periods more urgent, $U\le n(2^{1/n}-1)$ is sufficient.

## Sensors, contacts and clocks {#inputs}

The voltage is $V=500+10\theta$ mV and the code $n=\lfloor V/0.5\rfloor$. Back again, $\theta=n/20-50$ degrees, or $5n-5000$ in hundredths of a degree. A converter with $b$ bits has steps of $2048/2^b$ mV. [Worked example](module_02_EN.html#scale).

If a bounce lasts $L$ ms, looking every $p$ ms and asking for $m$ closed looks in a row decides less than $L+mp$ ms after the first contact. It counts one event for certain if $mp\ge L$. Acting on the first closed look decides in less than $L+p$ ms. Ignore the input for longer than the bounce afterwards. [Compare the methods](module_03_EN.html#choose).

On a 16-bit clock the elapsed time is $(\text{now}-\text{start})\bmod65\,536$ if it is less than one lap. [Two wrong tests](module_03_EN.html#wrap).

## Buffers {#buffers}

A ring with $N$ slots holds `head - tail` records, and record $i$ uses slot $i\bmod N$. Counters that wrap need $N$ to divide the number of values they can take, and the number waiting is then the remainder of `head - tail` on division by that number. One sample every $T$, at most $b$ extra records in a busy spell and writes of at most $s\le T$ except one of at most $W\ge T$ need

$$
N=b+\left\lfloor\frac{W}{T}\right\rfloor
$$

slots besides the record being written. In a real loop, count $s$ and $W$ from taking one record out to taking out the next. [Derivation](module_06_EN.html#size). If records arrive faster than they leave, every finite buffer fills.
