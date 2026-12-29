---
title: Packets, queues and the last bit
part: 1
minutes: 45
needs: Computer Science Fundamentals, Module 11 and unit conversion
lead: A fast link feeds a slower one. Predict when each packet arrives, where it waits and which upgrade could shorten the transfer.
goals:
  - Separate transmission, propagation and queueing delay
  - Predict departures through a store-and-forward path
  - Explain the difference between latency and steady throughput
---

## Name the unit at each layer {#packet}

An application supplies bytes to a transport protocol. Its header and payload travel within a network packet. On an individual link, a frame encloses that packet for one hop. A router removes the incoming frame, chooses a next hop and prepares a new frame. An application byte count can therefore understate the bits sent on a link.

A link emitting $R$ bits per second needs $L/R$ seconds to put $L$ bits on the link. This **transmission delay** depends on frame length. A bit then takes distance divided by signal speed to reach the far end. This **propagation delay** also affects the first bit. Use decimal Mb/s and eight bits per byte throughout.

## The later of two times {#queue}

Let frame $i$ be ready at $a_i$ and let $f_{i-1}$ be the time the transmitter finished its previous frame. In a first-in first-out queue with no losses, transmission starts at $s_i=\max(a_i,f_{i-1})$. Waiting takes $s_i-a_i$. Transmission finishes at $f_i=s_i+L_i/R$ for a frame of $L_i$ bits. Add propagation delay to $f_i$ to find when the whole frame reaches the next node. The transmitter may start another frame while earlier bits travel.

::: example Two hops nocheck
Take 1000-byte frames over 8 and 4 Mb/s links, with propagation of 2 and 1 ms. Ignore processing, framing differences and other traffic. The first link takes 1 ms to send each frame. The second takes 2 ms. With store-and-forward, the first frame arrives after $1+2+2+1=6$ ms. The second reaches the router at 4 ms but waits until 5 ms for the second link.
:::

## Simulate a burst {#stream}

::: compute Follow four frames in milliseconds
```python
def link(arrivals, tx, prop):
    free = 0
    delivered, waits = [], []
    for arrival in arrivals:
        start = max(arrival, free)
        waits.append(start-arrival)
        free = start+tx
        delivered.append(free+prop)
    return delivered, waits

middle, _ = link([0]*4, 1, 2)
end, queue = link(middle, 2, 1)
print(middle, end, queue)
assert end == [6, 8, 10, 12]
```
```output
[3, 4, 5, 6] [6, 8, 10, 12] [0, 1, 2, 3]
```
In this back-to-back burst of equal-length frames with fixed delays, the slower transmitter determines the spacing between arrivals. The first frame must traverse both links. Each subsequent arrival adds just the larger of the two transmission times. Doubling the first link’s speed reduces the time to fill the path but leaves the spacing at the receiver unchanged. For an unbounded burst, the middle queue would grow without limit. Finite buffers can instead drop frames.
:::

::: widget name=two-links
Keep the first rate at 8 Mb/s. Set the second rate to 16, 8 and then 4 Mb/s. Which intervals show the router waiting for a complete frame, and which show a frame waiting for the router?
:::

## Exercises {#exercises}

:::: exercise Count all bytes {#ex-1-1} ★
A 950-byte application message has 50 bytes of total overhead. How long to transmit on the first link?
::: solution
The frame has 8000 bits. At 8 million bits per second transmission takes 1 ms before adding propagation.
```check
same((950+50)*8/8000,1)
```
:::
::::

:::: exercise Six arrivals {#ex-1-2} ★★
Extend the burst to six frames. When does the last arrive?
::: solution
The first arrives at 6 ms. Five gaps of 2 ms give 16 ms. Adding six isolated delays would double count overlapped work.
```check
same(6+5*2,16)
```
:::
::::

:::: exercise Exchange the rates {#ex-1-3} ★★★
Swap the two rates, leaving propagation fixed. Do the last arrival and router waiting times change for four frames?
::: solution
First arrival stays at 6 and spacing at 2, so the last still arrives at 12 ms. The router receives one frame every 2 ms but needs only 1 ms to send each. No frame waits in the router queue.
```check
same(2+2+1+1+3*2,12)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What increases if the cable grows longer at fixed signal speed?
- [x] Propagation delay
- [ ] Bit count
- [ ] Frame transmission time
> Each bit travels farther.

? When can a free store-and-forward router start transmitting?
- [ ] Before any bits arrive
- [x] After receiving the whole frame
- [ ] After the first bit
> This model waits for the last bit of the incoming frame.

? What sets the steady spacing in this example?
- [ ] The longer cable
- [ ] The number of frames already delivered
- [x] The slower transmitter
> The busy link cannot send another frame until it finishes this one.
```
