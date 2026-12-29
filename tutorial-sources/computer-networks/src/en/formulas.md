---
title: Formula sheet
lead: ---
---

Choose the layer first. Record whether lengths count application bytes, frame bits or packets.

## Transmission and propagation {#link}

At $R$ bits/s a frame of $L$ bits requires $\tau=L/R$ seconds of transmission. At signal speed $v$ and distance $d$, propagation is $d/v$. For complete-frame arrival $a_i$ and previous transmission finish $f_{i-1}$, a FIFO transmitter starts at $s_i=\max(a_i,f_{i-1})$, finishes at $f_i=s_i+\tau_i$ and incurs waiting $s_i-a_i$.

For $N>0$ equal frames available together on two otherwise idle store-and-forward links, ignore processing and loss. The last arrival time relative to start is

$$
\tau_1+\tau_2+d_1/v_1+d_2/v_2+(N-1)\max(\tau_1,\tau_2).
$$

## Addressing and routes {#path}

An IPv4 prefix of length $p$ covers $2^{32-p}$ addresses, aligned to a multiple of that size. Prefer the largest matching $p$. For a shortest hop from $u$ to $v$ towards D, $d(u)=c(u,v)+d(v)$ where $d$ is distance to D. Strictly positive edge cost implies $d(v)<d(u)$.

## Delivery and feedback {#flow}

With cumulative ACK $a$ naming the next needed packet and $n$ the next unsent, outstanding count is $n-a$. With fixed send-start to ACK delay $D$, window $W$ in packets, packet size $L$ in bits and bottleneck $R$ in bits/s, long-run bit rate is at most $\min(R,WL/D)$. Full-rate threshold in the ideal model is $\lceil RD/L\rceil$ packets.
