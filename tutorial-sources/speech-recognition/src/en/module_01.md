---
title: How many chances to hear a word?
part: 1
minutes: 40
needs: Lists, averages and units of time
lead: A mosaic maker reads out a row of tile colours. The assistant writes down only one red where the pattern calls for two. Start the investigation at the microphone.
goals:
  - Distinguish a sample, a frame and an output token
  - Count complete frames and recover their time spans
  - Construct a counterexample to an energy threshold
---

## What should be written down? {#contract}

For a fictional workshop we need a transcript of the **spoken words**. The vocabulary is `red` and `blue`, encoded as `R` and `B`. A repeated word means another tile. The speaker can pause anywhere. A long vowel in a single word still means one tile. The maker reviews a transcript before adding it to the pattern book.

Check recognition against a careful transcription. Compare the approved pattern with the tile row in a separate check. If the maker says blue while pointing at a red tile, a perfect recogniser can still produce the wrong pattern. The labs use invented numbers to isolate one stage at a time. They require no recordings.

## Give the samples a clock {#clock}

A sample is a number measured at one instant. At sampling rate $F_s$ samples per second, index $n$ has time $n/F_s$ measured from the first sample. With $F_s=16000$, a 25 ms frame uses 400 samples. Advancing by 10 ms means a **hop** of 160 samples. Consecutive frames share 240 samples.

With $N$ samples, width $W$ and positive hop $H$, frame $j$ uses the half-open interval $[jH,jH+W)$. Start at zero, do no padding and keep only full frames. Then $jH+W\le N$. When $N\ge W$ the count is $1+\lfloor(N-W)/H\rfloor$. Otherwise it is zero. For one second we get 98 frames. The last one starts at 970 ms and covers up to 995 ms, leaving 5 ms unused.

## Look for a change {#energy}

Shrink the window to four samples and use a hop of two. Subtract the frame mean to remove a constant offset. Compute the average squared deviation. This is a simple measure of variation. See [Kaldi’s description of feature extraction](https://kaldi-asr.org/doc/feat.html) for a fuller pipeline.

::: compute Keep the sample offsets with the scores
```python
from fractions import Fraction

def variation(row):
    mean = Fraction(sum(row), len(row))
    return sum((x-mean)**2 for x in row)/len(row)

x = [2, 2, 2, 2, 3, 1, 3, 1, 2, 2, 2]
scores = []
for start in range(0, len(x)-4+1, 2):
    window = x[start:start+4]
    score = variation(window)
    scores.append(score)
    print(start, start+4, score, score >= Fraction(1, 2))
    assert variation([a+20 for a in window]) == score
assert max(scores) == 1
```
```output
0 4 0 False
2 6 1/2 True
4 8 1 True
6 10 1/2 True
```
Three frames meet the threshold. They overlap a single changing region of the input. Three positive frames give no count of words. A tap on the desk can cross the threshold too. A quiet word may fall below it. Save the original offsets if you drop frames, or the remaining indices can give false times.
:::

## Exercises {#exercises}

:::: exercise Find the shared part {#ex-1-1} ★
How many samples do frames zero and two share when $W=400$ and $H=160$?
::: solution
The second shift lands at 320. The overlap ends just before 400, giving 80 samples.
```check
same(len(set(range(400)) & set(range(320,720))),80)
```
:::
::::

:::: exercise Check the boundary {#ex-1-2} ★★
How many full frames fit in 399, 400 and 560 samples with the same settings?
::: solution
Zero, one and two. A frame ending exactly at the exclusive upper limit fits.
```check
same([len(range(0,n-400+1,160)) for n in (399,400,560)],[0,1,2])
```
:::
::::

:::: exercise Change the gain {#ex-1-3} ★★★
Multiply all samples by two. How should the threshold change to preserve the original decisions for arbitrary inputs?
::: solution
Each centred value doubles and each square quadruples. Raise the threshold from $1/2$ to 2, assuming no clipping.
```check
same(2**2*Rational(1,2),2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity gives the time between frame starts?
- [ ] $W/F_s$
- [x] $H/F_s$
- [ ] $F_s/H$
> Convert the hop to seconds.

? What happens to the variation after adding a fixed offset?
- [x] It stays the same.
- [ ] It doubles.
- [ ] It becomes zero.
> The mean changes by the same amount.

? Which reference checks speech recognition?
- [ ] The artist’s intended pattern alone
- [ ] The number of frames
- [x] The words actually spoken
> A speaker can make a mistake when reading.
```
