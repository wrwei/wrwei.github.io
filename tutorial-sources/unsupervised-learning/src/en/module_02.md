---
title: Two centres for seven journeys
part: 1
minutes: 50
needs: Scaled Euclidean distance and arithmetic means
lead: One unusually long ride can take a whole test slot. Follow the assignments of k-means and decide whether the result serves the workshop.
goals:
  - Carry out an assignment and an update
  - Explain why the objective cannot increase in an ordinary step
  - Diagnose sensitivity to starting points and extreme rides
---

## Give the centres a job {#loss}

For a distance-only bench test, take seven rides of 1, 2, 3, 9, 10, 11 and 24 km. The team can programme two distances. If the penalty for missing a ride's distance grows quadratically, a natural objective is the sum of squared errors within groups. For $k$ centres $\mu_j$, assign ride $i$ to group $c_i$ and minimise

$$
J=\sum_i \lVert x_i-\mu_{c_i}\rVert^2.
$$

**K-means** alternates two moves. With centres fixed, choose a nearest centre for each ride. With groups fixed, replace each non-empty group's centre by its mean. For a group of size $n$ and mean $\bar x$, expanding the squares gives $\sum_i\|x_i-m\|^2=\sum_i\|x_i-\bar x\|^2+n\|m-\bar x\|^2$. The cross term vanishes because deviations sum to zero. The mean makes the extra term zero. Each move can only maintain or reduce $J$.

## Two ways to stop {#seeds}

Start at 1 and 10. The dividing point is 5.5, so the first three rides go left. The new centres are 2 and 13.5. Their midpoint 7.75 lies in the same gap, so the assignments persist. The left group contributes 2 and the right contributes $4.5^2+3.5^2+2.5^2+10.5^2=149$.

::: compute Compare two starts with every cut
```python
from statistics import mean

rides = [1, 2, 3, 9, 10, 11, 24]

def score(cut):
    groups = rides[:cut], rides[cut:]
    if not all(groups):
        raise ValueError('empty group')
    centres = tuple(map(mean, groups))
    cost = sum((x-m)**2 for group, m in zip(groups, centres) for x in group)
    return centres, cost

def fit(a, b):
    assert a < b
    for _ in range(50):
        cut = sum(abs(x-a) <= abs(x-b) for x in rides)
        centres, cost = score(cut)
        if (a, b) == centres:
            return cut, centres, cost
        a, b = centres
    raise RuntimeError('iteration limit')

for start in [(1, 10), (2, 24)]:
    print(start, fit(*start))
best = min((score(i)[1], i) for i in range(1, len(rides)))
print('best cost, cut', best)
assert best == (100, 6)
```
```output
(1, 10) (3, (2, 13.5), 151.0)
(2, 24) (6, (6, 24), 100)
best cost, cut (100, 6)
```
Ties go to the left. The code requires two distinct sorted seeds that produce non-empty groups. It stops with an explicit error on an empty group so the analyst can choose a new start. In one dimension two ordered centres induce a contiguous split. Testing all six cuts on these distinct observations certifies the optimum here. A multidimensional problem generally needs a different check.
:::

## Does a smaller error buy a better test? {#limits}

Starting at 2 and 24 isolates the long ride. The remaining six average 6 km, in a gap with no observations. With $J=100$ this beats 151. A mechanic who needs an actual route would still have to select a recorded journey. Verify the 24 km entry and compare multiple starts on both the full sample and the sample with the flagged entry set aside. A genuine rare trip may deserve its own test.

Nearest-centre boundaries are straight lines in two dimensions. Curved groups or groups with very different spreads may be divided poorly. Repeated starts help with optimisation. They leave the geometry and the objective unchanged.

## Exercises {#exercises}

:::: exercise A tie at six {#ex-2-1} ★
Using centres 2 and 10, assign a 6 km ride. What does it add to $J$ before updating?
::: solution
Both gaps are 4, so our tie rule assigns it left. Its squared error is 16 under either choice.
```check
same((6-2)**2,(10-6)**2)
same(4**2,16)
```
:::
::::

:::: exercise Quantify a shift {#ex-2-2} ★★
For 1, 2, 3, move the centre from 2 to 5. Predict and verify the change in loss.
::: solution
The mean identity adds $3(5-2)^2=27$. Direct evaluation goes from 2 to $16+9+4=29$.
```check
same(16+9+4-2,3*(5-2)**2)
```
:::
::::

:::: exercise Require a recorded ride {#ex-2-3} ★★★
Keep the optimal groups fixed but require a recorded representative in each. Retain squared error. Which distances can you use and what does the constraint cost?
::: solution
The lone 24 represents itself. In the group of six, 3 and 9 are equally close to the mean 6. By the identity either increases the cost by $6\times9=54$, giving 154. This calculation does not reassign any ride.
```check
same(sum((x-3)**2 for x in [1,2,3,9,10,11]),154)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What makes the update a mean?
- [ ] The input is sorted
- [ ] The number of groups is even
- [x] Squared Euclidean loss within a fixed group
> The extra loss is proportional to squared displacement from the mean.

? A run stops at 151. What follows?
- [x] Its assignments are stable at these centres
- [ ] All starts must agree
- [ ] The long ride is erroneous
> A second start attains 100 with different groups.

? Why avoid choosing $k$ solely by the smallest training error?
- [ ] The loss must rise with more centres
- [x] One centre per distinct observation can reach zero
- [ ] The algorithm requires an odd $k$
> A perfect fit can consume every test slot without summarising anything.
```
