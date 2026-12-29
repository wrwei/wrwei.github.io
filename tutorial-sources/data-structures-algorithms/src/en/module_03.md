---
title: AVL trees and rank queries
lead: Maintain a live leaderboard of distinct scores. Find the middle score after each update, choosing the lower of the two middle scores when necessary.
part: 1
minutes: 65
needs: Recursive functions and binary search trees
goals:
  - Prove a logarithmic height bound
  - Restore local balance without changing key order
  - Use subtree sizes to select by position
---

## How bad can one path be? {#height}

In a binary search tree with distinct keys, every key on the left is smaller than the root and every key on the right is larger. Recursively require the same of both subtrees. Inserting ascending keys into an ordinary empty search tree produces a chain. A later search can visit every node.

Give an empty tree height 0 and a node height one plus the larger child height. An **AVL tree** keeps the child heights within one at every node. The fewest nodes at height $h\ge2$ satisfy $N(h)=1+N(h-1)+N(h-2)$, because one child must reach height $h-1$ and the other must reach at least $h-2$. Minimum examples for the two heights can be joined with suitably ordered keys. With $N(0)=0,N(1)=1$, we have $N(h)+1\ge2(N(h-2)+1)$. Applying this inequality every two levels gives $n+1\ge 2^{\lfloor h/2\rfloor}$ for a tree with $n$ nodes. Thus height grows at most logarithmically in $n$.

## Repair the first imbalance {#rotate}

After inserting 30, 10, 20, the root leans left while its left child leans right. Rotate the child left, then the root right. The new root 20 has children 10 and 30. A single right rotation promotes a left child $x$ over its parent $y$, transferring the right subtree of $x$ to the left of $y$. Those transferred keys lie strictly between $x$ and $y$, so the inorder sequence survives.

Here is the height check for insertion. Suppose $y$ is the first unbalanced ancestor on our way back up. Its right subtree still has height $h$ while its left child $x$ has grown from $h+1$ to $h+2$. If the growth was on the outside (left of $x$), the two children of $x$ now have heights $h+1$ and $h$. Rotating $y$ right leaves $y$ with two children of height $h$ and $x$ with two children of height $h+1$.

If growth was on the inside (right of $x$), the right child of $x$ now has height $h+1$ and its own two subtrees differ in height by at most one. Rotating left then right promotes that inner child. Both demoted nodes have one subtree of height $h$ and one taken from the inner child, of height $h$ or $h-1$. Thus both have height $h+1$. Either repair restores the original subtree height $h+2$, so no higher ancestor becomes unbalanced. Mirror the argument for growth on the right.

The tuples below store key, children, height and size. Rebuild bottom up so that both cached numbers use the new children. Creating new tuples instead of modifying old ones makes this a persistent implementation. Old roots can still be queried. The full traversal in `validate` checks the stored heights, balance and counts after insertion. Its linear cost belongs to the test, separate from the update.

::: compute Insert, rotate and check every rank
```python
def h(t):
    return t[3] if t else 0
def size(t):
    return t[4] if t else 0
def node(k, a=None, b=None):
    return k, a, b, 1 + max(h(a), h(b)), 1 + size(a) + size(b)
def right(t):
    k, a, b = t[:3]
    return node(a[0], a[1], node(k, a[2], b))
def left(t):
    k, a, b = t[:3]
    return node(b[0], node(k, a, b[1]), b[2])
def add(t, key):
    if not t:
        return node(key)
    k, a, b = t[:3]
    if key < k:
        a = add(a, key)
    elif key > k:
        b = add(b, key)
    if h(a) > h(b) + 1:
        if h(a[2]) > h(a[1]):
            a = left(a)
        return right(node(k, a, b))
    if h(b) > h(a) + 1:
        if h(b[1]) > h(b[2]):
            b = right(b)
        return left(node(k, a, b))
    return node(k, a, b)
def select(t, i):
    assert 0 <= i < size(t)
    k, a, b = t[:3]
    m = size(a)
    if i < m:
        return select(a, i)
    return k if i == m else select(b, i-m-1)
def validate(t):
    if not t:
        return 0,0
    a,n = validate(t[1])
    b,m = validate(t[2])
    assert abs(a-b) <= 1
    assert (h(t),size(t)) == (1+max(a,b),1+n+m)
    return h(t),size(t)
t = None
seen = set()
for x in [30, 10, 20, 50, 40, 40, 60]:
    t = add(t, x)
    validate(t)
    seen.add(x)
    assert [select(t, i) for i in range(size(t))] == sorted(seen)
    print(x, t[0], h(t), select(t, (size(t)-1)//2))
```
```output
30 30 1 30
10 30 2 10
20 20 2 20
50 20 3 20
40 20 3 30
40 20 3 30
60 40 3 30
```
:::

## Why subtract one more? {#rank}

Each line gives the inserted key, root, height and lower median. Duplicate keys leave the set unchanged. If $m$ nodes lie on the left, the root occupies zero-based rank $m$. To reach a larger rank skip those $m$ nodes **and the root**. One child is visited per level, giving $O(\log(n+1))$ time for selection on nonempty trees. Insertion also follows one path with constant work and at most a constant number of new nodes per level.

## Exercises {#exercises}

:::: exercise Minimum node counts {#ex-3-1} ★
Find $N(2),N(3),N(4)$.
::: solution
Successive applications of the recurrence give 2, 4 and 7. A tree with six nodes cannot have AVL height four.
```check
same(1+(1+2+1)+2,7)
```
:::
::::

:::: exercise Mirror the repair {#ex-3-2} ★★
Insert 10, 30, 20. Which rotations are required?
::: solution nocheck
The right child 30 has a left child 20. Rotate 30 right, then 10 left to place 20 above both.
:::
::::

:::: exercise Tied scores {#ex-3-3} ★★★
Retain every player when scores tie. How can the rank algorithm stay unchanged?
::: solution nocheck
Use lexicographic pairs of score and unique player identifier. A tied group occupies contiguous ranks ordered by identifier. Selection now returns an individual player. To count distinct scores efficiently, we could maintain a second tree of scores alone.
:::
::::

## Check yourself {#quiz}

```quiz
? Which property does a rotation preserve?
- [ ] Root key
- [ ] Height of every node
- [x] Inorder sequence
> Subtrees move without crossing the key boundaries.

? What is the rank of a root with three nodes to its left?
- [x] 3
- [ ] 4
- [ ] 2
> Ranks begin at zero.

? Where should cached heights be recalculated first?
- [ ] The promoted node
- [x] The demoted node
- [ ] The original leaves
> The new parent needs the height of its new child.
```
