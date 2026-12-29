---
title: Balances, fits and bounds
lead: Use the formula that matches the experiment. Check the units, the order of operations and the conditions for a finite answer.
---

## Stored quantity and concentration {#state}

For uniform concentration $C$ in volume $V$, mass $M=VC$. With matching flows $q$ and inlet concentration $B$, [conservation](module_02_EN.html#balance) gives $M'=q(B-C_{\rm out})$ in the absence of sources and sinks. Perfect mixing gives $C_{\rm out}=C$.

For constant $V,q,B$ and $k=q/V>0$, the solution is $C(t)=B+(C_0-B)e^{-kt}$. The characteristic time is $1/k=V/q$. With clean input and constant volume the fraction remaining after water use $W$ is $e^{-W/V}$.

For [draining then refilling](module_03_EN.html#batch), replace fractions $u_j\in[0,1]$ in succession and mix after each refill. Then

$$
C_n-B=(C_0-B)\prod_{j=1}^n(1-u_j).
$$

For $s=W/V$ and $n>s>0$, $n$ equal batches have residual factor $(1-s/n)^n$. The relative shortfall from $e^{-s}$ is at most $s^2/[2(n-s)]$.

## Estimate and compare {#data}

For a known $C_0>0$, zero inlet concentration and positive readings $Y_i$, put $z_i=-\log(Y_i/C_0)$. The [unconstrained least squares fit](module_04_EN.html#fit) on the log scale has

$$
\hat k=\frac{\sum_i t_i z_i}{\sum_i t_i^2},\qquad \sum_i t_i^2>0.
$$

For [two runs with fading](module_05_EN.html#contrast), assume $k_i=q_i/V+d$ and distinct known $q_i$. Then $1/V=(k_2-k_1)/(q_2-q_1)$ and $d=k_1-q_1/V$. Require $V>0$ and $d\ge0$.

For [held-out times](module_06_EN.html#validation), $e_i=Y_i-\hat C(t_i)$, mean absolute error $=n^{-1}\sum_i|e_i|$. Check threshold disagreements separately.

## A decision under uncertainty {#decision}

For $B<C_*<C_0$ and $k>0$ the [continuous crossing time](module_07_EN.html#corners) is

$$
T=\frac1k\log\frac{C_0-B}{C_*-B}.
$$

The maximum over a rectangle occurs at the largest $B$ and smallest $k$. For $C_0>C_*$, allowing $B\ge C_*$ rules out a finite guarantee. For $C_0\le C_*$ the first qualifying time is zero.

In the [project](module_08_EN.html#exchange), $R=\prod_j(1-w_j/120)$ must be at most $1/19$. With total litres $W$ and $n$ batches the time in minutes is $W/6+2n$. These constants depend on the equipment specified in the brief.
