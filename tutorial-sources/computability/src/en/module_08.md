---
title: Project — a simulator that explains its verdict
part: 3
minutes: 90
needs: Modules 3, 5 and 6, Python dictionaries and the pigeonhole principle
lead: Build a checker that returns a finite trace, a repeating segment or an exact account of where its evidence stopped. Decide which conclusions survive removal of a tape limit.
goals:
  - Prove a finite bound on configurations within a window
  - Produce a checkable certificate of an infinite run
  - Distinguish leaving a window from failing to halt
---

## What the instrument can promise {#contract}

Fix a deterministic machine, one input and an observation window of $b\ge1$ consecutive cells containing the input and the start head position. Every other cell is initially blank. Track the true instructions inside the window. The first step that places the head outside ends our observation unless that very step halts the machine. A halting transition takes priority.

| Answer | Required evidence |
| --- | --- |
| Accept or reject | Trace to a halting state |
| Repeats | Two occurrences of the same complete working configuration |
| Exit | The first step moving outside while still running |

For $r$ working states and $g$ tape symbols the number of possible working configurations while observed is bounded by

$$
C=r\,b\,g^b.
$$

There are $r$ state choices, $b$ head positions and $g$ choices independently at each cell for the purpose of an upper bound. Every outside cell is still blank. Some combinations may be unreachable.

## Return a certificate {#certificate}

Record each previously unseen working configuration and the step at which it appeared, starting at step zero. Check for a halt and then for an exit before indexing the tape again. On seeing an old configuration at step $j$, report its earlier step $i$ and the segment of $j-i$ transitions joining them.

::: theorem Soundness and termination of the observer
One of the three kinds of answer appears after at most $C$ transitions. A repeated configuration proves an infinite run of the original unrestricted machine.
:::

::: proof
If all $C$ transitions complete without a halt or exit, the trace from time 0 through time $C$ contains $C+1$ working configurations in the window. Two coincide. Their entire tapes agree because no outside cell has been changed. From equal configurations determinism gives equal successors, and induction repeats the intervening segment indefinitely. No transition in that segment halts or exits. Earlier halts are exact because the observer followed the given table at every step.
:::

::: compute Run three machines on blank tape
Use the window $0,\ldots,b-1$. Each transition function implements one finite table. The first machine bounces between neighbouring cells. The second changes a mark in place. The third delays for three right moves before accepting. Trace records contain the state, head and complete window at each time.
```python
def observe(move, width):
    tape = ['_'] * width
    q, h = 0, 0
    trace, seen = [], {}
    while True:
        row = (q, h, ''.join(tape))
        step = len(trace)
        trace.append(row)
        if q in ('A', 'R'):
            return q, trace
        if not 0 <= h < width:
            return 'exit', trace
        if row in seen:
            return ('repeat', seen[row], step), trace
        seen[row] = step
        q, tape[h], shift = move(q, tape[h])
        h += shift

def bounce(q, a):
    return 1-q, a, 1 if q == 0 else -1

def mark(q, a):
    return (0, '1', 0) if a == '_' else ('A', a, 0)

def delay(q, a):
    return (q+1, a, 1) if q < 3 else ('A', a, 0)

for machine, b in [(bounce, 2), (mark, 1), (delay, 3), (delay, 4)]:
    result, history = observe(machine, b)
    print(machine.__name__, result)
    print(history)
```
```output
bounce ('repeat', 0, 2)
[(0, 0, '__'), (1, 1, '__'), (0, 0, '__')]
mark A
[(0, 0, '_'), (0, 0, '1'), ('A', 0, '1')]
delay exit
[(0, 0, '___'), (1, 1, '___'), (2, 2, '___'), (3, 3, '___')]
delay A
[(0, 0, '____'), (1, 1, '____'), (2, 2, '____'), (3, 3, '____'), ('A', 3, '____')]
```
:::

On the marking run, steps 0 and 1 have the same state and position. Stopping there would misclassify a run that is one step away from accepting. On the delayed run, widen the window from three to four cells. The exit report disappears and the previously unseen accepting step becomes visible.

::: widget name=watch-tape
Which two machines give the same exit verdict at width three and different verdicts at width four? Read the rows from top to bottom. Each coloured cell records the head position at that step.
:::

## Which conclusions persist? {#limits}

Every halt or repeat certificate remains valid in a larger window containing the old one. Before the certificate ends, every cell read or written was already in the old window. A final halting move may place the head just outside it. The new cells stay blank. A report of exit alone permits both a later halt and an infinite run.

Why not keep enlarging the window one cell at a time in both directions? Every halting run visits only finitely many cells and will eventually be certified. A machine moving right forever on a blank tape exits every finite window, with a new absolute position at each step. There is no general point at which the growing search can safely declare that an exit means divergence.

## Submit the argument with the code {#report}

Design a machine that changes at least one cell before repeating. Supply its complete transition rule, two window sizes and the traces for both. Write an independent verifier that checks the initial configuration, replays every transition and compares the full configurations at your proposed repeat indices. Explain why the observation bound applies and include an example where a smaller window loses the certificate. State your conclusion about the unrestricted machine separately.

## Exercises {#exercises}

:::: exercise A bound and its cost {#ex-8-1} ★
With two working states and three symbols, compare $C$ at $b=4$ and $b=5$.
::: solution
The bounds are $2\cdot4\cdot3^4=648$ and $2\cdot5\cdot3^5=2430$. One additional cell multiplies the bound by $15/4$. The actual trace can be much shorter.
```check
same(2*4*3**4,648)
same(2*5*3**5,2430)
```
:::
::::

:::: exercise The last move {#ex-8-2} ★★
From a one-cell window a machine writes 1, moves left and enters reject in a single step. Which verdict should the observer give?
::: solution nocheck
Reject. The transition was determined entirely by the observed configuration. The new cell will never be read, so an exit report would discard known information.
:::
::::

:::: exercise A machine with a transient step {#ex-8-3} ★★★
Modify the bounce machine so the first repeat begins strictly after step zero. Give a complete certificate and a smaller window that loses it.
::: solution nocheck
In state 0 overwrite any scanned symbol with 1 and move right into state 1. In state 1 preserve the symbol and move left into state 0. For width two the trace is $(0,0,\square\square)$, $(1,1,1\square)$, $(0,0,1\square)$, $(1,1,1\square)$. The configurations at times 1 and 3 agree. Each intervening step obeys the rule, proving an infinite run of period two after the first step. Width one reports exit at step 1.
:::
::::

## Check yourself {#quiz}

```quiz
? Why are the outside cells omitted from the key?
- [ ] Only the current symbol ever matters for future steps.
- [x] They are known to be blank during observation.
- [ ] Two tapes always agree outside any window.
> No transition has yet written outside the window.

? A run repeats at steps 7 and 11. What can be certified?
- [x] The segment of four transitions repeats forever.
- [ ] The machine halts at step 12.
- [ ] The machine never changes a cell.
> Deterministic successors propagate equality of complete configurations.

? An exit occurred at every tested width. What follows for the unrestricted run?
- [ ] It must run forever.
- [ ] It must accept after the next exit.
- [x] These observations alone do not decide whether it halts.
> A longer finite delay can escape every window in a finite test suite.
```
