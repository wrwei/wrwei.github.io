---
title: Why two full shelves can halt circulation
part: 2
minutes: 50
needs: Boundaries from Module 2 and integer arithmetic
lead: The desk has prepared kits, the bench has returns and both teams are idle. Trace the movement of a single spare place to explain the standstill.
goals:
  - Distinguish a stock from a flow
  - Check conservation across handovers
  - Explain an emergent deadlock using local rules
---

## Count physical kits once {#stock}

Use three locations for a fleet of six. Ready kits $R$ wait for students, borrowed kits $B$ await return and returned kits $D$ await inspection. Quantities at an instant are **stocks**. Issues $i$, returns $u$ and preparations $p$ count transfers over the next interval. Divide by interval duration to get rates.

$$
R'=R-i+p,\qquad B'=B+i-u,\qquad D'=D+u-p.
$$

Add the three equations. Every transfer appears once with each sign, leaving $R+B+D=6$ at every step if nothing enters or leaves. Suppose the borrower register reduces its count by one but the workshop misses the receipt. The recorded total falls to five. If both registers miss the return, the total stays at six but the kit is in the wrong place on paper. Reconcile identifiers against physical custody as well.

## Predict the next legal move {#rules}

The two shelves hold two kits each. Suppose the allocation policy caps concurrent loans at two. Each transfer needs a free destination before it starts, including a free loan slot before issue. There is no simultaneous swap or temporary store. At (2,2,2) every source is non-empty and every destination refuses entry. This is **deadlock**, an emergent property of the combined rules. No single transfer rule mentions a global halt.

::: compute Give the returns shelf one more place
```python
names = ['issue', 'return', 'prepare']

def moves(state, limits):
    for src, qty in enumerate(state):
        dst = (src + 1) % 3
        if qty and state[dst] < limits[dst]:
            new = list(state)
            new[src] -= 1
            new[dst] += 1
            assert sum(new) == sum(state)
            yield names[src], tuple(new)

state = (2, 2, 2)
print(list(moves(state, (2, 2, 2))))
for _ in range(3):
    [(action, state)] = moves(state, (2, 2, 3))
    print(action, state)
assert state == (2, 2, 2)
```
```output
[]
return (2, 1, 3)
issue (1, 2, 3)
prepare (2, 2, 2)
```
The first list is empty. After the change exactly one move is legal at each of the three snapshots. The free place travels backwards through the cycle. A repeated state can therefore describe either continued activity or a standstill. Count transitions between observations.
:::

## A narrow guarantee {#limits}

In a single directed ring with positive capacities, some kit and some empty place, start at a free place. Walk backwards past empty locations until a non-empty predecessor appears. It can move into the available place ahead. This argument assumes a willing borrower, a due return and a staffed bench whenever their moves are possible. Add opening hours and a legal move may still wait overnight.

## Exercises {#exercises}

:::: exercise A busy hour {#ex-3-1} ★
Start at (3,2,1) with ample capacity. Issue two, take back one and prepare one. What remains?
::: solution
Ready falls to two, borrowed rises to three and the return queue stays at one. The total remains six despite four transfers.
```check
same((3-2+1)+(2+2-1)+(1+1-1),6)
```
:::
::::

:::: exercise An alternative intervention {#ex-3-2} ★★
Keep both shelves at two. Raise the loan limit to three at (2,2,2). Find a three-move cycle.
::: solution nocheck
Issue to (1,3,2), prepare to (2,3,1), then return to (2,2,2). The original loan policy may have protected a separate objective, so obtain the owner's agreement before a trial.
:::
::::

:::: exercise A stranded free slot {#ex-3-3} ★★★
Split the service into two disjoint rings. One has a spare place. Can the whole fleet's spare capacity guarantee progress for every ring? Construct a witness.
::: solution nocheck
Split the six kits evenly. Give each ring state (1,1,1). Set capacities to (1,1,2) on the first and (1,1,1) on the second. The first can circulate while the second remains blocked. Apply the free-place argument separately to each closed route.
:::
::::

## Check yourself {#quiz}

```quiz
? What is measured at an instant?
- [x] Ready stock
- [ ] Issues per hour
- [ ] Daily returns
> A stock counts what is present now.

? What blocks the original ring?
- [ ] No kits
- [ ] A broken scanner
- [x] All destinations are full
> A move needs space before it starts.

? What distinguishes the two repeated states?
- [ ] Fleet size
- [x] Transfer log
- [ ] Total stock
> Events reveal activity between identical snapshots.
```
