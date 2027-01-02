---
title: One arrival, five closures
part: 1
minutes: 70
needs: remainders, Python functions and requirement R2 from Module 1
lead: The vent reaches its end stop once. Depending on how the program watches the contact, it counts five closures, two or one. Find a method that counts one and still stops the motor in time, then set a timer that survives its own clock going back to zero.
goals:
  - Choose a polling period that cannot miss a closure
  - Compare the delay and the risk of two ways to deal with contact bounce
  - Measure elapsed time correctly when a counter wraps to zero
---

## Metal contacts bounce {#bounce}

Two pieces of metal spring apart when they meet. Here is the end-stop contact in the first milliseconds after the vent arrives.

| Closes at (ms) | Opens at (ms) |
| --- | --- |
| 0.0 | 0.5 |
| 0.9 | 1.4 |
| 1.9 | 2.1 |
| 2.6 | 3.0 |
| 3.4 | Stays closed |

This is **contact bounce**. A change from open to closed, or from closed to open, is an **edge**. The vent arrived once, and the contact made five closing edges. A program that counts edges has seen five arrivals.

Jack Ganssle [tested eighteen switches](https://www.ganssle.com/debouncing.htm). Sixteen of them bounced for 1.6 ms on average and at most 6.2 ms. Another bounced for up to 157 ms when it opened. Measure your own contact and leave room for a worse one.

## Keep looking, or be told {#polling}

How does the program learn that the contact has changed? **Polling** means looking at the input again and again. If the program looks every $p$ ms and a clean closure lasts at least $p$ ms, some look falls inside it, and the program learns of it less than $p$ ms after it began. Look less often and a short closure can come and go unseen. A loop that stands still for 20 ms during a flash write cannot look at all in that time, however fast the processor is.

An **interrupt** works the other way round. An edge at the input makes the processor set aside what it is doing, run a short function called a **handler** and then carry on. The handler should only save what would be lost, such as the time, and set a **flag**, a variable that says something has happened. The main program does the rest. While a handler runs, the main program stands still and other interrupts may have to wait.

## Make sure first, or act first? {#choose}

**Debouncing** turns the many edges of one arrival into one event. There are two ways to do it.

The first is to make sure before acting. Look every $p$ ms and accept the closure after $m$ closed looks in a row. Suppose the bounce lasts $L$ ms. The first look after it comes less than $p$ ms later, and $m-1$ more looks complete the run. So the decision comes less than $L+mp$ ms after the first contact.

The second is to act first. The first closed look, or the first edge, is the event. Afterwards the program ignores the input for longer than any bounce lasts. A contact bounces when it opens too, so the program has to do the same after an opening. Otherwise that bounce looks like a new arrival. A polling program can still miss the very first contact, since a look may land in a gap between two bounces. Its first closed look comes less than $L+p$ ms after the first contact, which is the same bound with $m=1$. An interrupt notices the first edge itself.

R2 allows 10 ms, and switching the motor off takes the last 2 ms of it. How the looks line up with the contact is a matter of luck. That is their **alignment**, and a method has to work for all of them. The next script tries four methods on our contact. Two act on the first closed look, one looking every millisecond and the other every 5 ms. The third looks every millisecond and wants five closed looks in a row. The fourth also looks every millisecond, acts on the first closed look and then ignores the contact for 20 ms. Which of them always count one event? Which also stop the motor in time?

::: compute Four methods on the same contact
```python
# Start and end of each closure, in tenths of a millisecond.
closed = [(0, 5), (9, 14), (19, 21), (26, 30), (34, 9999)]

def is_closed(t):
    return any(start <= t < end for start, end in closed)

def decisions(first, period, needed, ignored):
    """Times at which a polling program decides that the contact has closed."""
    found, run, accepted, blind_until = [], 0, False, 0
    for t in range(first, 500, period):
        if t < blind_until:
            continue
        run = run + 1 if is_closed(t) else 0
        if run == 0:
            accepted = False
        if run >= needed and not accepted:
            found.append(t)
            accepted, blind_until = True, t + ignored
    return found

methods = [                       # name, period, looks in a row, time ignored
    ("1 ms, first look", 10, 1, 0),
    ("5 ms, first look", 50, 1, 0),
    ("1 ms, 5 in a row", 10, 5, 0),
    ("1 ms, ignore 20 ms", 10, 1, 200),
]
for name, period, needed, ignored in methods:
    runs = [decisions(first, period, needed, ignored) for first in range(period)]
    counts = sorted({len(found) for found in runs})
    latest = max(found[0] for found in runs) / 10
    print(f"{name}: {counts} events, decided by {latest} ms, "
          f"motor off by {latest + 2} ms")
```
```output
1 ms, first look: [1, 2] events, decided by 3.5 ms, motor off by 5.5 ms
5 ms, first look: [1] events, decided by 8.3 ms, motor off by 10.3 ms
1 ms, 5 in a row: [1] events, decided by 8.3 ms, motor off by 10.3 ms
1 ms, ignore 20 ms: [1] events, decided by 3.5 ms, motor off by 5.5 ms
```
Each line covers every alignment, in steps of 0.1 ms. Looking every millisecond and acting on each new closure counts twice for some alignments. Looking every 5 ms counts once, because the bounce is over in 3.4 ms and at most one look can land inside it. But it can be too late for R2, and so can five looks in a row. Only the last method counts once and meets the limit.
:::

The formula promises less than $3.4+5+2=10.4$ ms for the two slow methods and less than $3.4+1+2=6.4$ ms for the other two. That holds for any bounce of 3.4 ms. Ours reaches only 10.3 and 5.5 ms.

When does making sure first count only once? A second event needs $m$ closed looks and then an open one, all within the bounce. They span $mp$ ms, so it cannot happen if $mp\ge L$. R2 adds the condition $L+mp+2\le10$. For our contact $mp$ has to lie between 3.4 and 4.6. Four looks, one every millisecond, would do.

Now let the contact wear until it bounces for 6 ms. Then $mp$ would have to be at least 6 and at most 2. No setting works. Acting first needs only $L+1+2\le10$ when the program looks every millisecond. It can cope with a bounce of 7 ms.

```check
same((Rational(34,10)+5+2,Rational(34,10)+1+2),(Rational(104,10),Rational(64,10)))
same(10-2-Rational(34,10),Rational(46,10))
same([(p_,m_) for p_ in range(1,9) for m_ in range(1,7) if p_*m_>=Rational(34,10) and Rational(34,10)+p_*m_+2<=10],[(1,4),(2,2),(4,1)])
same([p_*m_ for p_ in range(1,9) for m_ in range(1,7) if p_*m_>=6 and 6+p_*m_+2<=10],[])
same((10-6-2,10-1-2),(2,7))
```

What does acting first cost? One spike of electrical noise stops the motor. For the end stop that is acceptable. The vent stops early and somebody has to start it again. Now take the contact on the greenhouse door, which only counts visitors. A false count matters there and a delay of 20 ms does not, so make sure first. Decide which error costs more before you choose the method.

::: widget name=contact-bounce
Three combinations of polling period and looks in a row count one event and stop the motor in time for every alignment. Predict them from the rule and check. Then shift the first look and watch which part of the bounce each look lands on.
:::

From here on the end stop uses an interrupt. A handler runs on the first closing edge, sets the end-stop flag and ignores the contact for the next 20 ms. It also ignores 20 ms after an opening. `stop` is the job that finds the flag set and switches the motor off.

## A clock that goes back to zero {#wrap}

Those 20 ms need a timer. Our clock is a 16-bit number in memory, and a timer interrupt adds one to it every millisecond. After 65,535 it shows 0 again, so one lap takes 65.536 seconds. Two moments a whole number of laps apart show the same reading. So work with [remainders](../number-theory/module_05_EN.html#congruence). If `start` was read first and less than one lap has passed, the elapsed time is

$$
(\text{now}-\text{start})\bmod 65\,536 .
$$

The true difference equals the difference of the readings plus some whole number of laps. The remainder removes the laps, and the true value is already between 0 and 65,535.

Two other tests look just as reasonable. The next script uses all three to wait for one second, first from a reading of 1,000 and then from 65,000. What will each of them do the second time?

::: compute Three ways to wait for one second
```python
LAP = 2 ** 16                          # the clock shows 0 to 65,535 ms

def widened(now, start):
    return now >= start + 1000

def wrapped(now, start):
    return now >= (start + 1000) % LAP

def elapsed(now, start):
    return (now - start) % LAP >= 1000

for start in (1000, 65000):
    for rule in (widened, wrapped, elapsed):
        fires = [ms for ms in range(5000) if rule((start + ms) % LAP, start)]
        print(start, rule.__name__, fires[0] if fires else "never in 5 s")
```
```output
1000 widened 1000
1000 wrapped 1000
1000 elapsed 1000
65000 widened never in 5 s
65000 wrapped 0
65000 elapsed 1000
```
The first test waits for 66,000, which this clock never shows. The second compares with 464 and fires at once. Both pass when the wait starts at 1,000. Only the third is right in both cases.
:::

::: widget name=clock-wrap
Start at 65,000 with the sum that wraps. For how long does the test say yes although no second has passed? Switch to the sum that is kept wide and let two seconds go by. Then find out which test is right for every setting.
:::

::: pitfall
One line of C can work on one processor and fail on another. Where `int` has 32 bits, 16-bit values are converted to `int` before they are subtracted. With `start` at 65,000 and `now` at 464 the first line gives a negative number and the timer never fires. In the second line `(uint16_t)` keeps only the lowest 16 bits of the difference, just as `% 65536` does.

```text
now - start >= 1000                  false, the difference is -64536
(uint16_t)(now - start) >= 1000      true, the difference is 1000
```

Both were compiled with GCC 13 and Clang 18 on a 64-bit computer. Neither compiler warned about the first line. Where `int` has 16 bits, as on many 8-bit processors, the first line gives the right answer.
:::

Even reading the clock can go wrong on a small processor.

::: example A clock read in two halves
An 8-bit processor needs two steps to read our clock. Say it shows 255, which is `00FF` in hexadecimal. The program reads the low half, `FF`. Then the timer interrupt moves the clock on to 256, or `0100`. The program reads the high half, `01`, and puts the halves together as `01FF`, which is 511. The clock never showed 511. This is a **torn read**, half old and half new. It is like catching [half a transfer](../concurrency/module_02_EN.html#transfer) between two accounts. The Arduino core avoids it by [switching interrupts off](https://github.com/arduino/ArduinoCore-avr/blob/1.8.6/cores/arduino/wiring.c) while it copies its millisecond count.
```check
same((0x00FF,0x0100,(0x01<<8)|0xFF),(255,256,511))
```
:::

A wider counter moves the wrap further away. A 32-bit count of milliseconds wraps after 49.7 days. In 2015 the US Federal Aviation Administration [ordered operators of the Boeing 787](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes) to switch the aircraft’s power off at intervals, because a counter in the generator control units would overflow after 248 days of continuous power. No ordinary test runs that long. Start the clock just before the wrap instead. Linux does this on purpose. Its tick counter [begins five minutes short of the 32-bit wrap](https://github.com/torvalds/linux/blob/v6.12/include/linux/jiffies.h#L316) so that such mistakes show up early.

```check
rounds(Rational(2**32,1000*86400),'49.7')
same((65000+1000)%2**16,464)
same((464-65000)%2**16,1000)
```

## Exercises {#exercises}

:::: exercise How often must you look? {#ex-3-1} ★
A visitor’s button closes its contact cleanly for at least 30 ms. What is the longest safe polling period? What goes wrong if the loop sometimes pauses for 40 ms?
::: solution nocheck
Look at least every 30 ms. Any interval of 30 ms that includes its start then contains a look. In a pause of 40 ms the program does not look at all, and a whole 30 ms press fits inside it unseen. An interrupt would still catch it.
:::
::::

:::: exercise A better contact {#ex-3-2} ★★
Another contact bounces for 2.5 ms, and the program makes sure first. Which whole numbers $mp$ count each arrival once and meet R2 for every alignment? Your loop can only look every 2 ms. How many looks in a row do you ask for, and by when is the motor off?
::: solution
Counting once needs $mp\ge2.5$. R2 needs $2.5+mp+2\le10$, so $mp\le5.5$. That leaves 3, 4 and 5. With $p=2$ the product is even, so it has to be 4 and $m=2$. The motor is off less than $2.5+4+2=8.5$ ms after the first contact.
```check
same([q_ for q_ in range(1,11) if q_>=Rational(5,2) and Rational(5,2)+q_+2<=10],[3,4,5])
same([m_ for m_ in range(1,6) if 2*m_ in (3,4,5)],[2])
same(Rational(5,2)+4+2,Rational(17,2))
```
:::
::::

:::: exercise Across the wrap {#ex-3-3} ★★
The clock showed 65,400 when the motor started. It now shows 300. How long has the motor been running, if it has been less than a minute?
::: solution
$300-65{,}400=-65{,}100$, and its remainder on division by 65,536 is 436. The motor has been running for 436 ms. One lap is more than a minute, so no whole lap can be hiding.
```check
same((300-65400)%65536,436)
holds(65536 > 60000)
```
:::
::::

:::: exercise A wait longer than a lap {#ex-3-4} ★★★
A colleague uses the elapsed-time test to wait for 70 seconds on the 16-bit clock. What happens? Repair it without a wider clock.
::: solution
The remainder is never more than 65,535, so the test for 70,000 never succeeds. Count whole seconds instead. As long as at least 1,000 ms have elapsed, add 1,000 to `start` with the same wrap, add one to a counter and look again. Stop at 70. A slow loop may have to add several seconds in one visit. If it comes round at least once a minute, the elapsed time never reaches a full lap.
```check
holds(70000 > 65535)
same(70000//1000,70)
holds(60000+1000 < 65536)
```
:::
::::

## Check yourself {#quiz}

```quiz
? A handler should normally do what?
- [ ] Write the record to flash memory
- [x] Save the time, set a flag and return
- [ ] Wait until the contact stops bouncing
> Everything else can run later in the main program, where it does not hold up other interrupts.

? Why does looking every 5 ms count this arrival only once?
- [x] The bounce ends within 3.4 ms, so at most one look falls inside it.
- [ ] The program ignores the contact for 20 ms.
- [ ] Five looks in a row must agree.
> A contact that bounces for longer than the polling period can still be counted twice.

? The clock shows 20 and `start` is 65,530. How much time has passed, if it is less than a lap?
- [ ] 65,510 ms
- [ ] 20 ms
- [x] 26 ms
> Six milliseconds run to the wrap and twenty more follow it.

? How can a short test reveal a fault that appears after 49.7 days?
- [ ] Repeat a one-minute test a thousand times
- [x] Start the counter just before it wraps
- [ ] Use a wider counter
> The comparison only has to cross the wrap once. A wider counter postpones the fault.
```
