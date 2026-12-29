---
title: When fewer instructions take longer
part: 2
minutes: 55
needs: Dynamic instruction counts from Module 2 and weighted averages
lead: A designer offers a faster clock. A compiler writer offers shorter code. Use one workload to compare the proposals in seconds.
goals:
  - Recover execution time from retired instructions and cycles
  - Compare systems at equal useful work
  - Bound the benefit of a local improvement
---

## What does the clock measure? {#units}

Fix an input and require identical output. For one core at a constant $f$ cycles per second, count retired (committed) instructions $I>0$ and cycles $C$ while the core runs the program. The average cycles per instruction, $\mathrm{CPI}=C/I$, includes stalls within that interval. Multiplying by $I$ and dividing by $f$ gives **CPU time** $T=I\,\mathrm{CPI}/f$. A stopwatch can include additional time waiting for a disk or another process.

If each class $j$ has $I_j$ executions at an additive cost $c_j$, sum $I_jc_j$ before dividing by $I$. Taking an ordinary mean gives rare instructions too much influence. In an overlapping pipeline, isolated instruction latencies need not add. Use observed cycles or a model of the overlap.

## Compare two instruction mixes {#measure}

::: example A shorter program nocheck
Suppose simple operations take one cycle and complex ones four, with no overlap. Run A uses 80 million simple and 20 million complex operations, totalling 160 million cycles. Run B replaces 40 million simple operations with 15 million complex ones. It saves 25 million instructions but adds 20 million cycles.
:::

::: compute Normalise by useful work
```python
def report(simple, complex_count, ghz):
    millions = simple + complex_count
    cycles = simple + 4*complex_count
    ms = cycles / ghz
    print(millions, round(cycles/millions, 2), ms)
    return ms

a = report(80, 20, 2)
b = report(40, 35, 2)
fast_b = report(40, 35, 2.5)
assert b > a > fast_b
print(round(a/fast_b, 3))
```
```output
100 1.6 80.0
75 2.4 90.0
75 2.4 72.0
1.111
```
The first three rows show the instruction count in millions, CPI and time in milliseconds. One million cycles at 1 GHz take one millisecond. Against A at 2 GHz, B loses at 2 GHz but wins at 2.5 GHz, assuming the cycle costs stay fixed. The last line gives the speedup of that faster run over A. A fixed memory delay measured in nanoseconds may take more cycles after a clock change.
:::

## Spend effort where the time goes {#bound}

Let a fraction $p$ of the original time speed up by a factor $s>0$, leaving the rest unchanged. In units of the old duration the new cost is $(1-p)+p/s$. Its reciprocal is **Amdahl’s speedup**. Even eliminating a phase occupying 20% saves only a fifth of the time and caps speedup at 1.25. Check the assumption by timing the unchanged phase separately.

::: widget name=phase-budget
Which pairs of settings halve the total time? The two bars use the same time scale. Explain why the unchanged segment can dominate afterwards.
:::

## Exercises {#exercises}

:::: exercise Count cycles {#ex-3-1} ★
Find the CPI for nine one-cycle operations and one eleven-cycle operation without overlap.
::: solution
Ten instructions consume twenty cycles, so CPI is 2. Giving both classes equal weight would yield 6.
```check
same((9+11)/10,2)
```
:::
::::

:::: exercise Break even {#ex-3-2} ★★
At what frequency does B tie A at 2 GHz?
::: solution
A takes 80 ms. B must spend 180 million cycles in 80 ms, requiring 2.25 GHz under the fixed costs.
```check
same(180/80,2.25)
```
:::
::::

:::: exercise Can a phase meet the target? {#ex-3-3} ★★★
A phase takes 60% of the time. How much faster must it run to double overall speed, first without overhead and then with overhead of 10% of the original duration?
::: solution
Solve $0.4+0.6/s=0.5$, giving $s=6$. With overhead the fixed portion already occupies 0.5. Any finite positive duration for the phase exceeds the budget.
```check
same(0.4+0.6/6,0.5)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is a 2 GHz cycle in nanoseconds?
- [ ] 0.002
- [x] 0.5
- [ ] 2
> Take the reciprocal of two cycles per nanosecond.

? Which quantity weights class costs in average CPI?
- [x] Execution count
- [ ] Code size on disk
- [ ] Clock period
> Each executed instruction contributes to the mean.

? In Amdahl’s law, when is the fraction measured?
- [ ] Only during idle time
- [x] Before the change
- [ ] After the change
> Split the original time into affected and unchanged parts.
```
