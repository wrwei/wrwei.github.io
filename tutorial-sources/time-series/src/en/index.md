---
title: Time Series
lead: Learn what survives a change of sampling interval, how to forecast from a finite history and how to compare methods without looking ahead.
---

## Two questions for every record {#start}

Does yesterday's information help predict tomorrow? Would that information actually have been available at the time of the forecast? Starting with two short records that have the same histogram, we will derive models of persistence, seasonal behaviour and random changes in level. The final experiment compares forecasts made one and seven days ahead on a synthetic service-load record.

Start with [probability and statistics](../probability-statistics/index.html), basic [linear algebra](../linear-algebra/index.html) and geometric series. [Stochastic Processes](../stochastic-processes/index.html) supplies background on sample paths. For the best-prediction argument, see [conditional expectation](../measure-probability/module_04_EN.html#prediction). For frequency calculations, see the [discrete Fourier transform](../fourier-analysis/module_07_EN.html#dft).

Each module includes a worked calculation, three exercises with solutions and a quiz. The [Python examples](time-series-code.zip) run with the standard library and generate all data locally. Start with `python module_01.py`. Keep the timestamps in order and predict the signs of the correlations before looking at the output.

<!-- modules -->

## Build a forecast you can evaluate {#practice}

Keep the [formula sheet](formulas_EN.html) and [glossary](glossary_EN.html) handy. Revisit [common mistakes](mistakes_EN.html) when an estimate looks too precise or a seasonal forecast seems surprisingly good. For each method record the horizon, information available at each origin, training window, scoring rule and denominator.

In the [final project](module_08_EN.html#experiment), run the three candidates against the same dates. Change one modelling assumption and explain why the comparison might change. Report both what the experiment shows and what a deployment team would still need to measure.
