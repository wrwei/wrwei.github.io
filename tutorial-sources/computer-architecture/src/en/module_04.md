---
title: Pipelines, forwarding and lost slots
part: 2
minutes: 55
needs: Modules 2–3 and simple register notation
lead: Trace a load, an addition and a branch through five stages. Locate the cycle in which the value arrives too late.
goals:
  - Separate completion rate from latency
  - Place bubbles using producer and consumer timing
  - Account for wrong-path work
---

## Share the work across stages {#flow}

Switch from the accumulator machine to an in-order processor with a register file. Each instruction visits fetch F, decode and register read D, execute E, memory M and writeback W, one cycle each. Separate instruction and data memories remove conflicts between F and M. Each stage can accept one instruction per cycle. Although a single instruction takes five cycles, once full the pipeline can finish one each cycle. For $N>0$ instructions it takes $N+4$ cycles with no interruptions.

The slowest stage limits the clock, with extra time for the registers between stages. Equal work split across five stages rarely gives a fivefold gain in elapsed time. Short traces also pay the fill and drain cost.

## Which edge supplies the value? {#data}

Operands are needed at the start of E. An arithmetic result exists at the end of E. **Forwarding** routes it to the next E input without waiting for W. A load computes an address in E, and its data becomes available only at the end of M. Assume forwarding from later stages too and writeback visible to D in the same cycle.

::: example An immediate consumer nocheck
A load fetched in cycle 1 enters E in cycle 3 and M in cycle 4. Its dependent addition would enter E in cycle 4, one cycle too early. Hold it in D, pause fetch and let a vacant slot, a **bubble**, travel through E. The addition can enter E in cycle 5. An independent operation between the two would use that slot.
:::

## Build a timetable {#trace}

::: compute Record the earliest legal execute cycle
```python
def schedule(program):
    ready = {}
    slot = 3
    starts = []
    for kind, dest, sources in program:
        for reg in sources:
            slot = max(slot, ready.get(reg, 1))
        starts.append(slot)
        ready[dest] = slot + (2 if kind == 'load' else 1)
        slot += 1
    return starts, starts[-1] + 2

load = ('load', 'r1', ['base'])
use = ('add', 'r2', ['r1', 'x'])
other = ('add', 'r3', ['a', 'b'])
for seq in [[load, use, other], [load, other, use]]:
    print(schedule(seq))
assert schedule([load, use]) == ([3, 5], 7)
assert schedule([use, ('add', 'r4', ['r2', 'x'])]) == ([3, 4], 6)
```
```output
([3, 5, 6], 8)
([3, 4, 5], 7)
```
The code assumes nonempty straight-line sequences, one destination per operation and all source operands used in E. Moving an instruction across another also requires checking writes, memory effects and possible exceptions. Here the independent addition touches distinct registers and cannot trap.
:::

## What if the next address is wrong? {#control}

Suppose a branch resolves at the end of E and fetch predicts the next sequential address. Consider a taken branch that enters E in cycle 6 with a target different from that prediction. The processor discards the two younger instructions in D and F. Fetch restarts at the target in cycle 7. The target instruction enters E in cycle 9, leaving cycles 7 and 8 empty in E if there are no other delays. Count these two lost slots separately from stalls and compare only committed instructions when checking the result.

## Exercises {#exercises}

:::: exercise Fill and drain {#ex-4-1} ★
How many cycles for 20 independent instructions?
::: solution
The first finishes in cycle 5 and 19 more follow at unit intervals. The last finishes in cycle 24.
```check
same(5+19,24)
```
:::
::::

:::: exercise Two loads {#ex-4-2} ★★
Load two distinct registers independently, then add them. Which load delays E?
::: solution
The loads occupy E in cycles 3 and 4. Values are ready in cycles 5 and 6. The addition must wait for the second, moving from 5 to 6.
```check
same(max(3+2,4+2),6)
```
:::
::::

:::: exercise Count only useful work {#ex-4-3} ★★★
A trace commits 100 instructions. It incurs four isolated one-cycle load stalls and six isolated wrong predictions. Compute CPI including filling and draining.
::: solution
Cycles total $100+4+4+12=120$. Divide by 100 to obtain 1.2. The discarded operations consume slots but never retire.
```check
same((100+4+4+12)/100,1.2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does an arithmetic instruction produce at the end of E?
- [x] A result
- [ ] A new instruction stream
- [ ] A compulsory bubble
> The result can feed the following E stage.

? How many slots does one isolated wrong prediction waste here?
- [ ] Zero
- [x] Two
- [ ] Five
> Two younger instructions have entered the machine.

? What improves when a long independent stream fills the pipeline?
- [ ] Single-instruction stage count
- [ ] Operand precision
- [x] Throughput
> Stage overlap increases completions per cycle.
```
