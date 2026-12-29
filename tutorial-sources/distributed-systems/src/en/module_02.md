---
title: Which event could have influenced this one?
part: 1
minutes: 55
needs: Partial orders, componentwise comparison and messages
lead: A customer edits a booking while the desk assigns a seat. Decide whether one update could already include the other, even when the clocks on their screens disagree.
goals:
  - Construct the happened-before relation
  - Update scalar and vector timestamps on sends and receives
  - Separate causal order from an arbitrary total order
---

## Draw the possible paths of influence {#edges}

Assume a fixed set of sequential processes that communicate only by messages. Event $e$ **happened before** $f$, written $e\to f$, if there is a nonempty path from $e$ to $f$ using local forward steps and arrows from sends to their matching receives. Two distinct events are concurrent if neither reaches the other. They can be far apart in wall-clock time. A path permits influence but does not prove one value was actually used.

A **Lamport clock** starts at zero. Increment before every local event or send and attach the new time to messages. At receive take the maximum of local and message time, then add one. Every elementary arrow increases the clock, so every path does too. The converse fails. A process can advance by doing unrelated local work. Sorting by time with process ID as a tie breaker extends causal order but can put either concurrent event first depending on the timestamps.

## Track one prefix per process {#vectors}

Give each process a zero vector with one slot per process. Before recording a receive, merge the incoming vector by taking a maximum in each component. For every event, including a receive, increment the local component. A send attaches a copy of the resulting vector to the message. The entry for process $j$ records how many of $j$’s events are known through the causal past including the current event. Local history contributes one prefix and incoming history another. Their union has the larger prefix length. Incrementing records the new local event. This inductive argument explains the update rule.

::: compute Send A’s request to B while C edits independently
```python
clocks = [[0]*3 for _ in range(3)]

def event(i, message=(0,0,0)):
    row = [max(a,b) for a,b in zip(clocks[i], message)]
    row[i] += 1
    clocks[i] = row
    return tuple(row)

send = event(0)
edit = event(2)
assign = event(1, send)
merge = event(1, edit)
for stamp in (send, edit, assign, merge):
    print(stamp)
```
```output
(1, 0, 0)
(0, 0, 1)
(1, 1, 0)
(1, 2, 1)
```
Treat C’s edit as a send to B. B’s first event includes A’s first event. Its second includes both sends. Copying the outgoing timestamp prevents later local updates from changing a message already sent.
:::

## Decide whether to reconcile {#compare}

For distinct events, $e\to f$ exactly when $V(e)\le V(f)$ componentwise with at least one strict inequality. In the forward direction, along each arrow no component decreases and at least one strictly increases. Conversely, consider the component for the process that issued $e$. If $f$ has reached at least that event number, its known prefix already includes $e$. Thus $(1,1,0)$ and $(0,0,1)$ are concurrent. Choosing one merely because its component sum is larger can erase a valid edit.

## Exercises {#exercises}

:::: exercise Compute the scalar clock {#ex-2-1} ★
What scalar time does B assign to its second receive?
::: solution
Its first receive sets time to 2. C sent time 1, so the next value is $\max(2,1)+1=3$.
```check
same(max(2,1)+1,3)
```
:::
::::

:::: exercise Compare an extra edit {#ex-2-2} ★★
A makes a second local change without receiving anything. Compare its vector with B’s final vector.
::: solution nocheck
$(2,0,0)$ exceeds $(1,2,1)$ on A and falls below it on B and C. The events are concurrent.
:::
::::

:::: exercise Losing the clock {#ex-2-3} ★★★
Why can a restart with a reused process identity and an all-zero clock invalidate the converse?
::: solution nocheck
Two events can receive the same local number. Suppose B receives A’s first message and records $(1,1)$. A then restarts at zero and produces a new event stamped $(1,0)$. Comparing the stamps would place that new event before the earlier receive. Restore the clock from durable storage or give the new incarnation a distinct identity and account for membership changes.
:::
::::

## Check yourself {#quiz}

```quiz
? What follows just from two Lamport timestamps being 2 and 3?
- [ ] A message definitely passed.
- [ ] The events are concurrent.
- [x] The event at 3 cannot causally precede the event at 2.
> Causal arrows strictly increase time.

? How are received vector entries combined?
- [ ] Sum
- [x] Maximum
- [ ] Average
> The histories may overlap.

? Which pair is incomparable?
- [x] (1,0) and (0,1)
- [ ] (1,0) and (1,1)
- [ ] (0,1) and (2,1)
> Each wins on a different component.
```
