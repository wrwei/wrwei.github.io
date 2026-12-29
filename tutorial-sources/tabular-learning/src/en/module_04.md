---
title: When should the tree stop growing?
part: 2
minutes: 60
needs: Stump gains, recursion and tuples
lead: A larger tree reproduces every observed duration. A second batch exposes which details were worth learning.
goals:
  - Build a tree by recursive partitioning
  - Distinguish a depth limit from a minimum leaf size
  - Recognise overfitting on a separate batch
---

## Repeat the question locally {#repeat}

The first cut at 3.5 leaves the small jobs with durations 6, 8 and 7. Their shared prediction of 7 makes two squared minutes of error. Cutting after the first job yields predictions 6 and 7.5 and leaves only 0.5 squared minutes. Cutting after the second leaves two. Choose the first and consider splitting its children. This **greedy** search considers immediate improvements at the current node. It can miss a better sequence of later questions.

Count depth by edges from the root. Depth zero allows one prediction. Depth one allows at most two leaves. A minimum leaf size of two rules out any split of three jobs, even with plenty of depth remaining. Stop also when no eligible split strictly reduces the cost.

## Predict a second batch {#compare}

Fit on the original jobs sorted by sheets. A separate validation batch has one new file at each count. Its durations are 7, 7, 7, 15, 15 and 15. These deliberately simple values let us isolate the cost of following variation within each group. We use only sheets.

::: compute Grow, route and compare four limits
```python
from statistics import mean

def loss(rows):
    m = mean(y for x,y in rows)
    return sum((y-m)**2 for x,y in rows)

def grow(rows, depth, minimum=1):
    best, cut = loss(rows), None
    if depth:
        for i in range(minimum, len(rows)-minimum+1):
            if rows[i-1][0] == rows[i][0]:
                continue
            cost = loss(rows[:i]) + loss(rows[i:])
            if cost < best:
                best, cut = cost, i
    if cut is None:
        return mean(y for x,y in rows)
    t = (rows[cut-1][0] + rows[cut][0])/2
    return (t, grow(rows[:cut], depth-1, minimum),
            grow(rows[cut:], depth-1, minimum))

def predict(node, x):
    while isinstance(node, tuple):
        t, left, right = node
        node = left if x <= t else right
    return node

train = list(enumerate([6,8,7,15,14,16], 1))
valid = list(enumerate([7,7,7,15,15,15], 1))
for d in range(4):
    tree = grow(train, d)
    print(d, tree)
    print([sum((predict(tree,x)-y)**2 for x,y in batch)
           for batch in (train, valid)])
assert grow(train, 3, 2) == grow(train, 1)
```
```output
0 11
[100, 96]
1 (3.5, 7, 15)
[4, 0]
2 (3.5, (1.5, 6, 7.5), (5.5, 14.5, 16))
[1.0, 3.0]
3 (3.5, (1.5, 6, (2.5, 8, 7)), (5.5, (4.5, 15, 14), 16))
[0, 4]
```
Each tuple holds threshold, left child and right child. Leaves are numbers. The two costs on each line are training then validation sums. Depth three memorises all six training values. Depth one wins validation. The two batches have equal sizes, so comparing sums gives the same ranking as comparing means.
:::

## What would change the choice? {#interpret}

The gap between improving training loss and worsening validation loss is evidence of **overfitting** here. If repeated runs instead tracked the first batch exactly, the deepest candidate would win. Record how the second batch was collected. Once used for selection it cannot provide a fresh test of the selected depth. Keep a later batch untouched.

## Exercises {#exercises}

:::: exercise Trace a branch {#ex-4-1} ★
Predict two sheets at depth two.
::: solution
Go left at 3.5 and right at 1.5. The remaining durations are 8 and 7, so return 7.5.
```check
same((8+7)/2,7.5)
```
:::
::::

:::: exercise Reconstruct validation loss {#ex-4-2} ★★
Why does depth two incur three squared minutes on validation?
::: solution
The predictions are 6, 7.5, 7.5, 14.5, 14.5 and 16. Two errors have magnitude one and four have magnitude one half.
```check
same(2+4*0.5**2,3)
```
:::
::::

:::: exercise A greedy blind spot {#ex-4-3} ★★★
Two binary design features take all four combinations once. Duration is 12 when they differ and 8 otherwise. Explain why strict improvement stops a two-feature tree too soon.
::: solution
The root predicts 10. Either first question leaves one 8 and one 12 per child, preserving the total squared error of 16. A second question about the other feature would separate every pair and reduce it to zero. Allowing a zero-gain step can help here but creates more opportunities to fit noise.
```check
same(4*(12-10)**2,16)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which setting forces a constant tree?
- [ ] Minimum leaf size one
- [x] Depth zero
- [ ] Six distinct inputs
> Even the first question requires an edge to each child.

? Why skip equal adjacent sheet counts?
- [ ] They imply identical jobs
- [ ] They cause recursion to fail
- [x] A threshold cannot separate them
> A training partition must be reproducible at prediction time.

? What should guide depth here?
- [x] Error on the validation batch
- [ ] Lowest training error alone
- [ ] Number of printed digits
> Keep the later test separate from this choice.
```
