---
title: Formula sheet
lead: Before reusing a score, check the unit of time, the set of paths and the denominator.
---

## Frames and bands {#frames}

With $N$ samples at rate $F_s$, window width $W$ and hop $H$ in samples, frame $j$ starts at $jH/F_s$ seconds when counting from zero. With no padding there are $\max(0,1+\lfloor(N-W)/H\rfloor)$ full frames. This count assumes positive integer width and hop.

For a transform length $M$, bin spacing is $F_s/M$ Hz. The [eight-point example](module_02_EN.html#fold) uses an unnormalised forward transform and $P_k=\lvert X_k\rvert^2$. Its band scores omit bins 0 and 4. Energy conservation in that convention reads $\sum_k P_k=M\sum_t x_t^2$ for a real frame with all bins included.

## Three path calculations {#paths}

For [time warping](module_03_EN.html#table), add the local absolute difference to the minimum cost among the three predecessors. The origin has cost zero. All other positions in row zero or column zero are inaccessible. Both series must be nonempty.

For a [hidden Markov model](module_04_EN.html#recurrence), let $a_{ij}$ be the probability of moving from $i$ to $j$, $b_j(x)$ the emission probability and $p_j$ the initial state probability. Initialise $f_1(j)=p_j b_j(x_1)$ and update $f_t(j)=b_j(x_t)\sum_i f_{t-1}(i)a_{ij}$. Sum over final states for evidence. Use maxima throughout in place of sums for the joint weight of the best path.

For [CTC](module_05_EN.html#mass), merge consecutive equal symbols before removing blank. If the result is $C(\pi)$, then $P(y\mid x)=\sum_{\pi:C(\pi)=y}\prod_t p_t(\pi_t\mid x)$. The minimum number of steps is the label count plus the number of adjacent equal pairs.

## Word errors {#score}

With substitution, deletion and insertion counts $S,D,I$ from minimum-edit alignments and $N_{\rm ref}>0$ reference words, pooled $\mathrm{WER}=(S+D+I)/N_{\rm ref}$. Keep complete-row accuracy alongside it in the [pilot](module_07_EN.html#edits).
