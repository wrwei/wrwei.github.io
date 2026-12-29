---
title: Recommender systems reference sheet
lead: Before computing a score, name the decision time, the eligible items and the evidence allowed to affect that score.
---

## From events to scores {#observations}

At time $t$ take the released and available catalogue $I_t$, distinct prior saves $H_u(t)$ and eligible cards $C_u(t)=I_t\setminus H_u(t)$. In the [binary save matrix](module_01_EN.html#matrix), $R_{ui}=1$ when a save is recorded, otherwise zero. Let $U_i$ contain the members with that save and $n_i=\lvert U_i\rvert$. Popularity ranks by $n_i$.

| Score | Rule | Missing evidence |
| --- | --- | --- |
| Item cosine | $s(i,j)=\lvert U_i\cap U_j\rvert/\sqrt{n_i n_j}$ | Set the contribution to zero if either count is zero. |
| Neighbour score | $s_u(i)=\sum_{j\in H_u}s(i,j)/\lvert H_u\rvert$ | Fall back to popularity for an empty history. |
| Jaccard | $c_u(i)=\lvert P_u\cap T_i\rvert/\lvert P_u\cup T_i\rvert$ | Use a declared fallback if both sets are empty. |
| Blend | $b_u(i)=(1-\alpha)s_u(i)+\alpha c_u(i)$ | For new members use their chosen topic alone, or popularity if they skip it. |

Here $H_u$ abbreviates the history at the decision, $P_u$ is the union of saved tags or a declared topic, $T_i$ is the card tag set and $0\le\alpha\le1$. The [interactive comparison](module_04_EN.html#experiment) uses alphabetical ties on scores rounded to ten decimal places.

## Two-sided factor update {#learning}

For [one member–card pair](module_03_EN.html#update) let $p,q$ be the current vectors, $y=R_{ui}$ the binary target and $w=1+3y$ the confidence. The lab sums the following loss over all pairs, including the penalty each time.

$$
\ell=\tfrac{w}{2}(y-p^\top q)^2+\tfrac{\lambda}{2}(\lVert p\rVert^2+\lVert q\rVert^2).
$$

For step size $\eta$ compute $g=w(y-p^\top q)$ and use both old vectors on the right.

$$
p'=p+\eta(gq-\lambda p),\qquad q'=q+\eta(gp-\lambda q).
$$

The predicted matrix $PQ^\top$ has rank at most the shared vector dimension. A score can be negative or exceed one.

## Evaluate a frozen list {#replay}

For [the next time window](module_05_EN.html#targets), let $R_u$ be the distinct later saves eligible at request time. Let $L_u$ be up to K displayed cards from shortlist $S_u$. Then $h_u=\lvert R_u\cap L_u\rvert\le\min(K,\lvert R_u\cap S_u\rvert)$. Write $M$ for members with nonempty targets. If M is empty, report recall as undefined.

$$
\mathrm{Macro}=\frac1{\lvert M\rvert}\sum_{u\in M}\frac{h_u}{\lvert R_u\rvert},\qquad \mathrm{Pooled}=\frac{\sum_{u\in M}h_u}{\sum_{u\in M}\lvert R_u\rvert}.
$$

For a common nonempty catalogue, coverage is $\lvert\bigcup_u L_u\rvert/\lvert I_t\rvert$. This union also uses members outside M.

## Estimate a different single-slot policy {#logged}

For a [randomised display](module_06_EN.html#weights), use the target probability divided by the logging probability $w_j=\pi(a_j\mid x_j)/\mu(a_j\mid x_j)$. Average $w_j r_j$ over all logged visits, including zero rewards. The weight concentration diagnostic is $(\sum_j w_j)^2/\sum_j w_j^2$ when some weight is positive.

Require known randomisation, positive support wherever the target acts, recorded outcomes and a stable population and response under the same action. A one-position trial cannot evaluate an ordered pair of jointly shown cards.
