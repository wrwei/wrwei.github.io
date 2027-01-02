---
title: How many records can wait?
part: 3
minutes: 70
needs: the storing job from Module 4 and remainders from Module 3
lead: Records arrive ten a second and can leave fifty a second. During one slow write they have to wait somewhere. Work out how many slots that takes, then decide what happens on the night when they are not enough.
goals:
  - Trace a ring buffer with two counters and say who may change each one
  - Derive the number of slots that a stated workload needs
  - Choose what to drop in an overload and make every loss visible
---

## A ring with two counters {#ring}

The stepping loop no longer stands still, so the records need somewhere to wait. Each sample makes one. The contacts make some too, for example when the vent arrives or the door opens. Call those **event records**.

A **ring buffer** is a list of fixed size that is used in a circle. The part of the program that puts records in is the **producer**, and the part that takes them out is the **consumer**. Keep two counters. `head` counts the records ever put in and `tail` the records ever taken out. The number waiting is `head - tail`. Record number $i$ goes into slot $i \bmod N$, where $N$ is the number of slots. The ring is empty when the counters are equal and full when they differ by $N$. Beware of the names. Records enter at `head` here, while the jobs in [Operating Systems, Module 2](../operating-systems/module_02_EN.html#slices) joined their queue at its tail.

Only the producer changes `head` and only the consumer changes `tail`, so neither can overwrite the other’s counter. That needs exactly one of each. Our logger has two sources of records, so the contact handler only notes the event, and the main loop makes the record and puts it in.

Why not let the producer wait for a free slot, as in [the bounded queue](../concurrency/module_03_EN.html#capacity)? Because time does not wait. The next sample is due in 100 ms whether or not there is room for it.

::: pitfall
Suppose a handler does share the ring with the main loop. Then the order of two steps matters. The producer fills the slot and only then moves `head`. The consumer copies the record and only then moves `tail`. In the other order one of them can touch a slot that the other is still using. In C it is not enough to write the statements in the right order.

```text
slots[head % 16] = *r;
head++;
```

On a 64-bit computer GCC 13 with optimisation `-O2` moved `head` first. Atomic counters with release and acquire order prevent that. On an 8-bit processor, guard the 16-bit counters against a [torn read](module_03_EN.html#wrap) as well. The Linux kernel [describes the same two rules](https://github.com/torvalds/linux/blob/v6.12/Documentation/core-api/circular-buffers.rst) for several processors.
:::

## Derive the size {#size}

How many slots are enough? That depends on promises about both sides.

- **Arrivals.** One sample arrives every $T=100$ ms. The contacts add at most $b=6$ event records in any one second.
- **Departures.** The storing job takes the oldest record out of the ring and writes it. A write takes at most $s=20$ ms. In any two seconds, one write may take up to $W=250$ ms instead.

Start counting when a record meets an empty ring and an idle flash memory. It is taken out at once, and its write is the slow one. Up to and including the moment $W$ later, at most $\lfloor W/T\rfloor+1$ samples and $b$ events have arrived. One of these records is being written, so at most

$$
N=b+\left\lfloor\frac{W}{T}\right\rfloor
$$

are waiting. After that, a record leaves every 20 ms and a new sample arrives only every 100 ms, so the number waiting never exceeds $N$ again. If the slow write comes later in the sequence, earlier writes have already taken records out, so fewer are waiting. All this holds for $W\ge T$. With our numbers, $N=6+\lfloor250/100\rfloor=8$.

::: example When is the ring empty again?
The argument allows one burst of six. That is only right if the **busy spell**, the time in which records are always waiting or being written, ends within the second for which the promise holds. Follow it. By 250 ms at most $6+2+1=9$ records have arrived, and writing nine takes $250+8\times20=410$ ms. By then at most $6+4+1=11$ have arrived, and writing eleven takes $250+10\times20=450$ ms. At 450 ms there are still at most eleven. So the ring is empty and the flash memory idle after less than half a second.
```check
def arrived_(t_, period_=100): return 6+t_//period_+1
same((arrived_(250),arrived_(410),arrived_(450)),(9,11,11))
same((250+8*20,250+10*20),(410,450))
same(6+250//100,8)
```
:::

The processor is missing from these sums. The storing job needs 1 ms to start each write and 1 ms to finish it, each of the two steps may wait 6 ms for its turn in the loop, and R1 lets a sample come 20 ms late. That stretches the 250 ms to at most $250+2+12+20=284$. It is still less than 300, so the answer stays at eight, and the busy spell still ends within the second.

```check
same(250+2+2*6+20,284)
same(6+284//100,8)
spell_=264
for _ in range(20): spell_=264+34*(6+(spell_+20)//100)
same(spell_,672)
holds(spell_+20 < 1000)
```

Eight slots are enough and none is spare. Choose 16. The other eight are a margin and not part of the proof. A power of two also helps when the counters wrap. When a 16-bit counter goes back from 65,535 to 0, the slot number goes from 15 to 0 as if nothing had happened. The number waiting is then the remainder of `head - tail` on division by 65,536, [as with the clock](module_03_EN.html#wrap).

## When the promise breaks {#overflow}

One night a write takes 1,500 ms. That is slow, but the timeout in Module 4 has not run out. Even with a single burst of events the formula asks for $6+15=21$ slots, and a second burst would add six more. We have 16. The ring fills, and a record has to go. There are two simple policies.

- **Refuse the newest.** What is in the ring stays. The log has one gap at the end of the overload.
- **Discard the oldest.** The ring keeps the latest records. The log has one gap near the start.

Neither is right in general. Somebody who investigates why the trouble began wants the oldest records. A display of the current temperature wants the newest. Discarding the oldest has a price, because the producer now moves `tail` as well. In our main loop that does no harm. If a handler did it, the main loop would have to switch interrupts off while it takes a record out.

The next script lets the first write be slow and adds the burst of six at 40 ms. Its first two lines use 250 ms with eight slots and then with seven. Which record will be lost with seven?

::: compute Fill the ring during a slow write
```python
class Ring:
    def __init__(self, slots, when_full):
        self.slots, self.when_full = [None] * slots, when_full
        self.head = self.tail = self.dropped = 0

    def __len__(self):
        return self.head - self.tail

    def put(self, record):
        if len(self) == len(self.slots):
            self.dropped += 1
            if self.when_full == "refuse":
                return                             # the new record is lost
            self.tail += 1                         # the oldest record is lost
        self.slots[self.head % len(self.slots)] = record
        self.head += 1

    def get(self):
        record = self.slots[self.tail % len(self.slots)]
        self.tail += 1
        return record

def night(slots, slow, when_full="refuse"):
    ring, number, stored = Ring(slots, when_full), 0, []
    writing, done_at, peak = None, 0, 0
    for now in range(3000):
        if writing is not None and now >= done_at:  # first finish a write
            stored.append(writing)
            writing = None
        arrivals = (now % 100 == 0) + (6 if now == 40 else 0)
        for _ in range(arrivals):
            ring.put(number)
            number += 1
        peak = max(peak, len(ring))
        if writing is None and len(ring):
            writing = ring.get()
            done_at = now + (slow if writing == 0 else 20)
    in_hand = len(ring) + (writing is not None)    # waiting or being written
    assert number == len(stored) + in_hand + ring.dropped
    missing = sorted(set(range(stored[-1])) - set(stored))
    return peak, ring.dropped, missing

print("250 ms,  8 slots", night(8, 250))
print("250 ms,  7 slots", night(7, 250))
print("1500 ms, 32 slots", night(32, 1500))
for when_full in ("refuse", "discard"):
    print("1500 ms, 16 slots,", when_full, night(16, 1500, when_full))
```
```output
250 ms,  8 slots (8, 0, [])
250 ms,  7 slots (7, 1, [8])
1500 ms, 32 slots (21, 0, [])
1500 ms, 16 slots, refuse (16, 5, [17, 18, 19, 20, 21])
1500 ms, 16 slots, discard (16, 5, [1, 2, 3, 4, 5])
```
Each line gives the most records waiting, the number dropped and the record numbers missing from the log. With 250 ms the limit of eight is reached and not exceeded. Seven slots lose the sample of 200 ms, record 8. The `assert` line checks the accounts. Every record made has been stored, is still in hand or was counted as dropped.
:::

With 32 slots and the long write, 21 records wait at the worst moment, as the formula says. With 16 slots five of them are lost, whichever policy you choose. The policy decides which five.

What if the overload does not end? If every write took 125 ms, records would arrive at 10 a second and leave at 8. Then the ring gains two records a second and any size fills up in the end. A bigger buffer only buys time. The cure is to make fewer records or write several at once.

::: widget name=buffer-stall
Find the longest slow write that eight slots survive with a burst of six. Does the formula agree? Then set it to 1,500 ms and compare the two policies. Which record numbers are missing from the log? Would you have noticed the gap without the numbers?
:::

## Make the loss visible {#visible}

Dropping a record is sometimes unavoidable. Dropping it silently is a fault. Give each record a **sequence number** when it is made, before it meets the ring. A reader of the log can then see a gap even if the controller says nothing. Count the drops as well, and store the count as soon as there is room again. The two can be checked against each other.

| ID | Requirement |
| --- | --- |
| R4 | Every record is numbered when it is made. At any time the number made equals the number stored plus the number in hand plus the number counted as dropped. Stored records keep their order. |

A record is in hand while it waits in the ring or is being written. One that the timeout gives up counts as dropped.

R4 does not forbid losses. How many losses are acceptable is a separate decision for the club. Without R4 nobody would have the facts to make it. A queue with random arrivals calls for [another kind of model](../stochastic-processes/module_08_EN.html#occupancy). There a full buffer has a probability. Here the workload comes with limits, so the size comes with a proof.

## Exercises {#exercises}

:::: exercise Read the counters {#ex-6-1} ★
A ring has 16 slots, `head` is 40 and `tail` is 27. How many records are waiting? Which slot will be read next and which will be written next?
::: solution
$40-27=13$ records wait. The next to be read is record 27 in slot $27\bmod16=11$. The next to be written is record 40 in slot $40\bmod16=8$.
```check
same((40-27,27%16,40%16),(13,11,8))
```
:::
::::

:::: exercise A slower sensor {#ex-6-2} ★★
The club samples every 200 ms instead and allows a slow write of 600 ms. The events stay the same. How many slots does the formula ask for? Check that the busy spell still ends within a second. Leave the processor out of the sums.
::: solution
$N=6+\lfloor600/200\rfloor=6+3=9$. By 600 ms at most $6+3+1=10$ records have arrived, and writing ten takes $600+9\times20=780$ ms. At 780 ms there are still at most ten. So the busy spell ends after at most 780 ms.
```check
same(6+600//200,9)
same((6+600//200+1,600+9*20,6+780//200+1),(10,780,10))
spell_=614
for _ in range(20): spell_=614+34*(6+(spell_+20)//200)
holds(spell_+20 < 1000 and 6+(600+2+12+20)//200==9)
```
:::
::::

:::: exercise How long until it is full? {#ex-6-3} ★★
Every write takes 125 ms and a sample arrives every 100 ms. The ring is empty and has 16 slots. Roughly how long does it take to fill? What does a ring of 64 slots change?
::: solution
Ten records arrive each second and eight leave, so two are added. Sixteen slots fill in about 8 s, and 64 slots in about 32 s. The larger ring fails as well, only later and with an older queue.
```check
same((Rational(16,10-8),Rational(64,10-8)),(8,32))
```
:::
::::

:::: exercise Ten slots and a wrap {#ex-6-4} ★★★
A ring has 10 slots and its counters are 16 bits wide. Which slot does record 65,535 use? The counter then goes back to 0. Which slot comes next, and what goes wrong? Why are 16 slots safe?
::: solution
Record 65,535 uses slot $65{,}535\bmod10=5$. The counter returns to 0 and the next record goes into slot 0 instead of slot 6. The circle has been cut short, and slot 0 may still hold a waiting record. With 16 slots the last number uses slot 15 and the next one slot 0, as it should. In general $N$ must divide 65,536.
```check
same((65535%10,0%10,65535%16,65536%16),(5,0,15,0))
```
:::
::::

## Check yourself {#quiz}

```quiz
? A handler fills the ring and the main loop empties it. Why does the main loop copy a record before it moves `tail`?
- [x] The handler may fill that slot again as soon as `tail` has moved.
- [ ] It makes the counter wrap correctly.
- [ ] It saves one comparison.
> Moving `tail` announces that the slot is free.

? Which assumption gives the 6 in the formula?
- [ ] The flash memory writes six records at once.
- [ ] The ring has six spare slots.
- [x] The contacts make at most six event records during the busy spell.
> The proof is only as good as this limit. Count the events to find out whether it holds.

? A ring drops records and counts them. Which statement is right?
- [ ] R4 is broken, because a record was lost.
- [x] R4 holds if the accounts add up and the order is kept.
- [ ] R4 holds only while nothing is dropped.
> R4 asks for honest accounts. A limit on losses would be a separate requirement.

? Writes take 125 ms and samples arrive every 100 ms, for ever. What does a larger ring achieve?
- [ ] It prevents all losses.
- [ ] It makes each write faster.
- [x] It delays the first loss.
> The queue grows by two records a second, whatever its size.
```
