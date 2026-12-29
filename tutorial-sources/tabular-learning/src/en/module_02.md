---
title: Which old job resembles a new one?
part: 1
minutes: 50
needs: The six print jobs, fractions and squared differences
lead: A three-sheet file is exactly as large as a previous one-sheet job. Change the ruler and watch a different neighbour take the lead.
goals:
  - Fit a scale on training rows
  - Rank neighbours with a reproducible tie rule
  - Relate neighbourhood size to averaging and extrapolation
---

## Choose the geometry {#distance}

The new job has three sheets and 400 kB. Use the [six training jobs](module_01_EN.html#row). A **nearest-neighbour** regressor stores these examples. For a query it finds the $k$ closest and returns the mean of their durations. No unknown outcome enters the search. For classification the same neighbours can vote instead.

With raw squared Euclidean distance A scores $2^2+0^2=4$. D scores $1^2+50^2=2501$. Measuring the same files in decimal megabytes makes D score $1+0.05^2$, reversing their order. A change in notation should prompt a question about the intended relative weight of the two features.

## Fit two rulers {#scale}

Divide each difference by its training range. Here the spans are five sheets and 900 kB. Subtracting each feature's minimum before scaling would cancel when taking differences. A full observed span gets the same weight in either coordinate. This is a modelling choice. An extreme file can stretch one range so far that ordinary differences barely matter.

::: compute Reconstruct the votes with exact fractions
```python
from fractions import Fraction

jobs = [('A',1,400,6), ('B',2,100,8), ('C',3,1000,7),
        ('D',4,450,15), ('E',5,200,14), ('F',6,800,16)]

def ranges(rows):
    return [max(col)-min(col) for col in list(zip(*rows))[1:3]]

def predict(rows, query, k, scale):
    assert 1 <= k <= len(rows)
    ranked = []
    for name, s, b, y in rows:
        d2 = sum(((Fraction(a)-Fraction(x))/Fraction(r))**2
                 for a,x,r in zip((s,b),query,scale) if r)
        ranked.append((d2, name, y))
    near = sorted(ranked)[:k]
    return ''.join(j[1] for j in near), Fraction(sum(j[2] for j in near), k)

spans = ranges(jobs)
for scale in ([1,1], spans):
    for k in (1,3,6):
        names, result = predict(jobs, (3,400), k, scale)
        print(scale, k, names, str(result))
assert predict(jobs, (3,400), 3, spans)[1] == Fraction(29,3)

mb = [(name,s,Fraction(b,1000),y) for name,s,b,y in jobs]
query_mb = (3, Fraction(400,1000))
assert predict(mb, query_mb, 6, ranges(mb)) == predict(jobs, (3,400), 6, spans)
```
```output
[1, 1] 1 A 6
[1, 1] 3 ADE 35/3
[1, 1] 6 ADEBFC 11
[5, 900] 1 D 15
[5, 900] 3 DBA 29/3
[5, 900] 6 DBAECF 11
```
Ranking the squares avoids square roots. Equal distances use alphabetical job IDs. A constant feature contributes nothing in this implementation. Scaling moves D to first place with $1/25+1/324$ against A's $4/25$. The next two are B and A. Only D is long, so a majority vote says short. The last assertion checks the entire scaled ranking after converting both the training sizes and query to decimal megabytes. Use `Fraction(b,1000)` to preserve exact ratios and recompute the ranges in the new units.
:::

## A price for smoothing {#limits}

With one neighbour a single revised duration can move the prediction by the full revision. With three fixed neighbours its influence is one third. A larger neighbourhood may also span a genuine jump between small and large jobs. At six the prediction is the constant mean for every query. Choose $k$ using separate examples. Even for a hundred sheets a plain average of neighbours cannot exceed the largest stored duration. Flag such queries before quoting.

## Exercises {#exercises}

:::: exercise B against A {#ex-2-1} ★
Show why B narrowly beats A after scaling.
::: solution
B scores $1/25+1/9=34/225$ and A scores $36/225$. Their squared distances differ by $2/225$.
```check
same(36-(9+25),2)
```
:::
::::

:::: exercise A corrected label {#ex-2-2} ★★
D actually took 12 minutes. Recompute the scaled estimates for one and three neighbours.
::: solution
D remains first because only a target changed. Return 12 for one and $26/3$ for three, decreases of three and one respectively.
```check
same(12+8+6,26)
```
:::
::::

:::: exercise A file with a new unit {#ex-2-3} ★★★
Prove that replacing every file size $b$ by $ab+h$ with $a>0$ preserves the scaled ranking when applied consistently. What if only the query is converted?
::: solution nocheck
The shift cancels in differences and in the range. Both acquire the same factor $a$, so the ratio is unchanged. A constant feature stays constant. Converting only the query mixes units and invalidates the cancellation. Record units with the stored ranges.
:::
::::

## Check yourself {#quiz}

```quiz
? Which two columns determine distance?
- [ ] Duration and ID
- [ ] Duration and size
- [x] Sheets and size
> The unknown duration cannot locate neighbours.

? What does using all six neighbours recover?
- [x] Training mean
- [ ] Largest duration
- [ ] Closest label
> Every row receives equal weight.

? What happens if a training column has zero range here?
- [ ] Divide by zero
- [x] Ignore it for distance
- [ ] Use the query to set the range
> The fitting rows provide no variation in that coordinate.
```
