---
title: Reliable delivery over a lossy link
part: 2
minutes: 55
needs: Module 1 and finite-state reasoning
lead: A receiver gets the same message twice after one reply disappears. Can it know whether the sender intended two identical deliveries?
goals:
  - Trace a stop-and-wait exchange under data and reply loss
  - Prove duplicate suppression with an alternating bit
  - Explain why a progress argument needs delivery assumptions
---

## One outstanding message {#model}

Our sender has a sequence of application messages. It transmits one and waits for an acknowledgement (ACK). On timeout it repeats the pending message. The receiver should deliver the original sequence in order with each occurrence delivered once. Assume endpoints keep their state. Each packet either arrives intact exactly once or is lost. Each attempt finishes within a fixed interval. At its end each data packet and reply has either arrived or disappeared. No delayed copy survives into a later attempt.

::: example Equal bytes, different meanings nocheck
In one run, send X and lose the ACK. A repeated X must be ignored. In another run, the ACK arrives and the application asks for X again. A byte comparison cannot tell which X to suppress because in either case the receiver observes X followed by X.
:::

## Alternate only after success {#bit}

Start the sender’s bit and the receiver’s expected bit at 0. A transmission carries the sender’s current bit. On a match, deliver the payload and flip the expected bit. On a mismatch, leave both the application and expected bit alone. In either case return an ACK naming the bit just seen. Only a matching ACK lets the sender advance and flip its own bit.

::: compute Lose an ACK and then lose data
```python
messages = ['X', 'X', 'Y']
sent = expected = 0
delivered = []
for outcome in ['ack lost', 'ok', 'data lost', 'ok', 'ok']:
    bit = sent % 2
    if outcome != 'data lost':
        if bit == expected:
            delivered.append(messages[sent])
            expected ^= 1
        if outcome == 'ok':
            ack = bit
            if ack == sent % 2:
                sent += 1
    assert sent <= len(delivered) <= sent+1
    assert expected == len(delivered) % 2
    assert delivered == messages[:len(delivered)]
    print(outcome, bit, sent, ''.join(delivered))
assert delivered == messages and sent == len(messages)
```
```output
ack lost 0 0 X
ok 0 1 X
data lost 1 1 X
ok 1 2 XX
ok 0 3 XXY
```
The variable `sent` counts acknowledged application messages. The second attempt repairs the missing ACK without delivering another X. The fourth attempt delivers the second intentional X using bit 1.
:::

## Separate safety from progress {#proof}

Let $s$ count acknowledgements that advance the sender and $r$ count deliveries. Initially $r=s=0$. At every attempt boundary $r$ equals $s$ or $s+1$, and the receiver expects $r\bmod2$. When $r=s$, an arriving data packet delivers exactly the next item. When $r=s+1$, the retry carries the opposite bit and adds no delivery. In either case, the receiver is now one item ahead. A returning ACK restores equality, while a lost ACK leaves the receiver ahead by one. A lost data packet changes neither count. These cases prove the invariant and preserve the delivered prefix.

For progress assume retries continue and each pending item eventually has an attempt in which both directions succeed. Without this assumption one lost ACK after another can stall the sender forever. The argument also depends on the lifetime bound. An old bit 0 reappearing after a full alternation could appear fresh.

## Exercises {#exercises}

:::: exercise Three missing replies {#ex-5-1} ★
For one message, data arrives on every attempt and only the fourth ACK arrives. Count data transmissions and application deliveries.
::: solution
There are four data transmissions. Only the first changes the expected bit and delivers the message. The receiver sends an ACK for each duplicate, but only its final ACK reaches the sender.
```check
same(4-3,1)
```
:::
::::

:::: exercise Suppress the reply too? {#ex-5-2} ★★
Why might ignoring duplicates without replying prevent completion?
::: solution nocheck
Lose the first ACK. The receiver now expects the other bit. Every retry is a duplicate, so none can provide the sender with the missing confirmation, even on a perfect link afterwards.
:::
::::

:::: exercise Break the lifetime assumption {#ex-5-3} ★★★
Exhibit a failure if an extra copy of the first packet can be delayed across two successful deliveries.
::: solution nocheck
Deliver A with bit 0 and B with bit 1, both acknowledged. The receiver again expects 0. Let the old A arrive before the next real message C. The receiver delivers A in C’s position, violating the prefix property.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a missing ACK prove?
- [ ] The receiver got nothing
- [ ] The receiver crashed
- [x] The sender lacks confirmation
> Either direction may have lost a packet.

? When does the receiver change its expected bit?
- [ ] When the sender times out
- [x] Upon accepting fresh data
- [ ] On every retry
> Only a new delivery increments its count.

? Which gap is impossible in this model?
- [x] Receiver ahead by two
- [ ] Receiver ahead by one
- [ ] Equal counts
> Only one message can await acknowledgement.
```
