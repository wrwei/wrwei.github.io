---
title: Project — pack frames without losing their order
part: 3
minutes: 75
needs: Queues, lock discipline and parallel reduction
lead: A camera flags damaged frames. Keep the usable ones in their original order even if a worker finishes a later chunk first. Compute a destination for each chunk before writing any results.
goals:
  - Derive disjoint output slices using an exclusive scan
  - Separate parallel work from the sequential part of a pipeline
  - Check an implementation against an independent serial oracle
---

## Keep the order clients can see {#spec}

Use a finite list of pairs (frame ID, keep), with each flag equal to 0 or 1 and a positive integer chunk width. Number chunks and output slots from zero. Produce the IDs whose flags are true, including repeated IDs, in input order. This operation is **stable compaction**. A mutex around appending each worker’s local results prevents overlapping writes but allows the second chunk to appear first. The lock solves a smaller problem than the specification demands.

## Assign a destination to every survivor {#scan}

Partition the sequence into consecutive chunks. Let $c_i$ count the survivors in chunk $i$. The **exclusive prefix sum** $s_i=\sum_{j<i}c_j$ gives the first free slot after all earlier chunks. Counts $[2,0,1,2]$ give starts $[0,2,2,3]$ and total length 5. A chunk with no survivors consumes no slots. Chunk $i$ gets the slice $[s_i,s_i+c_i)$, whose right endpoint equals the next start. Within a chunk keep the original order. Concatenating these slices is exactly the sequential result.

## Test the handover between phases {#implement}

::: compute Collect ready results and place them by input position
```python
from concurrent.futures import ThreadPoolExecutor, as_completed
from itertools import product

def compact(frames, width):
    if type(width) is not int or width < 1:
        raise ValueError('width')
    blocks = [frames[i:i+width] for i in range(0, len(frames), width)]
    counts = [sum(1 for _, flag in block if flag) for block in blocks]
    offsets, total = [], 0
    for n in counts:
        offsets.append(total)
        total += n
    result = [None] * total
    def filter_block(i):
        return i, [v for v,ok in blocks[i] if ok]
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(filter_block,i) for i in range(len(blocks))]
        for job in as_completed(jobs):
            i, part = job.result()
            start = offsets[i]
            if len(part) != counts[i]:
                raise ValueError('changed flags')
            result[start:start+len(part)] = part
    return result

sample = list(zip('ABCDDEFG', [1,1,0,0,1,0,1,1]))
print(compact(sample, 2))
assert compact([('D',1), ('E',0), ('D',1)], 2) == ['D','D']
for size in range(6):
    for flags in product([0,1], repeat=size):
        items = list(zip(range(size), flags))
        for width in (1,2,4):
            assert compact(items,width) == [i for i in range(size) if flags[i]]
print('small inputs passed')
```
```output
['A', 'B', 'D', 'F', 'G']
small inputs passed
```
The coordinator writes each result to its assigned slice. Workers read inputs that stay unchanged and return private lists. If several jobs are already complete, `as_completed` can yield them in any order. Each result carries the chunk index, so the order of collection cannot alter the output. If a worker raises an exception, `job.result()` propagates it and the coordinator never returns the partial list. The design needs no simultaneous Python execution and makes no promise of a speedup.
:::

## Which phase sets the limit? {#analysis}

The code counts and copies sequentially, so the coordinator still does linear work. For an ideal parallel version, let $n$ be the number of frames. Assume $b$ is a power of two dividing $n$, with $1\le b\le n$. Give each of the $b$ equal chunks a worker. Count locally. Use a tree of sums as in [Module 6](module_06_EN.html#schedule). Propagate a start of zero down the tree. A left child inherits its start and a right child adds the left subtree count. By induction every leaf receives exactly its exclusive prefix. With disjoint direct writes and constant-time access, the span becomes $O(n/b+\log b)$ and work $O(n+b)$. Allocation and communication costs are excluded.

Suppose the coordinator collects the sample chunks in the order 3, 0, 2, 1. Submit a table showing the output after each write. Add a test with identical IDs throughout and a short final chunk. Make one task raise an exception and explain how a caller can distinguish failure from a successful empty result.

## Exercises {#exercises}

:::: exercise Read the sample {#ex-7-1} ★
Which IDs does the coordinator write for chunk 3, and where?
::: solution
Zero-based chunk 3 keeps F and G. Three earlier survivors give slots 3 and 4. They stay there even if this chunk finishes first.
```check
same(sum([2,0,1]),3)
```
:::
::::

:::: exercise Build a stronger test {#ex-7-2} ★★
Why use positions as IDs in the exhaustive tests as well as testing repeated IDs?
::: solution nocheck
Swapping indistinguishable IDs is invisible. Distinct positions expose reordering. Repeated IDs expose an incorrect deduplication step.
:::
::::

:::: exercise Stop a bad publication {#ex-7-3} ★★★
A worker raises before returning its list. Can a caller see partially written output? How would a shared output buffer change the answer?
::: solution nocheck
Here `job.result()` raises, so no local result is returned. With a caller-owned buffer earlier writes may be visible. Build privately and publish only after every job succeeds, or require an explicit success signal before reading.
:::
::::

## Check yourself {#quiz}

```quiz
? Which count contributes to a chunk’s start?
- [ ] Later survivors only
- [x] All earlier survivors
- [ ] Its own rejects only
> Only earlier output needs space before this block.

? Who writes the final slices in the Python example?
- [x] The coordinator
- [ ] All workers simultaneously
- [ ] The first worker only
> Workers return private results.

? What does a right child add to the parent start?
- [ ] Right subtree count
- [ ] Total input length
- [x] Left subtree count
> The left subtree’s results precede it.
```
