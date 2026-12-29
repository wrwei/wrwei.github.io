---
title: How many pieces does the mask contain?
part: 2
minutes: 60
needs: The mat and reference mask from Module 3
lead: The mask matches every glass pixel. One counting program reports three tiles and another reports two. Trace the single step that joins two pieces without changing their total area.
goals:
  - Translate a neighbour rule into a connected component
  - Remove small components and measure the surviving regions
  - Explain when a connected region can represent an individual object
---

## Decide which cells touch {#neighbours}

Return to the [work mat](module_03_EN.html#scene). At threshold 6, the mask includes three squares and one isolated bright fleck. Imagine a graph whose vertices are the selected cells. Join two vertices when the cells are neighbours. Two cells are **connected** if a path of such steps links them through selected cells. A **connected component** is a maximal set of mutually connected cells. Each selected cell belongs to exactly one component.

With **4-connectivity**, a step crosses a shared edge. With **8-connectivity**, a step can also cross a shared corner. In coordinates, different cells with offsets $(\Delta x,\Delta y)$ are neighbours in the first case when $\lvert\Delta x\rvert+\lvert\Delta y\rvert=1$, and in the second when $\max(\lvert\Delta x\rvert,\lvert\Delta y\rvert)=1$. The [scikit-image labelling examples](https://scikit-image.org/docs/stable/api/skimage.measure.html#skimage.measure.label) show both conventions in two dimensions.

Tile B has a cell at $(5,2)$ and tile C has one at $(6,3)$. The second rule makes them neighbours. Since each square is internally connected, that single link is enough to unite all eight pixels. Switching the rule can merge components. Adding edges to the same graph cannot split a component because all previous paths still exist.

## Test an area cutoff {#experiment}

Label all components before removing any. Discard each component with fewer than $m$ pixels. This is a size assumption about the smallest piece the workshop intends to count. Letter labels are assigned to retained components in order of their first cell, reading left to right across each row and top to bottom. These letters can change across settings. Only the reference positions stay fixed.

::: widget name=mosaic-masks
Begin with threshold 6, minimum area 2 and edge neighbours. Switch to 8 neighbours and watch both the region count and the IoU. Then return to 4 neighbours and lower the threshold to 5. Set the minimum area to 1, then raise it back to 2. Which of the two background errors disappears?
:::

At the initial setting the size filter removes the fleck. Switching to corner neighbours keeps every remaining cell but joins B and C. At threshold 5 with edge neighbours, the reflection joins A and B. Raising the area cutoff can discard an entire small region. It cannot remove a bridge from inside a large one while preserving the rest.

## Grow one region at a time {#fill}

Start a component from the first unseen foreground cell. Mark each newly discovered neighbour as seen immediately and put it on a stack for later exploration. A cell enters the stack only once. When the stack empties, any path from the seed to an undiscovered cell would have to cross an edge that our loop already checked. Thus the region contains exactly the cells reachable from its seed. Continue with the next unseen cell.

::: compute Trace the four combinations of threshold and adjacency
```python
image = ['111111117','199588111','199188111',
         '111111661','111111661','111111111']

def regions(rows, level, neighbours, minimum):
    steps = [(1,0), (0,1), (-1,0), (0,-1)]
    if neighbours == 8:
        steps += [(1,1), (1,-1), (-1,1), (-1,-1)]
    unseen = {(x,y) for y,row in enumerate(rows)
              for x,v in enumerate(row) if int(v) >= level}
    for y,row in enumerate(rows):
        for x in range(len(row)):
            start = (x,y)
            if start not in unseen:
                continue
            unseen.remove(start)
            cells, stack = {start}, [start]
            while stack:
                a,b = stack.pop()
                for dx,dy in steps:
                    p = a+dx,b+dy
                    if p in unseen:
                        unseen.remove(p)
                        cells.add(p)
                        stack.append(p)
            if len(cells) >= minimum:
                yield cells
    assert not unseen

def box(cells):
    xs,ys = zip(*cells)
    return min(xs),min(ys),max(xs)+1,max(ys)+1

for level in (6,5):
    for neighbours in (4,8):
        parts = list(regions(image,level,neighbours,2))
        print(level, neighbours, [len(c) for c in parts])
        print([box(c) for c in parts])
        assert sum(map(len,parts)) == len(set().union(*parts))
```
```output
6 4 [4, 4, 4]
[(1, 1, 3, 3), (4, 1, 6, 3), (6, 3, 8, 5)]
6 8 [4, 8]
[(1, 1, 3, 3), (4, 1, 8, 5)]
5 4 [9, 4]
[(1, 1, 6, 3), (6, 3, 8, 5)]
5 8 [13]
[(1, 1, 8, 5)]
```
For each setting the program prints areas, then tight boxes. Each cell contributes its full width and height, hence the extra one on the upper limits. The assertion checks that no cell was counted twice. With a fixed number of neighbours and constant-time set operations on average, scanning the image and exploring the selected cells takes work proportional to the number of pixels.
:::

## A region is a hypothesis {#measure}

The joined B and C region has eight cells but its tight box covers sixteen. Counting the whole box as glass would double its area. Conversely, two rectangular pieces sharing an edge can have the same silhouette as one larger rectangle. A rule based solely on the mask cannot distinguish those arrangements. **Instance segmentation** asks for a separate mask for each object. Connected components supply candidate instances when the physical arrangement makes the separation assumption plausible.

## Exercises {#exercises}

:::: exercise Trace the diagonal step {#ex-4-1} ★
For the selected cells $(5,2)$ and $(6,3)$, evaluate the two neighbour tests.
::: solution
Both offsets are one. Their absolute sum is 2, and their maximum is 1. Only 8-connectivity admits the step.
```check
same([abs(6-5)+abs(3-2),max(abs(6-5),abs(3-2))],[2,1])
```
:::
::::

:::: exercise Count without removing the fleck {#ex-4-2} ★★
At threshold 6 and minimum area 1, give the component counts under both neighbour rules. What is the mask IoU in both cases?
::: solution
Edge neighbours give the fleck and three squares, four regions. Corner neighbours give the fleck, A and the joined pair, three regions. Both keep thirteen cells and have IoU $12/13$.
```check
same([[len(sizes),Rational(12,sum(sizes))] for sizes in [[1,4,4,4],[1,4,8]]],[[4,Rational(12,13)],[3,Rational(12,13)]])
```
:::
::::

:::: exercise Can adding edges increase the count? {#ex-4-3} ★★★
Use a two-by-two image with bright cells only on the main diagonal. At minimum area 2, compare the number of retained regions under 4- and 8-connectivity. Reconcile this with the earlier path argument.
::: solution
Two separate singletons both fail the area cutoff. Their union passes, so the retained count rises from zero to one. Before filtering the component count fell from two to one, as required by the path argument.
```check
same([sum(a>=2 for a in sizes) for sizes in [[1,1],[2]]],[0,1])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation can merge two components without changing the selected cells?
- [ ] Discarding each small component
- [x] Allowing diagonal steps
- [ ] Changing the names of the labels
> New graph edges can connect the old components.

? When should a discovered cell leave the unseen set in this lab?
- [x] When it is first discovered
- [ ] After its entire component is complete
- [ ] Only if it survives the size test
> Early removal prevents two neighbours from scheduling the same cell.

? What does perfect semantic IoU guarantee for a nonempty reference?
- [ ] Every object has a separate label.
- [ ] All boxes have equal area.
- [x] The selected pixel set equals the reference set.
> A union and its intersection have equal size here only when the two sets agree.
```
