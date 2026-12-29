---
title: Common mistakes
lead: A constant, a single sinusoid and a jump make useful tests before trying a complicated input.
---

## Check the convention {#conventions}

**My sine term has the wrong sign.** In the [coefficient integral](module_01_EN.html#coefficients) the exponential has negative phase. Test $\sin x=(e^{ix}-e^{-ix})/(2i)$. Its positive-frequency coefficient is $-i/2$, so the real sine coefficient is $-2\operatorname{Im}c_1=1$.

**My constant changes with the number of samples.** A constant $a$ has periodic mean $a$, but its [unscaled DFT](module_07_EN.html#dft) has $X_0=Na$. Divide by $N$ when comparing with a periodic coefficient. On the full line a nonzero constant is outside the ordinary integrable transform.

**I used the same sinc in two frequency conventions.** Our sinc has first positive zero at $\pi$. A convention with $\sin(\pi x)/(\pi x)$ has its first zero at one. In [sampling](module_07_EN.html#sampling) check that neighbouring grid locations give zero and the central one gives one.

## Check what converges {#limits}

**Every point looks right, so the maximum error must vanish.** The [moving peak](module_02_EN.html#gibbs) approaches the jump as the cutoff increases. A fixed grid can miss it. Inspect the value at $x=\pi/(2m)$ when retaining the first $m$ positive odd harmonics and their negative-frequency partners.

**Averaged sums converge, so the last partial sum converges.** A sequence alternating between zero and one has convergent averages yet never settles. [Fejér's theorem](module_03_EN.html#uniform) concerns averages. For the ordinary sums, match the assumptions of the relevant pointwise or mean-square theorem.

**The transform tends to zero, so I can integrate its absolute value.** The [pulse transform](module_05_EN.html#pulse) decays, yet its absolute integral diverges. A Gaussian factor makes the regularised integral absolutely convergent. State the theorem used when removing it.

## Check what the data determine {#data}

**A longer record will separate two aliases.** Adding more points at the same uniform spacing preserves the exact equality of the [aliased samples](module_07_EN.html#alias). A smaller spacing or additional prior information about the frequency range can resolve the ambiguity.

**I can reverse heat flow just by dividing each coefficient.** At fixed $t>0$ the inverse multiplier $e^{\kappa k^2t}$ grows without bound. Compare the error in the original measurements to the recovered error in [one high-frequency mode](module_08_EN.html#ex-8-2) before trusting the result.
