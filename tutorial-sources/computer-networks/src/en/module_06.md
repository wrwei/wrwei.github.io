---
title: Windows, feedback and useful throughput
part: 3
minutes: 55
needs: Transmission times from Module 1 and acknowledgements from Module 5
lead: A stop-and-wait sender uses one tenth of a fast link. Find the smallest window that keeps the link busy and explain why sending even more may add delay.
goals:
  - Track outstanding packets as acknowledgements advance
  - Derive a throughput bound with consistent units
  - Separate receiver capacity from path congestion
---

## Let several packets fly {#window}

For this model number packets 0, 1, 2, … without wraparound. A cumulative ACK $a$ means the receiver has every packet numbered below $a$, even if they arrived out of order. The sender keeps the largest valid ACK so far, initially zero. If that value is $a$ and the next unsent number is $n$, then $n-a$ packets are outstanding. A window of $W$ packets allows another transmission when $n-a<W$.

::: example A gap in the stream nocheck
If 0, 1, 3 and 4 have arrived, next expected is 2. Even if the receiver buffers 3 and 4, the cumulative ACK remains 2. Arrival of 2 can then advance the ACK directly to 5. Duplicate or stale ACKs do not move the window backwards.
:::

## Match the feedback interval {#clock}

Assume an unlimited supply of equal packets, no loss or reordering, a single bottleneck of $R$ bits/s and an ACK for each packet exactly $D$ seconds after its transmission **starts**. This feedback interval includes sending time $\tau=L/R$ for $L$ bits, so $D\ge\tau$. At most $W$ packet starts fit in each half-open interval of length $D$. Long-run bit rate is bounded by $\min(R,WL/D)$.

A busy sender finishes the first $W$ transmissions at time $W\tau$. It can continue without a gap exactly when the first ACK has arrived by then. This condition repeats for each subsequent packet. Hence the smallest full-rate window is $\lceil RD/L\rceil$.

## Find the next legal start {#experiment}

::: compute Use 1000-byte packets, 8 Mb/s and 10 ms feedback
```python
def starts(window, count):
    if not isinstance(window, int) or window < 1:
        raise ValueError("The window must be a positive integer")
    times = []
    for i in range(count):
        link_free = times[-1]+1 if i else 0
        credit = times[i-window]+10 if i >= window else 0
        times.append(max(link_free, credit))
    return times

for w in [1, 4, 10, 12]:
    print(w, starts(w, 13))
assert starts(10, 100) == list(range(100))
```
```output
1 [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]
4 [0, 1, 2, 3, 10, 11, 12, 13, 20, 21, 22, 23, 30]
10 [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
12 [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
```
Each row gives the window and the first 13 start times in milliseconds. With a window of four, the sender transmits for 4 ms, waits for 6 ms and repeats. That averages 3.2 Mb/s. If only 900 bytes per packet are application data, the **goodput** is 90% of that rate, or 2.88 Mb/s. Counting a retransmission as new data would overstate it.
:::

::: widget name=flight-limit
Keep the one-millisecond transmission time. Increase the feedback delay and find the first window size that removes idle gaps. Each blue slot shows when one packet occupies the transmitter.
:::

## Two reasons to slow down {#feedback}

**Flow control** protects the receiver’s buffer. **Congestion control** adapts to a shared path, where many senders can compete even when receivers have space. If both limits are expressed in packets, obey the smaller. A simple teaching controller adds one packet after a successful round and halves its window after a congestion signal, rounding down with a floor of one. It explores spare capacity and backs off on feedback. This rule is only an illustration.

In this model, $RD$ is the **bandwidth–delay product** in bits. On a real path, increasing outstanding data beyond the product of bottleneck rate and feedback delay without queueing can fill buffers. Waiting raises the observed feedback interval, breaking the constant-$D$ assumption. The experiment above cannot predict how a queue will grow.

## Exercises {#exercises}

:::: exercise Count outstanding data {#ex-6-1} ★
The next unsent number is 18, ACK is 12 and window size is 8. How many new packets fit?
::: solution
Six are outstanding, numbered 12 through 17. Two new ones fit, 18 and 19.
```check
same(8-(18-12),2)
```
:::
::::

:::: exercise A fractional requirement {#ex-6-2} ★★
Transmission takes 2 ms and feedback takes 13 ms. Find the minimum full-rate window.
::: solution
Six packets finish at 12 ms and leave a gap of 1 ms. Seven finish at 14 ms, after the first ACK. The threshold is seven.
```check
same((13+2-1)//2,7)
```
:::
::::

:::: exercise Which limit binds? {#ex-6-3} ★★★
Start with congestion window 7 and receiver limit 6. Apply success, success, congestion in the illustrative controller. Give the effective limits after each event.
::: solution
The congestion window becomes 8, 9, 4. Taking the minimum with 6 yields 6, 6, 4. The first two increases do not permit more outstanding data.
```check
same(tuple(min(6,j) for j in (8,9,9//2)),(6,6,4))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which number does ACK 6 still leave unconfirmed?
- [ ] 0
- [x] 6
- [ ] 5
> The ACK covers only earlier numbers.

? What is the full-rate threshold in the script?
- [x] 10 packets
- [ ] 4 packets
- [ ] 1 packet
> Ten one-millisecond slots cover the feedback interval.

? Which control protects the receiving buffer?
- [ ] Link learning
- [x] Flow control
- [ ] Route aggregation
> The receiving application may drain data slowly.
```
