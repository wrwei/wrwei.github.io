---
title: Start the write, then look again
part: 2
minutes: 65
needs: the four jobs and requirement R1 from Module 1
lead: One flash write takes 250 ms. A loop that waits for it starts two samples late. Split the waiting out of the job and let a state machine remember where each job stopped.
goals:
  - Trace how a blocking call delays jobs that have nothing to do with it
  - Write a state table for storing and reporting, including a timeout
  - Bound the delay of every job from the longest pass of the loop
---

## Follow one slow write {#blocking}

The first version of the logger does its jobs in order. Take a sample, write the record to flash memory, wait until the write has finished, go round again. After ten samples it also sends a report of 16 characters, waiting 2 ms for each. On most days a write takes 20 ms and everything fits. Record 4 meets a slow write of 250 ms.

| From (ms) | To (ms) | The processor | What is due |
| --- | --- | --- | --- |
| 400 | 403 | Takes sample 4 | Sample 4 at 400 |
| 403 | 404 | Starts the write | |
| 404 | 654 | Waits for the flash memory | Sample 5 at 500, sample 6 at 600 |
| 654 | 655 | Finishes the write | |
| 655 | 680 | Takes and writes sample 5 | It is 155 ms late |
| 680 | 705 | Takes and writes sample 6 | It is 80 ms late |

Between 404 and 654 the processor does nothing useful. The flash memory works on its own. A **blocking** call returns only when the operation is complete, so every other job waits with it. A **non-blocking** call starts the operation and returns at once. The program has to ask later whether it has finished.

Under an operating system a blocking call need not hold up everybody, because [another thread can run meanwhile](../operating-systems/module_01_EN.html#states). Here there is one loop and no scheduler, so nobody else gets a turn.

Slow writes are real. The Linux driver for memory cards [waits up to three seconds](https://github.com/torvalds/linux/blob/v6.12/drivers/mmc/core/core.c#L692) for a write to an SD card. Its comment quotes a specification that advises more than 500 ms even if the card claims 250 ms, and adds that 300 ms had proved too short for some cards.

## Give each job a state {#states}

If a job cannot wait, it has to remember where it was. Write down its **states**, what it looks for in each one and what it does next. This is a **state machine**, and each row of its table is one **step**. Here is the one for storing.

| State | It sees | It does | Next state |
| --- | --- | --- | --- |
| Idle | No record waiting | Nothing | Idle |
| Idle | A record waiting | Hands it to the flash memory | Writing |
| Writing | Busy for at most 3,000 ms | Nothing | Writing |
| Writing | Flash memory finished | Checks the result | Idle |
| Writing | Busy for more than 3,000 ms | Counts the record as dropped and resets the flash memory | Idle |

Each step takes at most 1 ms. The last row is a **timeout**, with the three seconds of the Linux driver. Without it a broken memory would leave the job in Writing for ever, and nobody would be told. Measure the 3,000 ms with the [elapsed-time test](module_03_EN.html#wrap), because this clock wraps.

The main loop now goes round without stopping. One trip round is a **pass**, and in each pass every job may take one step. The state has to survive until the next pass, so keep it in a variable that outlives the step. A Python generator [remembers its place](../practical-python/module_03_EN.html#yield) in the same way. To prove that a state machine can never reach a bad state, see [Formal Methods, Module 13](../formal-methods/module_13_EN.html#machines).

The next script sends the same twelve samples through both loops. To stay short it leaves out `stop`, the check of the result and the timeout. Which samples will break R1 in the waiting loop if the slow write takes 120 ms?

::: compute The same night with a waiting loop and a stepping loop
```python
def blocking(slow):
    now, starts = 0, []
    for k in range(12):
        now = max(now, 100 * k)                  # wait for the release
        starts.append(now)
        now += 3                                 # take the sample
        now += 1 + (slow if k == 4 else 20) + 1  # start the write, wait, finish
        if k == 9:
            now += 16 * 2                        # send 16 characters one by one
    return starts

def stepping(slow):
    now = due = 0
    starts, waiting, written = [], 0, 0
    store, flash_ready = "idle", 0
    unsent, line_ready = 0, 0
    while len(starts) < 12:
        begin = now
        if now >= due:                             # sampling step
            starts.append(now)
            due, waiting = due + 100, waiting + 1
            if len(starts) == 10:
                unsent = 16                        # a report is due
            now += 3
        if store == "idle" and waiting:            # storing step
            now += 1
            store, flash_ready = "writing", now + (slow if written == 4 else 20)
            waiting, written = waiting - 1, written + 1
        elif store == "writing" and now >= flash_ready:
            now += 1
            store = "idle"
        if unsent and now >= line_ready:           # reporting step
            unsent, line_ready = unsent - 1, now + 2
            now += 1
        now = max(now, begin + 1)                  # nothing to do for 1 ms
    return starts

def delays(starts):
    return [start - 100 * k for k, start in enumerate(starts)]

for slow in (20, 120, 250):
    for loop in (blocking, stepping):
        late = delays(loop(slow))
        broken = [k for k, d in enumerate(late) if d > 20]
        print(slow, loop.__name__, "latest", max(late), "breaks R1 at", broken)

worst = max(max(delays(stepping(slow))) for slow in range(20, 401))
print("stepping, every slow write from 20 to 400 ms: latest", worst)
```
```output
20 blocking latest 0 breaks R1 at []
20 stepping latest 0 breaks R1 at []
120 blocking latest 25 breaks R1 at [5]
120 stepping latest 0 breaks R1 at []
250 blocking latest 155 breaks R1 at [5, 6]
250 stepping latest 0 breaks R1 at []
stepping, every slow write from 20 to 400 ms: latest 0
```
With ordinary writes the two loops behave alike, so a test on a good day cannot tell them apart. With one slow write the waiting loop breaks R1. The stepping loop starts every sample on time for every write length tried. It has the same amount of work to do. It has only stopped standing still.
:::

::: widget name=write-stall
Set the slow write to 20 ms and lengthen it until the waiting loop first breaks R1. Switch to the stepping loop and try the longest write. The records still have to go somewhere. How many are waiting at the worst moment?
:::

## How long can one pass take? {#bound}

A trace shows what happened on one night. We want a promise about what could happen on any night. Let the steps of the jobs take at most $c_1,\ldots,c_n$ and let $P$ be their sum, the longest pass. Suppose job $i$ becomes ready just after the loop has passed it. Before the loop comes back, every other job takes at most one step. So job $i$ starts after at most $P-c_i$ and has finished its step within $P$.

| Job | Longest step |
| --- | --- |
| `stop` | 2 ms |
| `sample` | 3 ms |
| `store` | 1 ms |
| `report` | 1 ms |
| Whole pass | 7 ms |

A sample starts at most $7-3=4$ ms after its release, well within the 20 ms of R1. The handler from [Module 3](module_03_EN.html#choose) sets the end-stop flag when the contact first closes, so the motor is off at most 7 ms later, within the 10 ms of R2. One look at the contact per pass would not be enough. If that look fell into the last gap of the bounce, the motor could run for almost $3.4+7=10.4$ ms.

The argument needs four things. Every step has a known upper limit, a look that finds nothing to do takes next to no time, each job takes at most one step per pass and nothing else uses the processor. An interrupt handler uses it too, so add the time of every interrupt that can occur during a pass.

```check
same((2+3+1+1,7-3),(7,4))
holds(4 <= 20 and 7 <= 10)
same(Rational(34,10)+7,Rational(104,10))
```

A loop like this is often called a **superloop**. Its jobs give up the processor of their own accord, so one long step spoils the promise for all of them. Suppose somebody adds a 30 ms calculation to the report. You can cut it into small steps by hand, as in the last exercise. Or you can let a scheduler take the processor away from a job in the middle, which is the subject of the next module.

## Exercises {#exercises}

:::: exercise One more job {#ex-4-1} ★
The club adds a display whose step takes 6 ms. Which of R1 and R2 does the pass bound still promise?
::: solution
The pass grows to 13 ms. A sample starts at most $13-3=10$ ms late, so R1 still holds. The motor is off within 13 ms, and R2 allows 10. The bound no longer promises R2. Split the display step in two and the pass is back to 10 ms, with nothing to spare for interrupt handlers.
```check
same((7+6,7+6-3,7+3),(13,10,10))
```
:::
::::

:::: exercise The longest write that goes unnoticed {#ex-4-2} ★★
For which lengths of the slow write does the blocking loop still meet R1? Use your answer to design a test that separates the two loops.
::: solution
Sample 4 ends at 403. The write begins at 404 and takes $w$ ms. The processor finishes it at $405+w$. Sample 5 is due at 500 and may start until 520. So the loop meets R1 for $w\le115$. A test has to use a longer write, say 120 ms, and check that sample 5 starts by 520. A write of 115 ms or less lets the waiting loop pass.
```check
same(max(w_ for w_ in range(20,300) if 405+w_ <= 520),115)
```
:::
::::

:::: exercise A state table for the report {#ex-4-3} ★★
Write the table for the report job. It starts when ten new samples are ready and sends 16 characters over a line that takes 2 ms for each.
::: solution nocheck
Two states are enough, with a count of characters still to send.

| State | It sees | It does | Next state |
| --- | --- | --- | --- |
| Idle | Fewer than ten new samples | Nothing | Idle |
| Idle | Ten new samples | Builds the text, sets the count to 16 | Sending |
| Sending | Line busy | Nothing | Sending |
| Sending | Line free, count above 0 | Hands over one character, lowers the count | Sending |
| Sending | Line free, count 0 | Nothing | Idle |

Add a timeout to Sending if the line can fail. Check that building the text fits in one step.
:::
::::

:::: exercise Put the timeout to work {#ex-4-4} ★★
Add the last row of the storing job’s table, the timeout, to `stepping` in the script. Let the write of record 4 never finish, with `float("inf")` as its length, and run 40 samples. How many records does the loop count as dropped, and how many wait at the worst moment? What changes without the new row? Would a test of R1 notice?
::: solution
Remember when each write began. If the store is writing and more than 3,000 ms have passed since then, spend 1 ms, add one to the count of dropped records and go back to Idle. The loop drops record 4 just after 3,400 ms. Records 5 to 34 have arrived by then, so 30 are waiting, and after that the queue shrinks. Without the row the job stays in Writing, 35 records are waiting after sample 39 and nobody is told. Every sample starts on time in both versions, so a test of R1 notices nothing.
```check
def run_(limit_):
    now_=due_=began_=ready_=faults_=most_=waiting_=written_=late_=0
    taken_=0; busy_=False
    while taken_<40:
        begin_=now_
        if now_>=due_:
            late_=max(late_,now_-due_); due_+=100; waiting_+=1; taken_+=1; now_+=3
        if not busy_ and waiting_:
            now_+=1; busy_=True; began_=now_; ready_=10**9 if written_==4 else now_+20; waiting_-=1; written_+=1
        elif busy_ and now_>=ready_:
            now_+=1; busy_=False
        elif busy_ and now_-began_>limit_:
            now_+=1; busy_=False; faults_+=1
        most_=max(most_,waiting_); now_=max(now_,begin_+1)
    return faults_,most_,late_
same(run_(3000),(1,30,0))
same(run_(10**8),(0,35,0))
```
:::
::::

:::: exercise Cut up a long calculation {#ex-4-5} ★★★
The report now needs 30 ms of calculation. You cut it into pieces of at most $d$ ms, one per pass, in place of the 1 ms report step. Find the largest whole $d$ for which the pass bound still promises R2. How long can the calculation take from start to finish?
::: solution
The pass is $2+3+1+d=6+d$ ms, which must not exceed 10. So $d\le4$. Thirty milliseconds need $\lceil30/4\rceil=8$ pieces and so at most 8 passes of 10 ms, or 80 ms. The same work takes longer to finish, and every other job keeps its promise. Handlers need time too, so $d=3$ would be wiser.
```check
same(max(d_ for d_ in range(1,31) if 6+d_ <= 10),4)
same((-(-30//4),8*10),(8,80))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does the processor do between 404 and 654 ms in the blocking loop?
- [ ] It writes the record to flash memory.
- [x] It waits while the flash memory works.
- [ ] It takes samples 5 and 6.
> The device does the writing. The program only asks whether it has finished.

? Why does the storing job need a timeout?
- [ ] To make the writes faster
- [ ] To keep the records in order
- [x] To leave the Writing state if the flash memory never finishes
> Without it the job would wait for ever and report nothing.

? The pass takes at most 7 ms. What is the longest that `store` can wait before its step starts?
- [x] 6 ms
- [ ] 7 ms
- [ ] 1 ms
> The other three steps take $2+3+1$ ms.

? What does the stepping loop save?
- [ ] Processor time spent on the jobs
- [x] Time spent standing still
- [ ] Time the flash memory needs
> The jobs and the device need as long as before.
```
