---
title: When does a blank mean no?
part: 2
minutes: 50
needs: Positive closure and joined records from Modules 3 and 4
lead: One ledger is still being transcribed. A second lists every editorial hold for this edition. The same empty lookup should lead to different decisions in the two ledgers.
goals:
  - Specify a completeness claim for one predicate and snapshot
  - Separate logical eligibility from an editorial action
  - Recompute a decision when a new exception arrives
---

## Two kinds of silence {#scope}

The transcription of studio addresses is unfinished. Under the **open-world assumption**, a missing address leaves room for new information. With our positive facts and rules the least model omits the northern tag for `c`, while a model adding a northern address for Kite and the resulting tag is possible. The query is unknown. Similarly, a missing photo entry by itself would leave the photo query open.

The editor certifies the **hold** register for this edition at noon. It lists every print on editorial hold among `a`, `b` and `c`. Treat this one predicate as **closed** for those IDs at that time. If the register contains only `b`, we can use “no hold on `a`” and “no hold on `c`” for the noon decision. Nothing follows about a fourth print, tomorrow's list or the completeness of studio addresses.

A finite list of objects and a complete list of facts are different commitments. Knowing the three prints lets us enumerate every possible hold. Knowing the register is complete lets us determine which of those holds are false. The [W3C OWL 2 Primer](https://www.w3.org/TR/owl2-primer/) discusses open-world reasoning for ontologies. Our small program specifies its own scope and names.

## A hold changes the action {#policy}

Revisit the [joined credits](module_04_EN.html#schema). All three prints have photos. The studios of `a` establish its northern link. The curator selects `b` as a special feature. Applying both eligibility rules gives the supported set $E_t=\{a,b\}$ at noon. No rule removes a print's eligibility when a hold arrives. The editor first computes that set and then consults the register to decide which entries to send for layout.

For a complete hold set $H_t$ on this scope, the layout queue is $Q_t=E_t\setminus H_t$. A hold is an **exception** to the usual action of queuing an eligible item. With an incomplete register, a recorded hold still blocks the print. If eligibility is established but no hold is recorded, ask for verification before sending the entry. An unproved eligibility claim stays open for research.

| First condition that applies | Action |
| --- | --- |
| A hold is recorded | `held` |
| Eligibility lacks support | `research` |
| The register lacks a completeness guarantee | `verify` |
| None of the preceding conditions applies | `queue` |

## Compare three snapshots {#revision}

::: compute Keep the evidence fixed and vary the register
```python
scope = set('abc')
north, photo, feature = {'a'}, set('abc'), {'b'}
eligible = (north & photo) | feature

def action(x, holds, complete):
    if x not in scope or not holds <= scope:
        raise ValueError('outside snapshot')
    if x in holds:
        return 'held'
    if x not in eligible:
        return 'research'
    return 'queue' if complete else 'verify'

for version,holds,complete in [('noon', {'b'}, True),
                               ('draft', {'b'}, False),
                               ('update', {'a','b'}, True)]:
    results = {x:action(x,holds,complete) for x in sorted(scope)}
    print(version, results)
    queued = {x for x in results if results[x] == 'queue'}
    assert queued == (eligible - holds if complete else set())
assert eligible == {'a','b'}
```
```output
noon {'a': 'queue', 'b': 'held', 'c': 'research'}
draft {'a': 'verify', 'b': 'held', 'c': 'research'}
update {'a': 'held', 'b': 'held', 'c': 'research'}
```
The draft is a later export whose coverage is uncertain. Its rows happen to match noon. The same absence now sends `a` for verification. The complete update then puts `a` on hold. In all three snapshots `b` remains eligible and held, and the museum still lacks a proof of eligibility for `c`.
:::

## What can disappear? {#monotonic}

Positive deduction is **monotonic**. If $F\subseteq F'$ and the positive rules stay fixed, every derivation from $F$ can be replayed from $F'$. A policy using absence as a default is **nonmonotonic** in the supplied rows. Adding an exception can remove a queue entry. With a certified register, replace the old snapshot and its completeness claim together. Appending a hold while retaining an explicit denial for the same print and instant would create a conflict.

## Exercises {#exercises}

:::: exercise Which entries go to layout? {#ex-5-1} ★
The noon register is complete. The editor removes the hold on `b` and certifies the resulting empty register. What is queued now?
::: solution
Both `a` and `b` have support and neither is held. The absence of a hold on `c` still cannot establish eligibility.
```check
holds(((set('a') & set('abc')) | set('b')) - set()==set('ab'))
```
:::
::::

:::: exercise Change one predicate {#ex-5-2} ★★
The noon holds stay fixed. A new record locates Kite in the north. What changes for `c`?
::: solution
The Kite credit now establishes a northern link. Together with the photo it establishes eligibility. The complete register excludes a hold, so `c` moves from research to the queue with `a`.
```check
holds(((set('ac') & set('abc')) | {'b'}) - {'b'}=={'a','c'})
```
:::
::::

:::: exercise Shrink the certified scope {#ex-5-3} ★★★
Suppose all three prints have eligibility proofs. A register containing `b` is certified complete only for `a` and `b`. Give the three actions and explain why a single Boolean for the whole register would lose information.
::: solution
Queue `a`, hold `b` and verify `c`. A global true flag would release `c` without evidence of coverage. A global false flag would send `a` for redundant verification. Check membership in a certified scope for each print.
```check
holds([('held' if i=='b' else 'queue' if i in 'ab' else 'verify') for i in 'abc']==['queue','held','verify'])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which fact supports using absence as a negative here?
- [ ] The archive uses a dictionary.
- [ ] The number of prints is small.
- [x] The editor certified this predicate, scope and snapshot.
> The claim concerns the coverage of one relation at a particular time.

? Which combination is possible under the policy?
- [ ] Queued and held in the same snapshot
- [x] Eligible and held
- [ ] Queued without eligibility support
> A hold changes the action while the positive eligibility proof can survive.

? Why compute eligibility before the exception test?
- [x] It preserves the independent justification for a blocked print.
- [ ] It makes every missing address false.
- [ ] It makes future queues monotonic.
> An editor can explain the qualifying evidence and the reason for the hold separately.
```
