---
title: When is a sample late?
part: 1
minutes: 55
needs: Python lists and functions
lead: A log holds exactly ten readings for the last second, as planned. One gap in it lasts 290 ms. Decide what “ten times a second” should have said, then measure the log against it.
goals:
  - Read start delay, response time and jitter from a timeline
  - Explain why a fixed pause after each job makes a schedule drift
  - Write a timing requirement with two events, a unit, a clock and a limit
---

## A second that looks right {#logger}

A controller in a school greenhouse reads a thermometer ten times a second. These are the start times of one second’s samples, in milliseconds from the start of logging.

```text
0  100  200  490  493  500  600  700  800  900
```

There are ten, as planned. But for 290 ms nobody looked at the temperature, and then two readings came almost together. What was the controller doing?

It is an **embedded system**, a computer built into something else that it measures or controls. It has one small processor and four jobs. A motor opens a vent in the roof. When the vent is fully open it presses a switch, the **end-stop contact**, and `stop` switches the motor off. `sample` reads the temperature. `store` writes each record to flash memory. `report` sends a summary over a serial line, one character at a time.

| Job | What starts it | Processor time | Device time |
| --- | --- | --- | --- |
| `stop` | The vent closes its end-stop contact | 2 ms | None |
| `sample` | Every 100 ms | 3 ms, including the reading | None |
| `store` | A record is waiting | 1 ms to start a write and 1 ms to finish it | 20 ms per record, rarely up to 250 ms |
| `report` | Every second | 1 ms per character | 2 ms per character on the serial line |

**Device time** is how long the flash memory or the line is busy. The 2 ms for a character include the processor’s 1 ms. All these times are assumptions for the course. Treat each one as an upper limit. Air warms slowly, so a real thermometer could manage with far fewer readings. We use 100 ms so that a whole story fits into one second. Real vents are built more carefully. The contact usually opens at the end stop, so that a broken wire stops the motor as well, and a second switch cuts the motor’s power directly. Never let software timing be the only thing that protects a machine or a person.

A **real-time system** is one in which the right answer can come too late to count. That says nothing about speed. A stop that must happen within an hour is a real-time requirement if missing the hour is a failure.

The scripts in this course use loops, lists and functions. Review them in [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html) if you need to.

## Release, start, finish and deadline {#words}

Which of the ten samples were late, and by how much? Number them $k=0,1,2,\ldots$ and write $T=100$ ms for the **sample period**. Sample $k$ becomes due at its **release** $r_k=kT$. It starts at $s_k$ and finishes at $f_k$.

<svg viewBox="0 0 360 132" width="100%" style="max-width:560px;height:auto;display:block;margin:1rem auto" role="img" aria-label="Timeline of sample 3, not to scale. It is released at 300 ms, starts at 490 ms and finishes at 493 ms. The start delay runs from release to start, the response time from release to finish." font-size="12" text-anchor="middle" fill="#21385a"><path d="M10 62H350" stroke="#475569"/><path d="M40 50V74M250 50V74M300 50V74" stroke="#21385a" stroke-width="2"/><rect x="250" y="54" width="50" height="16" fill="#007965"/><text x="40" y="42">release</text><text x="250" y="42">start</text><text x="300" y="42">finish</text><text x="40" y="26">300</text><text x="250" y="26">490</text><text x="300" y="26">493</text><path d="M40 90H250M40 86V94M250 86V94M40 114H300M40 110V118M300 110V118" stroke="#b54708" stroke-width="1.5"/><text x="145" y="86" fill="#b54708">start delay 190</text><text x="170" y="110" fill="#b54708">response time 193</text></svg>

| Name | Definition | Question it answers |
| --- | --- | --- |
| Start delay | $s_k-r_k$ | How late did the reading begin? |
| Response time | $f_k-r_k$ | How long until the job was done? |
| Jitter | Largest start delay minus smallest | How much does the start delay vary? |
| Deadline | Latest allowed time for a start or a finish, measured from the release | When does late become wrong? |

Books define jitter in several ways, so say which one you mean. Beware of the second name too. [Operating Systems, Module 2](../operating-systems/module_02_EN.html#measure) uses “response time” for our start delay and “turnaround” for our response time. Texts on real-time systems use the words as we do here.

Missing a **hard** deadline counts as a failure. After a **soft** deadline the result loses value but is still worth having. The words say what a miss costs, and not how short the deadline is.

::: example The two late samples
Sample 3 is due at 300 ms, but another job holds the processor until 490. Sample 3 starts at 490 and finishes at 493. Its start delay is 190 ms and its response time 193 ms. Sample 4 was due at 400. It starts at 493, as soon as the processor is free, 93 ms late. All the others start on time, so the jitter is $190-0=190$ ms.
```check
same((490-300,493-300,493-400),(190,193,93))
```
:::

## An average hides the gap {#average}

Three members of the gardening club write down what they want.

1. “Take ten samples a second.”
2. “Neighbouring samples start 80 to 120 ms apart.”
3. “Sample $k$ starts at $100k$ ms, at most 20 ms late and never early.”

Which of them would reject our second? Count first. There are ten starts, and the gaps average exactly 100 ms. The next script puts all three rules to three traces. Predict the nine verdicts before you read the output.

::: compute Three rules, three traces
```python
PERIOD, LIMIT = 100, 20

traces = {
    "blocked": [0, 100, 200, 490, 493, 500, 600, 700, 800, 900],
    "drifting": [103 * k for k in range(10)],
    "steady": [0, 108, 201, 300, 414, 500, 602, 700, 801, 900],
}

def ten_a_second(starts):
    return sum(0 <= s < 1000 for s in starts) == 10

def even_gaps(starts):
    return all(80 <= b - a <= 120 for a, b in zip(starts, starts[1:]))

def near_release(starts):
    return all(0 <= s - PERIOD * k <= LIMIT for k, s in enumerate(starts))

for name, starts in traces.items():
    delays = [s - PERIOD * k for k, s in enumerate(starts)]
    print(name, "latest", max(delays), "jitter", max(delays) - min(delays))
    for rule in (ten_a_second, even_gaps, near_release):
        print("   ", rule.__name__, "pass" if rule(starts) else "FAIL")
```
```output
blocked latest 190 jitter 190
    ten_a_second pass
    even_gaps FAIL
    near_release FAIL
drifting latest 27 jitter 27
    ten_a_second pass
    even_gaps pass
    near_release FAIL
steady latest 14 jitter 14
    ten_a_second pass
    even_gaps pass
    near_release pass
```
The first rule accepts all three traces. It counts and never looks at a single start. The second catches the gap but accepts the drifting trace, in which every gap is 103 ms. Nothing in that rule stops small errors from adding up. Only the third compares each start with its own release.
:::

Where does the limit of 20 ms come from? The club’s chart draws reading $k$ at $100k$ ms. A reading taken 190 ms late appears almost two places too early. The club decided that an error of a fifth of a period is acceptable on the chart. A limit without such a reason is hard to defend when somebody asks for a looser one.

## Wait until, rather than wait for {#drift}

Why would a trace drift? Compare two ways to write the sampling loop.

```text
A  repeat: sample, pause for 100 ms

B  next = now
   repeat: sample, next = next + 100 ms, pause until next
```

Loop A starts its pause after the work. With a 3 ms sample, its real period is 103 ms. In the first hour it takes 34,952 samples rather than 36,000, and the chart draws the last one 105 seconds too early. Loop B works out each release from the previous one. A late finish uses up some of the pause and leaves the next release where it was. It keeps its rate as long as the job is shorter than the period. A job of 120 ms would fall 20 ms further behind every time.

```check
same((3600000-1)//103+1,34952)
rounds(Rational(3*34951,1000),'105')
```

Real-time kernels offer both. In FreeRTOS, a small kernel for microcontrollers, which are complete computers on one chip, `vTaskDelay` counts from the moment of the call and `xTaskDelayUntil` takes an absolute time. The comments in its [source](https://github.com/FreeRTOS/FreeRTOS-Kernel/blob/V11.1.0/include/task.h) explain why it is difficult to get a fixed rate from the first one alone. If loop B falls behind by more than a period, it runs the overdue samples back to back, as samples 3 and 4 did. The alternative is to skip them and record the gap. Either can be right, but choose one on purpose.

::: widget name=late-samples
Keep the sample at 3 ms and compare the two loops. At which sample does loop A first break rule 3? Then give each loop a hold-up of 190 ms. Why does loop B recover and loop A not?
:::

## Write a requirement that can fail {#requirement}

| ID | Requirement |
| --- | --- |
| R1 | For every $k$, sample $k$ starts no earlier than $100k$ ms and no later than $100k+20$ ms after logging begins, on the logger’s own clock. |
| R2 | Each time the vent reaches its end stop, the motor output switches off no later than 10 ms after the contact first closes. |

Each one names a first event, a second event, a limit with its unit and the cases it covers. “Every” and “each time” leave no room for an average. “No later than” settles what happens at exactly 10 ms. We treat both as hard, so one miss is a failure. [Requirements Engineering, Module 3](../requirements-engineering/module_03_EN.html#obligations) applies the same discipline to a service for people.

R1 also names a clock. A quartz crystal sets its pace. A cheap one might run 50 parts per million fast, which adds up to 4.32 seconds a day. The readings can be perfectly even on a clock that is wrong. How far that clock may stray from true time is a separate requirement. To measure intervals, use a clock that only moves forward. In Python that is [`time.monotonic`](https://docs.python.org/3/library/time.html#time.monotonic), because the ordinary clock can jump when the computer corrects its date.

## Exercises {#exercises}

:::: exercise Read a timeline {#ex-1-1} ★
Sample 7 starts at 716 ms and finishes at 719 ms. Find its start delay and response time. Does it meet R1?
::: solution
The release is at 700 ms. The start delay is 16 ms and the response time 19 ms. R1 limits the start delay to 20 ms, so the sample meets it with 4 ms to spare.
```check
same((716-700,719-700,20-16),(16,19,4))
```
:::
::::

:::: exercise An hour of drift {#ex-1-2} ★★
A longer sampling job takes 7 ms, and loop A still pauses for 100 ms after it. How many samples start in the first hour, counting one at time zero? Which sample is the first to start a whole period late?
::: solution
The real period is 107 ms. Sample $k$ starts at $107k$, which must be below 3,600,000. The largest such $k$ is 33,644, so 33,645 samples start. Sample $k$ is $7k$ ms late. The first $k$ with $7k\ge100$ is 15, at 105 ms.
```check
same((3600000-1)//107+1,33645)
same(min(j_ for j_ in range(100) if 7*j_>=100),15)
```
:::
::::

:::: exercise Write one yourself {#ex-1-3} ★★
Turn “The report should arrive soon after each second” into a requirement that a test can reject. What does your wording leave open?
::: solution nocheck
One answer: for every whole second $n$, the last character of report $n$ leaves the serial port no later than 500 ms after $1000n$ ms, on the logger’s own clock. It names two events, a limit with its unit, a clock and the cases it covers. Whoever reads the report has to supply a reason for the 500 ms. The wording leaves open what the report contains and whether it arrives at the other end.
:::
::::

:::: exercise Does one rule imply the other? {#ex-1-4} ★★★
Show that every trace meeting R1 also has gaps between 80 and 120 ms. Then find a trace with all gaps in that range that breaks R1, and say at which sample it does.
::: solution
Write $d_k=s_k-100k$ for the start delay. R1 says $0\le d_k\le20$. The gap is $s_{k+1}-s_k=100+d_{k+1}-d_k$, and the difference of two numbers in $[0,20]$ lies in $[-20,20]$. So every gap lies in $[80,120]$. For the converse take gaps of 101 ms. Each gap is fine, but $d_k=k$ exceeds 20 at sample 21. R1 is the stronger rule.
```check
holds(all(80 <= 100+q_-p_ <= 120 for p_ in range(21) for q_ in range(21)))
same(min(j_ for j_ in range(100) if 101*j_-100*j_>20),21)
```
:::
::::

## Check yourself {#quiz}

```quiz
? A minute of log holds 600 readings. What does that show about R1?
- [ ] Every sample started within 20 ms of its release.
- [ ] The jitter was zero.
- [x] Nothing about any single start.
> A count cannot tell an even trace from one with a gap and a burst.

? Why does loop A drift?
- [x] The pause begins after the work, so the work lengthens the period.
- [ ] The processor is too slow for 100 ms.
- [ ] The clock runs backwards.
> Each pass costs 100 ms plus the length of the job.

? Which wording lets a test show that a controller breaks R2?
- [ ] The motor stops as quickly as possible.
- [x] The motor output switches off at most 10 ms after the contact first closes.
- [ ] The motor normally stops in good time.
> It names two events, a unit and a limit.

? Loop B is held up for 190 ms before sample 3. What happens to sample 9?
- [ ] It starts 190 ms late as well.
- [x] It starts on time once the overdue samples have run.
- [ ] It is never taken.
> Loop B works out each release from the previous one, not from the finish.
```
