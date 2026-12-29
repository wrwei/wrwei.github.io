---
title: Common mistakes
lead: Test a tempting shortcut against a small counterexample before applying it to a larger data set.
---

## Which quantity are we computing? {#questions}

### Reversing an alarm rate {#reversal}

An alarm fires on 90 of the 100 late requests. In the [full table](module_01_EN.html#bayes), 495 on-time requests also trigger it. The fraction late among alarms is $90/585$, because we sampled an alarm.

### Integrating away an atom {#atom}

The [cache delay](module_02_EN.html#mixed) has density $0.6e^{-2t}$ for $t>0$. The integral over positive times gives $0.3$. The remaining $0.7$ sits at zero. Normalising the positive part alone answers a new question about the delay *given a miss*.

### Confusing zero covariance with independence {#curve}

For a uniform draw $U$ from $\{-1,0,1\}$, $U$ determines $U^2$ exactly. The covariance nevertheless vanishes by symmetry. Check the [joint law](module_03_EN.html#covariance) before factoring it.

## What counts as a repetition? {#units}

### Reading a first passage from a snapshot {#hitting}

A fast–slow–fast path counts as slow *by* minute two but fast *at* minute two. Use [hitting times](module_04_EN.html#hitting) when earlier visits matter.

### Duplicating records to narrow an interval {#copies}

The mean of a hundred copies of one observation is the original observation. Its variance is unchanged. Use [covariances](module_05_EN.html#dependence) or redesign the experiment to obtain independent units.

## What can we conclude? {#conclusions}

### Treating an estimate of zero as a guarantee {#boundary}

Even at $p=0.1$, ten independent trials give no successes with probability $0.9^{10}\approx0.349$. In that event the [MLE](module_06_EN.html#mle) is zero. A zero count in ten trials remains compatible with a positive rate.

```check
rounds(Rational(9,10)**10,"0.349")
```

### Interpreting a silent test as proof {#power}

At twice the benchmark rate, the [twenty-request test](module_07_EN.html#power) stays silent about 63% of the time. Evaluate power for the size of change that matters before treating a negative result as reassurance.

### Reporting uncertainty in the wrong response {#prediction}

A [new run](module_08_EN.html#prediction) at the average load has prediction error variance $\sigma^2(1+1/n)$. The fitted mean there has variance $\sigma^2/n$. Even a very large experiment cannot remove the variability of an individual run.
