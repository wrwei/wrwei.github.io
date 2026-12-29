---
title: Same energy, different sounds
part: 1
minutes: 50
needs: Module 1, complex numbers and logarithms
lead: Two frames have the same mean and the same sum of squares. One changes sign more often. Build a feature that tells them apart.
goals:
  - Relate a frequency bin to hertz
  - Account for both halves of a real signal’s spectrum
  - Explain what a compact feature discards
---

## Ask about a rate of change {#bin}

Take eight synthetic samples per frame. For this calculation use 8,000 samples per second. The toy frames last only a millisecond. We use the rectangular window, which keeps each sample unchanged. On longer speech frames, tapering the ends can reduce spectral leakage when the ends of a repeated frame would meet at a jump. The taper also spreads a narrow peak.

The discrete Fourier transform adds the samples after rotating each by a phase that depends on its index. Use $X_k=\sum_{t=0}^{N-1}x_t\exp(-2\pi i kt/N)$ and squared magnitude $P_k=\lvert X_k\rvert^2$. Here $N=8$. Bin $k$ represents $k$ cycles across a frame. On the nonnegative half, its frequency is $kF_s/N$. Bin 3 is therefore at 3,000 Hz. See [Fourier Analysis](../fourier-analysis/index.html) for the geometry.

## Count each bin once {#fold}

For real samples $P_7=P_1$, $P_6=P_2$ and $P_5=P_3$. Each pair contributes twice its positive-frequency value. Bins 0 and 4 have no separate partners. For this example discard these two bins and split the middle pair equally between two bands.

| Band | Sum | What is emphasised |
| --- | --- | --- |
| Low | $L=2P_1+P_2$ | The first pair |
| High | $U=P_2+2P_3$ | The third pair |

::: compute Compare two spectra with the same total
```python
from cmath import exp
from math import pi, log1p, isclose

def bands(x):
    n = len(x)
    assert n == 8
    power = [abs(sum(a*exp(-2j*pi*k*t/n) for t,a in enumerate(x)))**2
             for k in range(n)]
    assert isclose(sum(power), n*sum(a*a for a in x))
    lo = 2*power[1]+power[2]
    hi = power[2]+2*power[3]
    return lo, hi

for row in ([1,1,0,-1,-1,-1,0,1], [1,-1,0,1,-1,1,0,-1],
            [0]*8, [1,-1]*4):
    lo, hi = bands(row)
    total = len(row)*sum(a*a for a in row)
    if lo+hi <= 1e-12*total:
        print("missing")
        continue
    share = hi/(lo+hi)
    print([round(v, 3) for v in (lo, hi, log1p(lo), log1p(hi), share)])
    print(round(4*share))
```
```output
[46.627, 1.373, 3.863, 0.864, 0.029]
0
[1.373, 46.627, 0.864, 3.863, 0.971]
4
missing
missing
```
The first two signals have zero mean and no component at bin 4. Each has a sum of squared samples $\sum_t x_t^2=6$, giving a total of 48 in this transform convention. The first frame puts most of that in the lower band. Changing every other sign exchanges the two band scores.
:::

## Choose a representation for the next stage {#scale}

The middle two outputs on each long line are $\ln(1+L)$ and $\ln(1+U)$. The log compresses large values and the added one keeps zero finite. Speech systems can use many overlapping filters spaced on a perceptual scale such as mel. Our two hand-built bands illustrate the summation, with no claim of perceptual spacing. Compare [Kaldi’s filter banks](https://kaldi-asr.org/doc/feat.html).

For a small alignment problem keep only the fraction $U/(L+U)$, multiply by four and round to the nearest integer, with ties to even. This loses loudness and phase. A positive rescaling of a frame cancels out of the ratio. The last two frames contain zeros and alternating signs respectively. Both have zero energy in the retained bands in exact arithmetic, but floating-point arithmetic can leave a tiny residue. Before dividing, the lab prints `missing` when the band sum is at most $10^{-12}$ times the full spectral sum. This relative tolerance is an illustrative choice.

## Exercises {#exercises}

:::: exercise Change the sampling rate {#ex-2-1} ★
At 16,000 samples per second and a transform length of 400, what frequency does bin 25 represent?
::: solution
Each step is 40 Hz, so the frequency is 1,000 Hz.
```check
same(25*16000/400,1000)
```
:::
::::

:::: exercise Put all the power in the middle pair {#ex-2-2} ★★
If $P_2=P_6=16$ and all other bins vanish, what feature enters the next stage?
::: solution
Both bands receive 16. The share is one half and the feature is 2.
```check
same(4*16/(16+16),2)
```
:::
::::

:::: exercise Construct a blind spot {#ex-2-3} ★★★
Try the sequence `[1,-1,1,-1,1,-1,1,-1]`. What survives in the two bands?
::: solution
All the power is at bin 4. Its squared magnitude is 64, equal to the full spectral sum. Both bands are zero even though the input is far from silent numerically.
```check
same(sum((-1)**t*(-1)**t for t in range(8))**2,64)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which bin partners bin 1 for these eight real samples?
- [ ] 4
- [ ] 2
- [x] 7
> The partner has index $N-k$.

? What does doubling every sample value do to each squared magnitude?
- [ ] It doubles it.
- [x] It multiplies it by four.
- [ ] It leaves it unchanged.
> The transform is linear before squaring.

? Can the high-band share distinguish a frame from its negative?
- [x] No, their powers agree.
- [ ] Yes, it reverses the sign.
- [ ] Yes, the bins switch places.
> The magnitudes are identical.
```
