---
title: Across a switch and a router
part: 2
minutes: 55
needs: Packet encapsulation and prefix lookup from Modules 1–2
lead: A host knows the final destination’s network address but sends its first frame to a different machine. Reconstruct both headers at the next hop.
goals:
  - Distinguish a final destination from a next hop
  - Trace learning and forwarding in a small switch
  - Explain why a routed packet has a changing link header
---

## Who receives the next frame? {#neighbour}

Use two separate local networks. Host H and the router’s left interface are on one. The router’s right interface and server S are on the other. Label their link addresses H, L, R and S respectively. In the network header, H and S stand for the hosts’ IP addresses. Assume fixed neighbour information, connected routes at the router, no address translation, no fragmentation and one path. Each link address is meaningful on its own local network.

H’s route to the remote network selects the router’s left interface as next hop. A neighbour table supplies the link address L for that next hop’s network address. A directly connected destination would instead be its own next hop. In an IPv4 local network, address resolution can populate such a table. For this trace the entries are already supplied.

## Learn from the source {#switch}

A learning switch connects H to port 1, L to port 2 and another station X to port 3. On receiving a frame, the switch records the source link address against its incoming port. For a known unicast destination, forward only to the learned port. If that is the incoming port, send no copy. An unknown unicast destination is flooded to all other ports in this loop-free local segment. Ignore entry ageing and assume one forwarding domain.

::: compute Learn only from observed sources
```python
ports = [1, 2, 3]
learned = {}

def forward(incoming, src, dst):
    learned[src] = incoming
    if dst not in learned:
        return [p for p in ports if p != incoming]
    return [p for p in ports if p == learned[dst] and p != incoming]

events = [(1, 'H', 'L'), (2, 'L', 'H'), (1, 'H', 'L')]
for event in events:
    print(forward(*event), dict(learned))
assert learned == {'H': 1, 'L': 2}
```
```output
[2, 3] {'H': 1}
[1] {'H': 1, 'L': 2}
[2] {'H': 1, 'L': 2}
```
The first frame is copied to ports 2 and 3 because L is unknown. X receives a copy but can discard it because the destination is L. The reply identifies L’s port and already has a known destination H. Sending the original frame again now uses one port.
:::

## Replace the envelope {#router}

::: example One packet in two link-layer frames nocheck
Use a teaching hop budget initially 5, decreased by one per router, like a simplified IPv4 time-to-live field. The router removes the incoming link header, decrements the budget, selects the network containing S, and builds the outgoing frame. The switch inside the first network does not consume a network-layer hop.
:::

| Segment | Link addresses | Network endpoints | Budget |
| --- | --- | --- | --- |
| Left | H → L | H → S | 5 |
| Right | R → S | H → S | 4 |

A router discards a packet whose budget reaches zero. This limits the lifetime of routed loops. A loop among plain switches would leave that budget untouched, so a loop-free link topology matters independently.

## Exercises {#exercises}

:::: exercise The return path {#ex-3-1} ★
Give both link-address pairs when S replies along the same path.
::: solution nocheck
On the right S sends to R. On the left L sends to H. The network destination remains H.
:::
::::

:::: exercise Count copies {#ex-3-2} ★★
How many switch transmissions do the three events produce? Exclude the input links.
::: solution
The unknown destination generates two copies, then two known destinations generate one each. Total four.
```check
same(2+1+1,4)
```
:::
::::

:::: exercise Can one-way traffic teach both ports? {#ex-3-3} ★★★
Start empty and repeat the first event ten times with no other traffic. Find the total output count.
::: solution
H is learned but L is never a source. All ten frames still flood to two ports each, yielding twenty transmissions. Seeing a destination alone provides no evidence of its location.
```check
same(10*(3-1),20)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which field teaches the switch a port?
- [ ] Hop budget
- [x] Link source
- [ ] Link destination
> The source was observed arriving there.

? Who is H’s next hop toward S?
- [x] The left router interface
- [ ] The remote server itself
- [ ] Station X
> The destination is off H’s local network.

? Which value stays the same as the router forwards the packet?
- [ ] Hop budget
- [x] Network destination
- [ ] Link destination
> The endpoints are unchanged in this model.
```
