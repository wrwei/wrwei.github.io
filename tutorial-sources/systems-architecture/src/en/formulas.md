---
title: Architecture reference sheet
lead: Trace a message from its logical producer to its physical route before charging it to a budget.
---

## From function to connection {#allocate}

Given a single owner $a(f)$ for each function, dependency $u\to v$ crosses physical elements when $a(u)\ne a(v)$. Preserve direction, message identity and meaning. Grouping unordered endpoints counts communicating pairs. It loses the number of messages, their sizes and their timing.

| Contract question | Kiosk example |
| --- | --- |
| Who sends what? | L sends a versioned status to K |
| What does it describe? | One attempt and the requested bay |
| When is it usable? | While pending and strictly before the cutoff |
| What if it conflicts? | Invalidate the pending join and refer |

## Time a direction {#timing}

For concurrent checks starting together with no shared bottleneck, $J=P+\max(B,C)+D$ is planned decision time. For sequential checks replace the maximum by $B+C$. With an independent timeout $T$ winning ties, the visible time is $\min(J,T)+M$ for a normal response or timeout referral with common display duration $M$. Treat a missing reply as $J=\infty$. Visible margin is $L-\min(J,T)-M$ for external limit $L$. Check the decision type too.

## Budget a shared resource {#link}

For $F$ bytes per frame, including overhead, at $R$ bits per second, each frame takes $s=8F/R$ seconds. The last of $n$ frames simultaneously ready on an idle serial link completes after $ns$. More generally use $f_i=\max(a_i,f_{i-1})+s$ with $f_0=0$, nonnegative ordered arrival times and no interruptions. Charge $f_i-a_i$ to that frame's branch.

## Test alternative routes {#cuts}

Assume each route $R_i$ works if and only if all its elements work. A failure set $F$ disables all routes exactly when $F\cap R_i\ne\varnothing$ for every route. To test minimality, remove each failure in turn and look for a restored route. Revisit the assumed environment before drawing conclusions.
