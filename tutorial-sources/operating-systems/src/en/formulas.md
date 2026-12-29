---
title: Formula sheet
lead: ---
---

State the clock, the resource and any intervals excluded from the count.

## Account for elapsed time {#time}

A single thread arrives at $a$, starts at $s$ and finishes at $c$. Response is $s-a$ and turnaround is $c-a$. For disjoint running, blocked and ready intervals, $c-a=T_{\rm run}+T_{\rm block}+T_{\rm ready}$. A job without blocking, with integer demand $b>0$ and round-robin quantum $q>0$, receives $\lceil b/q\rceil$ slices.

On one core without overhead, elapsed time equals total CPU service plus idle time. Over a positive interval, utilisation is busy time divided by elapsed time. Device busy time can overlap either kind of CPU interval.

## Addressing and replacement {#memory}

For $P$ bytes per page and virtual address $v$, use $q=\lfloor v/P\rfloor$ and $d=v\bmod P$. A permitted mapping of page $q$ to frame $f$ gives $fP+d$. For $P=2^m$, the low $m$ bits give $d$. A file offset uses the same split with the file system block size.

After a previous use, count the distinct other pages since then. A page in exact LRU with $k$ initially empty frames hits again exactly when that count is less than $k$. First references always fault in the demand-only model.

## Ordered events {#order}

For the one-transaction redo model, force complete redo records before commit, commit before home writes and all home writes before invalidating the log. Reapplying a replacement value $R$ to a state $x$ satisfies $R(R(x))=R(x)$.
