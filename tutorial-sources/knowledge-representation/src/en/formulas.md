---
title: Knowledge representation and reasoning reference sheet
lead: Identify the kind of question first. A lookup, an entailment test and an editorial decision can give different answers for the same print.
---

## Test a query against the models {#models}

A world assigns one truth value to every ground atom under consideration. A **model** of $K$ satisfies every statement in $K$. Write $\mathcal M$ for the set of models and $T_q$ for the subset making $q$ true. Test the first row before the others.

| Test | Catalogue response | Evidence to present |
| --- | --- | --- |
| $\mathcal M=\varnothing$ | Conflict | Show that every assignment violates a requirement. |
| $T_q=\mathcal M$ | Entailed | Give a sound proof or check all models. |
| $T_q=\varnothing$ | Refuted | Prove $\neg q$ or check all models. |
| $\varnothing\subsetneq T_q\subsetneq\mathcal M$ | Unknown | Exhibit two models disagreeing on the query. |

A countermodel to $K\models q$ is a model of $K$ making $q$ false. An implication $p\to q$ fails only when $p$ is true and $q$ false. Try [changing one observation](module_02_EN.html#entailment) to see which models disappear.

## Compute the least model {#closure}

For finite positive definite rules on ground atoms, take initial facts $C_0=F$ and repeatedly form

$$
C_{i+1}=C_i\cup\{h\mid (B\to h)\in R,\ B\subseteq C_i\}.
$$

Stop when the set no longer changes. With $m$ candidate atoms there are at most $m-\lvert F\rvert$ growing rounds. The [least-model proof](module_03_EN.html#least) identifies the final set with the atomic consequences. Check a submitted proof by verifying each source and requiring all premises of each cited rule to occur earlier.

## Preserve the witnesses {#joins}

Given credits $M$ and addresses $B$, the [witness pairs](module_04_EN.html#join) form $W=\{(x,s)\in M\mid(s,\mathrm{north})\in B\}$. The supported northern tags are $N=\{x\mid\exists s\ (x,s)\in W\}$ if there are no other sources of that tag. Use the same studio value in both tests.

## Apply the exception list {#actions}

In the [guide project](module_07_EN.html#project), write $P$ for prints with photo evidence and $S$ for recorded special features. Supported eligibility is $E=(N\cap P)\cup S$. With recorded holds $H$ and scope $D$ certified complete for this edition and time, queue $Q=(E\cap D)\setminus H$. Prints in $E\setminus(H\cup D)$ need verification. Retain the proofs even for held prints.
