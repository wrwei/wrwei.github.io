---
title: One tenth busy, and still late
part: 2
minutes: 75
needs: the pass bound from Module 4, sums and rounding up
lead: The processor has nothing to do for nine tenths of the time. The motor still stops 31 ms after the vent reaches its end stop. Change one scheduling rule at a time, then work out a limit that covers every alignment.
goals:
  - Trace releases, pre-emption and waiting for a lock on one processor
  - Construct a missed deadline at low utilisation and say which rule caused it
  - Compute a worst-case response time and list the assumptions behind it
---

## A low average is no promise {#load}

Somebody has added 30 ms of calculation to the report and has not cut it into steps. Leave out the storing steps and the sending of characters, and describe each job by three numbers. Its **period** $T$ is the least time between two releases. Its **execution time** $C$ is an upper limit on the processor time it needs. Its **deadline** $D$ is the latest allowed finish, counted from the release.

| Job | $T$ | $C$ | $D$ | Where the deadline comes from |
| --- | --- | --- | --- | --- |
| `stop` | 50 ms | 2 ms | 10 ms | R2. The vent cannot arrive twice within 50 ms, and the handler ignores the bounce |
| `sample` | 100 ms | 3 ms | 23 ms | R1 allows a start up to 20 ms late, and the job takes 3 ms |
| `report` | 1,000 ms | 30 ms | 1,000 ms | It must finish before the next report |

If a sample could finish in less than 3 ms, a deadline for the finish would not be enough. Its start would need checking too.

A job uses the fraction $C/T$ of the processor. The sum over all jobs is the **utilisation**

$$
U=\frac{2}{50}+\frac{3}{100}+\frac{30}{1000}=0.10 .
$$

```check
same(Rational(2,50)+Rational(3,100)+Rational(30,1000),Rational(1,10))
```

Nine tenths of the time is free. But an average over a second cannot say what happens in one particular 10 ms, as [a lightly used link](../systems-architecture/module_05_EN.html#queue) showed for messages. [Operating Systems, Module 2](../operating-systems/module_02_EN.html#measure) ended a response time when the job first got the processor, and it looked at the average. Here the response time ends when the job finishes, and the question is how long the longest can be.

## Who gets the processor? {#policies}

Give each job a fixed **priority**. `stop` comes first, then `sample`, then `report`, in the order of their deadlines. Now choose a rule for what happens when a more urgent job arrives.

- **Run to completion.** The job that has started finishes first. Priorities count only when it has done so.
- **Pre-emptive.** The more urgent job takes the processor at once. The other one continues later from where it stopped.

Suppose the report starts at 0, the contact closes at 1 and a sample is released at 2. Under the first rule `stop` waits 29 ms for the report and finishes 31 ms after its release. The deadline was 10. Under the second rule it finishes in 2.

Pre-emption brings a new problem. `stop` and `report` share a list of vent events. `stop` adds to the list and `report` counts what is in it. A [lock](../concurrency/module_02_EN.html#transfer) lets one job use the list at a time, and a job that finds it taken has to wait. In this version `stop` asks for the lock before it touches the motor. If `report` is counting when the contact closes, the most urgent job waits for the least urgent one. This is **priority inversion**. It gets worse when `sample`, which never uses the list, pre-empts `report` in the meantime. Now `stop` waits for that job too. With more jobs in the middle the wait can grow far beyond the locked section.

**Priority inheritance** repairs that part. While `stop` waits for the lock, `report` runs at the priority of `stop`, and no job in between can push in. `stop` then waits only for the rest of the locked section.

The next script runs the three jobs under five rules. In the last three `report` holds the lock from its first millisecond on, for 12 ms, for 12 ms with inheritance and for 2 ms with inheritance. In which of these three does the motor stop in time?

::: compute The same three jobs under five rules
```python
ORDER = ["stop", "sample", "report"]                    # most urgent first
RELEASE = {"stop": 1, "sample": 2, "report": 0}
WORK = {"stop": 2, "sample": 3, "report": 30}

def run(preempt, lock, inherit):
    left, finish, line, running = dict(WORK), {}, "", None
    now = 0
    while any(left.values()):
        ready = [j for j in ORDER if RELEASE[j] <= now and left[j]]
        held = 0 < WORK["report"] - left["report"] < lock
        job = ready[0]
        if not preempt and running in ready:
            job = running                            # finish what was started
        elif job == "stop" and held:
            job = "report" if inherit else ready[1]  # stop must wait for the lock
        running = job
        left[job] -= 1
        now += 1
        line += job[0].upper() if job == "stop" else job[0]
        if not left[job]:
            finish[job] = now - RELEASE[job]
    return [finish[j] for j in ORDER], line

rules = [                          # name, pre-empt, length of the lock, inherit
    ("run to completion", False, 0, False),
    ("pre-emptive", True, 0, False),
    ("lock for 12 ms", True, 12, False),
    ("lock for 12 ms, inherit", True, 12, True),
    ("lock for 2 ms, inherit", True, 2, True),
]
for name, preempt, lock, inherit in rules:
    response, line = run(preempt, lock, inherit)
    in_time = response[0] <= 10 and response[1] <= 23
    print(f"{name:24}", response, "ok" if in_time else "LATE")
    print("   ", line)
```
```output
run to completion        [31, 33, 30] LATE
    rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrSSsss
pre-emptive              [2, 4, 35] ok
    rSSsssrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
lock for 12 ms           [16, 3, 35] LATE
    rrsssrrrrrrrrrrSSrrrrrrrrrrrrrrrrrr
lock for 12 ms, inherit  [13, 15, 35] LATE
    rrrrrrrrrrrrSSsssrrrrrrrrrrrrrrrrrr
lock for 2 ms, inherit   [3, 5, 35] ok
    rrSSsssrrrrrrrrrrrrrrrrrrrrrrrrrrrr
```
One letter is one millisecond, `S` for `stop`, `s` for `sample` and `r` for `report`. The list gives the three response times. All five runs do the same 35 ms of work. Only the order differs.
:::

Inheritance shortens the response time of `stop` from 16 ms to 13, and that is still too long. It limits priority inversion and does not remove it. The cure is to hold the lock for less time. `report` can copy the list under the lock in 2 ms and count afterwards. Better still, `stop` switches the motor off first and records the event when that is done. R2 then no longer depends on the lock.

This has happened far from any greenhouse. In 1997 the Mars Pathfinder lander kept resetting itself on the surface. An urgent task was waiting for a lock held by a much less urgent one, which had been pre-empted by several tasks in between. The team [found the fault in a copy on Earth](https://www.cs.cornell.edu/courses/cs614/1999sp/papers/pathfinder2.html) and switched priority inheritance on for that lock. In FreeRTOS the lock called a mutex has inheritance. A binary semaphore, a flag that is sometimes used as a lock, has not. Its [handbook](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch08.md#833-priority-inheritance) adds that it is better to avoid the situation than to rely on the repair.

::: widget name=lock-trace
Start with run to completion and shorten the report until `stop` meets its deadline. Go back to 30 ms, switch to pre-emption and lengthen the lock. What is the longest lock that `stop` survives with inheritance, and without it?
:::

## A limit for every alignment {#bound}

The trace used one particular arrangement. A limit has to cover them all. Follow one job to its finish. Then go back to the last moment at which neither this job nor a more urgent one had work left to do. From there to the finish the processor always has one of three things to do.

- **Our job.** Its own work takes at most $C$.
- **A less urgent job inside the lock.** It may have taken the lock just before, and our job or a more urgent one now wants it. With only one lock and priority inheritance this happens at most once. It costs at most $B$, the longest that a less urgent job works inside the lock.
- **More urgent jobs.** Call the set of them $H$. Two releases of job $j$ are at least $T_j$ apart, so a stretch of length $R$ contains at most $\lceil R/T_j\rceil$ of them. Each takes at most $C_j$.

Once the processor has done all the work that can have arrived, our job has finished. So the worst case is no longer than the smallest $R$ for which that work takes exactly $R$.

$$
R=C+B+\sum_{j\in H}\left\lceil\frac{R}{T_j}\right\rceil C_j .
$$

Our job was released inside this stretch, so its response time is at most $R$. Since $R$ stands on both sides, start from $C+B$ and put each result back in until it stops changing. The values can only grow. If one exceeds the deadline, the formula cannot promise that the job will meet it, and you can end there. This is **response-time analysis**, due to [Joseph and Pandya](https://doi.org/10.1093/comjnl/29.5.390) and extended to locks by [Audsley and others](https://doi.org/10.1049/sej.1993.0034).

::: example The report and the sample
For `report` nothing is less urgent, so $B=0$. Start at 30. In 30 ms there is at most one `stop` and one `sample`, giving $30+2+3=35$. In 35 ms there is still at most one of each, so $R=35$. For `sample` with a 2 ms lock and inheritance, $B=2$. A `report` running at the priority of `stop` delays `sample` too, although `sample` never uses the lock. Starting from 5, we get $3+2+2=7$ and stay there. That is within its 23 ms.
```check
def rta_(c_, b_, higher_):
    steps_ = [c_+b_]
    while True:
        new_ = c_+b_+sum(-(-steps_[-1]//t_)*w_ for w_, t_ in higher_)
        if new_ == steps_[-1]: return steps_
        steps_.append(new_)
same(rta_(30,0,[(2,50),(3,100)]),[30,35])
same(rta_(3,2,[(2,50)]),[5,7])
same(rta_(2,2,[]),[4])
same((rta_(2,12,[])[-1],rta_(3,12,[(2,50)])[-1]),(14,17))
```
:::

For `stop` with the 12 ms lock the formula gives $2+12=14$, more than the 13 in the trace. There the lock had already been held for 1 ms. The limit has to cover a contact that closes just after the lock was taken.

## What the limit assumes {#assumptions}

Every limit is a promise with conditions. This one holds if

- there is one processor, pre-emption is possible at any moment and there is only one lock, which uses priority inheritance,
- each $C$ is an upper limit on the execution time and each $T$ a lower limit on the gap between releases,
- each deadline is no longer than the period, so the work of one release is finished before the next release,
- a job is ready the moment it is released and never pauses in the middle, for example to wait for a device,
- switching between jobs costs nothing or is included in $C$, and each interrupt handler counts as a most urgent job with its own $C$ and $T$.

With several locks, inheritance can cost one delay for every less urgent job that holds one, and $B$ has to add them up. The [priority ceiling protocol](https://doi.org/10.1109/12.57058) brings that back to one.

The second condition is the hardest. The longest time you have **measured** is not a limit. A cache miss or a rare branch can take longer tomorrow. Tools for [worst-case execution time](https://doi.org/10.1145/1347375.1347389) analyse the program and the processor to get one. On a small project, measure, add a margin that you can defend and make the program count its own overruns.

There is also a quick test. For $n$ independent jobs whose deadlines equal their periods, with shorter periods more urgent and free pre-emption, [Liu and Layland](https://doi.org/10.1145/321738.321743) proved that all deadlines are met if $U\le n(2^{1/n}-1)$. That is about 0.78 for three jobs. Our set has $U=0.10$ and still missed a deadline. The theorem is not wrong. Run to completion and the lock break its conditions, and two of our deadlines are shorter than their periods. The same paper shows that under those conditions a processor that always runs the job with the nearest deadline can go all the way to $U=1$. That rule is called **earliest deadline first**.

```check
rounds(3*(2**Rational(1,3)-1),'0.78')
```

## Exercises {#exercises}

:::: exercise Count by hand {#ex-5-1} ★
Find the worst-case response times of `stop` and `sample` under free pre-emption without a lock. Do both meet their deadlines?
::: solution
Nothing is more urgent than `stop`, so $R=2\le10$. For `sample` start at 3. One `stop` fits in, giving 5, and one still fits in 5 ms. So $R=5\le23$.
```check
same((rta_(2,0,[])[-1],rta_(3,0,[(2,50)])[-1]),(2,5))
```
:::
::::

:::: exercise Late at two per cent {#ex-5-2} ★★
Make up two jobs that together use only 2% of the processor, and let one of them miss its deadline under run to completion. Which change of rule saves it?
::: solution
One answer is an alarm with $T=100$, $C=1$ and $D=5$ ms and a clean-up with $T=1000$, $C=10$ and $D=1000$ ms. Then $U=1/100+10/1000=0.02$. If the alarm comes just after the clean-up has started, it waits for almost 10 ms and finishes almost 11 ms after its release. With pre-emption it finishes within 1 ms. Any pair works in which the less urgent job runs for longer than $D-C$ of the urgent one.
```check
same(Rational(1,100)+Rational(10,1000),Rational(2,100))
same((10+1,5-1),(11,4))
```
:::
::::

:::: exercise Above the quick test {#ex-5-3} ★★
Three independent jobs have $(C,T)=(1,4),(2,6),(3,12)$, deadlines equal to periods and the shortest period most urgent. Compute $U$. Does the quick test promise anything? Find the worst-case response time of the third job.
::: solution
$U=1/4+2/6+3/12=5/6\approx0.83$, above 0.78, so the quick test says nothing either way. Iterate for the third job. From 3 we get $3+1+2=6$, then $3+2+2=7$, then $3+2+4=9$, then $3+3+4=10$, and 10 repeats. It meets its deadline of 12. The quick test is sufficient but not necessary.
```check
same(Rational(1,4)+Rational(2,6)+Rational(3,12),Rational(5,6))
same(rta_(3,0,[(1,4),(2,6)]),[3,6,7,9,10])
holds(5/6 > 3*(2**(1/3)-1))
```
:::
::::

:::: exercise How long may the lock be held? {#ex-5-4} ★★
For how many whole milliseconds may `report` hold the lock if `stop` must always meet its 10 ms? Answer with and without inheritance. A sample can arrive once in the meantime.
::: solution
Let the lock last $x$ ms. With inheritance `stop` needs at most $2+x$, so $x\le8$. Without it a sample can push in and add 3 ms. Then $2+x+3\le10$ gives $x\le5$. The experiment allows 1 ms more in both cases, because there the contact closes 1 ms after the lock was taken.
```check
same(max(l_ for l_ in range(20) if 2+l_<=10),8)
same(max(l_ for l_ in range(20) if 2+l_+3<=10),5)
same([max(l_ for l_ in range(1,20) if 2+(l_-1)+e_<=10) for e_ in (0,3)],[9,6])
```
:::
::::

:::: exercise Pieces instead of pre-emption {#ex-5-5} ★★★
Keep the rule run to completion, but cut the report into pieces of at most $d$ ms. After each piece the most urgent ready job runs. Find the largest whole $d$ that lets `stop` meet its deadline. How many pieces does the report need? Compare this with the loop in Module 4.
::: solution
When the contact closes, one piece of the report or one sample may be running. `stop` waits for at most $\max(d,3)$ and then takes 2 ms. So $d\le8$, and $\lceil30/8\rceil=4$ pieces are enough. Module 4 needed $d\le4$, because its loop visits every job in turn. Here `stop` goes first after every piece. In the experiment a report of 9 ms is still short enough, again because the contact closes 1 ms after it has started.
```check
same(max(d_ for d_ in range(1,31) if max(d_,3)+2<=10),8)
same(-(-30//8),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Three jobs use 10% of the processor. What follows about a 10 ms deadline?
- [ ] It is met with 90% to spare.
- [x] Nothing, until you know the scheduling rule and the longest waits.
- [ ] It is missed once in ten times.
> Utilisation is an average over a long time. One 30 ms calculation can cover the whole window.

? `sample` never uses the lock. Why can the lock still delay it under priority inheritance?
- [x] `report` runs at the priority of `stop` while `stop` waits for the lock.
- [ ] `sample` has to take the lock before it starts.
- [ ] Inheritance raises the priority of `sample`.
> The raised priority lies above `sample`, so `sample` waits until the lock is released.

? The longest execution time seen in a week of tests is 3 ms. What can you use it for?
- [ ] As $C$ in the formula, without comment
- [ ] As proof that the processor is fast enough
- [x] As evidence that $C$ is at least 3 ms
> A rarer path or a slower memory access may take longer. An upper limit needs an argument.

? In the formula, why does $\lceil R/T_j\rceil$ round up?
- [ ] To leave a safety margin
- [x] A release at the start of an incomplete last period still counts in full.
- [ ] Because $R$ is measured in whole milliseconds
> A window only slightly longer than $T_j$ can contain two releases of job $j$.
```
