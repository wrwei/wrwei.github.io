---
title: How much work can overlap?
part: 3
minutes: 60
needs: Trees, logarithms and integer addition
lead: Sixteen sensors report counts. Compare a running total with a tree of additions, and predict when extra workers stop helping.
goals:
  - Derive work and span from dependencies
  - Construct an explicit level-by-level schedule
  - Identify the algebraic assumptions behind a reduction
---

## Count operations and dependencies separately {#bounds}

To add eight integers, a running sum starting at the first value needs seven additions. Each needs the previous result. A balanced tree adds four pairs, two pairs of partial sums and finally one pair. Draw one vertex per addition and edges from required results to their users. Give each addition one time unit and take inputs as already available.

**Work** $W$ counts all operations. **Span** $S$ counts the operations on the longest dependency path. Both algorithms do seven units of work. Their spans are seven and three. With $p$ identical workers, elapsed time satisfies $T_p\ge\max(\lceil W/p\rceil,S)$. At most $p$ operations finish per tick, and those on one dependency path cannot overlap. This bound ignores scheduling cost, data movement and contention.

## A schedule you can run on paper {#schedule}

For $n=2^k$ inputs, after level $j$ each partial result sums a block of $2^j$ consecutive inputs. The base case is a single input. Each pair combines adjacent blocks of equal length, proving this by induction. The final result covers the whole array. Each addition reduces the number of values by one, so $W=n-1$. Every leaf-to-root path has one addition per level, so $S=k$.

::: compute Wait for a whole level before starting its parent level
```python
def reduce_tree(xs, p):
    assert p > 0 and xs and len(xs) & (len(xs)-1) == 0
    stages = []
    while len(xs) > 1:
        xs = [a+b for a,b in zip(xs[::2], xs[1::2])]
        stages.append((len(xs)+p-1)//p)
    return xs[0], stages

for workers in [1, 2, 3, 4, 8, 16]:
    answer, ticks = reduce_tree(list(range(1,17)), workers)
    assert answer == 136
    print(workers, ticks, sum(ticks))
```
```output
1 [8, 4, 2, 1] 15
2 [4, 2, 1, 1] 8
3 [3, 2, 1, 1] 7
4 [2, 1, 1, 1] 5
8 [1, 1, 1, 1] 4
16 [1, 1, 1, 1] 4
```
For three workers the four levels take $3+2+1+1=7$ ticks. The work and span bound gives five ticks. It need not be attainable. The model charges no time for the barrier between levels, yet waiting for everyone can still waste slots. Python computes the schedule sequentially. The ticks are model units.
:::

::: widget name=reduction-levels
For 16 inputs compare three and four workers. Find the smallest worker count that reaches the span. Which levels still waste capacity?
:::

## When can you change the parentheses? {#algebra}

An associative operation permits regrouping. To preserve operand order we pair adjacent blocks, so commutativity is unnecessary. String concatenation works. If workers publish results in finish order, the same code can scramble a sentence. Padding a tree additionally needs an identity element. With floating-point arithmetic even order-preserving regrouping can change the result through rounding. Specify reproducibility requirements before selecting the tree.

## Exercises {#exercises}

:::: exercise Use two workers {#ex-6-1} ★
How long for eight inputs under this schedule?
::: solution
Widths 4, 2, 1 need 2, 1, 1 ticks. Four equals the lower bound $\lceil7/2\rceil$.
```check
same(2+1+1,4)
```
:::
::::

:::: exercise Show a counterexample {#ex-6-2} ★★
Does a subtraction tree preserve the left fold of 8, 4, 2, 1?
::: solution
$((8-4)-2)-1=1$ but $(8-4)-(2-1)=3$. The order of the leaves did not change.
```check
same((8-4)-(2-1),3)
```
:::
::::

:::: exercise A faster schedule? {#ex-6-3} ★★★
Could three workers add sixteen numbers in five ticks with this binary tree if barriers were removed?
::: solution nocheck
Five ticks provide exactly fifteen slots. Only the root can run in the final tick of a five-tick solution because every other operation precedes it. Two slots must be idle, so five is impossible.

Six ticks suffice. Number the eight first-level additions from left to right. In ticks 1 and 2 run additions 1–3 and 4–6. In tick 3 run additions 7 and 8 alongside the parent of 1 and 2. Finish the three remaining second-level additions in tick 4, the two third-level additions in tick 5 and the root in tick 6. The barrier schedule takes seven ticks, so removing the barriers saves one tick here.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the span for sixteen inputs?
- [x] 4
- [ ] 8
- [ ] 15
> Each level halves the number of results.

? Which change can break string concatenation?
- [ ] Regrouping adjacent chunks
- [ ] Appending an empty string
- [x] Permuting chunks
> Concatenation is associative but order matters.

? What does adding workers leave unchanged for a fixed graph?
- [ ] The capacity per tick
- [x] The span
- [ ] The number of idle slots in every schedule
> Dependencies remain fixed.
```
