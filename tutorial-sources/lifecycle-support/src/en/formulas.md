---
title: Service and support reference sheet
lead: Keep time, requests and money in separate columns.
---

## Availability and demand {#service}

With $N$ positions and $T$ equal slots, availability is $\sum_t u_t/(NT)$ for $u_t$ usable positions. With interchangeable units, no carry-over and desk limit $b$, service per slot is $\min(d_t,u_t,b)$. Divide total service by total demand for fulfilment if demand is positive.

## One replenishment interval {#stock}

Let demand be a nonnegative integer $D$ and starting stock $s$. With no further supply, a shortage occurs with probability $P(D>s)$. The expected quantity short is $E[\max(0,D-s)]$. The next spare saves expected penalty $pP(D>s)$ at a constant penalty $p$ per unmet request.

## Repair and renewal {#cycles}

Sum the lengths of all absence intervals clipped to the observation window. Divide by window length to obtain mean units absent. For independent, identically distributed cycles with finite mean cost and positive finite mean length, long-run cost per unit time is $E[C]/E[T]$. Use one consistent clock.
