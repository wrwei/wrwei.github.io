---
title: Can a new leader choose a different seat?
part: 2
minutes: 65
needs: Quorum intersection from Module 3
lead: A leader stops just after two replicas accept its proposal. The replacement has heard no announcement. Recover the decision without relying on the old leader.
goals:
  - Distinguish an acceptance from a chosen value
  - Trace one slot of a two-phase consensus protocol
  - Explain safety across ballots and identify a progress assumption
---

## One decision, many attempts {#slot}

For one booking slot agree on one proposed seat. **Agreement** excludes different decisions. **Validity** here requires a proposed value. **Termination** asks that correct participants eventually learn a decision under stated progress assumptions. We study single-decree Paxos with fixed acceptors A, B, C. A majority is two. Ballots have globally unique positive integer numbers. A proposer chooses its value once per ballot, even if it later retransmits messages. After losing its local state it must start a fresh ballot. Messages can be delayed and repeated. Acceptors persist their state before replying.

## Remember what a promise excludes {#rules}

An acceptor keeps the highest ballot it has promised and the last pair (ballot, value) it accepted. **Prepare.** For a ballot at least as high as its promise, raise the promise to that ballot and return the last accepted pair if any. Once a majority of distinct acceptors have promised this ballot, the proposer takes the value with the highest accepted ballot in those replies. If all were empty, it may use its own proposal.

**Accept.** An acceptor accepts a pair if its ballot is at least the promised number, updating both records. Lower ballots are refused. A value is **chosen** once a majority has accepted it in one ballot. The leader need not have heard the acknowledgements. Accepting a value on only one node is insufficient.

## Recover a silent choice {#handover}

::: compute Replace a leader that proposed seat 17
```python
promised = dict.fromkeys('ABC', 0)
last = dict.fromkeys('ABC')

def prepare(group, ballot, own):
    replies = []
    for a in set(group):
        if ballot >= promised[a]:
            promised[a] = ballot
            replies.append(last[a])
    if len(replies) < 2:
        raise RuntimeError('no majority')
    pairs = [r for r in replies if r is not None]
    return max(pairs)[1] if pairs else own

def accept(a, ballot, value):
    if ballot < promised[a]:
        return False
    promised[a] = ballot
    last[a] = (ballot, value)
    return True

v = prepare('AB', 1, 17)
print([accept(a,1,v) for a in 'AB'])
w = prepare('BC', 2, 23)
print(w, accept('C',1,v))
print([accept(a,2,w) for a in 'BC'])
assert w == v == 17
```
```output
[True, True]
17 False
[True, True]
```
Ballot 1 chose 17 at A and B. The second leader prefers 23, but B reports (1,17). C refuses the delayed first ballot after its promise to 2. Both majorities now support the same seat. The simulation uses memory as the persistent state and assumes a proposer calls prepare once per fresh ballot.
:::

## Why every later proposal agrees {#proof}

Suppose ballot $b$ chose $v$. Suppose some higher ballot proposes a different value in the accept phase. Choose the smallest such ballot number $c$, regardless of message arrival order. Its prepare majority intersects the accepting majority for $b$. The shared acceptor must have accepted $b$ before making the higher promise, since afterwards it could not do so. The shared acceptor must report an accepted ballot at least as high as $b$. All promises used to select the value for $c$ precede its first accept request, and an acceptor that had already accepted a ballot above $c$ would refuse to promise $c$. The highest reported ballot therefore lies in $[b,c)$. At $b$ the value was $v$, and every intervening accept proposal used $v$ by minimality. The rule therefore forces $v$ again, a contradiction.

Competing proposers may repeatedly raise promises before the other can finish. Progress needs conditions such as an eventually stable proposer using high enough ballots, a reachable majority and eventual delivery of retried messages and decision notices. The proof above establishes agreement even while progress stalls.

## Exercises {#exercises}

:::: exercise One acceptance {#ex-4-1} ★
Only A accepted ballot 1. B and C promise ballot 2 with empty histories. May 23 be proposed?
::: solution nocheck
Yes. Seat 17 was never chosen and the two promises block a later majority for ballot 1.
:::
::::

:::: exercise Competing reports {#ex-4-2} ★★
Replies contain (4,17) and (6,23) in ballot 7. What must the proposer send?
::: solution nocheck
23 from ballot 6. An individual acceptance of 17 does not show that it was chosen.
:::
::::

:::: exercise Forget a promise {#ex-4-3} ★★★
Initially A accepts 17 in ballot 1. B and C then promise 2 with empty histories. B crashes and forgets its promise. Show why this matters.
::: solution nocheck
B could accept the delayed (1,17), choosing 17 with A. Then B and C could accept (2,23) selected from the earlier empty replies. Two different values would be chosen.
:::
::::

## Check yourself {#quiz}

```quiz
? When is a value chosen here?
- [ ] A leader prefers it.
- [x] A majority accepts it in the same ballot.
- [ ] One promise arrives.
> The decision does not wait for an announcement.

? If the prepare replies include earlier acceptances, which one guides the new proposal?
- [x] Highest accepted ballot in the prepare replies
- [ ] Lowest seat number
- [ ] Most recent arrival at the leader
> Network order need not follow ballot order.

? What can competing proposers prevent?
- [ ] Majority intersection
- [ ] A stored acceptance having a ballot number
- [x] Progress
> Higher promises can repeatedly interrupt acceptance.
```
