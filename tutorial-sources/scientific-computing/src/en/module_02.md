---
title: Arrays and memory layout
part: 1
minutes: 80
needs: Module 1, indexing and matrix multiplication
lead: Two loops visit the same grid and compute the same numbers. Predict how many blocks of data each loop must fetch under a simple model of memory.
goals:
  - Translate indices and strides into storage offsets
  - Compare a transpose view with a copied transpose
  - Count data movement and design a safe stencil update
---

## From a grid to one buffer {#array-layout}

Suppose an experiment runs the rod solver at $m$ different source strengths and records $n$ internal temperatures for each run. The mathematical object is an $m$ by $n$ array $A$. In a single linear buffer, where should $A_{ij}$ be placed? Use indices starting at zero.

In row-major order each of the $i$ preceding rows takes $n$ slots, so the element offset is $in+j$. In column-major order each of the $j$ preceding columns takes $m$ slots, giving $i+jm$. More generally an array view uses a base offset $b$ and **strides** $s_0,s_1$ in element units,
$$
k(i,j)=b+i s_0+j s_1 .
$$
With fixed element size $w$ bytes the byte address is the buffer's base address plus $wk(i,j)$. If an interface reports strides in bytes, use those strides directly with a base offset in bytes. A nested Python list is a collection of references and does not in general obey this single-buffer formula.

::: example A sliced transpose
A row-major $4$ by $6$ array starts at offset zero. Keep rows $1,2,3$ and columns $0,2,4$. The resulting shape is $(3,3)$, base offset $6$ and strides $(6,2)$. Its entry $(2,1)$ refers to the original $(3,2)$ at offset $20$. Transposing the slice exchanges the strides to $(2,6)$, so the transposed entry $(1,2)$ still refers to offset $20$.
```check
same(6+2*6+1*2,20)
same(6+1*2+2*6,3*6+2)
```
:::

A view changes the index mapping while keeping the same underlying storage. Writing through a writable view changes what another overlapping view observes. A copied transpose has its own storage and can arrange the new rows contiguously, at the cost of reading and writing all entries.

## Count transfers before timing loops {#cache}

Model a small fast memory, or cache, as holding $C$ blocks of $B$ consecutive elements each. Block $k$ contains offsets $kB,\ldots,kB+B-1$. Access to a resident block is a hit. A miss fetches a whole block and, if full, evicts the least recently used block. Assume an initially empty, fully associative cache, so any block can occupy any slot. Count reads only.

Consider one aligned row-major array with $n$ divisible by $B$. A row scan consumes each block completely before moving on. It has exactly $mn/B$ misses. A column scan jumps $n$ positions at a time. For one group of $B$ adjacent columns it returns to each row's block only after visiting $m-1$ other distinct blocks. Thus
$$
M_{\rm col}=
\begin{cases}
mn,& C<m,\\
mn/B,& C\ge m.
\end{cases}
$$
An alternative is to visit all columns of only $C$ rows at a time, in column order within each such group. The next column can reuse the same blocks for those rows. This is one form of **blocking**. It can reduce transfers even when the full array cannot fit.

::: compute A deterministic cache experiment
Use a flat buffer of doubles. Simulate misses for row order, column order and groups of four rows. Check that every order visits the same entries and computes the same exact integer-valued sum in this example.
```python
from array import array
from collections import OrderedDict

m, n, B = 32, 64, 8
data = array("d", range(m*n))

def scan(group, capacity):
    cache = OrderedDict()
    misses = 0
    total = 0.0
    for lo in range(0, m, group):
        for j in range(n):
            for i in range(lo, min(m, lo+group)):
                k = i*n+j
                line = k//B
                if line in cache:
                    cache.move_to_end(line)
                else:
                    misses += 1
                    if len(cache) == capacity:
                        cache.popitem(last=False)
                    cache[line] = True
                total += data[k]
    assert total == m*n*(m*n-1)//2
    return misses

for capacity in (2, 4, 16, 32):
    print(capacity, scan(1, capacity), scan(m, capacity), scan(4, capacity))
```
```output
2 256 2048 2048
4 256 2048 256
16 256 2048 256
32 256 256 256
```
Each row starts with capacity. In this model the grouped scan reaches the row-order count as soon as four blocks fit. Real processors have several cache levels, prefetching and placement restrictions. The experiment verifies the counting model. Measuring elapsed time requires specifying hardware, software, input sizes, warm-up and repeated runs.
:::

::: widget name=cache-rows
Scan an aligned row-major $8\times8$ array in groups of four rows, visiting the columns of each group in order. Each block holds $B=4$ consecutive elements. The tiles show element offsets coloured by the outcome of each read. The outlined tile is the current read. Predict what happens at read 5 if three cache blocks fit. Then allow a fourth block. How many misses does that one slot save over all 64 reads?

The first four offsets are $0,8,16,24$, in blocks $0,2,4,6$. Read 5 asks for offset $1$ in block $0$. With three slots the fourth read evicted that block. The cycle repeats, giving 64 misses. With four slots each block is fetched once, so there are 16 misses, saving 48. Try five rows per group with four slots. The last group has only three rows, so the total is $5\cdot8+3\cdot2=46$ misses. That partial group explains why the full-scan count need not be either extreme.
:::

## A loop change can change the mathematics {#stencil}

Consider the grid update $y_i=(x_{i-1}+x_{i+1})/2$ with fixed endpoints. The right side uses the old grid for both neighbours. A separate output buffer lets us change traversal order freely. In-place left-to-right replacement can read a newly computed value as the next left neighbour.

On $(0,0,4,0)$ a simultaneous update gives $(0,2,0,0)$, while the in-place sweep gives $(0,2,1,0)$. Both sweeps have uses in iterative methods, but they implement different linear maps. Before reordering, ask which reads depend on earlier writes. Arrays with different names may still share storage through overlapping views.

For a streaming calculation $y_i=\alpha x_i+z_i$ with distinct arrays of eight-byte numbers, even the idealised traffic of two reads and one write is $24$ bytes per output for two floating-point operations. The arithmetic intensity is $2/24=1/12$ operations per byte at that memory boundary. With sustained bandwidth $W$ bytes per second this implies a rate ceiling of $W/12$ operations per second under that traffic assumption. Other bottlenecks can lower the observed rate.

## Exercises {#exercises}

:::: exercise Reversed columns {#ex-2-1} ★
A row-major $3$ by $5$ array has base offset zero. Give the base and strides for a view reversing the columns, and locate its entry $(1,3)$.
::: solution
Start at the last element of the first row, offset $4$. Moving a row adds $5$ and advancing a column subtracts $1$. The entry has offset $4+5-3=6$, the original $(1,1)$.
```check
same(4+5-3,1*5+1)
```
:::
::::

:::: exercise Compare the traffic {#ex-2-2} ★★
For $m=128$, $n=256$, $B=8$, $C=16$ and eight-byte elements, how many bytes are fetched by each full row and column scan in the model?
::: solution
Each fetch brings $64$ bytes. Row order has $4096$ misses and transfers $262144$ bytes. Column order has $32768$ misses and transfers $2097152$ bytes because $C<m$.
```check
same(128*256//8*64,262144)
same(128*256*64,2097152)
```
:::
::::

:::: exercise An in-place simultaneous update {#ex-2-3} ★★★
Can the one-dimensional two-neighbour average be performed in place in increasing order with only a constant number of extra scalar slots? Give an invariant.
::: solution nocheck
Before processing $i$, keep the old $x_{i-1}$ in a scalar called left. Entries at and beyond $i$ are still old. Save the current $x_i$, write the average of left and $x_{i+1}$ to slot $i$, then replace left by the saved value. Initialising left with the fixed first endpoint establishes the invariant.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the element offset of $(i,j)$ in a contiguous row-major array with $n$ columns and zero base?
- [ ] $i+j$
- [ ] $i+nj$
- [x] $in+j$
> There are $i$ complete rows before it.

? What changes in a transpose view of a two-dimensional array?
- [x] The order of shape dimensions and strides
- [ ] Every value in the original buffer
- [ ] The element size
> Exchanging the index roles suffices.

? Why might a column scan incur a miss at every access in the model?
- [ ] Addition requires two passes.
- [x] Too many distinct blocks are visited before reuse.
- [ ] The matrix has negative entries.
> Visiting at least $C$ distinct other blocks evicts the old block under the assumed policy.
```
