---
title: Formula sheet
lead: Read each quantity with its unit and its model assumption.
---

## Fixed-width words {#words}

An unsigned $w$-bit word $u$ ranges from 0 through $2^w-1$. Two’s complement subtracts $2^w$ if $u\ge2^{w-1}$. For unsigned inputs with no initial carry, $a+b=s+2^w c$, where $s$ is the stored word and $c$ the carry. Signed overflow occurs for equal input signs and a different output sign.

## Time and rate {#cost}

For $I>0$ retired instructions at $f$ cycles/s, $T=I\,\mathrm{CPI}/f$. With $k$ one-cycle stages and single issue, an ideal run of $I>0$ instructions takes $I+k-1$ cycles. Add only nonoverlapping lost slots. A fraction $p$ of old time sped up by $s$ gives overall speedup $1/(1-p+p/s)$ if all else is fixed.

With $W$ operations and $Q>0$ bytes, an arithmetic peak $P$ and bandwidth $B$ impose $W/T\le\min(P,B\,W/Q)$. At vector width $v$, process $n$ independent elements in $\lceil n/v\rceil$ groups, masking unused lanes in the last group.

## Data traffic {#cache}

With $S$ sets, $A$ ways and $L$ bytes per line, data capacity is $SAL$. Reconstruct a byte address as $(\mathrm{tag}\cdot S+\mathrm{set})L+\mathrm{offset}$. Mean access time for serial reads is $h+mp$ for hit cost $h$, miss fraction $m$ and additional penalty $p$.
